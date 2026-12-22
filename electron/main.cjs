const { app, BrowserWindow, session, ipcMain, safeStorage } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { guardWebContents, restrictPermissions } = require('./guard.cjs');
const { createAssistant } = require('./assistant.cjs');
const { createSpeech } = require('./speech.cjs');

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

// Only Focus's own window may talk to the study helper. Study websites and embedded pages are refused.
function connectAssistant() {
  const assistant = createAssistant({ file: path.join(app.getPath('userData'), 'assistant.json'), safeStorage });
  const speech = createSpeech();
  const actions = {
    'prepare-speech': () => speech.prepare(),
    'warm-speech': () => speech.warm(),
    hear: (_sender, sound) => speech.hear(sound),
    'end-speech': () => speech.close(),
    status: () => assistant.status(),
    connect: (_sender, key) => assistant.connect(key),
    disconnect: () => assistant.disconnect(),
    'connect-media': (_sender, key) => assistant.connectMedia(key),
    'disconnect-media': () => assistant.disconnectMedia(),
    voice: (_sender, request) => assistant.voice(request),
    limit: (_sender, value) => assistant.setLimit(value),
    begin: (_sender, details) => assistant.begin(details),
    stop: () => assistant.stop(),
    'stop-lesson': () => assistant.stopLesson(),
    tab: (_sender, answer) => assistant.answerTab(answer),
    send: (sender, message) => assistant.send(message, (event) => { if (!sender.isDestroyed()) sender.send('focus:assistant-event', event); }),
  };
  ipcMain.handle('focus:assistant', (event, action, value) => {
    const own = event.sender.getType() === 'window' && event.senderFrame === event.sender.mainFrame;
    if (!own || !Object.hasOwn(actions, action)) throw new Error('Not allowed');
    return actions[action](event.sender, value);
  });
}

app.whenReady().then(async () => {
  allowlist = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'security', 'allowlist.js')).href);
  restrictPermissions(session.defaultSession, session.fromPartition(STUDY_PARTITION));
  connectAssistant();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
