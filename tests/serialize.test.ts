import { describe, expect, it } from 'vitest';
import { toCsv, toTsv } from '../src/core/serialize';

describe('toCsv', () => {
  it('prepends UTF-8 BOM and uses CRLF line endings by default', () => {
    const csv = toCsv([
      ['Name', 'Age'],
      ['Alice', '30'],
      ['Bob', '25'],
    ]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toBe('\uFEFFName,Age\r\nAlice,30\r\nBob,25');
  });

  it('can omit the BOM', () => {
    expect(toCsv([['a', 'b']], { bom: false })).toBe('a,b');
  });

  it('returns an empty string for an empty matrix', () => {
    expect(toCsv([])).toBe('');
  });

  it('escapes commas, quotes and newlines per RFC 4180', () => {
    const csv = toCsv(
      [
        ['a,b', 'say "hi"', 'line1\nline2', 'cr\rhere'],
        ['plain', '"quoted"', 'multi\nline\ncell', ''],
      ],
      { bom: false },
    );
    expect(csv).toBe(
      '"a,b","say ""hi""","line1\nline2","cr\rhere"\r\nplain,"""quoted""","multi\nline\ncell",',
    );
  });

  it('protects leading-zero strings with Excel text formula by default', () => {
    const csv = toCsv(
      [
        ['code', 'zip'],
        ['01234', '007'],
      ],
      { bom: false },
    );
    expect(csv).toBe('code,zip\r\n="01234",="007"');
  });

  it('protects 12+ digit pure numbers from scientific notation', () => {
    const csv = toCsv([['id'], ['123456789012'], ['12345678901234567890']], { bom: false });
    expect(csv).toBe('id\r\n="123456789012"\r\n="12345678901234567890"');
  });

  it('does not protect 0, decimals, negative numbers or short integers', () => {
    const csv = toCsv(
      [['0', '0.25', '-0123', '123', '0123.5', '00123x', '12345678901']],
      { bom: false },
    );
    expect(csv).toBe('0,0.25,-0123,123,0123.5,00123x,12345678901');
  });

  it('respects protectLeadingZeros: false', () => {
    const csv = toCsv([['01234', '123456789012']], { bom: false, protectLeadingZeros: false });
    expect(csv).toBe('01234,123456789012');
  });

  it('keeps protection output Excel-friendly without extra CSV quoting', () => {
    const csv = toCsv([['01234']], { bom: false });
    expect(csv).toBe('="01234"');
    expect(csv.startsWith('"')).toBe(false);
  });
});

describe('toTsv', () => {
  it('joins cells with tabs and rows with newlines', () => {
    expect(
      toTsv([
        ['Name', 'Email'],
        ['Alice', 'alice@example.com'],
      ]),
    ).toBe('Name\tEmail\nAlice\talice@example.com');
  });

  it('replaces tabs and newlines inside cells with spaces', () => {
    expect(toTsv([['a\tb', 'c\nd', 'e\r\nf']])).toBe('a b\tc d\te f');
  });

  it('returns an empty string for an empty matrix', () => {
    expect(toTsv([])).toBe('');
  });
});
