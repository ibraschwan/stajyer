// Codex CLI backend: one `codex exec --json` run per turn. The first turn starts a
// thread (or forks an existing one); later turns `resume` it by thread id.
// Same event interface as ClaudeSession: session, status, delta, done, error, exit.

const { spawn } = require('node:child_process');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { childEnv } = require('../claude');

// Warnings Codex prints as items/errors that don't affect the answer.
const IGNORABLE = /service tier|Model metadata for|Defaulting to fallback metadata/i;

class CodexSession extends EventEmitter {
  constructor(opts) {
    super();
    this.opts = opts; // { bin, cwd, model, effort, systemPrompt, resumeId, forkFrom }
    this.sessionId = opts.resumeId || null;
    this.forkFrom = opts.forkFrom || null;
    this.proc = null;
    this.busy = false;
    this.turnText = '';
    this.instructionsSent = !!opts.resumeId && !opts.forkFrom; // resumed own thread already has them
    this.tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stajyer-codex-'));
  }

  ensureProcess() {
    return true; // nothing to prewarm: one process per turn
  }

  send(content) {
    if (this.busy) return false;
    const o = this.opts;
    let text = content
      .filter((c) => c.type === 'text')
      .map((c) => c.text)
      .join('\n\n');
    if (!this.instructionsSent && o.systemPrompt && o.systemPrompt.trim()) {
      text = `<instructions>\n${o.systemPrompt.trim()}\n</instructions>\n\n${text}`;
    }
    const images = content
      .filter((c) => c.type === 'image' && c.source && c.source.data)
      .map((c, i) => {
        const ext = (c.source.media_type || 'image/jpeg').split('/')[1] || 'jpg';
        const f = path.join(this.tmpDir, `img-${Date.now()}-${i}.${ext}`);
        fs.writeFileSync(f, Buffer.from(c.source.data, 'base64'));
        return f;
      });

    const common = ['--json', '--skip-git-repo-check', '-c', 'service_tier="default"', '-c', 'sandbox_mode="read-only"'];
    if (o.model && o.model !== 'default') common.push('-m', o.model);
    if (o.effort && o.effort !== 'default') common.push('-c', `model_reasoning_effort="${o.effort}"`);
    for (const f of images) common.push('-i', f);

    let args;
    if (this.sessionId && this.forkFrom && this.sessionId === this.forkFrom) args = ['exec', 'fork', ...common, this.sessionId, '-'];
    else if (this.sessionId) args = ['exec', 'resume', ...common, this.sessionId, '-'];
    else args = ['exec', ...common, '-'];

    const cwd = o.cwd && fs.existsSync(o.cwd) ? o.cwd : os.homedir();
    this.busy = true;
    this.turnText = '';
    this.interrupted = false;
    let stderr = '';
    let finished = false;
    const proc = spawn(o.bin, args, { cwd, env: childEnv(), stdio: ['pipe', 'pipe', 'pipe'] });
    this.proc = proc;
    this.emit('status', { kind: 'requesting' });

    const finish = (payload) => {
      if (finished) return;
      finished = true;
      this.busy = false;
      this.proc = null;
      this.instructionsSent = true;
      this.emit('done', { text: this.turnText, sessionId: this.sessionId, ...payload });
    };

    let buf = '';
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', (d) => {
      buf += d;
      let nl;
      while ((nl = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith('{')) continue;
        let ev;
        try {
          ev = JSON.parse(line);
        } catch {
          continue;
        }
        this.handle(ev, finish);
      }
    });
    proc.stderr.setEncoding('utf8');
    proc.stderr.on('data', (d) => {
      stderr = (stderr + d).slice(-3000);
    });
    proc.on('error', (err) => {
      finished = true;
      this.busy = false;
      this.proc = null;
      this.emit('error', `Codex başlatılamadı: ${err.message}`);
    });
    proc.on('exit', (code) => {
      if (finished) return;
      if (this.interrupted) return finish({ interrupted: true });
      const msg = stderr.trim().split('\n').filter((l) => !IGNORABLE.test(l)).slice(-3).join('\n');
      if (this.turnText) return finish({});
      finished = true;
      this.busy = false;
      this.proc = null;
      this.emit('error', msg || `Codex beklenmedik şekilde kapandı (kod ${code}).`);
    });
    proc.stdin.on('error', () => {});
    proc.stdin.end(text);
    return true;
  }

  handle(ev, finish) {
    switch (ev.type) {
      case 'thread.started':
        if (ev.thread_id && ev.thread_id !== this.sessionId) {
          this.sessionId = ev.thread_id;
          this.forkFrom = null;
          this.emit('session', this.sessionId);
        }
        break;
      case 'item.started': {
        const t = ev.item && ev.item.type;
        if (t === 'reasoning') this.emit('status', { kind: 'thinking' });
        else if (t === 'command_execution') this.emit('status', { kind: 'tool', label: 'Komut' });
        else if (t === 'web_search') this.emit('status', { kind: 'tool', label: 'WebSearch' });
        else if (t === 'mcp_tool_call') this.emit('status', { kind: 'tool', label: ev.item.tool || 'Araç' });
        break;
      }
      case 'item.completed': {
        const item = ev.item || {};
        if (item.type === 'agent_message' && item.text) {
          const sep = this.turnText ? '\n\n' : '';
          this.turnText += sep + item.text;
          this.emit('status', { kind: 'writing' });
          this.emit('delta', sep + item.text);
        }
        break;
      }
      case 'turn.completed':
        finish({});
        break;
      case 'turn.failed':
        finish({ isError: !this.turnText, errorText: (ev.error && ev.error.message) || 'Codex hatası' });
        break;
      case 'error':
        if (ev.message && !IGNORABLE.test(ev.message)) this.lastError = ev.message;
        break;
      default:
        break;
    }
  }

  interrupt() {
    if (!this.proc || !this.busy) return;
    this.interrupted = true;
    const p = this.proc;
    p.kill('SIGINT');
    setTimeout(() => p.exitCode === null && p.kill('SIGTERM'), 1500);
  }

  kill() {
    this.interrupted = true; // a deliberate stop is not an error
    if (this.proc) this.proc.kill('SIGTERM');
    this.proc = null;
    this.busy = false;
    try {
      fs.rmSync(this.tmpDir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  }
}

module.exports = { CodexSession };
