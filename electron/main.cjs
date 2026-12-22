const { app, BrowserWindow, session, ipcMain } = require('electron');
const path = require('node:path');

function createWindow() {
  const window = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 760,
    minHeight: 620,
    backgroundColor: '#f7f7f2',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
      webviewTag: true,
    },
  });
  window.once('ready-to-show', () => {
    window.maximize();
    window.show();
  });
  window.on('minimize', () => window.webContents.send('focus:window-state', 'minimized'));
  window.on('restore', () => window.webContents.send('focus:window-state', 'restored'));
  window.loadFile(path.join(__dirname, '..', 'index.html'));
  ipcMain.handle('focus:set-kiosk', (_event, enabled) => {
    window.setKiosk(enabled);
    window.setFullScreen(enabled);
    window.setAlwaysOnTop(enabled, enabled ? 'screen-saver' : 'normal');
    window.setSkipTaskbar(enabled);
    window.setMenuBarVisibility(false);
    return window.isKiosk();
  });
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === 'media');
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
