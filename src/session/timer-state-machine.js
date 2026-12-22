export const TimerState = Object.freeze({
  IDLE: 'idle',
  PREPARING: 'preparing',
  FOCUSED: 'focused',
  GRACE_PERIOD: 'grace-period',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  MANUAL_MODE: 'manual-mode',
});

export function createTimer({ durationSeconds, gracePeriodSeconds = 3, now = () => Date.now() }) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new Error('durationSeconds must be greater than zero');
  }

  let state = TimerState.IDLE;
  let remainingSeconds = durationSeconds;
  let focusedStartedAt = null;
  let graceStartedAt = null;
  let pausedStartedAt = null;
  let pausedMs = 0;

  function transition(nextState, pausedSince = now()) {
    if (nextState === TimerState.PAUSED) pausedStartedAt ??= pausedSince;
    else if (pausedStartedAt !== null) { pausedMs += now() - pausedStartedAt; pausedStartedAt = null; }
    state = nextState;
    if (nextState === TimerState.FOCUSED) focusedStartedAt = now();
    if (nextState !== TimerState.GRACE_PERIOD) graceStartedAt = null;
  }

  function start() {
    if (state !== TimerState.IDLE) throw new Error(`Cannot start from ${state}`);
    transition(TimerState.PREPARING);
    transition(TimerState.FOCUSED);
  }

  function lookAway() {
    if (state !== TimerState.FOCUSED) return;
    tick(); // bank the focused time since the last tick
    if (state === TimerState.FOCUSED) {
      transition(TimerState.GRACE_PERIOD);
      graceStartedAt = now();
    }
  }

  function tick() {
    const current = now();
    if (state === TimerState.FOCUSED && focusedStartedAt !== null) {
      const elapsed = Math.max(0, (current - focusedStartedAt) / 1000);
      remainingSeconds = Math.max(0, remainingSeconds - elapsed);
      focusedStartedAt = current;
    }
    if (state === TimerState.GRACE_PERIOD) {
      if (graceStartedAt === null) graceStartedAt = current;
      if ((current - graceStartedAt) / 1000 >= gracePeriodSeconds) {
        transition(TimerState.PAUSED, graceStartedAt);
      }
    }
    if (remainingSeconds === 0 && state !== TimerState.IDLE) transition(TimerState.COMPLETED);
    return snapshot();
  }

  function lookAtScreen() {
    if (state === TimerState.GRACE_PERIOD) {
      tick(); // the grace period may have expired between ticks
      // A return within the grace period counts as focused time, so the start point is kept.
      if (state === TimerState.GRACE_PERIOD) { state = TimerState.FOCUSED; graceStartedAt = null; }
    }
    if (state === TimerState.PAUSED) transition(TimerState.FOCUSED);
  }

  function pause() {
    if (state === TimerState.FOCUSED || state === TimerState.GRACE_PERIOD || state === TimerState.MANUAL_MODE) {
      tick();
      transition(TimerState.PAUSED);
    }
  }

  function stop() {
    if (state === TimerState.COMPLETED) return;
    tick();
    transition(TimerState.PAUSED);
  }

  function snapshot() {
    const paused = pausedMs + (pausedStartedAt === null ? 0 : now() - pausedStartedAt);
    return { state, remainingSeconds: Math.ceil(remainingSeconds), pausedSeconds: Math.floor(paused / 1000) };
  }

  return { start, stop, tick, pause, lookAway, lookAtScreen, snapshot };
}
