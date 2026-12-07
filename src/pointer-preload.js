const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pointer', { onShow: (fn) => ipcRenderer.on('pointer:show', (_e, d) => fn(d)) });
