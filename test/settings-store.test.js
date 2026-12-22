import test from 'node:test';
import assert from 'node:assert/strict';
import { createSettingsStore } from '../src/persistence/settings-store.js';

function memory() { const map = new Map(); return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: (key) => map.delete(key) }; }

test('settings store applies safe defaults and clamps grace period', () => {
  const store = createSettingsStore({ storage: memory() });
  assert.deepEqual(store.read(), { gracePeriodSeconds: 3, theme: 'system', allowedDomains: [] });
  assert.deepEqual(store.save({ gracePeriodSeconds: 99, theme: 'invalid', allowedDomains: ['WWW.Example.edu/path', 'bad'] }), { gracePeriodSeconds: 10, theme: 'system', allowedDomains: ['example.edu'] });
});
