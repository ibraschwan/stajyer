// Which coding agents are installed, how to start them, their models and their past sessions.

const { execFile } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { resolveBinary, childEnv, ClaudeSession } = require('../claude');
const { CodexSession } = require('./codex');
const { AcpSession, listAcpSessions } = require('./acp');
const { listSessions: listClaudeSessions } = require('../sessions');

const HOME = os.homedir();
const CONDUCTOR = path.join(HOME, 'Library/Application Support/com.conductor.app');

const exists = (p) => {
  try {
    fs.accessSync(p, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
};

// Highest-version subfolder (e.g. agent-binaries/acp-providers/antigravity/<ver>).
function latestVersionDir(dir) {
  try {
    const vers = fs.readdirSync(dir).filter((v) => /^\d/.test(v));
    vers.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    return vers.length ? path.join(dir, vers[0]) : null;
  } catch {
    return null;
  }
}

function conductorAcp(name, ...rest) {
  const v = latestVersionDir(path.join(CONDUCTOR, 'agent-binaries/acp-providers', name));
  if (!v) return null;
  const p = path.join(v, `darwin-${process.arch === 'arm64' ? 'arm64' : 'x64'}`, ...rest);
  return exists(p) ? p : null;
}

const CLAUDE_MODELS = [
  { id: 'haiku', name: 'Haiku', hint: 'En hızlı' },
  { id: 'sonnet', name: 'Sonnet', hint: 'Dengeli' },
  { id: 'opus', name: 'Opus', hint: 'En güçlü' },
  { id: 'fable', name: 'Fable', hint: '' },
  { id: 'default', name: 'Varsayılan', hint: 'Claude Code ayarı' },
];

const BUILTIN = [
  {
    id: 'claude',
    name: 'Claude Code',
    kind: 'claude',
    find: (s) => resolveBinary('claude', s.claudePath) || (exists(path.join(CONDUCTOR, 'bin/claude')) ? path.join(CONDUCTOR, 'bin/claude') : null),
    defaultModel: 'haiku',
  },
  {
    id: 'codex',
    name: 'Codex',
    kind: 'codex',
    find: () => resolveBinary('codex') || (exists(path.join(CONDUCTOR, 'bin/codex')) ? path.join(CONDUCTOR, 'bin/codex') : null),
  },
  {
    id: 'antigravity',
    name: 'Antigravity',
    kind: 'acp',
    args: ['acp'],
    find: () => resolveBinary('antigravity') || conductorAcp('antigravity', 'antigravity'),
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    kind: 'acp',
    args: ['acp'],
    find: () => resolveBinary('opencode') || conductorAcp('opencode', 'package', 'bin', 'opencode'),
  },
  {
    id: 'gemini',
    name: 'Gemini CLI',
    kind: 'acp',
    args: ['--experimental-acp'],
    find: () => resolveBinary('gemini'),
  },
];

let modelCache = {}; // agentId -> [{id,name,hint}]

/** All agents with availability. Custom ACP agents come from settings.customAgents. */
function listAgents(settings) {
  const custom = (settings.customAgents || [])
    .filter((a) => a && a.id && a.command)
    .map((a) => {
      const [cmd, ...args] = a.command.trim().split(/\s+/);
      return { id: a.id, name: a.name || a.id, kind: 'acp', args, find: () => (cmd.startsWith('/') ? (exists(cmd) ? cmd : null) : resolveBinary(cmd)), custom: true };
    });
  return [...BUILTIN, ...custom].map((a) => {
    const bin = a.find(settings);
    return { id: a.id, name: a.name, kind: a.kind, args: a.args || [], bin, available: !!bin, custom: !!a.custom };
  });
}

function getAgent(settings, id) {
  return listAgents(settings).find((a) => a.id === id) || null;
}

/** Models an agent offers (Claude: fixed; Codex: its catalog; ACP: learned from the first session). */
async function listModels(agent, settings) {
  if (!agent) return [];
  if (agent.kind === 'claude') return CLAUDE_MODELS;
  if (modelCache[agent.id]) return modelCache[agent.id];
  const learned = (settings.agentModelLists || {})[agent.id];
  if (agent.kind === 'codex' && agent.bin) {
    const out = await new Promise((resolve) =>
      execFile(agent.bin, ['debug', 'models'], { env: childEnv(), timeout: 15000, maxBuffer: 8 << 20 }, (err, stdout) => resolve(err ? '' : stdout)),
    );
    try {
      const json = JSON.parse(out.slice(out.indexOf('{')));
      const list = json.models.filter((m) => m.visibility === 'list').map((m) => ({ id: m.slug, name: m.display_name || m.slug, hint: '' }));
      if (list.length) return (modelCache[agent.id] = list);
    } catch {
      /* fall through */
    }
    return [];
  }
  return learned || [];
}

function rememberModels(agentId, models) {
  modelCache[agentId] = models.list.map((m) => ({ id: m.id, name: m.name, hint: '' }));
  return modelCache[agentId];
}

function defaultModel(agent, settings) {
  if (agent.kind === 'claude') return settings.model || 'haiku';
  const chosen = (settings.agentModels || {})[agent.id];
  if (chosen) return chosen;
  // Codex: the CLI's own configured model may not be available on this account; use its first listed model.
  if (agent.kind === 'codex' && modelCache[agent.id] && modelCache[agent.id].length) return modelCache[agent.id][0].id;
  return null;
}

/** Start a backend session for an agent. opts: { cwd, model, effort, systemPrompt, promptMode, resumeId, forkFrom, ... } */
function createSession(agent, opts) {
  if (agent.kind === 'claude') return new ClaudeSession({ ...opts, claudePath: agent.bin });
  if (agent.kind === 'codex') return new CodexSession({ ...opts, bin: agent.bin });
  return new AcpSession({ ...opts, bin: agent.bin, args: agent.args });
}

// ------------------------------------------------------------------ past sessions

function userTextCodex(payload) {
  const t = payload && (payload.message || payload.text);
  if (!t || typeof t !== 'string') return null;
  // Drop injected blocks (<system_instruction>…, <task-notification>…), keep what the user typed.
  const clean = t
    .replace(/<([a-zA-Z][\w-]*)[^>]*>[\s\S]*?<\/\1>/g, '')
    .replace(/<\/?[a-zA-Z][\w-]*[^>]*>/g, '')
    .trim();
  return clean || null;
}

function listCodexSessions(query = '') {
  const root = path.join(HOME, '.codex/sessions');
  const files = [];
  const walk = (d, depth) => {
    let entries;
    try {
      entries = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory() && depth < 4) walk(p, depth + 1);
      else if (e.isFile() && e.name.endsWith('.jsonl')) files.push({ p, mtimeMs: fs.statSync(p).mtimeMs });
    }
  };
  walk(root, 0);
  files.sort((a, b) => b.mtimeMs - a.mtimeMs);
  const q = query.trim().toLocaleLowerCase('tr');
  const out = [];
  for (const { p, mtimeMs } of files.slice(0, 200)) {
    let meta = null;
    let first = null;
    try {
      const fd = fs.openSync(p, 'r');
      const buf = Buffer.alloc(256 * 1024);
      const n = fs.readSync(fd, buf, 0, buf.length, 0);
      fs.closeSync(fd);
      for (const line of buf.subarray(0, n).toString('utf8').split('\n')) {
        if (!line.startsWith('{')) continue;
        let e;
        try {
          e = JSON.parse(line);
        } catch {
          continue;
        }
        if (e.type === 'session_meta') meta = e.payload;
        if (!first && e.type === 'event_msg' && e.payload && e.payload.type === 'user_message') first = userTextCodex(e.payload);
        if (meta && first) break;
      }
    } catch {
      continue;
    }
    if (!meta || !meta.id) continue;
    const info = { id: meta.id, cwd: meta.cwd || HOME, title: (first || '(başlıksız)').replace(/\s+/g, ' ').slice(0, 80), updatedAt: mtimeMs };
    if (q && !`${info.title} ${info.cwd}`.toLocaleLowerCase('tr').includes(q)) continue;
    out.push(info);
    if (out.length >= 60) break;
  }
  return out;
}

/** Past sessions of an agent that a chat can continue from. */
async function listAgentSessions(agent, query, excludeIds) {
  if (!agent || !agent.available) return { supported: false, sessions: [] };
  if (agent.kind === 'claude') return { supported: true, sessions: listClaudeSessions({ query, excludeIds }) };
  if (agent.kind === 'codex') return { supported: true, sessions: listCodexSessions(query).filter((s) => !excludeIds.includes(s.id)) };
  const res = await listAcpSessions(agent.bin, agent.args, HOME);
  const q = (query || '').trim().toLocaleLowerCase('tr');
  res.sessions = res.sessions
    .filter((s) => !excludeIds.includes(s.id))
    .filter((s) => !q || `${s.title} ${s.cwd}`.toLocaleLowerCase('tr').includes(q))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 60);
  return res;
}

module.exports = { listAgents, getAgent, listModels, rememberModels, defaultModel, createSession, listAgentSessions };
