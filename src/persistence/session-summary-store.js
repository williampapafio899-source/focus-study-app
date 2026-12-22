const allowedKeys = new Set(['plannedSeconds', 'focusedSeconds', 'pausedSeconds', 'completedAt', 'objective', 'recall', 'confidence']);

export function createSessionSummaryStore({ storage }) {
  if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
    throw new Error('A local storage adapter is required');
  }

  return {
    save(summary) {
      const safeSummary = Object.fromEntries(
        Object.entries(summary).filter(([key]) => allowedKeys.has(key)),
      );
      storage.setItem('focus.session-summaries', JSON.stringify([
        ...read(),
        safeSummary,
      ]));
    },
    read,
    clear() {
      storage.removeItem?.('focus.session-summaries');
    },
  };

  function read() {
    const value = storage.getItem('focus.session-summaries');
    if (!value) return [];
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}
