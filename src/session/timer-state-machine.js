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

  function transition(nextState) {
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
        transition(TimerState.PAUSED);
      }
    }
    if (remainingSeconds === 0 && state !== TimerState.IDLE) transition(TimerState.COMPLETED);
    return snapshot();
  }

  function lookAtScreen() {
    if (state === TimerState.GRACE_PERIOD) transition(TimerState.FOCUSED);
    else if (state === TimerState.PAUSED) transition(TimerState.FOCUSED);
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
    return { state, remainingSeconds: Math.ceil(remainingSeconds) };
  }

  return { start, stop, tick, pause, lookAway, lookAtScreen, snapshot };
}
