const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('focusPlatform', {
  setKiosk: (enabled) => ipcRenderer.invoke('focus:set-kiosk', Boolean(enabled)),
  onWindowState: (callback) => ipcRenderer.on('focus:window-state', (_event, state) => callback(state)),
});
