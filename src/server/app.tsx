/** @jsxImportSource hono/jsx */
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { CONTACT_SUCCESS_MESSAGE } from '../shared/constants';
import { adminApi } from './api/admin';
import { submitContact } from './contact';
import type { AppEnv } from './env';
import { loadLayoutData, mediaRoutes, publicRoutes, renderNotFound, seoRoutes } from './routes/public';
import { ErrorPage } from './views/pages';
import { Layout, withDoctype } from './views/layout';
import { buildMeta } from './seo';
import { ValidationError, getClientIp } from './validation';

const PUBLIC_CSP = [
  "default-src 'self'",
  "img-src 'self' data: https:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const ADMIN_CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob: https:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

export const app = new Hono<AppEnv>();

// ---------------------------------------------------------------------------
// Security headers & default cache policy
// ---------------------------------------------------------------------------
app.use('*', async (c, next) => {
  await next();
  const url = new URL(c.req.url);
  const path = url.pathname;
  const headers = c.res.headers;
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  if (url.protocol === 'https:') {
    headers.set('Strict-Transport-Security', 'max-age=15552000');
  }
  if (!headers.has('Content-Security-Policy')) {
    if (path.startsWith('/api')) headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    else if ((path === '/admin' || path.startsWith('/admin/')) && !path.startsWith('/admin/assets/')) headers.set('Content-Security-Policy', ADMIN_CSP);
    else if (!path.startsWith('/media/')) headers.set('Content-Security-Policy', PUBLIC_CSP);
  }
  if (path === '/admin' || path.startsWith('/admin/')) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'no-cache');
  } else if (!path.startsWith('/api') && !path.startsWith('/media/') && !headers.has('Cache-Control')) {
    headers.set('Cache-Control', path === '/' ? 'public, max-age=0, must-revalidate' : 'public, max-age=0, must-revalidate');
  }
});

// ---------------------------------------------------------------------------
// API body limits
// ---------------------------------------------------------------------------
const jsonLimitHandler = (c: any) => c.json({ error: 'حجم درخواست بیش از حد مجاز است.' }, 413);
app.use('/api/contact', bodyLimit({ maxSize: 32 * 1024, onError: jsonLimitHandler }));
app.use('/api/admin/*', bodyLimit({ maxSize: 2 * 1024 * 1024, onError: jsonLimitHandler }));

app.use('/contact', async (c, next) => {
  if (c.req.method !== 'POST') return next();
  return bodyLimit({ maxSize: 64 * 1024, onError: async (ctx) => ctx.text('حجم درخواست بیش از حد مجاز است.', 413) })(c, next);
});

// ---------------------------------------------------------------------------
// Public JSON API
// ---------------------------------------------------------------------------
app.get('/api/health', (c) => c.json({ ok: true, service: 'nexorium', time: new Date().toISOString() }));

app.post('/api/contact', async (c) => {
  let body: Record<string, unknown>;
  try {
    const parsed = await c.req.json();
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return c.json({ error: 'ساختار درخواست نامعتبر است.' }, 400);
  }
  const result = await submitContact(c.env.DB, body, getClientIp(c.req.raw.headers));
  if (result.ok) {
    // Honeypot hits return 200 (silently discarded); real submissions return 201.
    return c.json({ ok: true, message: CONTACT_SUCCESS_MESSAGE }, result.status === 200 ? 200 : 201);
  }
  return c.json({ error: result.error, fields: result.fields }, result.status as 400 | 409 | 422 | 429);
});

// ---------------------------------------------------------------------------
// Admin API
// ---------------------------------------------------------------------------
app.route('/api/admin', adminApi);

// ---------------------------------------------------------------------------
// Admin SPA shell (static assets are served by Pages directly; deep links land here)
// ---------------------------------------------------------------------------
app.get('/admin/assets/*', (c) => c.env.ASSETS.fetch(c.req.raw));

async function serveAdminShell(c: any) {
  const url = new URL(c.req.url);
  const assetUrl = new URL('/admin/index.html', url.origin);
  const res = await c.env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET', headers: { Accept: 'text/html' } }));
  if (!res.ok) {
    return c.text('Admin application bundle was not found. Run `npm run build` before deploying.', 500);
  }
  return new Response(res.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  });
}

app.get('/admin', serveAdminShell);
app.get('/admin/*', serveAdminShell);

// ---------------------------------------------------------------------------
// Public SSR routes, media and SEO endpoints
// ---------------------------------------------------------------------------
app.route('/', seoRoutes);
app.route('/', mediaRoutes);
app.route('/', publicRoutes);

// ---------------------------------------------------------------------------
// 404
// ---------------------------------------------------------------------------
app.notFound(async (c) => {
  const path = new URL(c.req.url).pathname;
  if (path.startsWith('/api/')) return c.json({ error: 'مسیر مورد نظر یافت نشد.' }, 404);
  if (path === '/admin' || path.startsWith('/admin/')) return c.text('Not found', 404);
  return renderNotFound(c);
});

// ---------------------------------------------------------------------------
// Central error handler — never leaks stack traces or secrets to visitors
// ---------------------------------------------------------------------------
app.onError(async (err, c) => {
  const path = new URL(c.req.url).pathname;
  if (err instanceof ValidationError) {
    if (path.startsWith('/api/')) {
      return c.json({ error: err.message, ...(err.fields ? { fields: err.fields } : {}) }, err.status as 400 | 409 | 422);
    }
    return c.text(err.message, err.status as 400 | 409 | 422);
  }
  if (err instanceof HTTPException) {
    if (path.startsWith('/api/')) return c.json({ error: err.message || 'درخواست نامعتبر است.' }, err.status);
    return c.text(err.message || 'درخواست نامعتبر است.', err.status);
  }
  console.error('[unhandled]', path, err instanceof Error ? `${err.name}: ${err.message}` : 'unknown error');
  if (path.startsWith('/api/')) {
    return c.json({ error: 'خطای داخلی سرور. لطفاً بعداً دوباره تلاش کنید.' }, 500);
  }
  try {
    const layout = await loadLayoutData(c);
    const meta = buildMeta(
      {
        title: `خطای سرور | ${layout.settings.site_name}`,
        description: 'در پردازش درخواست مشکلی پیش آمد.',
        path,
        robots: 'noindex,nofollow',
      },
      layout.settings
    );
    return c.html(
      withDoctype(
        <Layout settings={layout.settings} meta={meta} currentPath="" footerPages={layout.footerPages}>
          <ErrorPage settings={layout.settings} />
        </Layout>
      ),
      500
    );
  } catch {
    return c.html(
      '<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>خطای سرور</title></head><body><h1>در پردازش درخواست مشکلی پیش آمد</h1><p>لطفاً چند لحظه دیگر دوباره تلاش کنید.</p></body></html>',
      500
    );
  }
});
