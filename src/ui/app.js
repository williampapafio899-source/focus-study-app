import { createCompanion, mountScene } from './companion.js';
import { createScenePicker } from './scene-picker.js';
import { WORLDS } from './worlds/index.js';
import { createStage, paintPreview, paintStrip, createScenery } from './worlds/stage.js';
import { createHelper } from './helper.js';
import { createTabHelper } from './tab-helper.js';
import { createTimer, TimerState } from '../session/timer-state-machine.js';
import { createSessionSummaryStore } from '../persistence/session-summary-store.js';
import { createSettingsStore } from '../persistence/settings-store.js';
import { startPresenceMonitor } from '../vision/mediapipe-face-presence.js';
import { materialKind, readLocalText } from '../materials/material-loader.js';
import { createReadingSignal } from '../vision/gaze-estimator.js';
import { DEFAULT_EDUCATIONAL_DOMAINS, isAllowedUrl } from '../security/allowlist.js';

const $ = (id) => document.getElementById(id);
const companion = createCompanion({ root: document.body, actors: mountScene(document), bubble: $('cat-bubble') });
const scenes = createScenePicker({ doc: document, worlds: WORLDS, stage: createStage(document), storage: window.localStorage, paintPreview });
const setupView = $('setup-view');
const sessionView = $('session-view');
const summaryView = $('summary-view');
const store = createSessionSummaryStore({ storage: window.localStorage });
const settingsStore = createSettingsStore({ storage: window.localStorage });
const savedSettings = settingsStore.read();
let allowedDomains = [...DEFAULT_EDUCATIONAL_DOMAINS, ...(savedSettings.allowedDomains || [])];
$('grace-select').value = String(savedSettings.gracePeriodSeconds);
let timer;
let plannedSeconds = 0;
let cameraStream;
let stopPresenceMonitor;
let cameraAvailable = false;
let manualMode = false;
let readingSignal;
let readingLike = false;
let focusModeEnabled = false;
let windowHidden = false;
let sessionObjective = '';
let focusReason = 'waiting-for-camera';
let focusConfidence = 0;
const browserTabs = [];
let activeTabId;
const materialSurface = document.querySelector('.material-placeholder');

function setTabActive(tabId) {
  activeTabId = tabId;
  for (const tab of browserTabs) {
    tab.button.classList.toggle('active', tab.id === tabId);
    tab.button.setAttribute('aria-selected', String(tab.id === tabId));
    tab.view.classList.toggle('hidden', tab.id !== tabId);
  }
}

function createBrowserTab(url, label = 'Study tab') {
  if (browserTabs.length >= 3) { $('url-status').textContent = 'Maximum of 3 study tabs reached.'; return false; }
  if (url && !isAllowedUrl(url, allowedDomains)) return false;
  const id = `study-tab-${browserTabs.length + 1}`;
  const button = document.createElement('button');
  button.className = 'browser-tab'; button.type = 'button'; button.role = 'tab';
  const labelNode = document.createElement('span'); labelNode.textContent = label;
  const closeNode = document.createElement('span'); closeNode.className = 'browser-tab-close'; closeNode.textContent = '×'; closeNode.title = 'Close tab'; closeNode.setAttribute('aria-label', `Close ${label}`);
  button.append(labelNode, closeNode);
  button.addEventListener('click', () => setTabActive(id));
  closeNode.addEventListener('click', (event) => { event.stopPropagation(); closeBrowserTab(id); });
  const view = document.createElement('webview');
  view.className = 'web-material'; view.title = `Approved educational material: ${label}`; view.partition = 'persist:focus-education'; if (url) view.src = url;
  const tabRecord = { id, button, view, blank: !url };
  view.addEventListener('did-navigate', () => { tabRecord.blank = false; if (activeTabId === id) $('study-search').value = view.getURL(); });
  $('browser-tabs').append(button); $('web-materials').append(view);
  const plus = $('browser-tabs').querySelector('.browser-tab-add');
  if (plus) $('browser-tabs').append(plus);
  browserTabs.push(tabRecord); setTabActive(id); showLoadedMaterial();
  return true;
}

function closeBrowserTab(tabId) {
  const index = browserTabs.findIndex((tab) => tab.id === tabId);
  if (index < 0) return;
  const [tab] = browserTabs.splice(index, 1);
  if (tab.ownedView) tab.view.remove(); else { tab.view.classList.add('hidden'); if (tab.view.tagName === 'IFRAME') tab.view.src = ''; else tab.view.textContent = ''; }
  tab.button.remove();
  if (activeTabId === tabId) {
    const next = browserTabs[Math.max(0, index - 1)] || browserTabs[0];
    if (next) setTabActive(next.id); else { activeTabId = undefined; $('web-materials').replaceChildren(); }
  }
}

function createLocalMaterialTab(label, view) {
  if (browserTabs.length >= 3) { $('url-status').textContent = 'Maximum of 3 study tabs reached.'; return false; }
  const id = `local-tab-${browserTabs.length + 1}`;
  const button = document.createElement('button'); button.className = 'browser-tab'; button.type = 'button'; button.role = 'tab';
  const labelNode = document.createElement('span'); labelNode.textContent = label;
  const closeNode = document.createElement('span'); closeNode.className = 'browser-tab-close'; closeNode.textContent = '×'; closeNode.title = 'Close tab';
  button.append(labelNode, closeNode); button.addEventListener('click', () => setTabActive(id)); closeNode.addEventListener('click', (event) => { event.stopPropagation(); closeBrowserTab(id); });
  const record = { id, button, view, blank: false, ownedView: false };
  $('browser-tabs').insertBefore(button, addTabButton); browserTabs.push(record); setTabActive(id); showLoadedMaterial(); return true;
}

function openInActiveTab(url, label) {
  const active = browserTabs.find((tab) => tab.id === activeTabId);
  if (active && active.blank) {
    active.view.src = url; active.button.querySelector('span')?.replaceChildren(document.createTextNode(label));
    active.blank = false;
    return true;
  }
  return createBrowserTab(url, label);
}

const addTabButton = document.createElement('button');
addTabButton.className = 'browser-tab browser-tab-add'; addTabButton.type = 'button'; addTabButton.textContent = '+'; addTabButton.title = 'New study tab (maximum 3)'; addTabButton.setAttribute('aria-label', 'New study tab');
addTabButton.addEventListener('click', () => {
  if (browserTabs.length >= 3) { $('url-status').textContent = 'Maximum of 3 study tabs reached.'; return; }
  createBrowserTab('https://www.google.com/search?q=', 'New tab'); $('study-search').focus();
});
$('browser-tabs').append(addTabButton);

function clearBrowserTabs() {
  for (const tab of browserTabs) tab.view.remove();
  browserTabs.length = 0; activeTabId = undefined;
  $('browser-tabs').replaceChildren(); $('web-materials').replaceChildren();
  $('browser-tabs').append(addTabButton);
  $('study-search').value = ''; $('url-status').textContent = '';
}

function showLoadedMaterial() {
  materialSurface.classList.add('material-loaded');
  $('material-expand-button').classList.remove('hidden');
}

function format(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

function getResumeState() { try { return JSON.parse(window.localStorage.getItem('focus.resume') || 'null'); } catch { return null; } }
function updateResumeButton() { const state = getResumeState(); $('resume-session-button').classList.toggle('hidden', !state || state.remainingSeconds <= 0); }
function renderDomainList() { $('domain-list').textContent = allowedDomains.join('\n'); window.focusPlatform?.setAllowedDomains(allowedDomains); }
window.focusPlatform?.onNavigationBlocked(() => { $('url-status').textContent = 'Blocked: that destination is not approved.'; });
function saveResumeDraft() {
  if (!timer) return;
  const snapshot = timer.tick();
  if (snapshot.remainingSeconds <= 0 || snapshot.state === TimerState.COMPLETED) { window.localStorage.removeItem('focus.resume'); return; }
  const tabs = browserTabs.map((tab) => ({ url: tab.view.getURL?.() || '', label: tab.button.querySelector('span')?.textContent || 'Study tab' })).filter((tab) => isAllowedUrl(tab.url, allowedDomains));
  window.localStorage.setItem('focus.resume', JSON.stringify({ remainingSeconds: snapshot.remainingSeconds, objective: sessionObjective, gracePeriodSeconds: Number($('grace-select').value), cameraMode: !manualMode, tabs }));
}

function render(snapshot) {
  $('timer').textContent = format(snapshot.remainingSeconds);
  const pill = $('status-pill');
  const text = $('status-text');
  pill.className = 'status-pill';
  if (snapshot.state === TimerState.FOCUSED || snapshot.state === TimerState.MANUAL_MODE) {
    pill.classList.add('focused'); text.textContent = manualMode ? 'Manual timer' : 'Focused'; $('confidence-text').textContent = manualMode ? '' : `${Math.round(focusConfidence * 100)}% confidence`; $('session-help').textContent = manualMode ? 'Camera is off. Timer is running manually.' : readingLike ? 'Eye movement indicates active reading. Your focused time is being counted.' : 'Stay with the page. Your focused time is being counted.';
  } else if (snapshot.state === TimerState.GRACE_PERIOD) {
    pill.classList.add('warning'); text.textContent = 'Looking away'; $('confidence-text').textContent = `${Math.round(focusConfidence * 100)}% confidence`; $('session-help').textContent = 'Return to the screen to keep this session running.';
  } else {
    pill.classList.add('paused'); text.textContent = snapshot.state === TimerState.COMPLETED ? 'Complete' : 'Paused'; $('confidence-text').textContent = ''; $('session-help').textContent = 'Timer paused. Return to the screen when you are ready.';
  }
  const reasons = { 'screen-facing-eyes-open': 'Face centered and eyes open.', 'eyes-closed': 'Eyes appear closed.', 'head-orientation': 'Face is not oriented toward the screen.', 'no-face': 'No face detected.', 'insufficient-landmarks': 'Camera signal is incomplete.' };
  $('signal-detail').textContent = manualMode ? 'Camera monitoring is off.' : `${reasons[focusReason] || 'Waiting for a reliable camera signal.'} No video is stored.`;
}

async function requestCamera() {
  if (!navigator.mediaDevices?.getUserMedia) return false;
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    const video = $('camera-preview'); video.srcObject = cameraStream; await video.play();
    readingSignal = createReadingSignal();
    stopPresenceMonitor = await startPresenceMonitor({
      video,
      onPresence: ({ focused, confidence, reason }) => { focusConfidence = confidence || 0; focusReason = reason || 'unknown'; if (focused) timer?.lookAtScreen(); else timer?.lookAway(); render(timer?.snapshot() || { state: TimerState.PAUSED, remainingSeconds: 0 }); },
      onGaze: (gaze, timestampMs) => { readingLike = readingSignal.update(gaze, timestampMs).readingLike; },
      onError: () => timer?.lookAway(),
    });
    cameraAvailable = true;
    return true;
  } catch { cameraAvailable = false; return false; }
}

function endSession() {
  if (focusModeEnabled) {
    window.focusPlatform?.setKiosk(false);
    focusModeEnabled = false;
    $('kiosk-button').textContent = 'Enter focus mode';
  }
  $('kiosk-button').classList.remove('hidden');
  $('camera-off-button').classList.remove('hidden');
  $('end-button').classList.remove('hidden');
  if (!timer) return;
  timer.stop();
  const summary = timer.snapshot();
  timer = undefined; // a session is summarised and saved exactly once
  stopPresenceMonitor?.(); stopPresenceMonitor = undefined;
  cameraStream?.getTracks().forEach((track) => track.stop());
  const planned = plannedSeconds;
  const { remainingSeconds: remaining, pausedSeconds } = summary;
  const tabs = browserTabs.map((tab) => ({ url: tab.view.getURL?.() || '', label: tab.button.querySelector('span')?.textContent || 'Study tab' })).filter((tab) => isAllowedUrl(tab.url, allowedDomains));
  if (remaining > 0) window.localStorage.setItem('focus.resume', JSON.stringify({ remainingSeconds: remaining, objective: sessionObjective, gracePeriodSeconds: Number($('grace-select').value), cameraMode: !manualMode, tabs }));
  else window.localStorage.removeItem('focus.resume');
  sessionObjective = $('objective-input').value.trim();
  store.save({ plannedSeconds: planned, focusedSeconds: Math.max(0, planned - remaining), pausedSeconds, completedAt: new Date().toISOString(), objective: sessionObjective });
  $('focused-summary').textContent = format(Math.max(0, planned - remaining));
  $('paused-summary').textContent = format(pausedSeconds);
  $('summary-objective').textContent = sessionObjective ? `Objective: ${sessionObjective}` : 'No objective was set for this session.';
  $('recall-input').value = '';
  $('confidence-select').value = '2';
  $('check-status').textContent = '';
  sessionView.classList.add('hidden'); summaryView.classList.remove('hidden'); updateResumeButton(); scenes.pause(false); helper?.end();
}

// The helper may open pages in the study tabs. If all three are taken, it reuses the web tab in front.
const studyTabs = {
  active: () => browserTabs.find((tab) => tab.id === activeTabId)?.view,
  open(url, label) {
    if (browserTabs.length >= 3) {
      const tab = browserTabs.find((item) => item.id === activeTabId && item.view.tagName === 'WEBVIEW') ?? browserTabs.find((item) => item.view.tagName === 'WEBVIEW');
      if (!tab) return undefined;
      tab.view.src = url; tab.button.querySelector('span').textContent = label; setTabActive(tab.id); return tab.view;
    }
    return openInActiveTab(url, label) ? studyTabs.active() : undefined;
  },
};
// Lessons without painted pictures are set in the darker mood scenes, starting from the learner's own.
const FILM = WORLDS.filter((world) => world.dark && !['beacon', 'train'].includes(world.id)); // those two leave the middle bare
let filmStart = 0;
const scenery = (index, layer) => createScenery(FILM[(filmStart + index * 3) % FILM.length], layer, 1280, 720);
let helper;
if (window.focusPlatform?.assistant) {
  const tabHelper = createTabHelper({ tabs: studyTabs, isAllowed: (url) => isAllowedUrl(url, allowedDomains), confirm: () => helper.confirmTabs() });
  helper = createHelper({ doc: document, platform: window.focusPlatform, storage: window.localStorage, paintStrip, scenery, tabHelper });
  scenes.watch((world) => { filmStart = Math.max(0, FILM.indexOf(world)); helper.scene(world); });
}
const showHelper = () => helper?.show(Boolean(timer) && materialSurface.classList.contains('material-expanded'));
const beginHelper = () => { helper?.begin({ goal: sessionObjective, minutes: plannedSeconds / 60 }); showHelper(); };

window.addEventListener('beforeunload', saveResumeDraft);

$('start-button').addEventListener('click', async () => {
  const cameraMode = $('mode-select').value === 'camera';
  cameraAvailable = false;
  focusReason = 'waiting-for-camera'; focusConfidence = 0;
  if (cameraMode) await requestCamera();
  settingsStore.save({ gracePeriodSeconds: Number($('grace-select').value), theme: 'system' });
  timer = createTimer({ durationSeconds: Number($('duration-select').value), gracePeriodSeconds: Number($('grace-select').value) });
  timer.start(); plannedSeconds = Number($('duration-select').value);
  sessionObjective = $('objective-input').value.trim();
  window.localStorage.removeItem('focus.resume');
  manualMode = !cameraMode;
  readingLike = false;
  if (cameraMode && !cameraAvailable) timer.lookAway();
  setupView.classList.add('hidden'); sessionView.classList.remove('hidden'); render(timer.snapshot()); companion.start(); beginHelper();
});
$('resume-session-button').addEventListener('click', async () => {
  const saved = getResumeState();
  if (!saved || saved.remainingSeconds <= 0) return;
  clearBrowserTabs();
  const cameraMode = saved.cameraMode !== false;
  cameraAvailable = false;
  if (cameraMode) await requestCamera();
  $('grace-select').value = String(saved.gracePeriodSeconds || 3);
  timer = createTimer({ durationSeconds: saved.remainingSeconds, gracePeriodSeconds: Number($('grace-select').value) });
  timer.start(); plannedSeconds = saved.remainingSeconds; manualMode = !cameraMode; readingLike = false;
  if (cameraMode && !cameraAvailable) timer.lookAway();
  sessionObjective = String(saved.objective ?? '').slice(0, 140); $('objective-input').value = sessionObjective;
  for (const tab of saved.tabs || []) createBrowserTab(tab.url, tab.label);
  setupView.classList.add('hidden'); summaryView.classList.add('hidden'); sessionView.classList.remove('hidden'); render(timer.snapshot()); companion.start(); beginHelper();
});
$('camera-off-button').addEventListener('click', () => {
  if (!timer || manualMode) return;
  stopPresenceMonitor?.(); stopPresenceMonitor = undefined;
  cameraStream?.getTracks().forEach((track) => track.stop()); cameraStream = undefined; cameraAvailable = false; manualMode = true;
  timer.lookAtScreen(); // nothing else can resume a paused timer once the camera is off
  render(timer.snapshot());
});
$('kiosk-button').addEventListener('click', async () => {
  const enabled = await window.focusPlatform?.setKiosk(!focusModeEnabled);
  focusModeEnabled = Boolean(enabled);
  $('kiosk-button').textContent = focusModeEnabled ? 'Exit focus mode' : 'Enter focus mode';
  $('kiosk-button').classList.toggle('hidden', focusModeEnabled);
  $('camera-off-button').classList.toggle('hidden', focusModeEnabled);
  $('end-button').classList.toggle('hidden', focusModeEnabled);
});
$('end-button').addEventListener('click', endSession);
$('new-session-button').addEventListener('click', () => { window.localStorage.removeItem('focus.resume'); clearBrowserTabs(); $('material-title').textContent = 'Choose your study material'; $('material-description').textContent = 'Open a local file. It stays on this device unless you let the study helper read it.'; $('material-expand-button').classList.add('hidden'); materialSurface.classList.remove('material-loaded', 'material-expanded'); $('text-material').textContent = ''; $('text-material').classList.add('hidden'); $('pdf-material').src = ''; $('pdf-material').classList.add('hidden'); summaryView.classList.add('hidden'); setupView.classList.remove('hidden'); });
$('save-check-button').addEventListener('click', () => {
  const summaries = store.read();
  const latest = summaries.at(-1);
  if (!latest) return;
  latest.recall = $('recall-input').value.trim();
  latest.confidence = Number($('confidence-select').value);
  window.localStorage.setItem('focus.session-summaries', JSON.stringify(summaries));
  $('check-status').textContent = 'Learning check saved locally.';
});
$('clear-data-button').addEventListener('click', () => { store.clear(); settingsStore.clear(); scenes.reset(); helper?.forget(); allowedDomains = [...DEFAULT_EDUCATIONAL_DOMAINS]; $('history-list').textContent = 'Local history cleared.'; renderDomainList(); });
$('add-domain-button').addEventListener('click', () => {
  const value = $('domain-input').value.trim().toLowerCase().replace(/^www\./, '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(value)) { $('domain-list').textContent = 'Enter a valid domain such as example.edu.'; return; }
  allowedDomains = [...new Set([...allowedDomains, value])];
  settingsStore.save({ ...settingsStore.read(), allowedDomains: allowedDomains.filter((domain) => !DEFAULT_EDUCATIONAL_DOMAINS.includes(domain)) });
  $('domain-input').value = ''; renderDomainList();
});
$('history-list').textContent = store.read().slice(-5).reverse().map((item) => `${new Date(item.completedAt).toLocaleString()} · ${format(item.focusedSeconds)} focused`).join('\n') || 'No completed sessions yet.';
updateResumeButton();
renderDomainList();
$('material-input').addEventListener('change', (event) => {
  const [file] = event.target.files;
  if (!file) return;
  $('material-title').textContent = file.name;
  $('material-description').textContent = `${Math.round(file.size / 1024)} KB · local study material`;
  $('text-material').classList.add('hidden'); $('pdf-material').classList.add('hidden');
  const kind = materialKind(file.name);
  if (kind === 'text') readLocalText(file).then((text) => { $('text-material').textContent = text; $('text-material').classList.remove('hidden'); createLocalMaterialTab(file.name, $('text-material')); });
  if (kind === 'pdf') { $('pdf-material').src = URL.createObjectURL(file); $('pdf-material').studyFile = file; $('pdf-material').classList.remove('hidden'); createLocalMaterialTab(file.name, $('pdf-material')); }
  showLoadedMaterial();
  event.target.value = '';
});
$('study-search-button').addEventListener('click', () => {
  const value = $('study-search').value.trim();
  if (!value) { $('url-status').textContent = 'Enter an approved URL or a keyword phrase.'; return; }
  if (isAllowedUrl(value, allowedDomains)) {
    $('url-status').textContent = 'Approved domain opened. Internal links remain available when approved.';
    createBrowserTab(value, new URL(value).hostname.replace(/^www\./, ''));
    return;
  }
  if (browserTabs.length >= 3) { $('url-status').textContent = 'Maximum of 3 study tabs reached.'; return; }
  const url = `https://www.google.com/search?q=${encodeURIComponent(value)}`;
  $('url-status').textContent = 'Showing Google results. Only approved educational destinations can open.';
  openInActiveTab(url, `Search: ${value.slice(0, 18)}`);
});
$('study-search').addEventListener('keydown', (event) => { if (event.key === 'Enter') $('study-search-button').click(); });
function setWindowHidden(hidden) {
  windowHidden = hidden;
  if (!timer) return;
  if (hidden) timer.pause();
  else if (manualMode) timer.lookAtScreen(); // camera mode resumes from the presence monitor
  render(timer.snapshot());
}
window.focusPlatform?.onWindowState((state) => setWindowHidden(state === 'minimized'));
document.addEventListener('visibilitychange', () => setWindowHidden(document.hidden));
$('material-expand-button').addEventListener('click', () => {
  const expanded = materialSurface.classList.toggle('material-expanded');
  $('material-expand-button').textContent = expanded ? 'Return to session' : 'Expand material';
  showHelper();
});
window.setInterval(() => { if (!timer || windowHidden) return; const snapshot = timer.tick(); render(snapshot); const paused = snapshot.state === TimerState.PAUSED; companion.progress(plannedSeconds - snapshot.remainingSeconds, paused); scenes.pause(paused); if (snapshot.state === TimerState.COMPLETED) endSession(); }, 1000);
