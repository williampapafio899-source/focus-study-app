export function createGazeCalibration() {
  const samples = [];
  let bounds = null;
  return {
    addSample(raw, target) {
      if (!raw?.available || !Number.isFinite(target?.x) || !Number.isFinite(target?.y)) return false;
      samples.push({ rawX: raw.x, rawY: raw.y, targetX: target.x, targetY: target.y });
      return true;
    },
    complete() {
      if (samples.length < 3) return false;
      const xs = samples.map((sample) => sample.rawX);
      const ys = samples.map((sample) => sample.rawY);
      bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
      return true;
    },
    map(raw) {
      if (!bounds || !raw?.available) return { ...raw, calibrated: false };
      const x = (raw.x - bounds.minX) / Math.max(bounds.maxX - bounds.minX, 0.001);
      const y = (raw.y - bounds.minY) / Math.max(bounds.maxY - bounds.minY, 0.001);
      return { ...raw, x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)), calibrated: true };
    },
    sampleCount: () => samples.length,
  };
}
