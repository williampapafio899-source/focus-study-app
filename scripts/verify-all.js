import { spawn } from 'node:child_process';

const commands = [
  ['check', 'npm run check'],
  ['tests', 'npm test'],
  ['offline', 'npm run verify:offline'],
  ['desktop', 'npm run verify:desktop'],
  ['accessibility', 'npm run verify:accessibility'],
];

for (const [name, command] of commands) {
  process.stdout.write(`\n== ${name} ==\n`);
  const child = spawn(command, { shell: true, stdio: 'inherit', windowsHide: true });
  const code = await new Promise((resolve) => child.on('close', resolve));
  if (code !== 0) throw new Error(`Verification failed: ${name}`);
}

console.log('\nAll Focus milestone checks passed.');
