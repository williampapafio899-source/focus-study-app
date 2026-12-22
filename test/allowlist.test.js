import test from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedUrl, navigationDecision } from '../src/security/allowlist.js';

test('allows HTTPS educational domains and subdomains', () => {
  assert.equal(isAllowedUrl('https://www.khanacademy.org/math'), true);
  assert.equal(isAllowedUrl('https://courses.ocw.mit.edu/intro'), true);
});

test('rejects non-HTTPS, lookalike, and unapproved domains', () => {
  assert.equal(isAllowedUrl('http://khanacademy.org'), false);
  assert.equal(isAllowedUrl('https://khanacademy.org.attacker.test'), false);
  assert.equal(isAllowedUrl('https://social.example.test'), false);
});

test('uses the same policy for navigation and redirects', () => {
  assert.equal(navigationDecision('https://ocw.mit.edu/course'), 'allow');
  assert.equal(navigationDecision('https://example.test/redirect'), 'block');
});

test('allows Google search pages but not general Google browsing', () => {
  assert.equal(isAllowedUrl('https://www.google.com/search?q=calculus'), true);
  assert.equal(isAllowedUrl('https://www.google.com/'), false);
  assert.equal(isAllowedUrl('https://www.google.com/maps'), false);
});

test('rejects Google redirect links and other Google properties', () => {
  assert.equal(isAllowedUrl('https://www.google.com/url?q=https://youtube.com'), false);
  assert.equal(isAllowedUrl('https://sites.google.com/view/games?q=1'), false);
  assert.equal(isAllowedUrl('https://www.google.com/search?q=subnetting'), true);
});
