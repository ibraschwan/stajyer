// Preload for the menu bar panel (src/renderer/tray.html).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('stajyer', {
  tray: {
    state: () => ipcRenderer.invoke('tray:state'),
    onState: (fn) => ipcRenderer.on('tray:state', (_e, st) => fn(st)),
    action: (name, arg) => ipcRenderer.invoke('tray:action', name, arg),
    resize: (height) => ipcRenderer.send('tray:size', height),
  },
  settings: {
    set: (patch) => ipcRenderer.invoke('settings:set', patch),
    onChanged: (fn) => ipcRenderer.on('settings:changed', (_e, r) => fn(r)),
  },
  agents: {
    switch: (id) => ipcRenderer.invoke('agents:switch', id),
    onModels: (fn) => ipcRenderer.on('agents:models', (_e, m) => fn(m)),
  },
});
