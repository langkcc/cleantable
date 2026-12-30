const RESTRICTED_PROTOCOLS = new Set([
  'chrome:',
  'edge:',
  'chrome-extension:',
  'moz-extension:',
  'about:',
  'devtools:',
  'view-source:',
  'opera:',
]);

export function isRestrictedUrl(url: string | undefined): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    if (RESTRICTED_PROTOCOLS.has(parsed.protocol)) return true;
    const host = parsed.hostname.toLowerCase();
    if (
      parsed.protocol === 'https:' &&
      (host === 'chrome.google.com' || host === 'chromewebstore.google.com') &&
      parsed.pathname.startsWith('/webstore')
    ) {
      return true;
    }
    if (
      host === 'chromewebstore.google.com' ||
      host === 'microsoftedge.microsoft.com' ||
      host === 'addons.mozilla.org'
    ) {
      return true;
    }
  } catch {
    return true;
  }
  return false;
}
