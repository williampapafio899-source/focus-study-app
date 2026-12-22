import test from 'node:test';
import assert from 'node:assert/strict';
import { createTimer, TimerState } from '../src/session/timer-state-machine.js';

function clock() {
  let value = 0;
  return { now: () => value, advance: (seconds) => { value += seconds * 1000; } };
}

test('counts focused time and completes exactly at the duration', () => {
  const time = clock();
  const timer = createTimer({ durationSeconds: 10, now: time.now });
  timer.start();
  time.advance(4);
  timer.tick();
  assert.equal(timer.snapshot().remainingSeconds, 6);
  time.advance(6);
  assert.equal(timer.tick().state, TimerState.COMPLETED);
  assert.equal(timer.snapshot().remainingSeconds, 0);
});

test('grace period prevents a brief glance away from pausing', () => {
  const time = clock();
  const timer = createTimer({ durationSeconds: 10, gracePeriodSeconds: 3, now: time.now });
  timer.start();
  timer.lookAway();
  time.advance(2);
  timer.tick();
  assert.equal(timer.snapshot().state, TimerState.GRACE_PERIOD);
  timer.lookAtScreen();
  assert.equal(timer.snapshot().state, TimerState.FOCUSED);
});

test('sustained absence pauses without consuming absent time', () => {
  const time = clock();
  const timer = createTimer({ durationSeconds: 10, gracePeriodSeconds: 3, now: time.now });
  timer.start();
  time.advance(2);
  timer.tick();
  timer.lookAway();
  time.advance(3);
  timer.tick();
  assert.equal(timer.snapshot().state, TimerState.PAUSED);
  assert.equal(timer.snapshot().remainingSeconds, 8);
  timer.lookAtScreen();
  time.advance(2);
  timer.tick();
  assert.equal(timer.snapshot().remainingSeconds, 6);
});

test('explicit pause freezes time when the window is minimized', () => {
  let current = 0;
  const timer = createTimer({ durationSeconds: 60, now: () => current });
  timer.start(); current = 5000; timer.tick(); timer.pause(); current = 30000;
  assert.equal(timer.tick().state, TimerState.PAUSED);
  assert.equal(timer.snapshot().remainingSeconds, 55);
});

test('rejects invalid durations', () => {
  assert.throws(() => createTimer({ durationSeconds: 0 }), /greater than zero/);
});
