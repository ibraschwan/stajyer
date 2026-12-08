// Bridge to the local Claude Code CLI.
//
// One long-lived `claude -p --input-format stream-json --output-format stream-json`
// process per conversation. Messages are written to stdin as JSON lines and the
// streamed events are parsed from stdout. Uses whatever auth the local Claude
// Code install already has (subscription login or API key).

const { spawn, execFileSync } = require('node:child_process');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

let cachedLoginPath = null;

// Apps launched from Finder get a minimal PATH; read the user's login-shell PATH once.
function loginShellPath() {
  if (cachedLoginPath !== null) return cachedLoginPath;
  cachedLoginPath = process.env.PATH || '';
  try {
    const shell = process.env.SHELL || '/bin/zsh';
    const out = execFileSync(shell, ['-ilc', 'printf "__STAJYER_PATH__%s" "$PATH"'], {
      encoding: 'utf8',
      timeout: 5000,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const idx = out.lastIndexOf('__STAJYER_PATH__');
    if (idx !== -1) cachedLoginPath = out.slice(idx + '__STAJYER_PATH__'.length).trim();
  } catch {
    /* keep process PATH */
  }
  const extras = [
    path.join(os.homedir(), '.local/bin'),
    path.join(os.homedir(), '.claude/local'),
    '/opt/homebrew/bin',
    '/usr/local/bin',
  ];
  const parts = cachedLoginPath.split(':').filter(Boolean);
  for (const e of extras) if (!parts.includes(e)) parts.push(e);
  cachedLoginPath = parts.join(':');
  return cachedLoginPath;
}

function resolveBinary(name, override) {
  if (override && fs.existsSync(override)) return override;
  for (const dir of loginShellPath().split(':')) {
    const p = path.join(dir, name);
    try {
      fs.accessSync(p, fs.constants.X_OK);
      return p;
    } catch {
      /* next */
    }
  }
  return null;
}

function childEnv() {
  const env = { ...process.env, PATH: loginShellPath() };
  // Don't let a parent Claude Code session leak into the child.
  for (const k of Object.keys(env)) {
    if (k === 'CLAUDECODE' || k.startsWith('CLAUDE_CODE_ENTRYPOINT')) delete env[k];
  }
  // Electron sets this for its own node; the claude binary doesn't need it.
  delete env.ELECTRON_RUN_AS_NODE;
  return env;
}

const READ_ONLY_TOOLS = ['Read', 'Grep', 'Glob', 'WebSearch', 'WebFetch'];

/**
 * Events:
 *  - 'session'  (sessionId)
 *  - 'status'   ({ kind: 'starting'|'requesting'|'thinking'|'tool'|'writing', label? })
 *  - 'delta'    (text)
 *  - 'done'     ({ text, isError, costUsd, durationMs, sessionId })
 *  - 'error'    (message)
 *  - 'exit'     (code)
 */
class ClaudeSession extends EventEmitter {
  constructor(opts) {
    super();
    this.opts = opts; // { claudePath, cwd, model, effort, systemPrompt, promptMode, loadUserSettings, allowTools, resumeId, forkFrom }
    this.sessionId = opts.resumeId || null;
    this.proc = null;
    this.buffer = '';
    this.turnText = '';
    this.busy = false;
    this.stderr = '';
  }

  buildArgs() {
    const o = this.opts;
    const args = [
      '-p',
      '--input-format', 'stream-json',
      '--output-format', 'stream-json',
      '--verbose',
      '--include-partial-messages',
      // Re-render the system prompt on every request so edited instructions
      // apply when a conversation is resumed.
      '--system-prompt-snapshot', 'off',
    ];
    if (o.systemPrompt && o.systemPrompt.trim()) {
      args.push(o.promptMode === 'append' ? '--append-system-prompt' : '--system-prompt', o.systemPrompt);
    }
    if (o.model && o.model !== 'default') args.push('--model', o.model);
    if (o.effort && o.effort !== 'default') args.push('--effort', o.effort);
    if (o.allowTools) {
      args.push('--tools', READ_ONLY_TOOLS.join(','));
      args.push('--allowedTools', READ_ONLY_TOOLS.join(','));
      args.push('--permission-prompts', 'none');
    } else {
      args.push('--tools', '');
    }
    if (!o.loadUserSettings) {
      // Fast start: skip user/project settings, CLAUDE.md, MCP servers.
      args.push('--setting-sources', '', '--strict-mcp-config');
    }
    if (o.persist === false) args.push('--no-session-persistence'); // tests: leave no session behind
    if (this.sessionId) {
      args.push('--resume', this.sessionId);
      // Continuing from someone else's session (e.g. a project session): copy it
      // into a new session id so the original is never modified.
      if (o.forkFrom && this.sessionId === o.forkFrom) args.push('--fork-session');
    }
    return args;
  }

  ensureProcess() {
    if (this.proc) return true;
    const bin = resolveBinary('claude', this.opts.claudePath);
    if (!bin) {
      this.emit('error', 'Claude Code CLI bulunamadı. Ayarlar → Claude yolu alanını doldurun ya da `claude` kurun.');
      return false;
    }
    const cwd = this.opts.cwd && fs.existsSync(this.opts.cwd) ? this.opts.cwd : os.homedir();
    this.stderr = '';
    this.proc = spawn(bin, this.buildArgs(), { cwd, env: childEnv(), stdio: ['pipe', 'pipe', 'pipe'] });
    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', (chunk) => this.onStdout(chunk));
    this.proc.stderr.setEncoding('utf8');
    this.proc.stderr.on('data', (d) => {
      this.stderr = (this.stderr + d).slice(-4000);
    });
    this.proc.stdin.on('error', () => {});
    this.proc.on('error', (err) => this.emit('error', `Claude Code başlatılamadı: ${err.message}`));
    this.proc.on('exit', (code) => {
      const wasBusy = this.busy;
      this.proc = null;
      this.buffer = '';
      if (wasBusy) {
        this.busy = false;
        const msg = this.stderr.trim().split('\n').slice(-3).join('\n');
        this.emit('error', msg || `Claude Code beklenmedik şekilde kapandı (kod ${code}).`);
      }
      this.emit('exit', code);
    });
    this.emit('status', { kind: 'starting' });
    return true;
  }

  onStdout(chunk) {
    this.buffer += chunk;
    let nl;
    while ((nl = this.buffer.indexOf('\n')) !== -1) {
      const line = this.buffer.slice(0, nl).trim();
      this.buffer = this.buffer.slice(nl + 1);
      if (!line) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        continue;
      }
      this.handle(msg);
    }
  }

  handle(msg) {
    if (msg.session_id && msg.session_id !== this.sessionId) {
      this.sessionId = msg.session_id;
      this.emit('session', this.sessionId);
    }
    switch (msg.type) {
      case 'system':
        if (msg.subtype === 'status' && msg.status === 'requesting') this.emit('status', { kind: 'requesting' });
        break;
      case 'stream_event': {
        if (msg.parent_tool_use_id) break; // ignore subagent chatter
        const ev = msg.event || {};
        if (ev.type === 'content_block_start') {
          const b = ev.content_block || {};
          if (b.type === 'thinking') this.emit('status', { kind: 'thinking' });
          else if (b.type === 'tool_use' || b.type === 'server_tool_use') this.emit('status', { kind: 'tool', label: b.name });
          else if (b.type === 'text') {
            // Separate text from successive assistant messages (e.g. after a tool call).
            if (this.turnText && !this.turnText.endsWith('\n')) this.pushDelta('\n\n');
            this.emit('status', { kind: 'writing' });
          }
        } else if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') {
          this.pushDelta(ev.delta.text);
        }
        break;
      }
      case 'result': {
        const text = this.turnText || (typeof msg.result === 'string' && !msg.is_error ? msg.result : '');
        const interrupted = this.interrupting;
        this.busy = false;
        this.interrupting = false;
        this.turnText = '';
        const isError = !!msg.is_error && !interrupted;
        this.emit('done', {
          text,
          interrupted,
          isError,
          errorText: isError ? (msg.result || (msg.errors || []).join('\n') || msg.subtype) : null,
          costUsd: msg.total_cost_usd,
          durationMs: msg.duration_ms,
          sessionId: this.sessionId,
        });
        break;
      }
      default:
        break;
    }
  }

  pushDelta(text) {
    this.turnText += text;
    this.emit('delta', text);
  }

  /** content: Anthropic content blocks ([{type:'text'}, {type:'image'}]) */
  send(content) {
    if (this.busy) return false;
    if (!this.ensureProcess()) return false;
    this.busy = true;
    this.interrupting = false;
    this.turnText = '';
    this.turn = (this.turn || 0) + 1;
    const line = JSON.stringify({
      type: 'user',
      session_id: this.sessionId || '',
      parent_tool_use_id: null,
      message: { role: 'user', content },
    });
    this.proc.stdin.write(line + '\n');
    return true;
  }

  interrupt() {
    if (!this.proc || !this.busy) return;
    this.interrupting = true;
    const req = {
      type: 'control_request',
      request_id: crypto.randomUUID(),
      request: { subtype: 'interrupt' },
    };
    try {
      this.proc.stdin.write(JSON.stringify(req) + '\n');
    } catch {
      /* ignore */
    }
    // If the CLI doesn't wind the turn down quickly, kill it; the next send resumes.
    // Only for *this* turn: if it ended normally and a new question was already sent,
    // the timer must not cut the new turn short (that lost the next answer after Stop).
    const p = this.proc;
    const turn = this.turn;
    setTimeout(() => {
      if (this.proc === p && this.busy && this.turn === turn) {
        this.busy = false;
        this.interrupting = false;
        const text = this.turnText;
        this.turnText = '';
        this.emit('done', { text, isError: false, interrupted: true, sessionId: this.sessionId });
        this.kill();
      }
    }, 2500);
  }

  kill() {
    if (!this.proc) return;
    const p = this.proc;
    this.proc = null;
    this.busy = false;
    try {
      p.stdin.end();
    } catch {
      /* ignore */
    }
    p.kill('SIGTERM');
    setTimeout(() => {
      if (p.exitCode === null) p.kill('SIGKILL');
    }, 1500);
  }
}

module.exports = { ClaudeSession, resolveBinary, loginShellPath, childEnv };
