import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../src/ui/worlds/index.js';
import { LIMIT, nextFps } from '../src/ui/worlds/stage.js';
import { FRIENDS, NONE, SCENE_KEY, savedScene } from '../src/ui/scene-picker.js';

const storage = (data = {}) => ({ getItem: (k) => data[k] ?? null });

test('there are twenty distinct worlds and each can be drawn', () => {
  assert.equal(WORLDS.length, 20);
  for (const key of ['id', 'name']) assert.equal(new Set(WORLDS.map((w) => w[key])).size, 20);
  for (const w of WORLDS) { assert.equal(typeof w.back, 'function'); assert.equal(typeof w.live, 'function'); assert.match(w.scrim, /^#[0-9a-f]{6}$/); }
});

test('a scene slows down when it breaks the performance limit, and never speeds past it', () => {
  assert.equal(nextFps(LIMIT.fps, 3, 0), LIMIT.fps);
  assert.ok(nextFps(LIMIT.fps, 14, 0) < LIMIT.fps, 'drawing costs too much');
  assert.ok(nextFps(LIMIT.fps, 3, 80) < LIMIT.fps, 'the computer is busy');
  let fps = LIMIT.fps; for (let i = 0; i < 20; i += 1) fps = nextFps(fps, 500, 500);
  assert.equal(fps, LIMIT.slowestFps);
});

test('the saved scene is used, with a safe fallback', () => {
  assert.equal(savedScene(storage(), WORLDS), WORLDS[0].id);
  assert.equal(savedScene(storage({ [SCENE_KEY]: 'koi' }), WORLDS), 'koi');
  assert.equal(savedScene(storage({ [SCENE_KEY]: FRIENDS }), WORLDS), FRIENDS);
  assert.equal(savedScene(storage({ [SCENE_KEY]: 'gone' }), WORLDS), WORLDS[0].id);
  assert.equal(savedScene(storage({ 'focus.cat': 'off' }), WORLDS), NONE);
});
