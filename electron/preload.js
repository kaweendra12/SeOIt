const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('seotesDesktop', {
  isDesktop: true,
  platform: process.platform,
  saveProject: (payload) => ipcRenderer.invoke('project:save', payload),
  openProject: (explicitPath) => ipcRenderer.invoke('project:open', explicitPath),
  newProject: () => ipcRenderer.invoke('project:new'),
  setDirty: (dirty, title) => ipcRenderer.invoke('state:dirty', { dirty, title }),
  forceQuit: () => ipcRenderer.invoke('app:force-quit'),
  pickAudio: (title) => ipcRenderer.invoke('media:pick-audio', title),
  pickImage: () => ipcRenderer.invoke('media:pick-image'),
  exportFile: (payload) => ipcRenderer.invoke('export:file', payload),
  exportPDF: (payload) => ipcRenderer.invoke('export:pdf', payload),
  getRecent: () => ipcRenderer.invoke('app:get-recent'),
  onMenuAction: (handler) => {
    ipcRenderer.on('menu:action', (_evt, action, payload) => handler(action, payload));
  }
});
