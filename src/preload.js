const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('toon', {
  onKey: cb => ipcRenderer.on('key', (_e, data) => cb(data)),
  onMoveMode: cb => ipcRenderer.on('move-mode', (_e, on) => cb(on)),
});
