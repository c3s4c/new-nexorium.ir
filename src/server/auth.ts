import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { ADMIN_SESSION_HOURS } from '../shared/constants';
import type { AdminContext, AppEnv, D1Database } from './env';
import { addHours, nowIso, randomToken, sha256Hex, timingSafeEqual, toBase64Url } from './util';

export const SESSION_COOKIE = 'nex_admin_session';
const PBKDF2_ITERATIONS = 100_000; // Cloudflare Workers WebCrypto caps PBKDF2 at 100,000 iterations
const HASH_SCHEME = 'pbkdf2_sha256';
// Well-formed but unusable hash used to equalize timing when the username does not exist.
const DUMMY_HASH = `${HASH_SCHEME}$${PBKDF2_ITERATIONS}$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`;

function fromBase64Url(value: string): Uint8Array {
  let s = value.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const binary = atob(s);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function derivePassword(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as unknown as BufferSource, iterations },
    key,
    256
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const derived = await derivePassword(password, salt, PBKDF2_ITERATIONS);
  return `${HASH_SCHEME}$${PBKDF2_ITERATIONS}$${toBase64Url(salt)}$${toBase64Url(derived)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    const parts = stored.split('$');
    if (parts.length !== 4 || parts[0] !== HASH_SCHEME) return false;
    const iterations = Number.parseInt(parts[1], 10);
    if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 100_000) return false;
    const salt = fromBase64Url(parts[2]);
    const expected = parts[3];
    const derived = await derivePassword(password, salt, iterations);
    return timingSafeEqual(toBase64Url(derived), expected);
  } catch {
    return false;
  }
}

/** Runs a real PBKDF2 derivation even for unknown usernames (timing equalization). */
export async function burnPasswordTime(password: string): Promise<void> {
  try {
    await verifyPassword(password, DUMMY_HASH);
  } catch {
    /* ignore */
  }
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== 'string') return 'رمز عبور نامعتبر است.';
  if (password.length < 12) return 'رمز عبور باید حداقل ۱۲ کاراکتر باشد.';
  if (password.length > 200) return 'رمز عبور نمی‌تواند بیش از ۲۰۰ کاراکتر باشد.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'رمز عبور باید شامل حروف انگلیسی و اعداد باشد.';
  return null;
}

export function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_.-]{3,32}$/.test(username);
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------
export interface CreatedSession {
  token: string;
  csrfToken: string;
  expiresAt: string;
}

export async function createSession(
  db: D1Database,
  adminId: number,
  ip: string,
  userAgent: string
): Promise<CreatedSession> {
  const token = randomToken(32);
  const id = await sha256Hex(token);
  const csrfToken = randomToken(24);
  const now = new Date();
  const createdAt = now.toISOString();
  const expiresAt = addHours(now, ADMIN_SESSION_HOURS);
  await db
    .prepare(
      'INSERT INTO sessions (id, admin_id, csrf_token, expires_at, created_at, last_seen_at, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .bind(id, adminId, csrfToken, expiresAt, createdAt, createdAt, ip.slice(0, 100), userAgent.slice(0, 300))
    .run();
  // Opportunistic cleanup of expired sessions.
  await db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(createdAt).run();
  return { token, csrfToken, expiresAt };
}

export async function getAdminFromSession(db: D1Database, token: string): Promise<AdminContext | null> {
  if (!token || token.length < 20 || token.length > 200) return null;
  const sessionId = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT s.id AS session_id, s.csrf_token, s.expires_at, a.id AS admin_id, a.username, a.display_name
       FROM sessions s JOIN admins a ON a.id = s.admin_id
       WHERE s.id = ? AND s.expires_at > ?`
    )
    .bind(sessionId, nowIso())
    .first<{
      session_id: string;
      csrf_token: string;
      expires_at: string;
      admin_id: number;
      username: string;
      display_name: string;
    }>();
  if (!row) return null;
  await db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').bind(nowIso(), sessionId).run();
  return {
    id: row.admin_id,
    username: row.username,
    display_name: row.display_name,
    sessionId: row.session_id,
    csrfToken: row.csrf_token,
  };
}

function isSecureRequest(c: Context): boolean {
  const url = new URL(c.req.url);
  if (url.protocol === 'https:') return true;
  // Production hostnames are always HTTPS; only plain-HTTP local development is exempt.
  return !['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname);
}

export function setSessionCookie(c: Context, token: string): void {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isSecureRequest(c),
    sameSite: 'Lax',
    path: '/',
    maxAge: ADMIN_SESSION_HOURS * 3600,
  });
}

export function clearSessionCookie(c: Context): void {
  deleteCookie(c, SESSION_COOKIE, {
    path: '/',
    httpOnly: true,
    secure: isSecureRequest(c),
    sameSite: 'Lax',
  });
}

export async function destroySession(db: D1Database, sessionId: string): Promise<void> {
  await db.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run();
}

/** Server-side authorization + CSRF protection for every /api/admin route behind it. */
export const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) {
    return c.json({ error: 'احراز هویت لازم است.' }, 401);
  }
  const admin = await getAdminFromSession(c.env.DB, token);
  if (!admin) {
    clearSessionCookie(c);
    return c.json({ error: 'نشست شما منقضی شده است. لطفاً دوباره وارد شوید.' }, 401);
  }

  const method = c.req.method.toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = c.req.header('x-csrf-token') ?? '';
    if (!csrf || !timingSafeEqual(csrf, admin.csrfToken)) {
      return c.json({ error: 'توکن امنیتی درخواست نامعتبر است. صفحه را بازخوانی کرده و دوباره تلاش کنید.' }, 403);
    }
    const origin = c.req.header('origin');
    if (origin) {
      try {
        const o = new URL(origin);
        const u = new URL(c.req.url);
        if (o.host !== u.host) return c.json({ error: 'مبدأ درخواست نامعتبر است.' }, 403);
      } catch {
        return c.json({ error: 'مبدأ درخواست نامعتبر است.' }, 403);
      }
    }
  }

  c.set('admin', admin);
  await next();
});

// ---------------------------------------------------------------------------
// Login throttling
// ---------------------------------------------------------------------------
export interface LoginRateResult {
  blocked: boolean;
  retryAfterMinutes: number;
}

export async function checkLoginRateLimit(db: D1Database, ip: string, username: string): Promise<LoginRateResult> {
  const windowStart = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const [ipRow, userRow] = await Promise.all([
    db
      .prepare('SELECT COUNT(*) AS cnt FROM login_attempts WHERE ip = ? AND success = 0 AND created_at > ?')
      .bind(ip, windowStart)
      .first<{ cnt: number }>(),
    db
      .prepare('SELECT COUNT(*) AS cnt FROM login_attempts WHERE username = ? AND success = 0 AND created_at > ?')
      .bind(username.toLowerCase(), windowStart)
      .first<{ cnt: number }>(),
  ]);
  const blocked = Number(ipRow?.cnt ?? 0) >= 15 || Number(userRow?.cnt ?? 0) >= 7;
  return { blocked, retryAfterMinutes: 15 };
}

export async function recordLoginAttempt(db: D1Database, ip: string, username: string, success: boolean): Promise<void> {
  const now = nowIso();
  await db
    .prepare('INSERT INTO login_attempts (ip, username, success, created_at) VALUES (?, ?, ?, ?)')
    .bind(ip.slice(0, 100), username.toLowerCase().slice(0, 64), success ? 1 : 0, now)
    .run();
  if (success) {
    // A successful login clears recent failures for this IP/username, then drops stale attempts.
    await db.prepare('DELETE FROM login_attempts WHERE success = 0 AND (ip = ? OR username = ?)').bind(ip.slice(0, 100), username.toLowerCase().slice(0, 64)).run();
    const cutoff = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    await db.prepare('DELETE FROM login_attempts WHERE created_at < ?').bind(cutoff).run();
  }
}
