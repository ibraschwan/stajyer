// Agent Client Protocol (ACP) backend: JSON-RPC 2.0 over stdio. Works with any
// ACP agent: Antigravity (`antigravity acp`), OpenCode (`opencode acp`), Gemini CLI
// (`gemini --experimental-acp`), … Same event interface as ClaudeSession.

const { spawn } = require('node:child_process');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const { childEnv } = require('../claude');

class AcpConnection extends EventEmitter {
  constructor(bin, args, cwd) {
    super();
    this.proc = spawn(bin, args, { cwd, env: childEnv(), stdio: ['pipe', 'pipe', 'pipe'] });
    this.nextId = 0;
    this.pending = new Map();
    this.stderr = '';
    let buf = '';
    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', (d) => {
      buf += d;
      let nl;
      while ((nl = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          continue;
        }
        this.dispatch(msg);
      }
    });
    this.proc.stderr.setEncoding('utf8');
    this.proc.stderr.on('data', (d) => {
      this.stderr = (this.stderr + d).slice(-3000);
    });
    this.proc.stdin.on('error', () => {});
    this.proc.on('error', (err) => this.failAll(err));
    this.proc.on('exit', (code) => {
      this.failAll(new Error(this.stderr.trim().split('\n').slice(-2).join('\n') || `ACP ajanı kapandı (kod ${code})`));
      this.emit('exit', code);
    });
  }

  failAll(err) {
    for (const p of this.pending.values()) p.reject(err);
    this.pending.clear();
  }

  dispatch(msg) {
    if (msg.id !== undefined && !msg.method) {
      const p = this.pending.get(msg.id);
      if (!p) return;
      this.pending.delete(msg.id);
      if (msg.error) p.reject(Object.assign(new Error(msg.error.message || 'ACP hatası'), { data: msg.error }));
      else p.resolve(msg.result);
    } else if (msg.method && msg.id !== undefined) {
      this.emit('request', msg);
    } else if (msg.method) {
      this.emit('notification', msg);
    }
  }

  request(method, params, timeoutMs = 0) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.write({ jsonrpc: '2.0', id, method, params });
      if (timeoutMs) {
        setTimeout(() => {
          if (this.pending.has(id)) {
            this.pending.delete(id);
            reject(new Error(`${method} zaman aşımı`));
          }
        }, timeoutMs);
      }
    });
  }

  notify(method, params) {
    this.write({ jsonrpc: '2.0', method, params });
  }

  respond(id, result, error) {
    this.write(error ? { jsonrpc: '2.0', id, error } : { jsonrpc: '2.0', id, result });
  }

  write(obj) {
    try {
      this.proc.stdin.write(JSON.stringify(obj) + '\n');
    } catch {
      /* closed */
    }
  }

  async initialize() {
    return this.request(
      'initialize',
      {
        protocolVersion: 1,
        clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
        clientInfo: { name: 'stajyer', version: '0.1.0' },
      },
      30000,
    );
  }

  kill() {
    try {
      this.proc.stdin.end();
    } catch {
      /* ignore */
    }
    this.proc.kill('SIGTERM');
  }
}

// Models an ACP agent offers, from either the `models` field or a `model` config option.
function modelsFrom(result) {
  if (!result) return null;
  if (result.models && Array.isArray(result.models.availableModels)) {
    return {
      current: result.models.currentModelId || null,
      list: result.models.availableModels.map((m) => ({ id: m.modelId, name: m.name || m.modelId })),
      via: 'set_model',
    };
  }
  const opt = (result.configOptions || []).find((o) => o.id === 'model' || o.category === 'model');
  if (opt && Array.isArray(opt.options)) {
    return {
      current: opt.currentValue || null,
      list: opt.options.map((o) => ({ id: o.value, name: o.name || o.value })),
      via: 'config_option',
      configId: opt.id,
    };
  }
  return null;
}

class AcpSession extends EventEmitter {
  constructor(opts) {
    super();
    this.opts = opts; // { bin, args, cwd, model, systemPrompt, resumeId }
    this.sessionId = opts.resumeId || null;
    this.conn = null;
    this.ready = null;
    this.busy = false;
    this.loading = false;
    this.turnText = '';
    this.instructionsSent = false;
    this.models = null;
  }

  ensureProcess() {
    if (!this.ready) {
      this.ready = this.start().catch((err) => {
        this.ready = null;
        throw err;
      });
      this.ready.catch(() => {});
    }
    return true;
  }

  async start() {
    const o = this.opts;
    const cwd = o.cwd && fs.existsSync(o.cwd) ? o.cwd : os.homedir();
    this.emit('status', { kind: 'starting' });
    const conn = new AcpConnection(o.bin, o.args || ['acp'], cwd);
    this.conn = conn;
    conn.on('notification', (m) => this.onNotification(m));
    conn.on('request', (m) => this.onRequest(m));
    conn.on('exit', () => {
      if (this.conn === conn) {
        this.conn = null;
        this.ready = null;
        if (this.busy) {
          this.busy = false;
          this.emit('error', conn.stderr.trim().split('\n').slice(-2).join('\n') || 'ACP ajanı kapandı.');
        }
        this.emit('exit');
      }
    });
    const init = await conn.initialize();
    this.canLoad = !!(init && init.agentCapabilities && (init.agentCapabilities.loadSession || init.agentCapabilities.load_session));
    let result;
    if (this.sessionId && this.canLoad) {
      this.loading = true; // the agent replays history as notifications; don't show it
      try {
        result = await conn.request('session/load', { sessionId: this.sessionId, cwd, mcpServers: [] }, 120000);
        this.instructionsSent = !!o.ownSession;
      } finally {
        this.loading = false;
      }
    } else {
      result = await conn.request('session/new', { cwd, mcpServers: [] }, 60000);
      this.sessionId = result.sessionId;
      this.emit('session', this.sessionId);
    }
    this.models = modelsFrom(result);
    if (this.models) this.emit('models', this.models);
    if (o.model && o.model !== 'default' && this.models && this.models.current !== o.model) {
      try {
        if (this.models.via === 'set_model') await conn.request('session/set_model', { sessionId: this.sessionId, modelId: o.model }, 15000);
        else await conn.request('session/set_config_option', { sessionId: this.sessionId, configId: this.models.configId, value: o.model }, 15000);
      } catch {
        /* keep the agent's default model */
      }
    }
  }

  onNotification(m) {
    if (m.method !== 'session/update' || this.loading) return;
    const u = (m.params && m.params.update) || {};
    switch (u.sessionUpdate) {
      case 'agent_message_chunk':
        if (u.content && u.content.type === 'text' && u.content.text) {
          this.turnText += u.content.text;
          this.emit('status', { kind: 'writing' });
          this.emit('delta', u.content.text);
        }
        break;
      case 'agent_thought_chunk':
        this.emit('status', { kind: 'thinking' });
        break;
      case 'tool_call':
        this.emit('status', { kind: 'tool', label: u.title || u.kind || 'Araç' });
        break;
      default:
        break;
    }
  }

  onRequest(m) {
    if (m.method === 'session/request_permission') {
      // Read-only assistant: decline anything that asks for permission.
      const opts = (m.params && m.params.options) || [];
      const reject = opts.find((o) => o.kind === 'reject_once') || opts.find((o) => o.kind === 'reject_always');
      this.conn.respond(m.id, { outcome: reject ? { outcome: 'selected', optionId: reject.optionId } : { outcome: 'cancelled' } });
    } else {
      this.conn.respond(m.id, null, { code: -32601, message: 'Method not supported by Stajyer' });
    }
  }

  send(content) {
    if (this.busy) return false;
    this.ensureProcess();
    this.busy = true;
    this.turnText = '';
    this.interrupted = false;
    this.run(content);
    return true;
  }

  async run(content) {
    const o = this.opts;
    try {
      await this.ready;
      const prompt = [];
      let first = true;
      for (const c of content) {
        if (c.type === 'text') {
          let text = c.text;
          if (first && !this.instructionsSent && o.systemPrompt && o.systemPrompt.trim()) {
            text = `<instructions>\n${o.systemPrompt.trim()}\n</instructions>\n\n${text}`;
          }
          first = false;
          prompt.push({ type: 'text', text });
        } else if (c.type === 'image' && c.source) {
          prompt.push({ type: 'image', mimeType: c.source.media_type, data: c.source.data });
        }
      }
      this.emit('status', { kind: 'requesting' });
      const res = await this.conn.request('session/prompt', { sessionId: this.sessionId, prompt });
      this.instructionsSent = true;
      this.busy = false;
      this.emit('done', {
        text: this.turnText,
        interrupted: this.interrupted || (res && res.stopReason === 'cancelled'),
        isError: res && res.stopReason === 'refusal' && !this.turnText,
        errorText: res && res.stopReason === 'refusal' ? 'Ajan cevap vermeyi reddetti.' : null,
        sessionId: this.sessionId,
      });
    } catch (err) {
      this.busy = false;
      if (this.turnText) this.emit('done', { text: this.turnText, interrupted: this.interrupted, sessionId: this.sessionId });
      else this.emit('error', err.message || String(err));
    }
  }

  interrupt() {
    if (!this.conn || !this.busy) return;
    this.interrupted = true;
    this.conn.notify('session/cancel', { sessionId: this.sessionId });
  }

  kill() {
    if (this.conn) this.conn.kill();
    this.conn = null;
    this.ready = null;
    this.busy = false;
  }
}

/** Sessions an ACP agent knows about (needs the `session/list` capability). */
async function listAcpSessions(bin, args, cwd) {
  const conn = new AcpConnection(bin, args || ['acp'], cwd || os.homedir());
  try {
    const init = await conn.initialize();
    const caps = (init && init.agentCapabilities) || {};
    const sc = caps.sessionCapabilities || caps.session_capabilities || {};
    if (!sc.list) return { supported: false, sessions: [] };
    const res = await conn.request('session/list', {}, 20000);
    const sessions = ((res && res.sessions) || []).map((s) => ({
      id: s.sessionId,
      cwd: s.cwd || cwd || os.homedir(),
      title: s.title || '(başlıksız)',
      updatedAt: s.updatedAt ? Date.parse(s.updatedAt) || Date.now() : Date.now(),
    }));
    return { supported: true, sessions };
  } finally {
    conn.kill();
  }
}

module.exports = { AcpSession, listAcpSessions };
