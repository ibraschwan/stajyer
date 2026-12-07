const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('onb', {
  status: () => ipcRenderer.invoke('onb:status'),
  setStep: (n) => ipcRenderer.invoke('onb:step', n),
  setAgent: (id) => ipcRenderer.invoke('onb:agent', id),
  request: (kind) => ipcRenderer.invoke('onb:request', kind),
  demoPoint: () => ipcRenderer.invoke('onb:demo-point'),
  speakTest: () => ipcRenderer.invoke('onb:speak-test'),
  transcribe: (buffer) => ipcRenderer.invoke('voice:transcribe', buffer),
  finish: () => ipcRenderer.invoke('onb:finish'),
  close: () => ipcRenderer.invoke('onb:close'),
  onKey: (fn) => ipcRenderer.on('onb:key', (_e, k) => fn(k)),
  onPtt: (fn) => ipcRenderer.on('ptt', (_e, k) => fn(k)),
});
