import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateOrientation } from '../src/vision/mediapipe-face-presence.js';

function landmarks({ noseX = 0.5, noseY = 0.5 } = {}) {
  const points = Array.from({ length: 264 }, () => ({ x: 0.5, y: 0.5 }));
  points[1] = { x: noseX, y: noseY };
  points[33] = { x: 0.4, y: 0.4 };
  points[263] = { x: 0.6, y: 0.4 };
  points[10] = { x: 0.5, y: 0.2 };
  points[152] = { x: 0.5, y: 0.8 };
  points[159] = { x: 0.5, y: 0.37 };
  points[145] = { x: 0.5, y: 0.43 };
  points[386] = { x: 0.5, y: 0.37 };
  points[374] = { x: 0.5, y: 0.43 };
  return points;
}

test('orientation estimator accepts a centered, screen-facing face', () => {
  assert.equal(estimateOrientation(landmarks()).focused, true);
});

test('orientation estimator rejects a face turned away', () => {
  const result = estimateOrientation(landmarks({ noseX: 0.72 }));
  assert.equal(result.focused, false);
  assert.equal(result.reason, 'head-orientation');
});

test('orientation estimator rejects closed eyes even when the face is centered', () => {
  const closed = landmarks();
  closed[159] = closed[145] = closed[386] = closed[374] = { x: 0.5, y: 0.4 };
  const result = estimateOrientation(closed);
  assert.equal(result.focused, false);
  assert.equal(result.reason, 'eyes-closed');
});

test('orientation estimator fails safely when landmarks are incomplete', () => {
  assert.deepEqual(estimateOrientation([]), { focused: false, confidence: 0, reason: 'insufficient-landmarks' });
});
