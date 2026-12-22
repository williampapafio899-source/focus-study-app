import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompanion } from '../src/ui/companion.js';

const node = () => { const set = new Set(); return { set, textContent: '', classList: { add: (c) => set.add(c), remove: (c) => set.delete(c), toggle: (c, on) => (on ? set.add(c) : set.delete(c)) } }; };
function setup(month = 5) {
  const parts = { root: node(), actors: { cat: node(), bunny: node() }, bubble: node() };
  return { ...parts, companion: createCompanion({ ...parts, date: new Date(2026, month, 1), random: () => 0 }) };
}

test('friends act every few seconds, nap while paused, and wake again', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { root, actors, companion } = setup();
  for (let s = 1; s <= 5; s += 1) companion.progress(s);
  assert.ok(actors.cat.set.has('act-look'));
  t.mock.timers.tick(3000);
  assert.equal(actors.cat.set.size, 0);
  companion.progress(5, true);
  assert.ok(root.set.has('scene-nap'));
  companion.progress(6);
  assert.ok(!root.set.has('scene-nap'));
});

test('encourages once per five focused minutes', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { bubble, companion } = setup();
  companion.progress(300);
  assert.equal(bubble.textContent, 'Nice and steady.');
  companion.progress(301);
  assert.equal(bubble.textContent, 'Nice and steady.');
  companion.progress(600);
  assert.equal(bubble.textContent, 'One page at a time.');
});

test('the friends scene is festive only in December', () => {
  assert.ok(!setup().root.set.has('festive'));
  assert.ok(setup(11).root.set.has('festive'));
});
