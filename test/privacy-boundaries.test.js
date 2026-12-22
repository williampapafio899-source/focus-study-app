import test from 'node:test';
import assert from 'node:assert/strict';
import { FocusEstimator } from '../src/vision/focus-estimator.js';
import { createSessionSummaryStore } from '../src/persistence/session-summary-store.js';

test('vision adapter returns aggregate state and does not expose detector internals', async () => {
  const estimator = new FocusEstimator({
    detector: { estimate: async () => ({ focused: true, confidence: 0.91, reason: 'screen-facing' }) },
  });
  assert.deepEqual(await estimator.estimate({ pixels: 'test-frame' }), {
    focused: true,
    confidence: 0.91,
    reason: 'screen-facing',
  });
});

test('summary store persists only approved aggregate fields', () => {
  const data = new Map();
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
  const store = createSessionSummaryStore({ storage });
  store.save({ plannedSeconds: 60, focusedSeconds: 55, pausedSeconds: 5, cameraFrame: 'never-store-this' });
  assert.deepEqual(store.read(), [{ plannedSeconds: 60, focusedSeconds: 55, pausedSeconds: 5 }]);
  assert.equal(JSON.stringify([...data.values()]).includes('never-store-this'), false);
});
