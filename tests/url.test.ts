import { describe, expect, it } from 'vitest';
import { isRestrictedUrl } from '../src/core/url';

describe('isRestrictedUrl (Chrome / Edge / Firefox)', () => {
  it('blocks browser internal schemes and missing URLs', () => {
    expect(isRestrictedUrl(undefined)).toBe(true);
    expect(isRestrictedUrl('')).toBe(true);
    expect(isRestrictedUrl('chrome://extensions/')).toBe(true);
    expect(isRestrictedUrl('edge://settings/')).toBe(true);
    expect(isRestrictedUrl('about:debugging')).toBe(true);
    expect(isRestrictedUrl('moz-extension://abc/popup.html')).toBe(true);
    expect(isRestrictedUrl('chrome-extension://abc/popup.html')).toBe(true);
  });

  it('blocks Chrome Web Store, Edge Add-ons, and Firefox AMO pages', () => {
    expect(isRestrictedUrl('https://chromewebstore.google.com/detail/xyz')).toBe(true);
    expect(isRestrictedUrl('https://chrome.google.com/webstore/category/extensions')).toBe(true);
    expect(isRestrictedUrl('https://microsoftedge.microsoft.com/addons/Microsoft-Edge-Extensions-Home')).toBe(true);
    expect(isRestrictedUrl('https://addons.mozilla.org/en-US/firefox/')).toBe(true);
  });

  it('allows regular web pages', () => {
    expect(isRestrictedUrl('https://en.wikipedia.org/wiki/List_of_countries')).toBe(false);
    expect(isRestrictedUrl('http://localhost:3000/dashboard')).toBe(false);
  });
});
