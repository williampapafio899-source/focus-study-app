export const DEFAULT_EDUCATIONAL_DOMAINS = Object.freeze([
  'khanacademy.org',
  'ocw.mit.edu',
  'openstax.org',
  'wikipedia.org',
]);

export function normalizeDomain(value) {
  return String(value || '').trim().toLowerCase().replace(/^www\./, '');
}

export function isAllowedUrl(value, domains = DEFAULT_EDUCATIONAL_DOMAINS) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return false;
    const host = normalizeDomain(url.hostname);
    if ((host === 'google.com' || host.endsWith('.google.com')) && (url.pathname === '/search' || url.searchParams.has('q'))) return true;
    return domains.some((domain) => {
      const allowed = normalizeDomain(domain);
      return host === allowed || host.endsWith(`.${allowed}`);
    });
  } catch { return false; }
}

export function navigationDecision(value, domains = DEFAULT_EDUCATIONAL_DOMAINS) {
  return isAllowedUrl(value, domains) ? 'allow' : 'block';
}
