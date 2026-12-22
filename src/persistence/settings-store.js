const defaults = Object.freeze({ gracePeriodSeconds: 3, theme: 'system', allowedDomains: [] });

export function createSettingsStore({ storage }) {
  const key = 'focus.settings';
  return {
    read() {
      try { return { ...defaults, ...(JSON.parse(storage.getItem(key) || '{}')) }; }
      catch { return { ...defaults }; }
    },
    save(next) {
      const domains = Array.isArray(next.allowedDomains)
        ? [...new Set(next.allowedDomains
          .map((domain) => String(domain).trim().toLowerCase().replace(/^www\./, '').replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
          .filter((domain) => /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)))].slice(0, 20)
        : defaults.allowedDomains;
      const safe = { gracePeriodSeconds: Math.max(1, Math.min(10, Number(next.gracePeriodSeconds) || defaults.gracePeriodSeconds)), theme: ['system', 'light', 'dark'].includes(next.theme) ? next.theme : defaults.theme, allowedDomains: domains };
      storage.setItem(key, JSON.stringify(safe));
      return safe;
    },
    clear() { storage.removeItem(key); },
  };
}
