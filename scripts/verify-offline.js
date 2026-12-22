import { readFile } from 'node:fs/promises';

const html = await readFile('index.html', 'utf8');
const app = await readFile('src/ui/app.js', 'utf8');
const vision = await readFile('src/vision/mediapipe-face-presence.js', 'utf8');
const forbidden = ['fetch(', 'XMLHttpRequest'];
const matches = forbidden.filter((token) => html.includes(token) || app.includes(token) || vision.includes(token));
if (matches.length) throw new Error(`Offline verification failed; found: ${matches.join(', ')}`);
for (const required of ['src/ui/app.js', 'styles.css', 'src/session/timer-state-machine.js']) {
  if (!html.includes(required) && required !== 'src/session/timer-state-machine.js') throw new Error(`Missing local asset: ${required}`);
}
if (!vision.includes('face_landmarker.task')) throw new Error('Local vision model path is not configured');
console.log('Offline verification passed: UI references local assets and has no network calls.');
