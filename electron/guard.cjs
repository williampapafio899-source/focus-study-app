// Main-process security rules. Web pages cannot bypass these, unlike renderer listeners.

function guardWebContents(contents, { partition, isAllowed }) {
  // Study tabs may only be attached with locked-down settings.
  contents.on('will-attach-webview', (event, webPreferences, params) => {
    delete webPreferences.preload;
    webPreferences.nodeIntegration = false;
    webPreferences.contextIsolation = true;
    webPreferences.sandbox = true;
    if (params.partition !== partition) event.preventDefault();
  });

  if (contents.getType() !== 'webview') return;
  const block = (event, url) => {
    if (isAllowed(url)) return;
    event.preventDefault();
    contents.hostWebContents?.send('focus:navigation-blocked');
  };
  contents.on('will-navigate', (event) => block(event, event.url));
  contents.on('will-redirect', (event) => { if (event.isMainFrame) block(event, event.url); });
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
}

function restrictPermissions(appSession, studySession) {
  // Only the app's own page may use the camera, or the microphone during a voice call. Study websites get nothing.
  appSession.setPermissionRequestHandler((contents, permission, callback, details) => {
    callback(permission === 'media' && contents.getType() === 'window' && details.isMainFrame === true);
  });
  studySession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  studySession.setPermissionCheckHandler(() => false);
}

module.exports = { guardWebContents, restrictPermissions };
