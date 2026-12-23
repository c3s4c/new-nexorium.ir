import { CONTACT_SUCCESS_MESSAGE } from '../shared/constants';
import type { D1Database } from './env';
import { nowIso, sha256Hex } from './util';
import {
  ValidationError,
  cleanText,
  isValidIranianPhone,
  normalizePhone,
  validateEmail,
} from './validation';

export interface ContactResult {
  ok: boolean;
  status: number;
  message?: string;
  error?: string;
  fields?: Record<string, string>;
}

export interface ValidContact {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
}

/** Validates raw contact-form input. Throws ValidationError with per-field messages. */
export function validateContactInput(raw: Record<string, unknown>): ValidContact {
  const fields: Record<string, string> = {};
  const name = cleanText(raw.name, 120);
  if (name.length < 2) fields.name = 'نام و نام خانوادگی را کامل وارد کنید.';

  const phone = normalizePhone(raw.phone);
  if (!phone) fields.phone = 'شماره تلفن را وارد کنید.';
  else if (!isValidIranianPhone(phone)) fields.phone = 'شماره تلفن معتبر نیست. نمونه صحیح: ۰۹۱۲۳۴۵۶۷۸۹';

  let email = '';
  try {
    email = validateEmail(raw.email, false);
  } catch {
    fields.email = 'نشانی ایمیل معتبر نیست.';
  }

  const subject = cleanText(raw.subject, 200);
  if (subject.length < 2) fields.subject = 'موضوع پیام را وارد کنید.';

  const message = cleanText(raw.message, 4000, true);
  if (message.length < 5) fields.message = 'متن پیام را کاملتر بنویسید (حداقل ۵ کاراکتر).';
  else if (message.length > 4000) fields.message = 'متن پیام بیش از حد طولانی است (حداکثر ۴۰۰۰ کاراکتر).';

  if (Object.keys(fields).length) {
    throw new ValidationError('لطفاً خطاهای فرم را برطرف کنید.', fields);
  }
  return { name, phone, email, subject, message };
}

export async function submitContact(
  db: D1Database,
  raw: Record<string, unknown>,
  ip: string,
  options: { skipRateLimit?: boolean } = {}
): Promise<ContactResult> {
  // Honeypot: bots fill every field. Pretend success without storing anything.
  const honeypot = cleanText(raw.website, 200);
  if (honeypot) {
    return { ok: true, status: 200, message: CONTACT_SUCCESS_MESSAGE };
  }

  let input: ValidContact;
  try {
    input = validateContactInput(raw);
  } catch (err) {
    if (err instanceof ValidationError) {
      return { ok: false, status: 422, error: err.message, fields: err.fields };
    }
    throw err;
  }

  // Basic content spam protection: too many links in one message.
  const linkCount = (input.message.match(/https?:\/\/|www\./gi) ?? []).length;
  if (linkCount > 3) {
    return {
      ok: false,
      status: 422,
      error: 'ارسال بیش از سه پیوند در یک پیام مجاز نیست. لطفاً متن پیام را ویرایش کنید.',
      fields: { message: 'تعداد پیوندهای متن پیام زیاد است.' },
    };
  }

  const ipHash = (await sha256Hex(`${ip}|nexorium-contact`)).slice(0, 32);
  const now = Date.now();
  const tenMinAgo = new Date(now - 10 * 60 * 1000).toISOString();
  const dayAgo = new Date(now - 24 * 3600 * 1000).toISOString();

  if (!options.skipRateLimit) {
    const [shortRow, dayRow] = await Promise.all([
      db
        .prepare('SELECT COUNT(*) AS cnt FROM contact_messages WHERE ip_hash = ? AND created_at > ?')
        .bind(ipHash, tenMinAgo)
        .first<{ cnt: number }>(),
      db
        .prepare('SELECT COUNT(*) AS cnt FROM contact_messages WHERE ip_hash = ? AND created_at > ?')
        .bind(ipHash, dayAgo)
        .first<{ cnt: number }>(),
    ]);
    if (Number(shortRow?.cnt ?? 0) >= 3 || Number(dayRow?.cnt ?? 0) >= 12) {
      return {
        ok: false,
        status: 429,
        error: 'تعداد پیام‌های ارسالی شما بیش از حد مجاز است. لطفاً چند دقیقه دیگر دوباره تلاش کنید.',
      };
    }
  }

  // Duplicate protection: same phone + same text within 10 minutes.
  const duplicate = await db
    .prepare('SELECT id FROM contact_messages WHERE phone = ? AND message = ? AND created_at > ? LIMIT 1')
    .bind(input.phone, input.message, tenMinAgo)
    .first<{ id: number }>();
  if (duplicate) {
    return {
      ok: false,
      status: 409,
      error: 'این پیام پیش‌تر ثبت شده است. در صورت نیاز پیام جدیدی بنویسید.',
    };
  }

  const iso = new Date(now).toISOString();
  await db
    .prepare(
      `INSERT INTO contact_messages (name, phone, email, subject, message, status, ip_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'new', ?, ?, ?)`
    )
    .bind(input.name, input.phone, input.email, input.subject, input.message, ipHash, iso, iso)
    .run();

  return { ok: true, status: 201, message: CONTACT_SUCCESS_MESSAGE };
}

export { nowIso };
