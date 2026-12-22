import test from 'node:test';
import assert from 'node:assert/strict';
import { createTimer, TimerState } from '../src/session/timer-state-machine.js';

test('camera-unavailable path enters grace period instead of counting unverified focus', () => {
  let now = 0;
  const timer = createTimer({ durationSeconds: 30, gracePeriodSeconds: 3, now: () => now });
  timer.start();
  timer.lookAway();
  assert.equal(timer.snapshot().state, TimerState.GRACE_PERIOD);
  now = 3000;
  assert.equal(timer.tick().state, TimerState.PAUSED);
});
