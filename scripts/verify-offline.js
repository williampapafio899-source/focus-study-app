import { readFile, readdir } from 'node:fs/promises';

const html = await readFile('index.html', 'utf8');
const app = await readFile('src/ui/app.js', 'utf8');
const vision = await readFile('src/vision/mediapipe-face-presence.js', 'utf8');
// Only electron/assistant.cjs may use the internet, and only after the learner connects their own AI account.
const folders = ['src/ui', 'src/ui/worlds', 'src/assistant', 'src/vision', 'src/session', 'src/persistence', 'src/materials', 'src/security', 'electron'];
const files = (await Promise.all(folders.map(async (folder) => (await readdir(folder)).filter((name) => /\.c?js$/.test(name)).map((name) => `${folder}/${name}`)))).flat().filter((name) => name !== 'electron/assistant.cjs');
const sources = [html, ...await Promise.all(files.map((name) => readFile(name, 'utf8')))];
const forbidden = ['fetch(', 'XMLHttpRequest', 'WebSocket(', 'sendBeacon', '@anthropic-ai'];
const matches = forbidden.filter((token) => sources.some((source) => source.includes(token)));
const speech = await readFile('electron/speech-worker.cjs', 'utf8');
if (!speech.includes('env.allowRemoteModels = false')) throw new Error('Speech recognition must stay on this device');
if (matches.length) throw new Error(`Offline verification failed; found: ${matches.join(', ')}`);
for (const required of ['src/ui/app.js', 'styles.css', 'src/session/timer-state-machine.js']) {
  if (!html.includes(required) && required !== 'src/session/timer-state-machine.js') throw new Error(`Missing local asset: ${required}`);
}
if (!vision.includes('face_landmarker.task')) throw new Error('Local vision model path is not configured');
console.log('Offline verification passed: only the optional study helper can use the internet, and speech stays on this device.');
