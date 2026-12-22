import test from 'node:test';
import assert from 'node:assert/strict';
import { createReadingSignal, estimateGaze } from '../src/vision/gaze-estimator.js';

function points() {
  const result = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  for (const index of [469, 470, 471, 472, 474, 475, 476, 477]) result[index] = { x: 2, y: 2 };
  result[33] = { x: 0.4, y: 0.4 }; result[133] = { x: 0.6, y: 0.4 };
  result[362] = { x: 0.4, y: 0.4 }; result[263] = { x: 0.6, y: 0.4 };
  return result;
}

test('estimates gaze from both iris regions', () => assert.equal(estimateGaze(points()).available, true));
test('fails safely without iris landmarks', () => assert.equal(estimateGaze([]).available, false));
test('reading signal distinguishes fixation from saccade', () => {
  const signal = createReadingSignal({ fixationWindowMs: 100 });
  const gaze = { available: true, x: 0.5, y: 0.5 };
  assert.equal(signal.update(gaze, 0).type, 'fixation-start');
  assert.equal(signal.update(gaze, 120).readingLike, true);
  assert.equal(signal.update({ ...gaze, x: 0.7 }, 140).type, 'saccade');
});
