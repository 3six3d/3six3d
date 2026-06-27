const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('spriteApi', {
  loadCollection: () => ipcRenderer.invoke('collection:load'),
  saveCollection: state => ipcRenderer.invoke('collection:save', state),
  saveNeededImage: dataUrl => ipcRenderer.invoke('image:save-needed', dataUrl),
  openLastImageFolder: () => ipcRenderer.invoke('image:open-last-folder'),
  toggleOverlay: () => ipcRenderer.invoke('overlay:toggle'),
  getOverlayImage: () => ipcRenderer.invoke('overlay:get-image'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setOverlayShortcut: accelerator => ipcRenderer.invoke('settings:set-overlay-shortcut', accelerator),
  setShortcutCaptureActive: isActive => ipcRenderer.invoke('settings:set-shortcut-capture-active', isActive),
  onSettingsChanged: callback => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('settings:changed', listener);
    return () => ipcRenderer.removeListener('settings:changed', listener);
  },
  onOverlayImageChanged: callback => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('overlay:image-changed', listener);
    return () => ipcRenderer.removeListener('overlay:image-changed', listener);
  }
});
