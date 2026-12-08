// Stub window.stajyer for offscreen screenshots of prefs.html / tray.html (scripts/shot-app.js). No IPC, no real data.
const os = require('node:os');
const path = require('node:path');
const { Store } = require('../src/main/store');

const store = new Store(path.join(os.tmpdir(), `stajyer-shot-${process.pid}`));
const settings = { ...store.getSettings(), customAgents: [{ id: 'custom-gemini', name: 'Gemini', command: 'gemini --experimental-acp' }] };
const scenario = new URLSearchParams(location.search).get('scenario') || '';
const status = {
  claudeBinary: '/opt/homebrew/bin/claude',
  whisper: {
    available: true,
    backend: 'mlx',
    label: 'MLX · mlx-community/whisper-large-v3-turbo',
    model: '/models/whisper-large-v3-turbo',
    runtime: '/Users/someone/.stajyer/stt-env/bin/python',
    candidates: { mlxModels: [{ path: '/models/whisper-large-v3-turbo', label: 'large-v3-turbo' }, { path: '/models/whisper-small', label: 'small' }] },
  },
  screen: 'granted',
  microphone: 'granted',
  hideKey: scenario === 'ready' ? 'ready' : 'waiting-permission',
  accessibility: 'granted',
  watcher: 'running',
};
const agents = [
  { id: 'claude', name: 'Claude Code', kind: 'claude', available: true },
  { id: 'codex', name: 'Codex', kind: 'codex', available: true },
  { id: 'antigravity', name: 'Antigravity', kind: 'acp', available: false },
  { id: 'opencode', name: 'OpenCode', kind: 'acp', available: true },
  { id: 'gemini', name: 'Gemini CLI', kind: 'acp', available: false },
  { id: 'custom-gemini', name: 'Gemini', kind: 'acp', available: false },
];
// 'noagent': a fresh Mac with none of the agents installed and no chats yet.
if (scenario === 'noagent') for (const a of agents) a.available = false;
const models = [
  { id: 'haiku', name: 'Haiku', hint: 'En hızlı' },
  { id: 'sonnet', name: 'Sonnet', hint: 'Dengeli' },
  { id: 'opus', name: 'Opus', hint: 'En güçlü' },
  { id: 'default', name: 'Varsayılan', hint: 'Claude Code ayarı' },
];
const listeners = {};
const on = (ch) => (fn) => (listeners[ch] = fn);
const now = Date.now();

window.stajyer = {
  settings: {
    get: async () => ({ settings, status }),
    set: async (patch) => (Object.assign(settings, patch), { settings, status }),
    resetProfiles: async () => ({ settings, status }),
    pauseShortcuts: () => {},
    onChanged: on('changed'),
  },
  agents: { list: async () => ({ agents, current: 'claude', models }), switch: async () => ({ agents, current: 'claude', models }), onModels: on('models') },
  audio: { rescan: async () => status, onStatus: on('stt') },
  ui: new Proxy({}, { get: (_t, k) => (String(k).startsWith('on') ? on(k) : async () => {}) }),
  app: { info: async () => ({ version: '0.1.0', electron: process.versions.electron, macos: '26.0', arch: 'arm64', dataDir: '~/Library/Application Support/Stajyer', chats: scenario === 'noagent' ? 0 : 42 }) },
  tray: {
    state: async () => ({
      settings,
      agents,
      current: 'claude',
      models,
      modelName: 'Haiku',
      overlayVisible: scenario !== 'hidden',
      listening: scenario === 'listening',
      watcher: 'running',
      recent: scenario === 'noagent' ? [] : [
        { id: 'a', title: 'Pivot tabloda yüzde sütunu nasıl eklenir?', updatedAt: now - 4 * 60e3, count: 6 },
        { id: 'b', title: 'Haftalık ürün toplantısı', updatedAt: now - 3 * 3600e3, count: 2 },
        { id: 'c', title: '↪ stajyer: overlay pointer fix', updatedAt: now - 26 * 3600e3, count: 8, linked: 'x' },
      ],
      keys: { toggle: '⌥ Space', assist: '⌘ ↩', ptt: 'Sağ Option', hide: 'Control' },
    }),
    onState: on('tray'),
    action: async () => {},
    resize: () => {},
  },
};
window.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('opaque'));
