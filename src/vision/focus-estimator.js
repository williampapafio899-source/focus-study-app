/**
 * SDK-neutral boundary for local camera presence detection.
 * Implementations may use MediaPipe or another on-device detector, but must
 * return aggregate state only and must not persist frames or landmarks.
 */
export class FocusEstimator {
  constructor({ detector }) {
    if (!detector || typeof detector.estimate !== 'function') {
      throw new Error('A local detector with estimate(frame) is required');
    }
    this.detector = detector;
  }

  async estimate(frame) {
    const result = await this.detector.estimate(frame);
    return {
      focused: Boolean(result.focused),
      confidence: Number.isFinite(result.confidence) ? result.confidence : 0,
      reason: result.reason ?? 'unknown',
    };
  }
}
