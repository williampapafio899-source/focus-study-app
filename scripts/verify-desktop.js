import { readFile } from 'node:fs/promises';
import { access } from 'node:fs/promises';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const main = await readFile(pkg.main, 'utf8');
const preload = await readFile('electron/preload.cjs', 'utf8');
const kiosk = await readFile('kiosk/Set-FocusShellLauncher.ps1', 'utf8');
const kioskExample = await readFile('kiosk/Focus-ShellLauncher.example.xml', 'utf8');
if (!pkg.main || !main.includes("loadFile") || !main.includes("nodeIntegration: false") || !main.includes("setKiosk") || !main.includes("setFullScreen") || !main.includes("setAlwaysOnTop") || !main.includes("setSkipTaskbar") || !main.includes("webviewTag: true") || !main.includes('window.maximize()') || !preload.includes('contextBridge')) {
  throw new Error('Desktop verification failed: secure local Electron entrypoint is incomplete.');
}
if (!kiosk.includes('ShellLauncherConfiguration') || !kiosk.includes('V2:AppType="Desktop"') || !kiosk.includes('No system policy was changed')) {
  throw new Error('Kiosk verification failed: generated Shell Launcher policy is incomplete or unsafe.');
}
if (!kioskExample.includes('<ShellLauncherConfiguration') || !kioskExample.includes('FOCUS_KIOSK_USER')) throw new Error('Kiosk verification failed: example XML is incomplete.');
for (const file of ['index.html', 'styles.css', 'models/face_landmarker.task']) await access(file);
console.log('Desktop verification passed: Electron entrypoint, UI, styles, and local model are present.');
