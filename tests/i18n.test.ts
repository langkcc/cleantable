import { describe, expect, it } from 'vitest';
import en from '../public/_locales/en/messages.json';
import zh from '../public/_locales/zh_CN/messages.json';
import manifest from '../public/manifest.json';

type LocaleMessages = Record<string, { message: string; description?: string }>;

describe('Chrome i18n (_locales)', () => {
  const enMsgs = en as LocaleMessages;
  const zhMsgs = zh as LocaleMessages;

  it('has identical non-empty message keys in en and zh_CN', () => {
    const enKeys = Object.keys(enMsgs).sort();
    const zhKeys = Object.keys(zhMsgs).sort();
    expect(zhKeys).toEqual(enKeys);

    for (const key of enKeys) {
      expect(enMsgs[key].message.trim().length, `en.${key}`).toBeGreaterThan(0);
      expect(zhMsgs[key].message.trim().length, `zh_CN.${key}`).toBeGreaterThan(0);
    }
  });

  it('keeps Chrome Web Store short descriptions within 132 characters', () => {
    expect(enMsgs.extDescription.message.length).toBeLessThanOrEqual(132);
    expect(zhMsgs.extDescription.message.length).toBeLessThanOrEqual(132);
  });

  it('wires manifest.json to __MSG_*__ keys with default_locale en', () => {
    expect(manifest.default_locale).toBe('en');
    expect(manifest.name).toBe('__MSG_extName__');
    expect(manifest.description).toBe('__MSG_extDescription__');
    expect(manifest.action?.default_title).toBe('__MSG_actionTitle__');
  });
});
