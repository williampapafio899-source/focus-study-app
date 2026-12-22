const IRIS_RIGHT = [469, 470, 471, 472];
const IRIS_LEFT = [474, 475, 476, 477];

function center(points, indices) {
  const valid = indices.map((index) => points[index]).filter(Boolean);
  if (valid.length !== indices.length) return null;
  return valid.reduce((sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }), { x: 0, y: 0 });
}

export function estimateGaze(landmarks) {
  const rightIris = center(landmarks, IRIS_RIGHT);
  const leftIris = center(landmarks, IRIS_LEFT);
  const rightEye = [landmarks[33], landmarks[133]];
  const leftEye = [landmarks[362], landmarks[263]];
  if (!rightIris || !leftIris || rightEye.some((point) => !point) || leftEye.some((point) => !point)) return { available: false, x: 0.5, y: 0.5, confidence: 0, reason: 'iris-unavailable' };
  const horizontal = (iris, eye) => (iris.x / 4 - Math.min(eye[0].x, eye[1].x)) / Math.max(Math.abs(eye[1].x - eye[0].x), 0.001);
  const vertical = (iris, eye) => (iris.y / 4 - Math.min(eye[0].y, eye[1].y)) / Math.max(Math.abs(eye[1].y - eye[0].y), 0.001);
  const x = Math.max(0, Math.min(1, (horizontal(rightIris, rightEye) + horizontal(leftIris, leftEye)) / 2));
  const y = Math.max(0, Math.min(1, (vertical(rightIris, rightEye) + vertical(leftIris, leftEye)) / 2));
  return { available: true, x, y, confidence: 0.65, reason: 'iris-position' };
}

export function createReadingSignal({ fixationWindowMs = 180, movementThreshold = 0.035 } = {}) {
  let last = null;
  let fixationStartedAt = null;
  return { update(gaze, timestampMs) {
    if (!gaze.available) return { readingLike: false, type: 'unavailable' };
    if (!last) { last = gaze; fixationStartedAt = timestampMs; return { readingLike: false, type: 'fixation-start' }; }
    const movement = Math.hypot(gaze.x - last.x, gaze.y - last.y);
    const fixationMs = timestampMs - fixationStartedAt;
    last = gaze;
    if (movement <= movementThreshold) return { readingLike: fixationMs >= fixationWindowMs, type: 'fixation', fixationMs };
    fixationStartedAt = timestampMs;
    return { readingLike: false, type: 'saccade' };
  } };
}
