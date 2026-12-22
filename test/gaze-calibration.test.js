import test from 'node:test';
import assert from 'node:assert/strict';
import { createGazeCalibration } from '../src/vision/gaze-calibration.js';

test('calibration requires samples and maps raw gaze to screen-normalized coordinates', () => {
  const calibration = createGazeCalibration();
  assert.equal(calibration.complete(), false);
  for (const sample of [
    [{ available: true, x: 0.2, y: 0.2 }, { x: 0, y: 0 }],
    [{ available: true, x: 0.8, y: 0.2 }, { x: 1, y: 0 }],
    [{ available: true, x: 0.2, y: 0.8 }, { x: 0, y: 1 }],
  ]) calibration.addSample(...sample);
  assert.equal(calibration.complete(), true);
  assert.equal(calibration.map({ available: true, x: 0.5, y: 0.5 }).calibrated, true);
  assert.ok(Math.abs(calibration.map({ available: true, x: 0.5, y: 0.5 }).x - 0.5) < 1e-9);
});
