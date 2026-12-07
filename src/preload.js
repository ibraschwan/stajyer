const { contextBridge, ipcRenderer } = require('electron');

const on = (channel) => (fn) => {
  const handler = (_e, payload) => fn(payload);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
};

contextBridge.exposeInMainWorld('stajyer', {
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    set: (patch) => ipcRenderer.invoke('settings:set', patch),
    resetProfiles: () => ipcRenderer.invoke('settings:reset-profiles'),
    pauseShortcuts: (paused) => ipcRenderer.send('shortcuts:pause', paused),
    setTtsKey: (provider, key) => ipcRenderer.invoke('tts:set-key', provider, key),
    ttsOptions: (provider) => ipcRenderer.invoke('tts:options', provider),
    ttsTest: () => ipcRenderer.invoke('tts:test'),
    installLocalVoice: () => ipcRenderer.invoke('tts:install-local'),
  },
  chat: {
    send: (args) => ipcRenderer.invoke('chat:send', args),
    stop: () => ipcRenderer.invoke('chat:stop'),
    reset: () => ipcRenderer.invoke('chat:new'),
    current: () => ipcRenderer.invoke('chat:current'),
    open: (id) => ipcRenderer.invoke('chat:open', id),
    onEvent: on('chat:event'),
    onReset: on('chat:reset'),
  },
  agents: {
    list: () => ipcRenderer.invoke('agents:list'),
    models: (id) => ipcRenderer.invoke('agents:models', id),
    onModels: on('agents:models'),
  },
  voice: {
    transcribe: (buffer) => ipcRenderer.invoke('voice:transcribe', buffer),
    speak: (text) => ipcRenderer.invoke('voice:speak', text),
    stop: () => ipcRenderer.invoke('voice:stop'),
    onPtt: on('ptt'),
  },
  sessions: {
    list: (query, agent) => ipcRenderer.invoke('sessions:list', query, agent),
    link: (info) => ipcRenderer.invoke('chat:link', info),
  },
  history: {
    list: () => ipcRenderer.invoke('history:list'),
    remove: (id) => ipcRenderer.invoke('history:delete', id),
  },
  screen: {
    capture: () => ipcRenderer.invoke('screen:capture'),
    clear: () => ipcRenderer.invoke('screen:clear'),
  },
  audio: {
    prepare: () => ipcRenderer.invoke('audio:prepare'),
    chunk: (source, buffer, startedAt) => ipcRenderer.send('audio:chunk', { source, buffer, startedAt }),
    onSegment: on('transcript:segment'),
    rescan: () => ipcRenderer.invoke('stt:rescan'),
    onStatus: on('stt:status'),
  },
  ui: {
    height: (h) => ipcRenderer.send('ui:height', h),
    interactive: (on) => ipcRenderer.send('ui:interactive', on),
    focus: () => ipcRenderer.send('ui:focus'),
    move: (x, y) => ipcRenderer.send('ui:move', { x, y }),
    moveEnd: () => ipcRenderer.send('ui:move-end'),
    hide: () => ipcRenderer.invoke('window:hide'),
    quit: () => ipcRenderer.invoke('app:quit'),
    openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
    openPrivacy: (pane) => ipcRenderer.invoke('app:open-privacy', pane),
    openOnboarding: () => ipcRenderer.invoke('onb:open'),
    onAssist: on('assist:trigger'),
    onShown: on('ui:shown'),
    onOpen: on('ui:open'),
    onNotice: on('ui:notice'),
    onHideKeyState: on('hidekey:state'),
  },
  platform: process.platform,
});
