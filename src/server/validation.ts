import { RESERVED_SLUGS, SLUG_REGEX } from '../shared/constants';
import type { RobotsSetting } from '../shared/types';
import { normalizeDigits } from './util';

export class ValidationError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(message: string, fields?: Record<string, string>, status = 400) {
    super(message);
    this.name = 'ValidationError';
    this.status = status;
    this.fields = fields;
  }
}

// eslint-disable-next-line no-control-regex -- intentionally strips ASCII control characters from user input
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Normalizes user text and enforces a maximum length. */
export function cleanText(value: unknown, maxLength: number, multiline = false): string {
  let s = typeof value === 'string' ? value : value == null ? '' : String(value);
  s = s.replace(/\r\n?/g, '\n');
  if (!multiline) s = s.replace(/\s+/g, ' ');
  s = s.replace(CONTROL_CHARS, '');
  s = s.trim();
  return s.slice(0, maxLength);
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 2 && slug.length <= 80 && SLUG_REGEX.test(slug);
}

export function validateSlug(value: unknown, { reserved = false } = {}): string {
  const slug = cleanText(value, 120).toLowerCase();
  if (!isValidSlug(slug)) {
    throw new ValidationError('نامک (slug) نامعتبر است.', {
      slug: 'نامک فقط می‌تواند شامل حروف کوچک انگلیسی، اعداد و خط تیره باشد (۲ تا ۸۰ کاراکتر).',
    });
  }
  if (reserved && RESERVED_SLUGS.has(slug)) {
    throw new ValidationError('این نامک رزرو شده است.', {
      slug: 'این نامک با مسیرهای سیستمی سایت تداخل دارد. نامک دیگری انتخاب کنید.',
    });
  }
  return slug;
}

export function validateRequired(value: unknown, field: string, message: string, maxLength: number, multiline = false): string {
  const result = cleanText(value, maxLength, multiline);
  if (!result) throw new ValidationError(message, { [field]: message });
  return result;
}

/**
 * Accepts only absolute http(s) URLs. Returns '' for empty input unless required.
 */
export function validateHttpUrl(value: unknown, opts: { required?: boolean; field?: string; maxLength?: number } = {}): string {
  const field = opts.field ?? 'url';
  const raw = cleanText(value, opts.maxLength ?? 600);
  if (!raw) {
    if (opts.required) throw new ValidationError('نشانی اینترنتى الزامی است.', { [field]: 'نشانی اینترنتی را وارد کنید.' });
    return '';
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new ValidationError('نشانی اینترنتی نامعتبر است.', { [field]: 'نشانی اینترنتی معتبر وارد کنید (با https:// شروع شود).' });
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ValidationError('نشانی اینترنتی نامعتبر است.', { [field]: 'فقط نشانی‌های http یا https پذیرفته می‌شوند.' });
  }
  if (!parsed.hostname || parsed.username || parsed.password) {
    throw new ValidationError('نشانی اینترنتی نامعتبر است.', { [field]: 'نشانی اینترنتی معتبر وارد کنید.' });
  }
  return parsed.toString();
}

/** External image URLs must be valid HTTPS URLs. */
export function validateHttpsImageUrl(value: unknown): string {
  const raw = cleanText(value, 1000);
  if (!raw) throw new ValidationError('نشانی تصویر الزامی است.', { url: 'نشانی تصویر را وارد کنید.' });
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new ValidationError('نشانی تصویر نامعتبر است.', { url: 'نشانی تصویر معتبر وارد کنید.' });
  }
  if (parsed.protocol !== 'https:') {
    throw new ValidationError('نشانی تصویر باید با https شروع شود.', { url: 'نشانی تصویر باید از نوع HTTPS باشد.' });
  }
  if (!parsed.hostname || parsed.username || parsed.password || parsed.hostname.length > 253) {
    throw new ValidationError('نشانی تصویر نامعتبر است.', { url: 'نشانی تصویر معتبر وارد کنید.' });
  }
  return parsed.toString();
}

/** Canonical URLs may be absolute http(s) or a root-relative path. */
export function validateCanonical(value: unknown): string {
  const raw = cleanText(value, 600);
  if (!raw) return '';
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    if (/[\s<>"']/.test(raw)) throw new ValidationError('نشانی کارنیکال نامعتبر است.', { canonical_url: 'نشانی کارنیکال نامعتبر است.' });
    return raw;
  }
  return validateHttpUrl(raw, { field: 'canonical_url' });
}

export const ROBOTS_SET: RobotsSetting[] = ['index,follow', 'index,nofollow', 'noindex,follow', 'noindex,nofollow'];

export function validateRobots(value: unknown, fallback: RobotsSetting = 'index,follow'): RobotsSetting {
  return ROBOTS_SET.includes(value as RobotsSetting) ? (value as RobotsSetting) : fallback;
}

/** Normalizes an Iranian phone number (mobile or landline) to ASCII digits. */
export function normalizePhone(value: unknown): string {
  let s = normalizeDigits(String(value ?? '')).replace(/[\s\-()]/g, '');
  if (s.startsWith('+98')) s = '0' + s.slice(3);
  else if (s.startsWith('0098')) s = '0' + s.slice(4);
  else if (s.startsWith('98') && s.length === 12) s = '0' + s.slice(2);
  return s;
}

export function isValidIranianPhone(phone: string): boolean {
  // Mobile: 09xxxxxxxxx (11 digits) — Landline: 0 + area code + subscriber number (10..11 digits)
  if (phone.startsWith('09')) return /^09\d{9}$/.test(phone);
  return /^0[1-8]\d{8,9}$/.test(phone);
}

export function validateEmail(value: unknown, required = false): string {
  const email = cleanText(value, 200).toLowerCase();
  if (!email) {
    if (required) throw new ValidationError('نشانی ایمیل الزامی است.', { email: 'نشانی ایمیل را وارد کنید.' });
    return '';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new ValidationError('نشانی ایمیل نامعتبر است.', { email: 'نشانی ایمیل معتبر وارد کنید.' });
  }
  return email;
}

export function validateDateTime(value: unknown): string | null {
  const raw = cleanText(value, 40);
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) {
    throw new ValidationError('تاریخ انتشار نامعتبر است.', { published_at: 'تاریخ انتشار نامعتبر است.' });
  }
  return d.toISOString();
}

export function validateIdArray(value: unknown, maxItems = 30): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === 'string' && /^[a-zA-Z0-9_-]{6,40}$/.test(item) && !out.includes(item)) out.push(item);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function validateNumberArray(value: unknown, maxItems = 50): number[] {
  if (!Array.isArray(value)) return [];
  const out: number[] = [];
  for (const item of value) {
    const n = Number(item);
    if (Number.isInteger(n) && n > 0 && !out.includes(n)) out.push(n);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function validateStringArray(value: unknown, maxItems = 20, maxLength = 200): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    const s = cleanText(item, maxLength);
    if (s) out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function validateOptionalMediaId(value: unknown): string | null {
  if (value == null || value === '') return null;
  const s = String(value);
  if (!/^[a-zA-Z0-9_-]{6,40}$/.test(s)) {
    throw new ValidationError('شناسه تصویر نامعتبر است.', { image: 'تصویر انتخاب‌شده نامعتبر است.' });
  }
  return s;
}

export function parsePositiveInt(value: unknown, fallback: number): number {
  const n = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function validateStatus(value: unknown): 'draft' | 'published' {
  return value === 'published' ? 'published' : 'draft';
}

export function getClientIp(headers: Headers): string {
  return (
    headers.get('cf-connecting-ip') ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip') ||
    'unknown'
  ).slice(0, 100);
}
