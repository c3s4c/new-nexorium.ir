// End-to-end functional tests against a running local Pages dev server.
// Usage: start `npm run dev`, then run `npm run test:e2e`.
// Reads the local admin credentials from admin-credentials.local.txt and SETUP_TOKEN from .dev.vars (never prints them).
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8788';
const SITE = 'https://nexorium.ir';
const TS = Date.now().toString(36);
const SECRET_MARK = `ALERT_${TS}`;

// ---------------------------------------------------------------------------
// Test harness
// ---------------------------------------------------------------------------
let passed = 0;
const failures = [];
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failures.push({ name, message: err?.message || String(err) });
    console.log(`  FAIL  ${name}\n        ${err?.message || err}`);
  }
}
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function eq(actual, expected, message) {
  if (actual !== expected) throw new Error(`${message || 'assertion failed'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

function parseEnvFile(path) {
  const out = {};
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#') || !line.includes('=')) continue;
    const i = line.indexOf('=');
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return out;
}

const creds = parseEnvFile(resolve(ROOT, 'admin-credentials.local.txt'));
const devVars = parseEnvFile(resolve(ROOT, '.dev.vars'));
const SETUP_TOKEN = creds.SETUP_TOKEN || devVars.SETUP_TOKEN || '';
const USERNAME = creds.USERNAME || 'admin';
const PASSWORD = creds.PASSWORD || '';
assert(PASSWORD, 'admin-credentials.local.txt is missing PASSWORD (run the provisioning step first)');

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------
let cookies = new Map();
let csrf = '';

function storeCookies(res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  for (const raw of list) {
    const m = /^([^=]+)=([^;]*)/.exec(raw);
    if (!m) continue;
    if (m[2] === '') cookies.delete(m[1]);
    else cookies.set(m[1], m[2]);
  }
  return list;
}

async function pub(path, init = {}) {
  const res = await fetch(BASE + path, { redirect: 'manual', ...init });
  storeCookies(res);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* not JSON */
  }
  return { res, status: res.status, text, json, headers: res.headers };
}

async function admin(path, { method = 'GET', body, formData, csrfOverride, origin, rawCookie, noCookies = false, redirect } = {}) {
  const headers = {};
  if (origin) headers.Origin = origin;
  if (!['GET', 'HEAD'].includes(method)) {
    if (csrfOverride !== undefined) headers['X-CSRF-Token'] = csrfOverride;
    else if (csrf) headers['X-CSRF-Token'] = csrf;
  }
  const cookie = rawCookie ?? (noCookies ? '' : [...cookies].map(([k, v]) => `${k}=${v}`).join('; '));
  if (cookie) headers.Cookie = cookie;
  let payload;
  if (formData) payload = formData;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(BASE + `/api/admin${path}`, { method, headers, body: payload, redirect: redirect ?? 'manual' });
  const setCookies = storeCookies(res);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* not JSON */
  }
  return { res, status: res.status, text, json, headers: res.headers, setCookies };
}

function decodeEntities(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}
function meta(html, attr, name) {
  const re = new RegExp(`<meta[^>]*${attr}="${name}"[^>]*content="([^"]*)"`, 'i');
  const alt = new RegExp(`<meta[^>]*content="([^"]*)"[^>]*${attr}="${name}"`, 'i');
  const m = re.exec(html) || alt.exec(html);
  return m ? decodeEntities(m[1]) : null;
}
function extractTitle(html) {
  const m = /<title>([\s\S]*?)<\/title>/i.exec(html);
  return m ? decodeEntities(m[1].trim()) : null;
}
function extractCanonical(html) {
  const m = /<link rel="canonical" href="([^"]*)"/i.exec(html);
  return m ? decodeEntities(m[1]) : null;
}
function jsonLdBlocks(html) {
  const blocks = [];
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) blocks.push(JSON.parse(m[1]));
  return blocks;
}
function hasType(blocks, type) {
  return blocks.some((b) => JSON.stringify(b).includes(`"@type":"${type}"`));
}

const created = { products: [], projects: [], posts: [], pages: [], media: [], categories: [], tags: [], messages: [] };

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
console.log(`\nNexorium E2E tests against ${BASE}\n`);

const health = await fetch(`${BASE}/api/health`).catch(() => null);
if (!health || !health.ok) {
  console.error('Dev server is not reachable. Start it with `npm run dev` first.');
  process.exit(2);
}

// ---------------------------------------------------------------------------
console.log('Public website & SEO');
// ---------------------------------------------------------------------------
const titles = new Map();
const mainPages = [
  ['/', 'Technology Beyond Limits.', `${SITE}/`],
  ['/about', 'فناوری، در مسیر ایده تا اجرا', `${SITE}/about`],
  ['/services', 'راهکارهای فناورانه', `${SITE}/services`],
  ['/services/digital', 'Nexorium Digital', `${SITE}/services/digital`],
  ['/services/electronics', 'Nexorium Electronics', `${SITE}/services/electronics`],
  ['/services/automotive', 'Nexorium Automotive', `${SITE}/services/automotive`],
  ['/services/nexo-service', 'Nexo Service', `${SITE}/services/nexo-service`],
  ['/products', 'محصولات و تجهیزات نکسوریوم', `${SITE}/products`],
  ['/products/car-flasher-kit', 'کیت فلاشر خودرو', `${SITE}/products/car-flasher-kit`],
  ['/products/automotive-diagnostic-tool', 'دیاگ خودرو', `${SITE}/products/automotive-diagnostic-tool`],
  ['/projects', 'پروژه‌ها و محصولات دیجیتال', `${SITE}/projects`],
  ['/projects/nexopaste', 'NexoPaste', `${SITE}/projects/nexopaste`],
  ['/projects/parpar', 'پرپر', `${SITE}/projects/parpar`],
  ['/blog', 'وبلاگ نکسوریوم', `${SITE}/blog`],
  ['/blog/electronics-engineering-in-smart-products', 'چرا مهندسی الکترونیک', `${SITE}/blog/electronics-engineering-in-smart-products`],
  ['/blog/from-idea-to-digital-product', 'از ایده تا محصول', `${SITE}/blog/from-idea-to-digital-product`],
  ['/contact', 'ارتباط با ما', `${SITE}/contact`],
];

for (const [path, marker, canonical] of mainPages) {
  await test(`SSR page ${path} returns 200 with metadata, canonical, JSON-LD and expected content`, async () => {
    const { status, text, headers } = await pub(path);
    eq(status, 200, 'status');
    assert(text.startsWith('<!DOCTYPE html>'), 'HTML5 doctype missing (quirks mode)');
    assert(/<html[^>]*\blang="fa"[^>]*\bdir="rtl"/.test(text), 'html lang/dir missing');
    assert(text.includes(marker), `expected marker "${marker}" not found`);
    const title = extractTitle(text);
    const desc = meta(text, 'name', 'description');
    assert(title && title.length > 5, 'title missing');
    assert(desc && desc.length > 20, 'meta description missing');
    eq(meta(text, 'name', 'robots'), 'index,follow', 'robots meta');
    eq(extractCanonical(text), canonical, 'canonical');
    assert(meta(text, 'property', 'og:title'), 'og:title missing');
    assert(meta(text, 'property', 'og:image')?.startsWith('https://'), 'og:image missing or not absolute');
    assert(meta(text, 'name', 'twitter:card') === 'summary_large_image', 'twitter card missing');
    const blocks = jsonLdBlocks(text);
    assert(blocks.length > 0, 'JSON-LD missing');
    assert(hasType(blocks, 'BreadcrumbList') || path === '/', 'BreadcrumbList missing');
    eq((text.match(/<h1[\s>]/g) || []).length, 1, 'exactly one H1');
    assert(headers.get('x-content-type-options') === 'nosniff', 'nosniff header');
    assert((headers.get('content-security-policy') || '').includes("default-src 'self'"), 'CSP header');
    assert((headers.get('referrer-policy') || '').includes('strict-origin'), 'referrer policy');
    const key = `${title}::${desc}`;
    assert(!titles.has(key), `duplicate title+description with ${titles.get(key)}`);
    titles.set(key, path);
  });
}

await test('Homepage has single H1 with English slogan and Persian tagline, JSON-LD Organization/WebSite', async () => {
  const { text } = await pub('/');
  assert(/<h1[\s\S]*?Technology Beyond Limits\.[\s\S]*?توسعه فناوری، خلق راهکار، ساخت آینده\.[\s\S]*?<\/h1>/.test(text), 'H1 content');
  const blocks = jsonLdBlocks(text);
  assert(hasType(blocks, 'Organization'), 'Organization schema');
  assert(hasType(blocks, 'WebSite'), 'WebSite schema');
  eq(meta(text, 'name', 'description'), 'نکسوریوم؛ توسعه راهکارهای نرم‌افزاری، طراحی و تولید تجهیزات الکترونیکی، سیستم‌های هوشمند و ارائه خدمات تخصصی فناوری خودرو.', 'home description');
});

await test('Homepage contains all required sections and seeded content from D1', async () => {
  const { text } = await pub('/');
  for (const marker of [
    'فناوری، در مسیر ایده تا اجرا',
    'Nexorium Digital',
    'Nexorium Electronics',
    'Nexorium Automotive',
    'Nexo Service',
    'محصولات و تجهیزات نکسوریوم',
    'کیت فلاشر خودرو',
    'دیاگ خودرو',
    'پروژه‌ها و محصولات دیجیتال',
    'NexoPaste',
    'پرپر | Parpar',
    'در حال توسعه',
    'وبلاگ نکسوریوم',
    'چرا مهندسی الکترونیک در توسعه محصولات هوشمند اهمیت دارد؟',
    'چرا نکسوریوم؟',
    'ایده‌ای برای توسعه دارید؟',
    'شروع همکاری',
  ]) {
    assert(text.includes(marker), `homepage missing: ${marker}`);
  }
});

await test('Seeded product store button is in pending state (no invented store URL)', async () => {
  const { text } = await pub('/products/car-flasher-kit');
  assert(text.includes('مشاهده و خرید محصول'), 'buy label');
  assert(text.includes('لینک فروشگاه به‌زودی اضافه می‌شود'), 'pending label');
  assert(/<button[^>]*disabled[^>]*>[\s\S]*?مشاهده و خرید محصول/.test(text), 'disabled buy button');
  const blocks = jsonLdBlocks(text);
  assert(hasType(blocks, 'Product'), 'Product schema');
  assert(!/"offers"/.test(JSON.stringify(blocks)), 'Product schema must not fabricate offers');
  assert(text.includes('توسعه‌یافته در نکسوریوم'), 'features rendered');
});

await test('NexoPaste project links safely; Parpar is shown as in-development without fake URL', async () => {
  const nex = await pub('/projects/nexopaste');
  assert(nex.text.includes('href="https://nexopaste.nexorium.ir/"'), 'NexoPaste URL');
  assert(/target="_blank"[^>]*rel="noopener noreferrer"[^>]*>[\s\S]*?مشاهده پروژه|rel="noopener noreferrer"[^>]*>[\s\S]*?مشاهده پروژه/.test(nex.text), 'external link rel');
  const parpar = await pub('/projects/parpar');
  assert(parpar.text.includes('در حال توسعه'), 'Parpar status');
  const parparMain = parpar.text.split('<main')[1]?.split('id="related"')[0] ?? parpar.text.split('<main')[1] ?? '';
  const parparStore = parparMain.slice(parparMain.indexOf('store-box'), parparMain.indexOf('store-box') + 600);
  assert(!parparStore.includes('href="https://nexopaste'), 'no fake external project link');
  assert(/<button[^>]*disabled[^>]*>[\s\S]*?مشاهده پروژه/.test(parpar.text), 'Parpar disabled project button');
  assert(parpar.text.includes('در حال حاضر در مرحله توسعه قرار دارد'), 'in-development notice');
});

await test('Contact page shows exact notice, contact channels and honeypot', async () => {
  const { text } = await pub('/contact');
  assert(text.includes('توجه: فرم ارتباط با ما صرفاً برای ارسال پیشنهادات، انتقادات و درخواست‌های همکاری در نظر گرفته شده است.'), 'contact notice');
  for (const href of ['tel:09993019669', 'https://wa.me/989993019669', 'https://instagram.com/nexorium.ir', 'https://t.me/Nexorium_IR', 'https://ble.ir/Nexorium_IR']) {
    assert(text.includes(`href="${href}"`), `contact link ${href}`);
  }
  assert(text.includes('name="website"'), 'honeypot field');
  const form = await fetch(`${BASE}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ name: '', phone: '', subject: '', message: '', website: '' }).toString(),
    redirect: 'manual',
  });
  const html = await form.text();
  eq(form.status, 422, 'invalid form should return 422');
  assert(html.includes('لطفاً خطاهای فرم را برطرف کنید.'), 'server-rendered validation error');
});

await test('robots.txt, sitemap.xml and RSS feed are correct', async () => {
  const robots = await pub('/robots.txt');
  eq(robots.status, 200);
  assert((robots.headers.get('content-type') || '').includes('text/plain'), 'robots content-type');
  assert(robots.text.includes('Disallow: /admin'), 'robots disallow admin');
  assert(robots.text.includes('Sitemap: https://nexorium.ir/sitemap.xml'), 'robots sitemap');
  const sitemap = await pub('/sitemap.xml');
  eq(sitemap.status, 200);
  assert((sitemap.headers.get('content-type') || '').includes('xml'), 'sitemap content-type');
  for (const loc of ['/', '/about', '/services/digital', '/services/nexo-service', '/products/car-flasher-kit', '/projects/nexopaste', '/blog/electronics-engineering-in-smart-products', '/contact']) {
    assert(sitemap.text.includes(`<loc>${SITE}${loc}</loc>`), `sitemap missing ${loc}`);
  }
  assert(!sitemap.text.includes('/admin'), 'sitemap must not include admin');
  const rss = await pub('/rss.xml');
  eq(rss.status, 200);
  assert((rss.headers.get('content-type') || '').includes('rss+xml'), 'rss content-type');
  assert(rss.text.includes('چرا مهندسی الکترونیک در توسعه محصولات هوشمند اهمیت دارد؟'), 'rss item');
  assert(rss.text.includes('<language>fa-IR</language>'), 'rss language');
});

await test('404 handling returns proper status, noindex and HTML page', async () => {
  const r = await pub('/this-page-does-not-exist');
  eq(r.status, 404, 'unknown page');
  assert(r.text.includes('صفحه‌ای که به دنبال آن هستید وجود ندارد'), '404 content');
  eq(meta(r.text, 'name', 'robots'), 'noindex,follow', '404 robots');
  eq((await pub('/products/no-such-product')).status, 404, 'unknown product');
  eq((await pub('/blog/no-such-post')).status, 404, 'unknown post');
  eq((await pub('/blog/category/no-such-category')).status, 404, 'unknown category');
  eq((await pub('/api/nope')).status, 404, 'unknown api');
});

await test('Blog category, tag, search and pagination routes work', async () => {
  const cat = await pub('/blog/category/electronics');
  eq(cat.status, 200);
  assert(cat.text.includes('چرا مهندسی الکترونیک در توسعه محصولات هوشمند اهمیت دارد؟'), 'category post');
  const tag = await pub('/blog/tag/software-development');
  eq(tag.status, 200);
  assert(tag.text.includes('از ایده تا محصول؛ مسیر توسعه یک سرویس دیجیتال'), 'tag post');
  const search = await pub('/blog?q=' + encodeURIComponent('الکترونیک'));
  eq(search.status, 200);
  assert(search.text.includes('چرا مهندسی الکترونیک'), 'search result');
  eq(meta(search.text, 'name', 'robots'), 'noindex,follow', 'search noindex');
  eq(extractCanonical(search.text), `${SITE}/blog`, 'search canonical');
  const empty = await pub('/blog?q=zzzzzz-not-found');
  assert(empty.text.includes('مطلبی یافت نشد'), 'empty search state');
  const page = await pub('/products?page=99');
  eq(page.status, 200);
  assert(page.text.includes('محصولی یافت نشد'), 'empty page state');
  // Long Persian queries exceed D1's 50-byte LIKE pattern cap; search must still work (instr-based).
  const longSearch = await pub('/products?q=' + encodeURIComponent('محصولات و تجهیزات توسعه‌یافته در نکسوریوم با هدف ارائه راهکارهای کاربردی'));
  eq(longSearch.status, 200, 'long Persian product search status');
  assert(!longSearch.text.includes('خطای سرور'), 'long Persian search must not error');
  const longBlog = await pub('/blog?q=' + encodeURIComponent('مطالب، آموزش‌ها، تجربه‌ها و تازه‌ترین نوشته‌های حوزه فناوری، نرم‌افزار و مهندسی'));
  eq(longBlog.status, 200, 'long Persian blog search status');
});

await test('Admin SPA shell is served at /admin and deep links with noindex', async () => {
  for (const path of ['/admin', '/admin/products', '/admin/products/new', '/admin/settings']) {
    const r = await pub(path);
    eq(r.status, 200, path);
    assert(r.text.includes('<div id="root">'), 'admin shell root');
    assert(r.text.includes('/admin/assets/'), 'admin bundle reference');
    assert((r.headers.get('x-robots-tag') || '').includes('noindex'), 'admin x-robots-tag');
  }
});

// ---------------------------------------------------------------------------
console.log('\nAdmin authentication & security');
// ---------------------------------------------------------------------------
await test('Unauthenticated admin API requests are rejected', async () => {
  eq((await admin('/dashboard', { noCookies: true })).status, 401, 'dashboard without cookie');
  eq((await admin('/products', { noCookies: true })).status, 401, 'products without cookie');
  eq((await admin('/settings', { noCookies: true })).status, 401, 'settings without cookie');
  eq((await admin('/dashboard', { noCookies: true, rawCookie: 'nex_admin_session=forged-token-value-1234567890' })).status, 401, 'forged cookie');
});

await test('Setup route is closed once an admin exists (even with a valid token)', async () => {
  const status = await pub('/api/admin/setup/status');
  eq(status.json.needsSetup, false, 'needsSetup');
  const r = await fetch(`${BASE}/api/admin/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: SETUP_TOKEN, username: 'hacker', password: 'VeryLongPass12345' }),
  });
  eq(r.status, 403, 'setup after admin exists');
});

await test('Login rejects wrong password with generic message and loads PBKDF2 normally', async () => {
  const r = await fetch(`${BASE}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: USERNAME, password: 'definitely-wrong-password-1' }),
  });
  const json = await r.json();
  eq(r.status, 401, 'wrong password status');
  eq(json.error, 'نام کاربری یا رمز عبور نادرست است.', 'generic error');
});

let loginSetCookies = [];
await test('Admin login succeeds, sets HttpOnly + SameSite cookie, returns CSRF token', async () => {
  cookies = new Map();
  const r = await admin('/login', { method: 'POST', body: { username: USERNAME, password: PASSWORD }, csrfOverride: '', noCookies: true });
  eq(r.status, 200, 'login status');
  assert(r.json?.csrfToken && r.json.csrfToken.length >= 20, 'csrf token');
  assert(r.json?.admin?.username === USERNAME, 'admin profile');
  assert(!('password_hash' in (r.json.admin || {})), 'no password hash exposed');
  csrf = r.json.csrfToken;
  loginSetCookies = r.setCookies;
  const sessionCookie = loginSetCookies.find((c) => c.startsWith('nex_admin_session='));
  assert(sessionCookie, 'session cookie not set');
  assert(/HttpOnly/i.test(sessionCookie), 'cookie HttpOnly');
  assert(/SameSite=Lax/i.test(sessionCookie), 'cookie SameSite');
  assert(/Path=\//i.test(sessionCookie), 'cookie Path');
  assert(!/Secure/i.test(sessionCookie), 'local HTTP dev cookie should not be marked Secure (production uses HTTPS => Secure)');
});

await test('Authenticated /me works and returns CSRF token', async () => {
  const r = await admin('/me');
  eq(r.status, 200);
  eq(r.json.admin.username, USERNAME);
  eq(r.json.csrfToken, csrf);
});

await test('CSRF protection blocks missing or invalid tokens on state-changing requests', async () => {
  const payload = { name: 'تست', slug: `csrf-test-${TS}`, kind: 'post' };
  eq((await admin('/categories', { method: 'POST', body: payload, csrfOverride: '' })).status, 403, 'missing csrf');
  eq((await admin('/categories', { method: 'POST', body: payload, csrfOverride: 'wrong-token' })).status, 403, 'wrong csrf');
  eq((await admin('/categories', { method: 'POST', body: payload, origin: 'https://evil.example' })).status, 403, 'cross-origin');
});

// ---------------------------------------------------------------------------
console.log('\nProducts CRUD & publishing');
// ---------------------------------------------------------------------------
const productSlug = `e2e-product-${TS}`;
let productId = null;
function productPayload(overrides = {}) {
  return {
    title: 'محصول آزمایشی نکسوریوم',
    slug: productSlug,
    short_description: 'توضیح کوتاه محصول آزمایشی برای بررسی عملکرد پنل مدیریت.',
    content_md: '## معرفی محصول\n\nاین یک **محصول آزمایشی** است.\n\n- ویژگی نمونه\n\n```js\nconst test = true;\n```',
    featured_image_id: null,
    gallery: [],
    category_id: null,
    features: ['ویژگی اول', 'ویژگی دوم'],
    store_url: '',
    status: 'draft',
    is_featured: false,
    seo_title: '',
    seo_description: '',
    canonical_url: '',
    og_title: '',
    og_description: '',
    og_image_id: null,
    robots: 'index,follow',
    published_at: null,
    ...overrides,
  };
}

await test('Create product (draft) validates input and stores in D1', async () => {
  const bad = await admin('/products', { method: 'POST', body: productPayload({ slug: 'Invalid Slug!', store_url: 'javascript:alert(1)' }) });
  eq(bad.status, 400, 'invalid product rejected');
  assert(bad.json.fields?.slug, 'slug field error');
  const r = await admin('/products', { method: 'POST', body: productPayload() });
  eq(r.status, 201, `create status (${r.text.slice(0, 200)})`);
  productId = r.json.id;
  created.products.push(productId);
  eq(r.json.slug, productSlug);
  eq(r.json.status, 'draft');
  eq(r.json.gallery.length, 0);
  eq(r.json.features.length, 2);

  const dup = await admin('/products', { method: 'POST', body: productPayload({ title: 'تکراری' }) });
  eq(dup.status, 409, 'duplicate slug rejected');

  eq((await pub(`/products/${productSlug}`)).status, 404, 'draft not public');
  assert(!(await pub('/sitemap.xml')).text.includes(`/products/${productSlug}`), 'draft not in sitemap');
  const list = await admin(`/products?q=${encodeURIComponent('آزمایشی نکسوریوم')}&status=draft`);
  eq(list.status, 200);
  assert(list.json.items.some((p) => p.id === productId), 'admin list search finds draft');
});

await test('Update product: publish, SEO fields and external store link', async () => {
  let r = await admin(`/products/${productId}`, { method: 'PUT', body: productPayload({ status: 'published', store_url: 'javascript:alert(1)' }) });
  eq(r.status, 400, 'unsafe store URL rejected');

  r = await admin(`/products/${productId}`, {
    method: 'PUT',
    body: productPayload({
      title: 'محصول آزمایشی نکسوریوم (ویرایش‌شده)',
      status: 'published',
      store_url: 'https://store.example.com/product/e2e',
      seo_title: 'عنوان سئوی آزمایشی محصول',
      seo_description: 'توضیحات متای آزمایشی محصول برای تست.',
      og_title: 'OG Title Test',
    }),
  });
  eq(r.status, 200, 'update status');
  eq(r.json.status, 'published');
  assert(r.json.published_at, 'published_at set automatically');

  const page = await pub(`/products/${productSlug}`);
  eq(page.status, 200, 'published product public');
  assert(page.text.includes('عنوان سئوی آزمایشی محصول'), 'SEO title reflected');
  eq(meta(page.text, 'name', 'description'), 'توضیحات متای آزمایشی محصول برای تست.', 'SEO description reflected');
  assert(meta(page.text, 'property', 'og:title') === 'OG Title Test', 'OG title reflected');
  assert(page.text.includes('href="https://store.example.com/product/e2e"'), 'external store link');
  assert(/target="_blank"[^>]*rel="noopener noreferrer"/.test(page.text), 'safe external attributes');
  assert(page.text.includes('<strong>محصول آزمایشی</strong>'), 'markdown rendered');
  assert(page.text.includes('class="language-js"'), 'code fence language class');
  assert((await pub('/sitemap.xml')).text.includes(`/products/${productSlug}`), 'published product in sitemap');
});

await test('Product noindex robots hides page from index and sitemap', async () => {
  const r = await admin(`/products/${productId}`, { method: 'PUT', body: productPayload({ status: 'published', robots: 'noindex,follow', store_url: 'https://store.example.com/product/e2e' }) });
  eq(r.status, 200);
  const page = await pub(`/products/${productSlug}`);
  eq(meta(page.text, 'name', 'robots'), 'noindex,follow', 'robots meta applied');
  assert(!(await pub('/sitemap.xml')).text.includes(`/products/${productSlug}`), 'noindex excluded from sitemap');
  // restore to indexable published
  await admin(`/products/${productId}`, { method: 'PUT', body: productPayload({ status: 'published', store_url: 'https://store.example.com/product/e2e' }) });
});

// ---------------------------------------------------------------------------
console.log('\nProjects CRUD');
// ---------------------------------------------------------------------------
const projectSlug = `e2e-project-${TS}`;
let projectId = null;
function projectPayload(overrides = {}) {
  return {
    title: 'پروژه آزمایشی نکسوریوم',
    slug: projectSlug,
    summary: 'خلاصه پروژه آزمایشی برای تست چرخه ایجاد و ویرایش.',
    content_md: 'پروژه آزمایشی با **محتوای Markdown**.\n\n1. گام اول\n2. گام دوم',
    project_url: 'https://example.com/e2e-project',
    image_id: null,
    category_id: null,
    project_status: 'در حال توسعه',
    status: 'draft',
    is_featured: false,
    seo_title: '',
    seo_description: '',
    canonical_url: '',
    og_title: '',
    og_description: '',
    og_image_id: null,
    robots: 'index,follow',
    published_at: null,
    ...overrides,
  };
}

await test('Create, publish, edit slug and delete a project', async () => {
  const bad = await admin('/projects', { method: 'POST', body: projectPayload({ project_url: 'ftp://example.com' }) });
  eq(bad.status, 400, 'invalid project_url');
  let r = await admin('/projects', { method: 'POST', body: projectPayload() });
  eq(r.status, 201, 'create project');
  projectId = r.json.id;
  created.projects.push(projectId);
  eq((await pub(`/projects/${projectSlug}`)).status, 404, 'draft project hidden');

  r = await admin(`/projects/${projectId}`, { method: 'PUT', body: projectPayload({ status: 'published', project_status: 'فعال', is_featured: true }) });
  eq(r.status, 200, 'publish project');
  const page = await pub(`/projects/${projectSlug}`);
  eq(page.status, 200, 'public project');
  assert(page.text.includes('href="https://example.com/e2e-project"'), 'project URL');
  assert(page.text.includes('فعال'), 'project status label');
  assert(hasType(jsonLdBlocks(page.text), 'SoftwareApplication'), 'project schema');

  const newSlug = `${projectSlug}-renamed`;
  r = await admin(`/projects/${projectId}`, { method: 'PUT', body: projectPayload({ status: 'published', project_status: 'فعال', slug: newSlug }) });
  eq(r.status, 200, 'rename slug');
  eq((await pub(`/projects/${projectSlug}`)).status, 404, 'old slug gone');
  eq((await pub(`/projects/${newSlug}`)).status, 200, 'new slug live');

  eq((await admin(`/projects/${projectId}`, { method: 'DELETE' })).status, 200, 'delete project');
  created.projects = created.projects.filter((id) => id !== projectId);
  eq((await pub(`/projects/${newSlug}`)).status, 404, 'deleted project gone');
  eq((await admin(`/projects/${projectId}`)).status, 404, 'admin get deleted project 404');
});

// ---------------------------------------------------------------------------
console.log('\nMedia library (D1 BLOB + external URL)');
// ---------------------------------------------------------------------------
const uploadedMediaIds = [];
let uploadedMediaId = null;
let uploadedBytes = null;

await test('Upload optimized WebP into D1 (≤ 512 KB) and serve via /media/:id with ETag/cache headers', async () => {
  uploadedBytes = await sharp({
    create: { width: 120, height: 80, channels: 4, background: { r: 20, g: 140, b: 240, alpha: 1 } },
  })
    .webp({ quality: 82 })
    .toBuffer();
  assert(uploadedBytes.length <= 512 * 1024, 'fixture must be under 512 KB');
  const form = new FormData();
  form.append('file', new File([uploadedBytes], 'e2e-image.webp', { type: 'image/webp' }));
  form.append('alt_text', 'تصویر آزمایشی کتابخانه');
  const r = await admin('/media/upload', { method: 'POST', formData: form });
  eq(r.status, 201, `upload status (${r.text.slice(0, 200)})`);
  uploadedMediaId = r.json.id;
  created.media.push(uploadedMediaId);
  uploadedMediaIds.push(uploadedMediaId);
  eq(r.json.source, 'upload');
  eq(r.json.mime_type, 'image/webp');
  eq(r.json.width, 120);
  eq(r.json.height, 80);
  eq(r.json.size_bytes, uploadedBytes.length);
  eq(r.json.alt_text, 'تصویر آزمایشی کتابخانه');
  assert(Number(r.json.has_data) === 1, 'has_data flag');
  assert(!('data' in r.json), 'binary data is not returned in metadata');

  const media = await fetch(`${BASE}/media/${uploadedMediaId}`);
  eq(media.status, 200, 'media delivery status');
  eq(media.headers.get('content-type'), 'image/webp', 'content-type');
  eq(media.headers.get('x-content-type-options'), 'nosniff', 'nosniff');
  assert((media.headers.get('cache-control') || '').includes('immutable'), 'immutable cache');
  assert((media.headers.get('content-security-policy') || '').includes('sandbox'), 'sandbox CSP');
  const etag = media.headers.get('etag');
  assert(etag && etag.startsWith('"'), 'etag present');
  const delivered = Buffer.from(await media.arrayBuffer());
  assert(delivered.equals(uploadedBytes), 'delivered bytes match uploaded bytes');

  const cached = await fetch(`${BASE}/media/${uploadedMediaId}`, { headers: { 'If-None-Match': etag } });
  eq(cached.status, 304, 'ETag revalidation returns 304');

  const missing = await fetch(`${BASE}/media/m000000000000000000`);
  eq(missing.status, 404, 'unknown media returns 404');
});

await test('Server enforces the 512 KB upload limit and real image types', async () => {
  const big = new Uint8Array(600 * 1024);
  big.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const form = new FormData();
  form.append('file', new File([big], 'too-big.png', { type: 'image/png' }));
  const r = await admin('/media/upload', { method: 'POST', formData: form });
  eq(r.status, 413, 'oversize upload rejected');

  const form2 = new FormData();
  form2.append('file', new File([Buffer.from('<script>alert(1)</script> not an image')], 'fake.png', { type: 'image/png' }));
  const r2 = await admin('/media/upload', { method: 'POST', formData: form2 });
  eq(r2.status, 400, 'non-image content rejected despite MIME/extension');

  const form3 = new FormData();
  form3.append('file', new File([Buffer.from('hello')], 'note.txt', { type: 'text/plain' }));
  const r3 = await admin('/media/upload', { method: 'POST', formData: form3 });
  eq(r3.status, 400, 'disallowed MIME rejected');
});

let urlMediaId = null;
await test('External image URL stored as URL (HTTPS only) and delivered via redirect', async () => {
  const bad = await admin('/media/url', { method: 'POST', body: { url: 'http://example.com/a.webp', alt_text: 'x' } });
  eq(bad.status, 400, 'http image URL rejected');
  const bad2 = await admin('/media/url', { method: 'POST', body: { url: 'javascript:alert(1)', alt_text: 'x' } });
  eq(bad2.status, 400, 'javascript URL rejected');
  const extUrl = `https://example.com/e2e-${TS}.webp`;
  const r = await admin('/media/url', { method: 'POST', body: { url: extUrl, alt_text: 'تصویر خارجی آزمایشی' } });
  eq(r.status, 201, 'url media created');
  urlMediaId = r.json.id;
  created.media.push(urlMediaId);
  eq(r.json.source, 'url');
  const redirect = await fetch(`${BASE}/media/${urlMediaId}`, { redirect: 'manual' });
  eq(redirect.status, 302, 'redirect status');
  eq(redirect.headers.get('location'), extUrl, 'redirect location');
});

await test('Product image reference, deletion protection and alt text editing', async () => {
  const r = await admin('/products', {
    method: 'POST',
    body: productPayload({ title: 'محصول با تصویر آزمایشی', slug: `e2e-media-product-${TS}`, status: 'published', featured_image_id: uploadedMediaId, gallery: [uploadedMediaId] }),
  });
  eq(r.status, 201, 'product with media');
  const pid = r.json.id;
  created.products.push(pid);
  const page = await pub(`/products/e2e-media-product-${TS}`);
  eq(page.status, 200, 'public product with image');
  assert(page.text.includes(`src="/media/${uploadedMediaId}"`), 'product page uses /media/:id');
  assert(page.text.includes('alt="تصویر آزمایشی کتابخانه"'), 'alt text from media');

  const del = await admin(`/media/${uploadedMediaId}`, { method: 'DELETE' });
  eq(del.status, 409, 'referenced media cannot be deleted');
  assert(Array.isArray(del.json.usages) && del.json.usages.length >= 2, 'usage list returned');

  const meta = await admin(`/media/${uploadedMediaId}`);
  eq(meta.status, 200, 'admin media metadata endpoint');
  eq(meta.json.id, uploadedMediaId);
  const usage = await admin(`/media/${uploadedMediaId}/usage`);
  eq(usage.status, 200, 'media usage endpoint');
  assert(usage.json.usages.length >= 2, 'usage endpoint lists references');

  const patch = await admin(`/media/${uploadedMediaId}`, { method: 'PATCH', body: { alt_text: 'متن جایگزین ویرایش‌شده' } });
  eq(patch.status, 200);
  eq(patch.json.alt_text, 'متن جایگزین ویرایش‌شده');

  // removing the product releases the references
  eq((await admin(`/products/${pid}`, { method: 'DELETE' })).status, 200);
  created.products = created.products.filter((id) => id !== pid);
  // url media is unreferenced and can be deleted
  eq((await admin(`/media/${urlMediaId}`, { method: 'DELETE' })).status, 200);
  created.media = created.media.filter((id) => id !== urlMediaId);
  eq((await fetch(`${BASE}/media/${urlMediaId}`, { redirect: 'manual' })).status, 404, 'deleted url media 404');
});

// ---------------------------------------------------------------------------
console.log('\nBlog, tags & Markdown XSS');
// ---------------------------------------------------------------------------
const tagSlug = `e2e-tag-${TS}`;
let tagId = null;
const postSlug = `e2e-post-${TS}`;
let postId = null;
function postPayload(overrides = {}) {
  return {
    title: 'نوشته آزمایشی امنیت و مارک‌داون',
    slug: postSlug,
    excerpt: 'خلاصه نوشته آزمایشی برای تست وبلاگ.',
    content_md: [
      '## بخش اول',
      '',
      `متن امن **${SECRET_MARK}** و *مورب* و [پیوند امن](https://nexorium.ir/).`,
      '',
      '<script>alert("' + SECRET_MARK + '")</script>',
      '<img src="x" onerror="alert(\'' + SECRET_MARK + '\')">',
      '[لینک مخرب](javascript:alert(1))',
      '',
      '| ستون الف | ستون ب |',
      '| --- | --- |',
      '| ۱ | ۲ |',
      '',
      '```ts',
      'const safe: number = 1;',
      '```',
    ].join('\n'),
    featured_image_id: null,
    category_id: null,
    author_name: 'آزمون نکسوریوم',
    tag_ids: [],
    status: 'draft',
    is_featured: false,
    seo_title: '',
    seo_description: '',
    canonical_url: '',
    og_title: '',
    og_description: '',
    og_image_id: null,
    robots: 'index,follow',
    published_at: null,
    ...overrides,
  };
}

await test('Tag creation, duplicate protection and post creation', async () => {
  let r = await admin('/tags', { method: 'POST', body: { name: `برچسب آزمایشی ${TS}`, slug: tagSlug } });
  eq(r.status, 201, 'create tag');
  tagId = r.json.id;
  created.tags.push(tagId);
  const dup = await admin('/tags', { method: 'POST', body: { name: `برچسب تکراری ${TS}`, slug: tagSlug } });
  eq(dup.status, 409, 'duplicate tag slug rejected');

  r = await admin('/posts', { method: 'POST', body: postPayload({ status: 'published', tag_ids: [tagId], is_featured: true }) });
  eq(r.status, 201, `create post (${r.text.slice(0, 200)})`);
  postId = r.json.id;
  created.posts.push(postId);
  eq(r.json.tags.length, 1);
  eq(r.json.tags[0].slug, tagSlug);
  assert(r.json.published_at, 'published_at set');
});

await test('Markdown is rendered and stored XSS payloads are neutralized on public pages', async () => {
  const page = await pub(`/blog/${postSlug}`);
  eq(page.status, 200, 'post public');
  const main = page.text.split('<main')[1] || '';
  assert(main.includes(`<strong>${SECRET_MARK}</strong>`), 'bold markdown rendered');
  assert(main.includes('<em>مورب</em>'), 'italic markdown rendered');
  assert(main.includes('<table>'), 'table rendered');
  assert(main.includes('class="language-ts"'), 'code block rendered');
  assert(!main.includes('<script>alert'), 'script tag removed');
  assert(!main.includes('onerror='), 'event handler removed');
  assert(!main.includes('javascript:alert'), 'javascript URL removed');
  assert(!main.includes(`alert("${SECRET_MARK}")`), 'script payload absent');
  assert(hasType(jsonLdBlocks(page.text), 'BlogPosting'), 'Article/BlogPosting schema');
  assert(meta(page.text, 'property', 'article:published_time'), 'article published time');
  eq(meta(page.text, 'property', 'og:type'), 'article', 'og:type article');
});

await test('Published post appears in tag page, search, blog index and RSS; tag/category deletion protections hold', async () => {
  const tagPage = await pub(`/blog/tag/${tagSlug}`);
  eq(tagPage.status, 200);
  assert(tagPage.text.includes('نوشته آزمایشی امنیت و مارک‌داون'), 'tag page lists post');
  const search = await pub('/blog?q=' + encodeURIComponent('آزمایشی امنیت'));
  assert(search.text.includes('نوشته آزمایشی امنیت و مارک‌داون'), 'search finds post');
  assert((await pub('/rss.xml')).text.includes('نوشته آزمایشی امنیت و مارک‌داون'), 'rss includes post');
  assert((await pub('/sitemap.xml')).text.includes(`/blog/${postSlug}`), 'sitemap includes post');

  const tagDel = await admin(`/tags/${tagId}`, { method: 'DELETE' });
  eq(tagDel.status, 409, 'referenced tag cannot be deleted');

  // category usage protection using a temporary category
  let c = await admin('/categories', { method: 'POST', body: { name: `دسته آزمایشی ${TS}`, slug: `e2e-cat-${TS}`, kind: 'post', description: 'تست' } });
  eq(c.status, 201, 'create category');
  const catId = c.json.id;
  created.categories.push(catId);
  const upd = await admin(`/posts/${postId}`, { method: 'PUT', body: postPayload({ status: 'published', tag_ids: [tagId], category_id: catId }) });
  eq(upd.status, 200, 'assign category to post');
  eq((await admin(`/categories/${catId}`, { method: 'DELETE' })).status, 409, 'referenced category cannot be deleted');
  eq((await pub('/blog/category/' + `e2e-cat-${TS}`)).status, 200, 'category page live');
  // restore post category to null, then delete category
  await admin(`/posts/${postId}`, { method: 'PUT', body: postPayload({ status: 'published', tag_ids: [tagId], category_id: null }) });
  eq((await admin(`/categories/${catId}`, { method: 'DELETE' })).status, 200, 'unused category deleted');
  created.categories = created.categories.filter((id) => id !== catId);
});

await test('Unpublishing a post hides it from public pages, search, sitemap and RSS', async () => {
  let r = await admin(`/posts/${postId}`, { method: 'PUT', body: postPayload({ status: 'draft', tag_ids: [tagId] }) });
  eq(r.status, 200);
  eq((await pub(`/blog/${postSlug}`)).status, 404, 'draft post 404');
  assert(!(await pub('/sitemap.xml')).text.includes(`/blog/${postSlug}`), 'draft removed from sitemap');
  assert(!(await pub('/rss.xml')).text.includes('نوشته آزمایشی امنیت و مارک‌داون'), 'draft removed from rss');
  const search = await pub('/blog?q=' + encodeURIComponent('آزمایشی امنیت'));
  assert(!search.text.includes('نوشته آزمایشی امنیت و مارک‌داون'), 'draft hidden from search');

  eq((await admin(`/posts/${postId}`, { method: 'DELETE' })).status, 200, 'delete post');
  created.posts = created.posts.filter((id) => id !== postId);
  eq((await admin(`/tags/${tagId}`, { method: 'DELETE' })).status, 200, 'delete now-unused tag');
  created.tags = created.tags.filter((id) => id !== tagId);
});

// ---------------------------------------------------------------------------
console.log('\nCustom pages');
// ---------------------------------------------------------------------------
await test('Custom page CRUD: publish, reserved slug protection, draft hidden, delete', async () => {
  const slug = `e2e-page-${TS}`;
  const payload = {
    title: 'برگه آزمایشی نکسوریوم',
    slug,
    excerpt: 'خلاصه برگه آزمایشی.',
    content_md: '## عنوان برگه\n\nمحتوای **برگه آزمایشی** با فهرست:\n\n- مورد یک\n- مورد دو',
    featured_image_id: null,
    status: 'published',
    seo_title: '',
    seo_description: '',
    canonical_url: '',
    og_title: '',
    og_description: '',
    og_image_id: null,
    robots: 'index,follow',
    published_at: null,
  };
  const reserved = await admin('/pages', { method: 'POST', body: { ...payload, slug: 'about' } });
  eq(reserved.status, 400, 'reserved slug rejected');
  const invalid = await admin('/pages', { method: 'POST', body: { ...payload, slug: 'Bad Slug' } });
  eq(invalid.status, 400, 'invalid slug rejected');

  let r = await admin('/pages', { method: 'POST', body: payload });
  eq(r.status, 201, `create page (${r.text.slice(0, 200)})`);
  const pageId = r.json.id;
  created.pages.push(pageId);
  const pubPage = await pub(`/${slug}`);
  eq(pubPage.status, 200, 'custom page public');
  assert(pubPage.text.includes('محتوای <strong>برگه آزمایشی</strong>'), 'markdown body');
  assert(pubPage.text.includes(`href="/${slug}"`), 'footer link to custom page');
  assert((await pub('/sitemap.xml')).text.includes(`<loc>${SITE}/${slug}</loc>`), 'custom page in sitemap');
  eq(extractCanonical(pubPage.text), `${SITE}/${slug}`, 'custom page canonical');

  r = await admin(`/pages/${pageId}`, { method: 'PUT', body: { ...payload, status: 'draft' } });
  eq(r.status, 200);
  eq((await pub(`/${slug}`)).status, 404, 'draft custom page hidden');
  assert(!(await pub('/')).text.includes(`href="/${slug}"`), 'draft page not in footer');

  eq((await admin(`/pages/${pageId}`, { method: 'DELETE' })).status, 200, 'delete custom page');
  created.pages = created.pages.filter((id) => id !== pageId);
});

// ---------------------------------------------------------------------------
console.log('\nSite settings');
// ---------------------------------------------------------------------------
await test('Settings validation, persistence and public reflection', async () => {
  const original = (await admin('/settings')).json;
  assert(original.site_name === 'نکسوریوم', 'seeded site name');
  assert(original.phone === '09993019669', 'seeded phone');
  eq((await admin('/settings', { method: 'PUT', body: { ...original, instagram: 'javascript:alert(1)' } })).status, 400, 'invalid URL rejected');
  eq((await admin('/settings', { method: 'PUT', body: { ...original, phone: '12345' } })).status, 400, 'invalid phone rejected');
  eq((await admin('/settings', { method: 'PUT', body: { ...original, home_blog_count: '999' } })).status, 400, 'out-of-range number rejected');
  eq((await admin('/settings', { method: 'PUT', body: { ...original, logo_media_id: 'mnotarealmediaid000' } })).status, 400, 'unknown media id rejected');

  const marker = `E2E-FOOTER-${TS}`;
  const updated = { ...original, footer_description: marker, home_blog_count: '1', default_og_media_id: uploadedMediaId, copyright_text: `حق نشر آزمایشی ${TS}` };
  let r = await admin('/settings', { method: 'PUT', body: updated });
  eq(r.status, 200, 'settings updated');
  const home = await pub('/');
  assert(home.text.includes(marker), 'footer description reflected on homepage');
  assert(meta(home.text, 'property', 'og:image') === `${SITE}/media/${uploadedMediaId}`, 'default OG media reflected');
  assert(home.text.includes(`/media/${uploadedMediaId}`), 'custom OG image in meta');
  // exactly one blog card in "latest posts" section
  const blogSection = home.text.split('id="blog"')[1]?.split('</section>')[0] || '';
  eq((blogSection.match(/class="card content-card post-card/g) || []).length, 1, 'home_blog_count reflected');

  // now unreferenced uploaded media cannot be deleted because settings reference it
  const del = await admin(`/media/${uploadedMediaId}`, { method: 'DELETE' });
  eq(del.status, 409, 'media referenced by settings protected');

  r = await admin('/settings', { method: 'PUT', body: original });
  eq(r.status, 200, 'settings restored');
  assert(!(await pub('/')).text.includes(marker), 'restored footer');
  eq((await admin(`/media/${uploadedMediaId}`, { method: 'DELETE' })).status, 200, 'media deletable after unreferenced');
  created.media = created.media.filter((id) => id !== uploadedMediaId);
  eq((await fetch(`${BASE}/media/${uploadedMediaId}`)).status, 404, 'deleted media 404');
});

// ---------------------------------------------------------------------------
console.log('\nContact form, inbox & rate limiting');
// ---------------------------------------------------------------------------
const contactName = `E2E-${TS}`;
const contactPhone = '09993019669';

await test('HTML contact form (no-JS) validates server-side and stores message', async () => {
  const res = await fetch(`${BASE}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      name: contactName,
      phone: '۰۹۹۹۳۰۱۹۶۶۹',
      email: 'e2e@example.com',
      subject: `موضوع فرم HTML ${TS}`,
      message: `متن پیام آزمایشی فرم HTML برای بررسی ذخیره‌سازی. کد ${TS}`,
      website: '',
    }).toString(),
    redirect: 'manual',
  });
  eq(res.status, 303, 'form redirect');
  eq(res.headers.get('location'), '/contact?sent=1#contact-form', 'redirect location');
  const ok = await pub('/contact?sent=1');
  assert(ok.text.includes('پیام شما با موفقیت ثبت شد. پس از بررسی، در صورت نیاز با شما تماس خواهیم گرفت.'), 'success message');
});

await test('JSON contact API validates fields and prevents duplicates', async () => {
  const invalid = await pub('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: '', phone: '123', subject: '', message: 'کم' }) });
  eq(invalid.status, 422, 'validation status');
  assert(invalid.json.fields?.name && invalid.json.fields.phone && invalid.json.fields.subject && invalid.json.fields.message, 'field errors');

  const badPhone = await pub('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'آزمون', phone: '0912', subject: 'موضوع', message: 'پیام آزمایشی معتبر نیست' }) });
  eq(badPhone.status, 422, 'invalid phone rejected');

  const payload = { name: contactName, phone: '+98 999 301 9669', subject: `موضوع API ${TS}`, message: `متن پیام آزمایشی API برای بررسی تکرار. کد ${TS}` };
  const first = await pub('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  eq(first.status, 201, `first submission (${first.text.slice(0, 200)})`);
  eq(first.json.message, 'پیام شما با موفقیت ثبت شد. پس از بررسی، در صورت نیاز با شما تماس خواهیم گرفت.');

  const dup = await pub('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  eq(dup.status, 409, 'duplicate blocked');

  const honeypot = await pub('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, name: `HONEYPOT-${TS}`, message: `پیام ربات ${TS}`, website: 'https://spam.example' }) });
  eq(honeypot.status, 200, 'honeypot pretends success');
  const searchBot = await admin(`/messages?q=${encodeURIComponent(`HONEYPOT-${TS}`)}`);
  eq(searchBot.json.total, 0, 'honeypot message not stored');

  const tooManyLinks = await pub('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, message: 'https://a.com https://b.com https://c.com https://d.com پیام رباطی' }) });
  eq(tooManyLinks.status, 422, 'link spam blocked');
});

let rateLimitHit = false;
await test('Contact API rate-limits repeated submissions from the same source', async () => {
  const statuses = [];
  for (let i = 0; i < 4; i++) {
    const r = await pub('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: contactName, phone: contactPhone, subject: `موضوع محدودیت ${TS} ${i}`, message: `پیام آزمایشی شماره ${i} برای بررسی محدودیت نرخ ارسال. کد ${TS}` }),
    });
    statuses.push(r.status);
    if (r.status === 429) {
      rateLimitHit = true;
      break;
    }
    eq(r.status, 201, `submission ${i} unexpected status ${r.status}: ${r.text.slice(0, 120)}`);
  }
  assert(rateLimitHit, `expected 429 within 4 submissions, got ${statuses.join(',')}`);
});

await test('Admin inbox: search, view, mark handled, delete messages', async () => {
  const list = await admin(`/messages?q=${encodeURIComponent(contactName)}&sort=created_desc`);
  eq(list.status, 200);
  assert(list.json.total >= 2, `expected stored messages, got ${list.json.total}`);
  const htmlMessage = list.json.items.find((m) => m.subject.includes('موضوع فرم HTML'));
  assert(htmlMessage, 'HTML form message stored');
  eq(htmlMessage.phone, '09993019669', 'normalized phone');
  eq(htmlMessage.status, 'new', 'new status');
  assert(!('ip_hash' in htmlMessage), 'ip hash not exposed');

  const detail = await admin(`/messages/${htmlMessage.id}`);
  eq(detail.status, 200);
  eq(detail.json.email, 'e2e@example.com');

  const patch = await admin(`/messages/${htmlMessage.id}`, { method: 'PATCH', body: { status: 'handled' } });
  eq(patch.status, 200);
  eq(patch.json.status, 'handled');
  eq((await admin(`/messages/${htmlMessage.id}`, { method: 'PATCH', body: { status: 'bogus' } })).status, 400, 'invalid status rejected');

  const archived = await admin(`/messages/${htmlMessage.id}`, { method: 'PATCH', body: { status: 'archived' } });
  eq(archived.json.status, 'archived');
  eq((await admin('/messages?status=archived')).json.items.some((m) => m.id === htmlMessage.id), true, 'archived filter');

  // delete every message created by this run (also clears contact rate-limit counters for the next run)
  const all = await admin(`/messages?q=${encodeURIComponent(contactName)}&pageSize=100`);
  for (const m of all.json.items) {
    const del = await admin(`/messages/${m.id}`, { method: 'DELETE' });
    eq(del.status, 200, 'delete message');
  }
  eq((await admin(`/messages/${htmlMessage.id}`)).status, 404, 'deleted message 404');
  eq((await admin(`/messages?q=${encodeURIComponent(contactName)}`)).json.total, 0, 'all test messages removed');
});

// ---------------------------------------------------------------------------
console.log('\nAccount, login throttling & session revocation');
// ---------------------------------------------------------------------------
await test('Dashboard returns aggregated stats and recent lists', async () => {
  const r = await admin('/dashboard');
  eq(r.status, 200);
  assert(r.json.stats.publishedProducts >= 2, 'published products count');
  assert(r.json.stats.projects >= 2, 'projects count');
  assert(Array.isArray(r.json.recentContent) && r.json.recentContent.length > 0, 'recent content');
  assert(Array.isArray(r.json.recentActivity), 'recent activity');
  const logText = JSON.stringify(r.json.recentActivity);
  assert(!logText.includes(PASSWORD), 'no password in activity log');
});

await test('Markdown preview endpoint renders securely for the admin editor', async () => {
  const r = await admin('/markdown/preview', { method: 'POST', body: { markdown: '# عنوان\n\n**پررنگ**\n\n<script>alert(1)</script>' } });
  eq(r.status, 200);
  assert(r.json.html.includes('<h1>عنوان</h1>'), 'preview heading');
  assert(r.json.html.includes('<strong>پررنگ</strong>'), 'preview bold');
  assert(!r.json.html.includes('<script'), 'preview sanitized');
  assert(r.json.readingMinutes >= 1, 'reading minutes');
});

// Best-effort cleanup of anything left behind by a failed test in this run (session still valid here).
for (const id of created.products) await admin(`/products/${id}`, { method: 'DELETE' }).catch(() => {});
for (const id of created.projects) await admin(`/projects/${id}`, { method: 'DELETE' }).catch(() => {});
for (const id of created.posts) await admin(`/posts/${id}`, { method: 'DELETE' }).catch(() => {});
for (const id of created.pages) await admin(`/pages/${id}`, { method: 'DELETE' }).catch(() => {});
for (const id of created.media) await admin(`/media/${id}`, { method: 'DELETE' }).catch(() => {});

// Login throttling: use a unique username and the same IP.
const lockUser = `lock_${TS}`;
await test('Repeated failed logins are throttled (username + IP)', async () => {
  let got429 = false;
  for (let i = 0; i < 9; i++) {
    const r = await fetch(`${BASE}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: lockUser, password: `wrong-pass-${i}` }),
    });
    if (r.status === 429) {
      got429 = true;
      break;
    }
    eq(r.status, 401, 'failed login status');
  }
  assert(got429, 'expected 429 after repeated failures');
});

await test('Legitimate admin can still log in after another username was throttled; account sessions endpoint works', async () => {
  const r = await admin('/login', { method: 'POST', body: { username: USERNAME, password: PASSWORD }, csrfOverride: '', noCookies: true });
  eq(r.status, 200, 'login after throttle');
  csrf = r.json.csrfToken;
  const sessions = await admin('/account/sessions');
  eq(sessions.status, 200);
  assert(sessions.json.sessions.some((s) => s.current), 'current session listed');
  assert(sessions.json.sessions.every((s) => !('id' in s)), 'session ids not exposed');
});

await test('Logout revokes the session server-side (old cookie becomes invalid)', async () => {
  const oldCookie = [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  assert(oldCookie.includes('nex_admin_session='), 'have session cookie');
  const out = await admin('/logout', { method: 'POST' });
  eq(out.status, 200);
  eq((await admin('/me')).status, 401, 'no cookie after logout');
  const reuse = await admin('/me', { rawCookie: oldCookie });
  eq(reuse.status, 401, 'revoked session token rejected');
});

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log('\nFailures:');
  for (const f of failures) console.log(` - ${f.name}: ${f.message}`);
  process.exit(1);
}
console.log('All E2E checks passed.');
