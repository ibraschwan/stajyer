// Preload for the "Stajyer Ayarları" window (src/renderer/prefs.html).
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
    onChanged: on('settings:changed'),
  },
  agents: {
    list: () => ipcRenderer.invoke('agents:list'),
    switch: (id) => ipcRenderer.invoke('agents:switch', id),
    onModels: on('agents:models'),
  },
  audio: {
    rescan: () => ipcRenderer.invoke('stt:rescan'),
    onStatus: on('stt:status'),
  },
  ui: {
    openPrivacy: (pane) => ipcRenderer.invoke('app:open-privacy', pane),
    openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
    openOnboarding: () => ipcRenderer.invoke('onb:open'),
    showOverlay: () => ipcRenderer.invoke('overlay:show'),
    hideOverlay: () => ipcRenderer.invoke('overlay:hide'),
    revealData: () => ipcRenderer.invoke('app:reveal-data'),
    close: () => ipcRenderer.invoke('prefs:close'),
    quit: () => ipcRenderer.invoke('app:quit'),
    onNavigate: on('prefs:navigate'),
    onHideKeyState: on('hidekey:state'),
  },
  app: { info: () => ipcRenderer.invoke('app:info') },
  platform: process.platform,
});
