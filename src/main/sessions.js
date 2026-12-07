// Lists local Claude Code sessions (~/.claude/projects/<project>/<id>.jsonl) so a
// Stajyer chat can continue from one of them (resumed with --fork-session, so the
// original session is never modified).

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(os.homedir(), '.claude', 'projects');
const HEAD_BYTES = 256 * 1024;
const TAIL_BYTES = 256 * 1024;

let cache = new Map(); // file -> { mtimeMs, info }

function readSlice(file, start, length) {
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(length);
    const n = fs.readSync(fd, buf, 0, length, start);
    return buf.subarray(0, n).toString('utf8');
  } finally {
    fs.closeSync(fd);
  }
}

function parseLines(text, dropFirstPartial) {
  const lines = text.split('\n');
  if (dropFirstPartial) lines.shift();
  const out = [];
  for (const l of lines) {
    if (!l.trim()) continue;
    try {
      out.push(JSON.parse(l));
    } catch {
      /* partial line */
    }
  }
  return out;
}

// The user's own words from a user message (skips tool results and injected instructions).
function userText(entry) {
  if (!entry || entry.type !== 'user' || entry.isMeta || !entry.message) return null;
  const c = entry.message.content;
  let text = typeof c === 'string' ? c : Array.isArray(c) ? (c.find((x) => x && x.type === 'text') || {}).text : null;
  if (!text) return null;
  // Conductor prepends <system_instruction> blocks; keep what the user typed after them.
  text = text.replace(/<system_instruction>[\s\S]*?<\/system_instruction>/g, '').replace(/<[^>]+>[\s\S]*?<\/[^>]+>/g, '').trim();
  if (!text || text.startsWith('Caveat:') || text.startsWith('[Request interrupted')) return null;
  return text;
}

function inspect(file) {
  const st = fs.statSync(file);
  const hit = cache.get(file);
  if (hit && hit.mtimeMs === st.mtimeMs) return hit.info;

  const head = parseLines(readSlice(file, 0, Math.min(HEAD_BYTES, st.size)), false);
  const tail = st.size > HEAD_BYTES ? parseLines(readSlice(file, Math.max(0, st.size - TAIL_BYTES), Math.min(TAIL_BYTES, st.size)), true) : head;

  let cwd = null;
  let firstPrompt = null;
  for (const e of head) {
    if (!cwd && e.cwd) cwd = e.cwd;
    if (!firstPrompt) firstPrompt = userText(e);
    if (cwd && firstPrompt) break;
  }
  let title = null;
  let lastPrompt = null;
  for (let i = tail.length - 1; i >= 0; i--) {
    const e = tail[i];
    if (!title && e.type === 'ai-title' && e.aiTitle) title = e.aiTitle;
    if (!title && e.type === 'summary' && e.summary) title = e.summary;
    if (!lastPrompt) lastPrompt = userText(e);
    if (!cwd && e.cwd) cwd = e.cwd;
    if (title && lastPrompt && cwd) break;
  }
  if (!title) for (const e of head) if (e.type === 'ai-title' && e.aiTitle) title = e.aiTitle;

  const info = {
    id: path.basename(file, '.jsonl'),
    cwd,
    title: title || (firstPrompt || '').slice(0, 80) || '(başlıksız)',
    firstPrompt: firstPrompt ? firstPrompt.slice(0, 200) : null,
    lastPrompt: lastPrompt ? lastPrompt.slice(0, 200) : null,
    updatedAt: st.mtimeMs,
    sizeMb: +(st.size / 1e6).toFixed(1),
  };
  cache.set(file, { mtimeMs: st.mtimeMs, info });
  return info;
}

/**
 * @param {{ query?: string, limit?: number, excludeIds?: string[] }} opts
 */
function listSessions({ query = '', limit = 60, excludeIds = [] } = {}) {
  if (!fs.existsSync(ROOT)) return [];
  const files = [];
  for (const dir of fs.readdirSync(ROOT)) {
    const full = path.join(ROOT, dir);
    let entries;
    try {
      entries = fs.readdirSync(full);
    } catch {
      continue;
    }
    for (const f of entries) {
      if (!f.endsWith('.jsonl')) continue;
      const p = path.join(full, f);
      try {
        const st = fs.statSync(p);
        if (st.size > 2000) files.push({ p, mtimeMs: st.mtimeMs });
      } catch {
        /* gone */
      }
    }
  }
  files.sort((a, b) => b.mtimeMs - a.mtimeMs);
  const q = query.trim().toLocaleLowerCase('tr');
  const out = [];
  for (const { p } of files) {
    if (out.length >= limit) break;
    let info;
    try {
      info = inspect(p);
    } catch {
      continue;
    }
    if (!info.cwd || excludeIds.includes(info.id)) continue;
    if (q) {
      const hay = `${info.title} ${info.cwd} ${info.firstPrompt || ''} ${info.lastPrompt || ''}`.toLocaleLowerCase('tr');
      if (!q.split(/\s+/).every((w) => hay.includes(w))) continue;
    }
    out.push(info);
  }
  return out;
}

module.exports = { listSessions };
