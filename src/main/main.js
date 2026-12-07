const {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  screen,
  Tray,
  Menu,
  nativeImage,
  shell,
  systemPreferences,
  session,
  desktopCapturer,
  safeStorage,
} = require('electron');
const path = require('node:path');
const { Store } = require('./store');
const { resolveBinary } = require('./claude');
const agents = require('./agents/registry');
const { captureScreen, screenPermission } = require('./capture');
const { Transcriber } = require('./transcriber');
const { TapKey } = require('./hotkey');
const { PointerOverlay, parsePoints } = require('./pointer');
const { Speaker, installLocal, localAvailable } = require('./voice');

// System-audio loopback for getDisplayMedia on macOS (ScreenCaptureKit).
app.commandLine.appendSwitch('enable-features', 'MacLoopbackAudioForScreenShare,MacSckSystemAudioLoopbackOverride');

const PANEL_WIDTH = 640;
const SHADOW_PAD = 24; // transparent margin so the panel's CSS shadow isn't clipped
const WIN_WIDTH = PANEL_WIDTH + SHADOW_PAD * 2;
const DEV = process.argv.includes('--dev');

// Sent when the user triggers help without typing. The active mode's instructions take precedence.
const DEFAULT_ASSIST_PROMPT =
  '[Otomatik yardım isteği: metin yazmadan yardım istedim.] Etkin modun talimatlarında bu durum için ' +
  'bir kural varsa ona uy. Yoksa: ekrana ve konuşmaya bak; bana bir soru sorulduysa ne diyeceğimi söyle ' +
  '(cümleleri konuşmanın dilinde yaz), sorulmadıysa şu an en faydalı olacak şeyi söyle.';

let win = null;
let tray = null;
let store = null;
let transcriber = null;
let claude = null;
let chat = null;
let pendingShot = null;
let needsRestart = false;
let tapKey = null;
let pointer = null;
let speaker = null;
let onbWin = null;
let lastTurn = { shot: null, voice: false }; // geometry of the screenshot sent with the last question
const ptt = { timer: null, active: false };

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

// ---------------------------------------------------------------- lifecycle log
// Records why the app went away (signal, quit, crash) in userData/stajyer-main.log.
const fsLog = require('node:fs');
function mainLog(msg) {
  try {
    fsLog.appendFileSync(path.join(app.getPath('userData'), 'stajyer-main.log'), `${new Date().toISOString()} [${process.pid}] ${msg}\n`);
  } catch {
    /* ignore */
  }
}
mainLog(`start ppid=${process.ppid} argv=${process.argv.slice(1).join(' ')}`);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP', 'SIGQUIT', 'SIGUSR1', 'SIGUSR2']) {
  process.on(sig, () => {
    mainLog(`signal ${sig} ppid=${process.ppid}`);
    // SIGHUP comes from a closing terminal/session: ignore it. Others quit normally.
    if (sig !== 'SIGHUP' && sig !== 'SIGUSR1' && sig !== 'SIGUSR2') app.quit();
  });
}
process.on('exit', (code) => mainLog(`exit code=${code}`));
process.on('uncaughtException', (err) => mainLog(`uncaughtException ${err && err.stack}`));
app.on('before-quit', () => mainLog('before-quit'));
app.on('render-process-gone', (_e, _wc, d) => mainLog(`render-process-gone ${JSON.stringify(d)}`));
app.on('child-process-gone', (_e, d) => mainLog(`child-process-gone ${JSON.stringify(d)}`));

function send(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

// ---------------------------------------------------------------- window

function defaultBounds() {
  const wa = screen.getPrimaryDisplay().workArea;
  return { x: Math.round(wa.x + (wa.width - WIN_WIDTH) / 2), y: wa.y + 4, width: WIN_WIDTH, height: 140 };
}

function createWindow() {
  const saved = store.getSettings().bounds;
  const onScreen =
    saved && screen.getAllDisplays().some((d) => {
      const a = d.workArea;
      return saved.x >= a.x - 50 && saved.x < a.x + a.width && saved.y >= a.y - 50 && saved.y < a.y + a.height;
    });
  const b = onScreen ? { ...saved, width: WIN_WIDTH, height: 140 } : defaultBounds();

  win = new BrowserWindow({
    ...b,
    type: process.platform === 'darwin' ? 'panel' : undefined,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  win.once('ready-to-show', () => {
    win.showInactive();
    if (DEV) win.webContents.openDevTools({ mode: 'detach' });
  });
  win.on('moved', () => {
    const { x, y } = win.getBounds();
    store.setSettings({ bounds: { x, y } });
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

function showOverlay(focus = true) {
  if (!win) return;
  if (focus) {
    win.show();
    win.focus();
  } else {
    win.showInactive();
  }
  send('ui:shown', { focus });
}

function toggleOverlay() {
  if (!win) return;
  if (win.isVisible()) win.hide();
  else showOverlay(true);
}

// ---------------------------------------------------------------- tray

function trayImage() {
  // 18pt ring + dot, drawn as a @2x template bitmap (BGRA).
  const size = 36;
  const buf = Buffer.alloc(size * size * 4);
  const c = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      const ring = 1 - Math.min(1, Math.abs(d - 12) / 1.9);
      const dot = 1 - Math.min(1, Math.max(0, Math.hypot(x - (c + 8.5), y - (c - 8.5)) - 3));
      const a = Math.max(0, Math.min(1, Math.max(ring, dot)));
      buf.writeUInt32LE((Math.round(a * 255) << 24) >>> 0, (y * size + x) * 4);
    }
  }
  const img = nativeImage.createFromBitmap(buf, { width: size, height: size, scaleFactor: 2 });
  img.setTemplateImage(true);
  return img;
}

function createTray() {
  tray = new Tray(trayImage());
  tray.setToolTip('Stajyer');
  const s = store.getSettings();
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Göster / Gizle', accelerator: s.toggleShortcut, click: toggleOverlay },
      { label: 'Ekrana bak ve yardım et', accelerator: s.assistShortcut, click: triggerAssist },
      { label: 'Yeni sohbet', click: () => { newChat(); showOverlay(true); } },
      { label: 'Ayarlar…', click: () => { showOverlay(true); send('ui:open', 'settings'); } },
      { label: 'Tanıtımı göster', click: () => { store.setSettings({ onboardingStep: 0 }); openOnboarding(); } },
      { type: 'separator' },
      { label: "Stajyer'den çık", role: 'quit' },
    ]),
  );
  tray.on('click', toggleOverlay);
}

// ---------------------------------------------------------------- shortcuts

function registerShortcuts() {
  globalShortcut.unregisterAll();
  const s = store.getSettings();
  const failed = [];
  for (const [accel, fn] of [
    [s.assistShortcut, triggerAssist],
    [s.toggleShortcut, toggleOverlay],
  ]) {
    if (!accel) continue;
    try {
      if (!globalShortcut.register(accel, fn)) failed.push(accel);
    } catch {
      failed.push(accel);
    }
  }
  if (failed.length) send('ui:notice', { kind: 'warn', text: `Kısayol kaydedilemedi: ${failed.join(', ')}` });
}

const HIDE_KEY_LABELS = {
  control: 'Control', 'control-left': 'Sol Control', 'control-right': 'Sağ Control',
  option: 'Option', 'option-left': 'Sol Option', 'option-right': 'Sağ Option',
  command: 'Command', 'command-left': 'Sol Command', 'command-right': 'Sağ Command',
  shift: 'Shift', 'shift-left': 'Sol Shift', 'shift-right': 'Sağ Shift', fn: 'Fn',
};
const hideKeyLabel = (k) => HIDE_KEY_LABELS[k] || k;

// Modifier tap: hide, or bring back without stealing focus from the meeting app.
function tapToggle() {
  if (!win) return;
  tapKey.log(`toggle visible=${win.isVisible()}`);
  if (win.isVisible()) win.hide();
  else showOverlay(false);
}

// Clicky-style follow-through: fly the pointer to what the answer points at, and speak it if asked by voice.
function afterAnswer(r) {
  if (!r || r.isError || !r.text) return;
  const s = store.getSettings();
  const points = parsePoints(r.text);
  if (s.pointing && points.length && lastTurn.shot) pointer.show(points, lastTurn.shot);
  if (lastTurn.speak) {
    // Agents that don't stream (Codex) deliver the whole text at the end.
    if (!speaker.stream || speaker.stream.first) speaker.pushText(r.text);
    speaker.endStream();
  }
}

// ---------------------------------------------------------------- push-to-talk

function keyMatches(setting, key, side) {
  if (!setting || setting === 'off' || setting === 'none') return false;
  const [k, sd] = setting.split('-');
  return k === key && (!sd || sd === side);
}

function pttTarget() {
  return onbWin && !onbWin.isDestroyed() && onbWin.isVisible() ? onbWin.webContents : win && win.webContents;
}

function onModifierKey({ ev, key, side }) {
  const s = store.getSettings();
  if (!keyMatches(s.pttKey, key, side)) return;
  const target = pttTarget();
  if (!target) return;
  if (ev === 'down') {
    clearTimeout(ptt.timer);
    // Held, not tapped: start listening after a short beat.
    ptt.timer = setTimeout(() => {
      ptt.active = true;
      if (speaker) speaker.stop();
      if (target === (win && win.webContents) && !win.isVisible()) showOverlay(false);
      target.send('ptt', 'start');
    }, 220);
  } else if (ev === 'dirty') {
    clearTimeout(ptt.timer);
    if (ptt.active) target.send('ptt', 'cancel');
    ptt.active = false;
  } else if (ev === 'up') {
    clearTimeout(ptt.timer);
    if (ptt.active) target.send('ptt', 'stop');
    ptt.active = false;
  }
}

// The key helper must run if either single-key feature is on.
function applyKeys() {
  const s = store.getSettings();
  const key = s.hideKey !== 'off' ? s.hideKey : s.pttKey !== 'off' ? 'none' : 'off';
  tapKey.stop();
  tapKey.setKey(key, s.hideTapMode);
}

// ---------------------------------------------------------------- onboarding

// ---------------------------------------------------------------- TTS keys (encrypted with the keychain)

function getTtsKey(provider) {
  const enc = (store.getSettings().ttsKeys || {})[provider];
  if (!enc) return null;
  try {
    return safeStorage.decryptString(Buffer.from(enc, 'base64'));
  } catch {
    return null;
  }
}

function setTtsKey(provider, key) {
  const keys = { ...(store.getSettings().ttsKeys || {}) };
  if (key && key.trim()) keys[provider] = safeStorage.encryptString(key.trim()).toString('base64');
  else delete keys[provider];
  store.setSettings({ ttsKeys: keys });
}

function hasTtsKeys() {
  const k = store.getSettings().ttsKeys || {};
  return { elevenlabs: !!k.elevenlabs, openai: !!k.openai };
}

function openOnboarding() {
  if (onbWin && !onbWin.isDestroyed()) {
    onbWin.show();
    onbWin.focus();
    return;
  }
  const wa = screen.getPrimaryDisplay().workArea;
  const W = 760;
  const H = 560;
  onbWin = new BrowserWindow({
    x: Math.round(wa.x + (wa.width - W) / 2),
    y: Math.round(wa.y + (wa.height - H) / 2),
    width: W,
    height: H,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    fullscreenable: false,
    show: false,
    webPreferences: { preload: path.join(__dirname, '..', 'onboarding-preload.js'), contextIsolation: true, sandbox: true },
  });
  onbWin.loadFile(path.join(__dirname, '..', 'renderer', 'onboarding.html'));
  onbWin.once('ready-to-show', () => {
    onbWin.show();
    onbWin.focus();
  });
  onbWin.on('closed', () => (onbWin = null));
}

function onboardingStatus() {
  const s = store.getSettings();
  const list = agents.listAgents(s);
  return {
    step: s.onboardingStep || 0,
    agents: list.map((a) => ({ id: a.id, name: a.name, available: a.available, kind: a.kind })),
    agentId: s.agent,
    perms: {
      screen: screenPermission(),
      mic: process.platform === 'darwin' ? systemPreferences.getMediaAccessStatus('microphone') : 'granted',
      input: tapKey ? tapKey.state : 'off',
    },
    stt: transcriber.status(),
    hideKey: hideKeyLabel(s.hideKey),
    pttKey: hideKeyLabel(s.pttKey),
  };
}

function triggerAssist() {
  if (!win) return;
  if (onbWin && !onbWin.isDestroyed()) onbWin.webContents.send('onb:key', 'assist');
  if (!win.isVisible()) showOverlay(false);
  send('assist:trigger');
}

// ---------------------------------------------------------------- claude

function currentAgentId() {
  return (chat && chat.agent) || store.getSettings().agent || 'claude';
}

function sessionOptions(agent) {
  const s = store.getSettings();
  const profile = store.activeProfile();
  const linked = chat && chat.linked;
  const isClaude = agent.kind === 'claude';
  return {
    persist: true,
    ownSession: !!(chat && chat.sessionId),
    claudePath: s.claudePath,
    // A linked chat runs in that session's project folder: resume looks sessions up by folder,
    // and the read-only tools can then look things up in the project's code.
    cwd: linked ? linked.cwd : s.cwd,
    model: isClaude ? s.model : (s.agentModels || {})[agent.id] || agents.defaultModel(agent, s),
    effort: agent.kind === 'acp' ? null : s.effort,
    systemPrompt: linked ? `${profile.prompt}\n\n${LINKED_NOTE}` : profile.prompt,
    promptMode: s.promptMode,
    loadUserSettings: s.loadUserSettings,
    allowTools: s.allowTools || !!linked,
    resumeId: chat ? chat.sessionId || (linked ? linked.id : null) : null,
    // Claude Code and Codex can copy a session (fork); ACP agents continue it in place.
    forkFrom: linked && !chat.sessionId && agent.kind !== 'acp' ? linked.id : null,
  };
}

function resetClaude() {
  needsRestart = false;
  if (!claude) return;
  claude.removeAllListeners();
  claude.on('error', () => {}); // a killed backend may still report its exit; nobody needs it now
  claude.kill();
  claude = null;
}

function ensureClaude() {
  if (claude && needsRestart && !claude.busy) resetClaude();
  if (claude) return claude;
  const s = store.getSettings();
  const agent = agents.getAgent(s, currentAgentId());
  if (!agent || !agent.available) {
    const name = agent ? agent.name : currentAgentId();
    throw new Error(`${name} bu bilgisayarda bulunamadı. Ajanı değiştirin ya da kurun.`);
  }
  const c = agents.createSession(agent, sessionOptions(agent));
  c.agentId = agent.id;
  claude = c;
  c.on('models', (models) => {
    const list = agents.rememberModels(agent.id, models);
    const cur = store.getSettings();
    store.setSettings({ agentModelLists: { ...(cur.agentModelLists || {}), [agent.id]: list } });
    send('agents:models', { agent: agent.id, models: list, current: models.current });
  });
  c.on('session', (id) => {
    if (chat) {
      chat.sessionId = id;
      store.touch(chat);
    }
  });
  c.on('status', (st) => send('chat:event', { type: 'status', ...st }));
  c.on('delta', (text) => {
    send('chat:event', { type: 'delta', text });
    if (lastTurn.speak) speaker.pushText(text);
  });
  c.on('done', (r) => {
    if (chat) {
      const last = chat.messages[chat.messages.length - 1];
      if (last && last.role === 'assistant') {
        last.text = r.text;
        last.interrupted = !!r.interrupted;
        if (r.isError) last.error = r.errorText;
      }
      store.touch(chat);
    }
    send('chat:event', { type: 'done', ...r });
    afterAnswer(r);
    // Network drops / expired logins leave the long-lived CLI stuck; start a fresh one (same session) next turn.
    if (r.isError && /authenticat|OAuth|API Error|ENOTFOUND|ECONN|network|reach the API/i.test(String(r.errorText || ''))) needsRestart = true;
    if (needsRestart) resetClaude();
  });
  c.on('error', (message) => {
    if (chat) {
      const last = chat.messages[chat.messages.length - 1];
      if (last && last.role === 'assistant' && !last.text) last.error = message;
      store.touch(chat);
    }
    send('chat:event', { type: 'error', message });
  });
  c.on('exit', () => {
    if (claude === c) claude = null;
  });
  return c;
}

function prewarm() {
  // Start the CLI ahead of the first question so the answer starts sooner.
  setTimeout(() => {
    try {
      ensureClaude().ensureProcess();
    } catch {
      /* surfaced on send */
    }
  }, 50);
}

function newChat() {
  resetClaude();
  if (chat) store.touch(chat);
  chat = null;
  pendingShot = null;
  send('chat:reset');
  prewarm();
}

const LINKED_NOTE =
  'This conversation continues from an earlier Claude Code working session on the user\'s project; everything above ' +
  'this point is that session. Use what was learned there. When asked about specifics (parameters, numbers, file ' +
  'contents, results), look them up in the project with Read/Grep/Glob instead of guessing, and answer briefly. ' +
  'You cannot edit files or run commands here.';

function ensureChat() {
  if (!chat) chat = store.createChat(store.activeProfile().id, null, store.getSettings().agent || 'claude');
  return chat;
}

const SPEAKER = { mic: 'Ben', system: 'Karşı taraf' };

function formatTranscript(segs) {
  const lines = segs.map((s) => `[${new Date(s.at).toLocaleTimeString('tr-TR', { hour12: false })}] ${SPEAKER[s.source] || s.source}: ${s.text}`);
  return `<live_transcript note="Son mesajdan bu yana konuşulanlar">\n${lines.join('\n')}\n</live_transcript>`;
}

async function handleSend({ text = '', withScreen = false, voice = false }) {
  if (speaker) speaker.stop();
  let c;
  try {
    c = ensureClaude();
  } catch (err) {
    return { ok: false, error: err.message };
  }
  if (c.busy) return { ok: false, error: 'Önceki yanıt hâlâ sürüyor.' };
  const current = ensureChat();
  const s = store.getSettings();

  let shot = pendingShot;
  pendingShot = null;
  if (!shot && withScreen) {
    try {
      shot = await captureScreen(win);
    } catch (err) {
      send('ui:notice', { kind: 'warn', text: err.message, action: err.code === 'SCREEN_PERMISSION' ? 'screen-permission' : null });
    }
  }

  const content = [];
  const fresh = current.transcript.slice(current.transcriptSent || 0);
  if (s.includeTranscript && fresh.length) {
    content.push({ type: 'text', text: formatTranscript(fresh) });
    current.transcriptSent = current.transcript.length;
  }
  if (shot) content.push({ type: 'image', source: { type: 'base64', media_type: shot.mediaType, data: shot.base64 } });
  const typed = text.trim();
  const prompt = typed || DEFAULT_ASSIST_PROMPT;
  const pointNote = s.pointing
    ? ` Ekranda bir yeri göstermen gerekirse cevabına [POINT:x,y:kısa etiket] ekle; x,y bu görüntüdeki piksel koordinatları (görüntü ${shot ? shot.width : 0}×${shot ? shot.height : 0}). En fazla 3 nokta, yalnızca gerçekten yardımcı olacaksa.`
    : '';
  const screenNote = shot
    ? `(Ekranımın görüntüsü ekte.${pointNote})\n\n`
    : withScreen
      ? '(Ekran görüntüsü alınamadı: uygulamanın ekran kaydı izni yok. Ekranı göremediğini kısaca söyle.)\n\n'
      : '';
  content.push({ type: 'text', text: screenNote + prompt });

  if (!c.send(content)) return { ok: false, error: 'Claude Code başlatılamadı.' };
  lastTurn = { shot: shot ? { displayId: shot.displayId, width: shot.width, height: shot.height } : null, voice };
  // Start speaking with the first finished sentence instead of after the whole answer.
  lastTurn.speak = s.speakReplies === 'always' || (s.speakReplies === 'voice' && voice);
  if (lastTurn.speak) speaker.startStream(s.language);

  const userMsg = { role: 'user', text: typed, auto: !typed, screen: !!shot, at: Date.now() };
  current.messages.push(userMsg, { role: 'assistant', text: '', at: Date.now() });
  if (current.title === 'Yeni sohbet') current.title = (typed || 'Ekran yardımı').replace(/\s+/g, ' ').slice(0, 70);
  store.touch(current);
  return { ok: true, message: userMsg };
}

// ---------------------------------------------------------------- IPC

const CLAUDE_KEYS = ['agent', 'agentModels', 'customAgents', 'activeProfileId', 'profiles', 'promptMode', 'model', 'effort', 'cwd', 'claudePath', 'loadUserSettings', 'allowTools'];

function statusInfo() {
  const s = store.getSettings();
  return {
    claudeBinary: resolveBinary('claude', s.claudePath),
    whisper: transcriber.status(),
    screen: screenPermission(),
    microphone: process.platform === 'darwin' ? systemPreferences.getMediaAccessStatus('microphone') : 'granted',
    hideKey: tapKey ? tapKey.state : 'off',
    ttsKeys: hasTtsKeys(),
    localVoice: localAvailable(),
  };
}

function registerIpc() {
  ipcMain.handle('settings:get', () => ({ settings: store.getSettings(), status: statusInfo() }));
  ipcMain.handle('settings:set', (_e, patch) => {
    const before = store.getSettings();
    const claudeChanged = CLAUDE_KEYS.some((k) => k in patch && JSON.stringify(patch[k]) !== JSON.stringify(before[k]));
    const next = store.setSettings(patch);
    if (['sttBackend', 'sttPython', 'sttModel', 'whisperPath'].some((k) => k in patch && patch[k] !== before[k])) {
      transcriber.refresh();
    }
    if (['hideKey', 'hideTapMode', 'pttKey'].some((k) => k in patch && patch[k] !== before[k])) {
      applyKeys();
    }
    if ('assistShortcut' in patch || 'toggleShortcut' in patch) {
      registerShortcuts();
      createTrayMenuLater();
    }
    if (claudeChanged) {
      needsRestart = true;
      if (claude && !claude.busy) {
        resetClaude();
        prewarm();
      }
    }
    return { settings: next, status: statusInfo() };
  });
  ipcMain.handle('settings:reset-profiles', () => {
    const next = store.setSettings({ profiles: store.defaults().profiles, activeProfileId: store.defaults().activeProfileId });
    needsRestart = true;
    return { settings: next, status: statusInfo() };
  });

  ipcMain.handle('chat:send', (_e, args) => handleSend(args || {}));
  ipcMain.handle('chat:stop', () => claude && claude.interrupt());
  ipcMain.handle('chat:new', () => newChat());
  ipcMain.handle('chat:current', () => chat);
  ipcMain.handle('chat:open', (_e, id) => {
    const c = store.getChat(id);
    if (!c) return null;
    resetClaude();
    chat = c;
    if (c.agent && c.agent !== store.getSettings().agent) store.setSettings({ agent: c.agent });
    pendingShot = null;
    prewarm();
    return c;
  });

  ipcMain.handle('history:list', () => store.listHistory());
  ipcMain.handle('agents:list', async () => {
    const s = store.getSettings();
    const list = agents.listAgents(s);
    const current = agents.getAgent(s, s.agent) || list[0];
    return { agents: list, current: current.id, models: await agents.listModels(current, s) };
  });
  ipcMain.handle('agents:models', (_e, id) => agents.listModels(agents.getAgent(store.getSettings(), id), store.getSettings()));
  ipcMain.handle('sessions:list', async (_e, query, agentId) => {
    const s = store.getSettings();
    const agent = agents.getAgent(s, agentId || s.agent);
    const own = store.history.map((c) => c.sessionId).filter(Boolean);
    try {
      return await agents.listAgentSessions(agent, query || '', own);
    } catch (err) {
      return { supported: false, sessions: [], error: err.message };
    }
  });
  ipcMain.handle('chat:link', (_e, info) => {
    if (!info || !info.id || !info.cwd) return null;
    resetClaude();
    if (chat) store.touch(chat);
    const agentId = info.agent || store.getSettings().agent || 'claude';
    if (agentId !== store.getSettings().agent) store.setSettings({ agent: agentId });
    chat = store.createChat(store.activeProfile().id, { id: info.id, cwd: info.cwd, title: info.title, agent: agentId }, agentId);
    chat.title = `↪ ${info.title}`.slice(0, 70);
    pendingShot = null;
    prewarm();
    return chat;
  });
  ipcMain.handle('history:delete', (_e, id) => {
    if (chat && chat.id === id) newChat();
    store.deleteChat(id);
    return store.listHistory();
  });

  ipcMain.handle('screen:capture', async () => {
    try {
      pendingShot = await captureScreen(win);
      return { ok: true, preview: pendingShot.preview };
    } catch (err) {
      return { ok: false, error: err.message, code: err.code };
    }
  });
  ipcMain.handle('screen:clear', () => {
    pendingShot = null;
  });

  ipcMain.handle('audio:prepare', async () => {
    if (process.platform === 'darwin') {
      const ok = await systemPreferences.askForMediaAccess('microphone');
      if (!ok) return { ok: false, error: 'Mikrofon izni verilmedi.' };
    }
    try {
      const st = await transcriber.warmup();
      ensureChat();
      return { ok: true, stt: st };
    } catch (err) {
      return { ok: false, error: err.message, code: 'NO_WHISPER' };
    }
  });
  ipcMain.handle('voice:transcribe', async (_e, buffer) => {
    try {
      await transcriber.warmup();
      return { ok: true, text: await transcriber.transcribe(new Float32Array(buffer), 'mic') };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });
  ipcMain.handle('tts:set-key', (_e, provider, key) => {
    setTtsKey(provider, key);
    return { settings: store.getSettings(), status: statusInfo() };
  });
  ipcMain.handle('tts:options', async (_e, provider) => {
    try {
      const opts = await speaker.options(provider);
      const s = store.getSettings();
      // Sensible defaults the first time a provider is used.
      if (provider === 'elevenlabs' && opts.voices.length && !s.elevenVoice) store.setSettings({ elevenVoice: opts.voices[0].id });
      if (provider === 'elevenlabs' && opts.models.length && !s.elevenModel) {
        const pick = opts.models.find((m) => /v3/.test(m.id)) || opts.models.find((m) => /multilingual_v2/.test(m.id)) || opts.models[0];
        store.setSettings({ elevenModel: pick.id });
      }
      return { ok: true, ...opts, settings: store.getSettings() };
    } catch (err) {
      return { ok: false, error: err.message, voices: [], models: [] };
    }
  });
  ipcMain.handle('tts:install-local', async () => {
    const st = transcriber.status();
    const r = await installLocal((line) => send('ui:notice', { kind: 'info', text: `Yerel ses: ${line}` }), st.runtime);
    send('ui:notice', r.ok ? { kind: 'info', text: 'Yerel ses kuruldu. “Dinle” ile deneyebilirsin.' } : { kind: 'warn', text: `Yerel ses kurulamadı: ${r.error}` });
    return { ...r, status: statusInfo() };
  });
  ipcMain.handle('tts:test', () =>
    speaker.speak('Merhaba, ben Stajyer. Ekranını görürüm, toplantını dinlerim ve projelerini bilirim. Nasıl yardımcı olabilirim?', 'tr'),
  );
  ipcMain.handle('voice:speak', (_e, text) => speaker.speak(text, store.getSettings().language));
  ipcMain.handle('voice:stop', () => speaker.stop());

  // onboarding
  ipcMain.handle('onb:status', () => onboardingStatus());
  ipcMain.handle('onb:step', (_e, n) => store.setSettings({ onboardingStep: n }).onboardingStep);
  ipcMain.handle('onb:agent', (_e, id) => {
    store.setSettings({ agent: id });
    needsRestart = true;
    return onboardingStatus();
  });
  ipcMain.handle('onb:request', async (_e, kind) => {
    if (kind === 'screen') {
      // Lists Stajyer under Screen Recording (and shows the system prompt the first time).
      await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 } }).catch(() => {});
      shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture');
    } else if (kind === 'mic') {
      const ok = await systemPreferences.askForMediaAccess('microphone');
      if (!ok) shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone');
    } else if (kind === 'input') {
      applyKeys();
      shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent');
    }
    return onboardingStatus();
  });
  ipcMain.handle('onb:demo-point', () => {
    if (!win) return;
    showOverlay(false);
    const b = win.getBounds();
    pointer.demo({ x: b.x + Math.round(b.width / 2), y: b.y + 50 }, 'Ben buradayım: yaz ya da konuş');
  });
  ipcMain.handle('onb:speak-test', () => speaker.speak('Merhaba, ben Stajyer. Ekranını görürüm, toplantını dinlerim ve projelerini bilirim.', 'tr'));
  ipcMain.handle('onb:finish', () => {
    store.setSettings({ onboarded: true, onboardingStep: 0 });
    if (onbWin && !onbWin.isDestroyed()) onbWin.close();
    showOverlay(true);
    send('ui:notice', { kind: 'info', text: 'Hazırsın. Sağ Option’ı basılı tutup konuş ya da yaz.' });
  });
  ipcMain.handle('onb:open', () => {
    store.setSettings({ onboardingStep: 0 });
    openOnboarding();
  });
  ipcMain.handle('onb:close', () => onbWin && !onbWin.isDestroyed() && onbWin.close());

  ipcMain.handle('stt:rescan', async () => {
    await transcriber.refresh();
    return statusInfo();
  });
  ipcMain.on('audio:chunk', (_e, { source, buffer, startedAt }) => {
    transcriber.push({ source, samples: new Float32Array(buffer), startedAt });
  });

  ipcMain.on('ui:height', (_e, h) => {
    if (!win) return;
    const b = win.getBounds();
    const wa = screen.getDisplayMatching(b).workArea;
    const height = Math.max(60, Math.min(Math.ceil(h), wa.y + wa.height - b.y));
    if (height !== b.height) win.setBounds({ x: b.x, y: b.y, width: WIN_WIDTH, height });
  });
  ipcMain.on('ui:interactive', (_e, on) => {
    if (win) win.setIgnoreMouseEvents(!on, { forward: true });
  });
  // Manual drag (CSS app-region would swallow the mouse events we need for click-through).
  ipcMain.on('ui:move', (_e, { x, y }) => {
    if (win) win.setPosition(Math.round(x), Math.round(y));
  });
  ipcMain.on('ui:move-end', () => {
    if (!win) return;
    const { x, y } = win.getBounds();
    store.setSettings({ bounds: { x, y } });
  });
  // Free the global shortcuts while the settings recorder captures a new combination.
  ipcMain.on('shortcuts:pause', (_e, paused) => (paused ? globalShortcut.unregisterAll() : registerShortcuts()));
  ipcMain.on('ui:focus', () => win && (win.show(), win.focus()));
  ipcMain.handle('window:hide', () => win && win.hide());
  ipcMain.handle('app:quit', () => app.quit());
  ipcMain.handle('app:open-external', (_e, url) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
  });
  ipcMain.handle('app:open-privacy', (_e, pane) => {
    const anchors = { screen: 'Privacy_ScreenCapture', microphone: 'Privacy_Microphone', input: 'Privacy_ListenEvent' };
    shell.openExternal(`x-apple.systempreferences:com.apple.preference.security?${anchors[pane] || ''}`);
  });
}

function createTrayMenuLater() {
  if (tray) {
    tray.destroy();
    tray = null;
  }
  createTray();
}

// ---------------------------------------------------------------- lifecycle

// One-time move of settings/history from the app's former name.
function migrateFromHalo() {
  const dir = app.getPath('userData');
  const old = path.join(path.dirname(dir), 'Halo');
  if (fsLog.existsSync(path.join(dir, 'settings.json')) || !fsLog.existsSync(path.join(old, 'settings.json'))) return;
  fsLog.mkdirSync(dir, { recursive: true });
  for (const f of ['settings.json', 'history.json']) {
    if (fsLog.existsSync(path.join(old, f))) fsLog.copyFileSync(path.join(old, f), path.join(dir, f));
  }
  mainLog('migrated settings/history from Halo');
}

app.whenReady().then(() => {
  migrateFromHalo();
  store = new Store(app.getPath('userData'));
  transcriber = new Transcriber(() => store.getSettings());
  transcriber.on('segment', (seg) => {
    const c = ensureChat();
    c.transcript.push(seg);
    store.touch(c);
    send('transcript:segment', seg);
  });
  transcriber.on('error', (msg) => send('ui:notice', { kind: 'warn', text: msg }));
  transcriber.on('status', () => send('stt:status', transcriber.status()));
  transcriber.on('found', (found) => {
    const prev = store.getSettings().sttCache;
    if (JSON.stringify(prev) !== JSON.stringify(found)) store.setSettings({ sttCache: found });
  });
  transcriber.refresh(); // scan for a local Whisper setup in the background

  if (process.platform === 'darwin' && app.dock && !DEV) app.dock.hide();

  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(['media', 'display-capture'].includes(permission)));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => ['media', 'display-capture'].includes(permission));
  // System audio: getDisplayMedia() resolves with the primary screen + loopback audio.
  session.defaultSession.setDisplayMediaRequestHandler(async (_req, cb) => {
    try {
      const [src] = await desktopCapturer.getSources({ types: ['screen'] });
      cb({ video: src, audio: 'loopback' });
    } catch {
      cb({});
    }
  });

  // Edit menu keeps ⌘C/⌘V/⌘A working in the input; no View menu so ⌘R doesn't reload.
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }]));

  registerIpc();
  createWindow();
  createTray();
  registerShortcuts();
  prewarm();

  // Learn Codex's model list early so a sensible default model is ready.
  const codexAgent = agents.getAgent(store.getSettings(), 'codex');
  if (codexAgent && codexAgent.available) agents.listModels(codexAgent, store.getSettings()).catch(() => {});

  tapKey = new TapKey(path.join(app.getPath('userData'), 'bin'));
  tapKey.on('tap', () => {
    tapToggle();
    if (onbWin && !onbWin.isDestroyed()) onbWin.webContents.send('onb:key', 'tap');
  });
  tapKey.on('key', onModifierKey);
  pointer = new PointerOverlay();
  speaker = new Speaker(() => store.getSettings(), getTtsKey);
  speaker.on('error', (msg) => send('ui:notice', { kind: 'warn', text: msg }));
  tapKey.on('state', ({ state, message }) => {
    send('hidekey:state', state);
    if (state === 'waiting-permission') {
      send('ui:notice', {
        kind: 'warn',
        text: 'Tek tuşla gizleme için Giriş İzleme izni gerekiyor. Listede Stajyer/Electron’u açın.',
        action: 'input-permission',
      });
    } else if (state === 'ready') {
      const st = store.getSettings();
      send('ui:notice', { kind: 'info', text: `${hideKeyLabel(st.hideKey)} tuşuna ${st.hideTapMode === 'double' ? 'çift' : 'tek'} dokunuşla gizle / göster` });
    } else if (state === 'error') {
      send('ui:notice', { kind: 'warn', text: message });
    }
  });
  applyKeys();
  if (!store.getSettings().onboarded) setTimeout(openOnboarding, 600);
});

app.on('second-instance', () => showOverlay(true));
app.on('window-all-closed', (e) => e.preventDefault());
app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (tapKey) tapKey.stop();
  resetClaude();
  if (store) store.flush();
  if (transcriber) transcriber.dispose();
});
