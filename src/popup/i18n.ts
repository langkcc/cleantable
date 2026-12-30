export function t(key: string, substitutions?: string | string[], fallback = key): string {
  try {
    if (typeof chrome !== 'undefined' && chrome.i18n?.getMessage) {
      const msg = chrome.i18n.getMessage(key, substitutions);
      if (msg) return msg;
    }
  } catch {
    // Fall back when running outside the extension runtime.
  }
  return fallback;
}

export function applyStaticI18n(doc: Document = document): void {
  try {
    if (typeof chrome !== 'undefined' && chrome.i18n?.getUILanguage) {
      const lang = chrome.i18n.getUILanguage();
      if (lang) doc.documentElement.lang = lang;
    }
  } catch {
    // Keep default <html lang="en">.
  }

  for (const el of doc.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.dataset.i18n;
    if (!key) continue;
    const translated = t(key, undefined, el.textContent ?? '');
    if (translated) el.textContent = translated;
  }
}
