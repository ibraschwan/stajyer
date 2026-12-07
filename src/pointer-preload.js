const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pointer', {
  onShow: (fn) => ipcRenderer.on('pointer:show', (_e, d) => fn(d)),
  onDone: (fn) => ipcRenderer.on('pointer:done', (_e, d) => fn(d)),
  onClear: (fn) => ipcRenderer.on('pointer:clear', () => fn()),
});
