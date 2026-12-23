import { describe, expect, it } from 'vitest';
import {
  ValidationError,
  cleanText,
  isValidIranianPhone,
  isValidSlug,
  normalizePhone,
  validateCanonical,
  validateEmail,
  validateHttpsImageUrl,
  validateHttpUrl,
  validateRobots,
  validateSlug,
} from '../../src/server/validation';
import { escapeLike, normalizeDigits, timingSafeEqual } from '../../src/server/util';

describe('slug validation', () => {
  it('accepts clean lowercase slugs', () => {
    expect(isValidSlug('car-flasher-kit')).toBe(true);
    expect(isValidSlug('nexopaste')).toBe(true);
    expect(validateSlug('  My-Post  ')).toBe('my-post');
  });
  it('rejects invalid slugs', () => {
    for (const bad of ['', 'a', 'Hello World', 'نامک-فارسی', 'a_b', '-lead', 'trail-', 'double--dash', 'a/b']) {
      expect(isValidSlug(bad), bad).toBe(false);
    }
    expect(() => validateSlug('about', { reserved: true })).toThrow(ValidationError);
    expect(validateSlug('about')).toBe('about');
  });
});

describe('URL validation', () => {
  it('accepts http(s) URLs and rejects dangerous schemes', () => {
    expect(validateHttpUrl('https://nexopaste.nexorium.ir/')).toBe('https://nexopaste.nexorium.ir/');
    expect(validateHttpUrl('http://example.com/a?b=1')).toContain('http://example.com/');
    expect(validateHttpUrl('')).toBe('');
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'ftp://example.com', '//example.com', 'https://user:pass@example.com', 'not a url']) {
      expect(() => validateHttpUrl(bad), bad).toThrow(ValidationError);
    }
    expect(() => validateHttpUrl('', { required: true })).toThrow(ValidationError);
  });

  it('requires HTTPS for external images', () => {
    expect(validateHttpsImageUrl('https://cdn.example.com/a.webp')).toBe('https://cdn.example.com/a.webp');
    expect(() => validateHttpsImageUrl('http://cdn.example.com/a.webp')).toThrow(ValidationError);
    expect(() => validateHttpsImageUrl('javascript:alert(1)')).toThrow(ValidationError);
    expect(() => validateHttpsImageUrl('')).toThrow(ValidationError);
  });

  it('validates canonical overrides', () => {
    expect(validateCanonical('')).toBe('');
    expect(validateCanonical('/products/car-flasher-kit')).toBe('/products/car-flasher-kit');
    expect(validateCanonical('https://nexorium.ir/about')).toBe('https://nexorium.ir/about');
    expect(() => validateCanonical('//evil.example')).toThrow(ValidationError);
    expect(() => validateCanonical('javascript:alert(1)')).toThrow(ValidationError);
  });
});

describe('contact input validation helpers', () => {
  it('normalizes Persian and Arabic digits', () => {
    expect(normalizeDigits('۰۹۹۹۳۰۱۹۶۶۹')).toBe('09993019669');
    expect(normalizeDigits('٠٩٩٩')).toBe('0999');
  });
  it('normalizes Iranian phone numbers', () => {
    expect(normalizePhone('۰۹۹۹ ۳۰۱ ۹۶۶۹')).toBe('09993019669');
    expect(normalizePhone('+98 999 301 9669')).toBe('09993019669');
    expect(normalizePhone('00989993019669')).toBe('09993019669');
    expect(normalizePhone('989993019669')).toBe('09993019669');
    expect(isValidIranianPhone('09993019669')).toBe(true);
    expect(isValidIranianPhone('02188776655')).toBe(true);
    expect(isValidIranianPhone('12345')).toBe(false);
    expect(isValidIranianPhone('0999301966')).toBe(false);
    expect(isValidIranianPhone('099930196699')).toBe(false);
  });
  it('validates emails', () => {
    expect(validateEmail('User@Example.COM')).toBe('user@example.com');
    expect(validateEmail('')).toBe('');
    expect(() => validateEmail('not-an-email')).toThrow(ValidationError);
  });
  it('sanitizes text and strips control characters', () => {
    expect(cleanText('  سلام\u0000   دنیا  ', 50)).toBe('سلام دنیا');
    expect(cleanText('a\nb\nc', 50, true)).toBe('a\nb\nc');
    expect(cleanText('x'.repeat(500), 10)).toHaveLength(10);
  });
});

describe('misc helpers', () => {
  it('escapes LIKE wildcards', () => {
    expect(escapeLike('100%_a\\b')).toBe('100\\%\\_a\\\\b');
  });
  it('validates robots values', () => {
    expect(validateRobots('noindex,follow')).toBe('noindex,follow');
    expect(validateRobots('nonsense')).toBe('index,follow');
  });
  it('compares strings in constant time semantics', () => {
    expect(timingSafeEqual('abc', 'abc')).toBe(true);
    expect(timingSafeEqual('abc', 'abd')).toBe(false);
    expect(timingSafeEqual('abc', 'abcd')).toBe(false);
  });
});
