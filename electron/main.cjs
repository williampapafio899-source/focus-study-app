const { app, BrowserWindow, session, ipcMain } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { guardWebContents, restrictPermissions } = require('./guard.cjs');

const STUDY_PARTITION = 'persist:focus-education';
let allowlist;
let extraDomains = [];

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
  const appUrl = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
  window.webContents.on('will-navigate', (event, url) => { if (url !== appUrl) event.preventDefault(); });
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

app.on('web-contents-created', (_event, contents) => guardWebContents(contents, {
  partition: STUDY_PARTITION,
  isAllowed: (url) => allowlist.isAllowedUrl(url, [...allowlist.DEFAULT_EDUCATIONAL_DOMAINS, ...extraDomains]),
}));

ipcMain.on('focus:set-domains', (_event, domains) => {
  if (Array.isArray(domains)) extraDomains = domains.filter((domain) => /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)).slice(0, 30);
});

app.whenReady().then(async () => {
  allowlist = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'security', 'allowlist.js')).href);
  restrictPermissions(session.defaultSession, session.fromPartition(STUDY_PARTITION));
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
