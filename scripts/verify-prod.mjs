// Read-only production verification for a deployed Nexorium site.
// Usage: BASE_URL=https://new-nexorium-ir.pages.dev node scripts/verify-prod.mjs [--provision]
// With --provision and a fresh database, creates the first admin from admin-credentials.production.local.txt
// through the one-time SETUP_TOKEN flow. Secrets are never printed.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE = (process.env.BASE_URL || process.argv.find((a) => a.startsWith('http')) || 'https://nexorium.ir').replace(/\/+$/, '');
const SITE = 'https://nexorium.ir';
const PROVISION = process.argv.includes('--provision');
const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok });
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${extra && !ok ? ` — ${extra}` : ''}`);
};

function readEnvFile(path) {
  const out = {};
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#') || !line.includes('=')) continue;
    out[line.slice(0, line.indexOf('=')).trim()] = line.slice(line.indexOf('=') + 1).trim();
  }
  return out;
}

async function get(path, init) {
  const res = await fetch(BASE + path, { redirect: 'manual', ...init });
  const text = await res.text();
  return { res, status: res.status, text, headers: res.headers };
}

console.log(`\nVerifying production deployment at ${BASE}\n`);

const home = await get('/');
check('Homepage returns 200 HTML with SSR content and doctype', home.status === 200 && home.text.startsWith('<!DOCTYPE html>') && home.text.includes('Technology Beyond Limits.'));
check('Homepage has Vazirmatn font, stylesheet and self-hosted assets', home.text.includes('/css/site.css') && home.text.includes('/fonts/vazirmatn-arabic-wght-normal.woff2'));
check('Homepage canonical points to https://nexorium.ir/', home.text.includes('<link rel="canonical" href="https://nexorium.ir/"/>') || home.text.includes('<link rel="canonical" href="https://nexorium.ir/"'));
check('Homepage contains seeded products, projects and posts from production D1', ['کیت فلاشر خودرو', 'دیاگ خودرو', 'NexoPaste', 'پرپر | Parpar', 'چرا مهندسی الکترونیک'].every((m) => home.text.includes(m)));

for (const path of ['/about', '/services', '/services/digital', '/services/electronics', '/services/automotive', '/services/nexo-service', '/products', '/products/car-flasher-kit', '/projects', '/projects/nexopaste', '/projects/parpar', '/blog', '/blog/electronics-engineering-in-smart-products', '/blog/from-idea-to-digital-product', '/contact']) {
  const r = await get(path);
  check(`SSR route ${path}`, r.status === 200 && r.text.includes('<title>') && r.text.includes('rel="canonical"'), `status ${r.status}`);
}

const robots = await get('/robots.txt');
check('robots.txt disallows /admin and references sitemap', robots.status === 200 && robots.text.includes('Disallow: /admin') && robots.text.includes(`${SITE}/sitemap.xml`));
const sitemap = await get('/sitemap.xml');
check('sitemap.xml lists seeded published URLs', sitemap.status === 200 && sitemap.text.includes(`${SITE}/products/car-flasher-kit`) && sitemap.text.includes(`${SITE}/blog/from-idea-to-digital-product`));
const rss = await get('/rss.xml');
check('RSS feed is served with posts', rss.status === 200 && rss.text.includes('<rss version="2.0"') && rss.text.includes('از ایده تا محصول'));

const admin = await get('/admin');
check('Admin shell served at /admin with noindex', admin.status === 200 && admin.text.includes('<div id="root">') && (admin.headers.get('x-robots-tag') || '').includes('noindex'));
const adminDeep = await get('/admin/products');
check('Admin deep links serve the SPA shell', adminDeep.status === 200 && adminDeep.text.includes('<div id="root">'));
const adminAsset = admin.text.match(/src="(\/admin\/assets\/[^"]+\.js)"/);
if (adminAsset) {
  const js = await get(adminAsset[1]);
  check('Admin JS bundle is reachable', js.status === 200 && (js.headers.get('content-type') || '').includes('javascript'));
} else {
  check('Admin bundle reference present', false);
}
const adminCss = admin.text.match(/href="(\/admin\/assets\/[^"]+\.css)"/);
if (adminCss) {
  const css = await get(adminCss[1]);
  check('Admin CSS bundle is reachable', css.status === 200 && (css.headers.get('cache-control') || '').includes('immutable'));
} else {
  check('Admin CSS bundle reference present', false);
}

const notFound = await get('/definitely-not-a-page');
check('Unknown URLs return 404 with noindex', notFound.status === 404 && notFound.text.includes('noindex,follow'));
const apiHealth = await get('/api/health');
check('API health endpoint responds', apiHealth.status === 200 && apiHealth.text.includes('"ok":true'));
check('Admin API requires authentication', (await get('/api/admin/dashboard')).status === 401);

// Static asset caching headers
const css = await get('/css/site.css');
check('Static CSS served with long-lived cache headers', css.status === 200 && /max-age=\d+/.test(css.headers.get('cache-control') || ''));
const font = await get('/fonts/vazirmatn-arabic-wght-normal.woff2');
check('Self-hosted Vazirmatn font served', font.status === 200);
const og = await get('/og-default.png');
check('Default Open Graph image served', og.status === 200 && og.headers.get('content-type') === 'image/png');

const setupStatus = await get('/api/admin/setup/status');
let setup = null;
try {
  setup = JSON.parse(setupStatus.text);
} catch {
  /* ignore */
}
check('Setup status endpoint responds', setupStatus.status === 200 && typeof setup?.needsSetup === 'boolean');
console.log(`  info  setup: needsSetup=${setup?.needsSetup}, setupEnabled=${setup?.setupEnabled}`);

if (PROVISION) {
  const credsFile = process.env.PROD_CREDS_FILE || 'admin-credentials.production.local.txt';
  const creds = readEnvFile(resolve(credsFile));
  if (!creds.USERNAME || !creds.PASSWORD || !creds.SETUP_TOKEN) {
    check('Provisioning credentials file available', false, `missing values in ${credsFile}`);
  } else if (setup?.needsSetup) {
    if (!setup.setupEnabled) {
      check('SETUP_TOKEN secret is configured on the Pages project', false);
    } else {
      const r = await get('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: creds.SETUP_TOKEN, username: creds.USERNAME, password: creds.PASSWORD, display_name: 'مدیر نکسوریوم' }),
      });
      let json = null;
      try {
        json = JSON.parse(r.text);
      } catch {
        /* ignore */
      }
      check('One-time admin provisioning succeeds (201) and returns a session', r.status === 201 && Boolean(json?.csrfToken) && Boolean(r.headers.getSetCookie?.().length), `status ${r.status}`);
    }
  } else {
    console.log('  info  admin already provisioned; skipping setup');
  }

  if (creds.USERNAME && creds.PASSWORD) {
    const again = await get('/api/admin/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: creds.SETUP_TOKEN || 'invalid', username: 'x', password: 'invalid-password-123' }),
    });
    check('Setup endpoint is closed after admin exists (403)', again.status === 403, `status ${again.status}`);

    const login = await get('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: creds.USERNAME, password: creds.PASSWORD }),
    });
    let loginJson = null;
    try {
      loginJson = JSON.parse(login.text);
    } catch {
      /* ignore */
    }
    check('Production admin login succeeds', login.status === 200 && Boolean(loginJson?.csrfToken));
    const setCookies = login.headers.getSetCookie?.() ?? [];
    const session = setCookies.find((c) => c.startsWith('nex_admin_session='));
    check('Production session cookie is HttpOnly, Secure and SameSite=Lax', Boolean(session && /HttpOnly/i.test(session) && /Secure/i.test(session) && /SameSite=Lax/i.test(session)), session ? 'cookie flags mismatch' : 'no cookie');
    if (loginJson?.csrfToken) {
      const cookie = setCookies.map((c) => c.split(';')[0]).join('; ');
      const dashboard = await get('/api/admin/dashboard', { headers: { Cookie: cookie } });
      let dash = null;
      try {
        dash = JSON.parse(dashboard.text);
      } catch {
        /* ignore */
      }
      check('Authenticated production dashboard reads D1 (seeded counts)', dashboard.status === 200 && dash?.stats?.publishedProducts >= 2 && dash?.stats?.projects >= 2 && dash?.stats?.publishedPosts >= 2);
      const logout = await get('/api/admin/logout', { method: 'POST', headers: { Cookie: cookie, 'X-CSRF-Token': loginJson.csrfToken } });
      check('Logout succeeds and revokes session', logout.status === 200 && (await get('/api/admin/me', { headers: { Cookie: cookie } })).status === 401);
    }
  }
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} production checks passed`);
if (failed.length) {
  for (const f of failed) console.log(` - FAILED: ${f.name}`);
  process.exit(1);
}
