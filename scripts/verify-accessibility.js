import { readFile } from 'node:fs/promises';

const html = await readFile('index.html', 'utf8');
const css = await readFile('styles.css', 'utf8');
const required = ['aria-labelledby="setup-title"', 'aria-live="polite"', 'aria-label="Time remaining"', 'prefers-reduced-motion', 'button', '<select'];
const missing = required.filter((token) => !html.includes(token) && !css.includes(token));
if (missing.length) throw new Error(`Accessibility verification failed: ${missing.join(', ')}`);
if (!html.includes('id="end-button"')) throw new Error('Safe exit control is missing');
console.log('Accessibility verification passed: labelled regions, live timer status, keyboard controls, safe exit, and reduced-motion support are present.');
