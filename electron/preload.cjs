const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('focusPlatform', {
  setKiosk: (enabled) => ipcRenderer.invoke('focus:set-kiosk', Boolean(enabled)),
  setAllowedDomains: (domains) => ipcRenderer.send('focus:set-domains', domains),
  onNavigationBlocked: (callback) => ipcRenderer.on('focus:navigation-blocked', () => callback()),
  onWindowState: (callback) => ipcRenderer.on('focus:window-state', (_event, state) => callback(state)),
  assistant: (action, value) => ipcRenderer.invoke('focus:assistant', String(action), value),
  onAssistant: (callback) => ipcRenderer.on('focus:assistant-event', (_event, detail) => callback(detail)),
});
