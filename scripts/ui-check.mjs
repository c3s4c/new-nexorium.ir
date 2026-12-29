// Real-browser responsive & admin UI checks using system Edge/Chrome via puppeteer-core.
// Usage: start `npm run dev`, then `node scripts/ui-check.mjs`.
// Screenshots are written to test-results/screens/ (gitignored) for visual review.
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8788';
const TS = Date.now().toString(36);
const OUT = resolve(ROOT, 'test-results', 'screens');
mkdirSync(OUT, { recursive: true });

const BROWSER_CANDIDATES = [
  process.env.BROWSER_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const executablePath = BROWSER_CANDIDATES.find((p) => existsSync(p));
if (!executablePath) {
  console.error('No Chromium-based browser found. Set BROWSER_PATH.');
  process.exit(2);
}

function parseEnvFile(path) {
  const out = {};
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#') || !line.includes('=')) continue;
    out[line.slice(0, line.indexOf('=')).trim()] = line.slice(line.indexOf('=') + 1).trim();
  }
  return out;
}
const creds = parseEnvFile(resolve(ROOT, 'admin-credentials.local.txt'));
const USERNAME = creds.USERNAME || 'admin';
const PASSWORD = creds.PASSWORD || '';

let passed = 0;
const failures = [];
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failures.push({ name, message: err?.message || String(err) });
    console.log(`  FAIL  ${name}\n        ${err?.message || err}`);
  }
}

// ---------------------------------------------------------------------------
// Small API client (for fixtures / cleanup)
// ---------------------------------------------------------------------------
let apiCookie = '';
let apiCsrf = '';
async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (apiCookie) headers.Cookie = apiCookie;
  if (method !== 'GET') headers['X-CSRF-Token'] = apiCsrf;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}/api/admin${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  for (const c of res.headers.getSetCookie?.() ?? []) {
    const m = /^nex_admin_session=([^;]*)/.exec(c);
    if (m && m[1]) apiCookie = `nex_admin_session=${m[1]}`;
  }
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* ignore */
  }
  return { status: res.status, json };
}

// ---------------------------------------------------------------------------
// Browser helpers
// ---------------------------------------------------------------------------
const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--lang=fa-IR', '--font-render-hinting=none'],
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
const consoleErrors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));

async function goto(path, waitFor) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2', timeout: 30000 });
  if (waitFor) await page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 12000 }, waitFor);
}
async function waitText(text, timeout = 10000) {
  await page.waitForFunction((t) => document.body.innerText.includes(t), { timeout }, text);
}
async function clickText(selector, text) {
  const handles = await page.$$(selector);
  for (const h of handles) {
    const info = await h.evaluate((el) => ({ text: el.innerText || '', visible: !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) }));
    if (info.visible && info.text.includes(text)) {
      await h.click();
      return;
    }
  }
  throw new Error(`clickable "${selector}" containing "${text}" not found`);
}
async function overflowInfo() {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const diff = doc.scrollWidth - doc.clientWidth;
    const offenders = [];
    if (diff > 1) {
      for (const el of document.querySelectorAll('body *')) {
        const style = getComputedStyle(el);
        if (style.position === 'fixed' || style.display === 'none' || style.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && (r.right > window.innerWidth + 1.5 || r.left < -1.5)) {
          offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 2).join('.')} [${Math.round(r.left)}..${Math.round(r.right)}]`);
          if (offenders.length >= 4) break;
        }
      }
    }
    return { diff, offenders, innerWidth: window.innerWidth };
  });
}
async function shot(name, fullPage = true) {
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

console.log(`\nNexorium browser/UI checks against ${BASE} (browser: ${executablePath.split('\\').pop()})\n`);

// ---------------------------------------------------------------------------
// Fixtures: a rich Markdown post (tables + code) and an oversized source image
// ---------------------------------------------------------------------------
let fixturePostId = null;
const fixtureSlug = `ui-check-${TS}`;
const login = await api('/login', { method: 'POST', body: { username: USERNAME, password: PASSWORD } });
assert(login.status === 200, `API login failed (${login.status})`);
apiCsrf = login.json.csrfToken;

// Remove stale fixtures from earlier interrupted UI runs first.
const stale = await api('/posts?q=ui-check-&pageSize=100');
for (const p of stale.json?.items ?? []) {
  if (String(p.slug).startsWith('ui-check-')) await api(`/posts/${p.id}`, { method: 'DELETE' });
}

const fixturePost = await api('/posts', {
  method: 'POST',
  body: {
    title: 'بررسی چیدمان: جدول و بلوک کد در موبایل',
    slug: fixtureSlug,
    excerpt: 'نوشته آزمایشی برای بررسی جدول و کد در نمای موبایل.',
    content_md: [
      '## جدول نمونه',
      '',
      '| نام قطعه | توضیح | وضعیت | ستون اضافه | ستون پنجم |',
      '| --- | --- | --- | --- | --- |',
      '| میکروکنترلر | واحد پردازش اصلی سیستم | فعال | مقدار طولانی برای تست پیمایش افقی | ۱۲۳۴۵ |',
      '| ماژول ارتباطی | ارتباط بی‌سیم با برد اصلی | در حال بررسی | مقدار طولانی دیگر | ۶۷۸۹۰ |',
      '',
      '## بلوک کد',
      '',
      '```javascript',
      'function veryLongFunctionNameForTesting(parameterOne, parameterTwo, parameterThree) { return parameterOne + parameterTwo + parameterThree; }',
      '```',
      '',
      '> یک نقل‌قول نمونه برای بررسی فاصله‌ها و خوانایی در موبایل.',
      '',
      'متن پایانی نوشته آزمایشی.',
    ].join('\n'),
    featured_image_id: null,
    category_id: null,
    author_name: 'تیم نکسوریوم',
    tag_ids: [],
    status: 'published',
    is_featured: false,
    seo_title: '',
    seo_description: '',
    canonical_url: '',
    og_title: '',
    og_description: '',
    og_image_id: null,
    robots: 'index,follow',
    published_at: null,
  },
});
assert(fixturePost.status === 201, `fixture post creation failed: ${fixturePost.text?.slice(0, 120)}`);
fixturePostId = fixturePost.json.id;

const uploadFixturePath = resolve(ROOT, 'test-results', 'upload-fixture.png');
const uploadFixture = await sharp({
  create: { width: 1800, height: 1200, channels: 3, noise: { type: 'gaussian', mean: 128, sigma: 55 } },
})
  .png()
  .toBuffer();
writeFileSync(uploadFixturePath, uploadFixture);
console.log(`  fixture: oversized PNG ${(uploadFixture.length / 1024).toFixed(0)} KB (browser must compress it below 512 KB)`);

// ---------------------------------------------------------------------------
// Public responsive checks
// ---------------------------------------------------------------------------
console.log('\nPublic responsive layout (no horizontal overflow, mobile navigation, fonts)');
const viewports = [320, 375, 390, 768, 1024, 1440];
const publicPaths = [
  '/',
  '/about',
  '/services',
  '/services/nexo-service',
  '/products',
  '/products/car-flasher-kit',
  '/projects',
  '/projects/parpar',
  '/blog',
  '/blog/electronics-engineering-in-smart-products',
  `/blog/${fixtureSlug}`,
  '/contact',
  '/nope',
];

for (const width of [320, 375, 390, 768, 1024, 1440]) {
  await check(`Responsive sweep at ${width}px: no horizontal overflow on public pages; nav switches at 1024px`, async () => {
    await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
    const problems = [];
    for (const path of publicPaths) {
      await goto(path);
      const info = await overflowInfo();
      if (info.diff > 1) problems.push(`${path} overflows by ${info.diff}px ${info.offenders.join(', ')}`);
      if (width < 1024) {
        const mobileVisible = await page.$eval('.mobile-nav', (el) => getComputedStyle(el).display !== 'none');
        const mainHidden = await page.$eval('.main-nav', (el) => getComputedStyle(el).display === 'none');
        if (!mobileVisible || !mainHidden) problems.push(`${path}: mobile nav not active at ${width}px`);
      } else {
        const mainVisible = await page.$eval('.main-nav', (el) => getComputedStyle(el).display !== 'none');
        const mobileHidden = await page.$eval('.mobile-nav', (el) => getComputedStyle(el).display === 'none');
        if (!mainVisible || !mobileHidden) problems.push(`${path}: desktop nav not active at ${width}px`);
      }
    }
    assert(problems.length === 0, problems.slice(0, 5).join(' | '));
  });
}

await check('Typography: self-hosted Vazirmatn loads; prose table and code block scroll inside their own boxes on 375px', async () => {
  await page.setViewport({ width: 375, height: 800, deviceScaleFactor: 1 });
  await goto(`/blog/${fixtureSlug}`);
  const info = await page.evaluate(() => {
    const loaded = document.fonts.check('16px "Vazirmatn Variable"');
    const bodyFont = getComputedStyle(document.body).fontFamily;
    const pre = document.querySelector('.prose pre');
    const table = document.querySelector('.prose table');
    return {
      loaded,
      bodyFont,
      preScrollable: pre ? pre.scrollWidth > pre.clientWidth : false,
      tableScrollable: table ? table.scrollWidth > table.clientWidth : false,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      h1Size: parseFloat(getComputedStyle(document.querySelector('h1')).fontSize),
      bodySize: parseFloat(getComputedStyle(document.body).fontSize),
    };
  });
  assert(info.loaded, 'Vazirmatn font not loaded');
  assert(info.bodyFont.includes('Vazirmatn'), 'body font is not Vazirmatn');
  assert(info.preScrollable, 'code block should scroll horizontally within its container');
  assert(info.tableScrollable, 'table should scroll horizontally within its container');
  assert(info.docOverflow <= 1, `document overflows by ${info.docOverflow}px`);
});

await check('Mobile navigation opens, shows service divisions and navigates', async () => {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await goto('/');
  await page.click('#mobile-nav summary');
  await page.waitForFunction(() => document.querySelector('#mobile-nav')?.hasAttribute('open'), { timeout: 3000 });
  const panelVisible = await page.$eval('#mobile-nav-panel, .mobile-nav-panel', (el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 100);
  assert(panelVisible, 'mobile panel not visible');
  const hasDivisions = await page.evaluate(() => document.querySelector('.mobile-nav-panel')?.innerText.includes('Nexorium Digital') && document.querySelector('.mobile-nav-panel')?.innerText.includes('Nexo Service'));
  assert(hasDivisions, 'service divisions missing from mobile menu');
  await clickText('.mobile-nav-panel a', 'Nexorium Electronics');
  await page.waitForFunction(() => location.pathname === '/services/electronics', { timeout: 8000 });
  await waitText('مهندسی الکترونیک و سیستم‌های هوشمند');
  const stillOpen = await page.$eval('#mobile-nav', (el) => el.hasAttribute('open'));
  assert(!stillOpen, 'mobile nav should close after navigating');
});

await check('320px: hero, buttons and cards remain usable (tap targets ≥ 40px, no clipped primary button)', async () => {
  await page.setViewport({ width: 320, height: 700, deviceScaleFactor: 1 });
  await goto('/');
  const info = await page.evaluate(() => {
    const btn = document.querySelector('.hero-actions .btn');
    const r = btn.getBoundingClientRect();
    const social = document.querySelector('.social-list a').getBoundingClientRect();
    return { btnH: r.height, btnLeft: r.left, btnRight: r.right, social: Math.min(social.width, social.height), w: window.innerWidth };
  });
  assert(info.btnH >= 44, `CTA height ${info.btnH} too small`);
  assert(info.btnLeft >= 0 && info.btnRight <= info.w + 0.5, 'CTA clipped at 320px');
  assert(info.social >= 38, 'social tap targets too small');
});

// Screenshots for visual review
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
for (const [name, path] of [
  ['home-1440', '/'],
  ['home-375', '/'],
  ['services-nexo-1440', '/services/nexo-service'],
  ['products-1440', '/products'],
  ['product-detail-1440', '/products/car-flasher-kit'],
  ['projects-1440', '/projects'],
  ['blog-1440', '/blog'],
  ['blog-post-1440', '/blog/electronics-engineering-in-smart-products'],
  ['blog-rich-375', `/blog/${fixtureSlug}`],
  ['contact-1440', '/contact'],
  ['contact-375', '/contact'],
  ['about-1440', '/about'],
]) {
  const width = name.endsWith('375') || name.endsWith('390') ? 375 : 1440;
  await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
  await goto(path);
  await page.evaluate(() => document.fonts.ready);
  await shot(name);
}

// ---------------------------------------------------------------------------
// Contact form (progressive enhancement, real browser)
// ---------------------------------------------------------------------------
const contactName = `UI-${TS}`;
await check('Contact form: JS validation errors, then successful AJAX submission', async () => {
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await goto('/contact');
  await page.evaluate(() => {
    document.getElementById('contact-name').value = '';
    document.getElementById('contact-phone').value = '123';
    document.getElementById('contact-subject').value = 'موضوع آزمایشی';
    document.getElementById('contact-message').value = 'متن پیام آزمایشی رابط کاربری';
  });
  await page.click('#contact-form-el button[type="submit"]');
  await waitText('لطفاً خطاهای فرم را برطرف کنید.');
  const errorCount = await page.$$eval('.astryx-field.has-error', (els) => els.length);
  assert(errorCount >= 2, 'expected at least 2 field errors (name + phone)');
  // now fill valid values (keyboard for one field, DOM values for the rest) and submit via the AJAX handler
  await page.click('#contact-name');
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyA');
  await page.keyboard.up('Control');
  await page.type('#contact-name', contactName);
  await page.evaluate(
    (vals) => {
      for (const [id, value] of Object.entries(vals)) {
        const el = document.getElementById(id);
        if (el) el.value = value;
      }
    },
    {
      'contact-phone': '09993019669',
      'contact-subject': `موضوع رابط کاربری ${TS}`,
      'contact-message': `پیام آزمایشی ارسال‌شده از فرم جاوااسکریپت برای بررسی رفتار رابط کاربری. کد ${TS}`,
    }
  );
  await page.click('#contact-form-el button[type="submit"]');
  await page.waitForSelector('#contact-form-status .alert-success', { timeout: 10000 });
  const successText = await page.$eval('#contact-form-status', (el) => el.innerText);
  assert(successText.includes('پیام شما با موفقیت ثبت شد. پس از بررسی، در صورت نیاز با شما تماس خواهیم گرفت.'), 'success message text');
  const nameValue = await page.$eval('#contact-name', (el) => el.value);
  assert(nameValue === '', 'form should reset after success');
});

// ---------------------------------------------------------------------------
// Admin UI (desktop)
// ---------------------------------------------------------------------------
console.log('\nAdmin dashboard UI');
await check('Admin login via UI (wrong password shows error, correct password opens dashboard)', async () => {
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await goto('/admin');
  await page.waitForSelector('#login-username', { timeout: 10000 });
  await page.type('#login-username', USERNAME);
  await page.type('#login-password', 'wrong-password-12345');
  await page.click('button[type=submit]');
  await waitText('نام کاربری یا رمز عبور نادرست است.');
  // Set the React-controlled password field through the native setter so the state updates reliably.
  await page.$eval(
    '#login-password',
    (el, value) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    },
    PASSWORD
  );
  await page.click('button[type=submit]');
  await waitText('سلام،', 15000);
  await waitText('اقدامات سریع', 10000);
  const hasStats = await page.evaluate(() => document.body.innerText.includes('محصولات منتشرشده') && document.body.innerText.includes('اقدامات سریع'));
  assert(hasStats, 'dashboard stats/quick actions missing');
  await shot('admin-dashboard-1440');
});

await check('Admin navigation: sidebar links work and all sections load without errors', async () => {
  const sections = [
    ['محصولات', 'مدیریت محصولات'],
    ['پروژه‌ها', 'مدیریت پروژه‌ها'],
    ['وبلاگ', 'مدیریت وبلاگ'],
    ['صفحات و محتوا', 'صفحات و محتوا'],
    ['دسته‌بندی‌ها و برچسب‌ها', 'دسته‌بندی‌ها و برچسب‌ها'],
    ['کتابخانه تصاویر', 'کتابخانه تصاویر'],
    ['پیام‌های دریافتی', 'پیام‌های دریافتی'],
    ['تنظیمات سایت', 'تنظیمات سایت'],
    ['مدیریت حساب کاربری', 'مدیریت حساب کاربری'],
  ];
  for (const [linkText, heading] of sections) {
    await clickText('nav[aria-label="ناوبری پنل مدیریت"] a', linkText);
    await waitText(heading, 10000);
  }
});

await check('Admin mobile (390px): drawer opens, navigation works, no horizontal overflow', async () => {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await goto('/admin', 'سلام،');
  const dashboardOverflow = await overflowInfo();
  assert(dashboardOverflow.diff <= 1, `dashboard overflows at 390px by ${dashboardOverflow.diff}px: ${dashboardOverflow.offenders.join(', ')}`);
  await shot('admin-dashboard-390');
  const desktopSidebarHidden = await page.$eval('aside.sticky', (el) => getComputedStyle(el).display === 'none');
  assert(desktopSidebarHidden, 'desktop sidebar should be hidden on mobile');
  await page.click('button[aria-label="باز کردن منو"]');
  await page.waitForFunction(() => !!document.querySelector('aside.absolute'), { timeout: 3000 });
  await shot('admin-drawer-390', false);
  await page.evaluate(() => {
    const links = [...document.querySelectorAll('aside.absolute a')];
    links.find((a) => a.textContent.includes('محصولات'))?.click();
  });
  await waitText('مدیریت محصولات', 10000);
  await page.waitForFunction(() => !document.querySelector('aside.absolute'), { timeout: 4000 });
  const listOverflow = await overflowInfo();
  assert(listOverflow.diff <= 1, `products list overflows at 390px by ${listOverflow.diff}px: ${listOverflow.offenders.join(', ')}`);
  await shot('admin-products-390');
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
});

await check('Admin product editor: create draft with Markdown preview, verify in list, then delete via confirm dialog', async () => {
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await goto('/admin/products', 'مدیریت محصولات');
  await clickText('button', 'افزودن محصول');
  await waitText('افزودن محصول جدید');
  await page.waitForSelector('#field-title', { timeout: 10000 });
  await page.type('#field-title', `محصول آزمایشی رابط کاربری ${TS}`);
  await clickText('button', 'تولید خودکار');
  const slugValue = await page.$eval('#field-slug', (el) => el.value);
  assert(/^[a-z0-9-]+$/.test(slugValue) && slugValue.length > 2, `auto slug invalid: ${slugValue}`);
  await page.type('#field-short', 'توضیح کوتاه محصول آزمایشی رابط کاربری');
  await page.click('#field-category');
  await page.select('#field-category', await page.$eval('#field-category option:nth-child(2)', (el) => el.value));
  await clickText('button', 'افزودن ویژگی');
  await page.type('input[placeholder^="مثلاً برای ایجاد"]', 'ویژگی آزمایشی رابط کاربری');
  await page.click('.md-textarea');
  await page.type('.md-textarea', '## عنوان آزمایشی\n\nمتن **پررنگ** محصول آزمایشی.\n\n- مورد اول\n- مورد دوم');
  await clickText('button', 'پیش‌نمایش');
  await page.waitForSelector('.a-prose h2', { timeout: 10000 });
  const previewText = await page.$eval('.a-prose', (el) => el.innerText);
  assert(previewText.includes('عنوان آزمایشی') && previewText.includes('مورد اول'), 'markdown preview content missing');
  await clickText('button', 'دو ستونی');
  await shot('admin-product-editor-1440');
  await clickText('button', 'ایجاد محصول');
  await page.waitForFunction(() => /\/admin\/products\/\d+$/.test(location.pathname), { timeout: 10000 });
  await waitText('محصول با موفقیت ایجاد شد.', 8000);
  await page.waitForSelector('#field-title', { timeout: 10000 });
  const savedTitle = await page.$eval('#field-title', (el) => el.value);
  assert(savedTitle.includes('رابط کاربری'), 'saved title reloaded');
  // Back to the list and delete via the confirm dialog
  await clickText('a, button', 'بازگشت به فهرست');
  await waitText('مدیریت محصولات');
  await page.waitForFunction((slug) => document.body.innerText.includes(slug), { timeout: 8000 }, slugValue);
  // row-level delete button: the row containing the product title
  const clicked = await page.evaluate((title) => {
    const rows = [...document.querySelectorAll('tbody tr')];
    const row = rows.find((r) => r.innerText.includes(title));
    if (!row) return false;
    const btn = row.querySelector('button[title="حذف"]');
    if (!btn) return false;
    btn.click();
    return true;
  }, `رابط کاربری ${TS}`);
  assert(clicked, 'delete button for test product not found');
  await waitText('آیا از حذف محصول');
  await shot('admin-confirm-delete-1440', false);
  await clickText('.a-modal button', 'تأیید و حذف');
  await waitText('حذف شد', 10000);
  await page.waitForFunction((title) => !document.body.innerText.includes(title), { timeout: 8000 }, `رابط کاربری ${TS}`);
});

await check('Admin media library: browser-side compression of an oversized PNG, upload to D1, then delete', async () => {
  await goto('/admin/media', 'کتابخانه تصاویر');
  await clickText('button', 'افزودن تصویر');
  await waitText('افزودن تصویر به کتابخانه');
  const input = await page.waitForSelector('input[type=file]');
  await input.uploadFile(uploadFixturePath);
  await page.waitForFunction(() => document.body.innerText.includes('حجم نهایی:'), { timeout: 20000 });
  const badgeText = await page.evaluate(() => [...document.querySelectorAll('.a-badge')].map((e) => e.innerText).find((t) => t.includes('حجم نهایی')) || '');
  const ascii = badgeText
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/٫/g, '.');
  const kb = parseFloat(ascii.replace(/[^\d.]/g, ''));
  assert(badgeText.length > 0, 'final size badge missing');
  assert(ascii.includes('کیلوبایت') && kb > 0 && kb <= 512, `compressed image size unexpected: ${badgeText}`);
  await page.type('#media-upload-alt', `تصویر آزمایشی رابط کاربری ${TS}`);
  await shot('admin-media-upload-1440', false);
  await clickText('button', 'بارگذاری و ذخیره در کتابخانه');
  await waitText('تصویر با موفقیت در کتابخانه ذخیره شد.', 15000);
  await page.waitForFunction((alt) => document.body.innerText.includes(alt), { timeout: 8000 }, `تصویر آزمایشی رابط کاربری ${TS}`);
  // delete the uploaded media via its card
  const clicked = await page.evaluate((alt) => {
    const cards = [...document.querySelectorAll('article.a-card')];
    const card = cards.find((c) => c.innerText.includes(alt));
    if (!card) return false;
    card.querySelector('button')?.click();
    // find the delete button by text
    const del = [...card.querySelectorAll('button')].find((b) => b.innerText.includes('حذف'));
    if (!del) return false;
    del.click();
    return true;
  }, `تصویر آزمایشی رابط کاربری ${TS}`);
  assert(clicked, 'delete button for uploaded media not found');
  await waitText('حذف تصویر از کتابخانه');
  await clickText('.a-modal button', 'حذف تصویر');
  await waitText('تصویر از کتابخانه حذف شد.', 10000);
  await page.keyboard.press('Escape').catch(() => {});
  await shot('admin-media-1440');
});

await check('Admin inbox: UI message from contact form is visible, can be marked handled and deleted', async () => {
  await goto('/admin/messages', 'پیام‌های دریافتی');
  await page.type('input[aria-label="جستجو در پیام‌ها"]', contactName);
  await page.waitForFunction((name) => document.body.innerText.includes(name), { timeout: 8000 }, `موضوع رابط کاربری ${TS}`);
  const opened = await page.evaluate((subject) => {
    const rows = [...document.querySelectorAll('tbody tr')];
    const row = rows.find((r) => r.innerText.includes(subject));
    if (!row) return false;
    row.click();
    return true;
  }, `موضوع رابط کاربری ${TS}`);
  assert(opened, 'message row not found');
  await waitText('جزئیات پیام', 8000);
  await page.waitForFunction((subject) => document.querySelector('.a-modal')?.innerText.includes(subject), { timeout: 8000 }, `موضوع رابط کاربری ${TS}`);
  await shot('admin-message-detail-1440', false);
  await clickText('.a-modal button', 'بررسی شد');
  await waitText('بررسی‌شده', 8000);
  await clickText('.a-modal button', 'حذف پیام');
  await waitText('آیا از حذف پیام');
  await clickText('.a-modal button', 'تأیید و حذف');
  await waitText('پیام حذف شد.', 10000);
  await page.waitForFunction(() => !location.pathname.match(/\/admin\/messages\/\d+/), { timeout: 8000 });
});

await check('Admin settings & account pages load persisted values; saving settings works', async () => {
  await goto('/admin/settings', 'تنظیمات سایت');
  const siteName = await page.$eval('#setting-site_name', (el) => el.value);
  assert(siteName === 'نکسوریوم', `unexpected site_name: ${siteName}`);
  const phone = await page.$eval('#setting-phone', (el) => el.value);
  assert(phone === '09993019669', 'unexpected phone');
  await shot('admin-settings-1440');
  await clickText('button', 'ذخیره تنظیمات');
  await waitText('تنظیمات سایت ذخیره شد', 10000);
  await goto('/admin/account', 'مدیریت حساب کاربری');
  const username = await page.$eval('#account-username', (el) => el.value);
  assert(username === USERNAME, 'account username value');
  await page.waitForFunction(() => document.body.innerText.includes('نشست فعلی'), { timeout: 8000 });
  await shot('admin-account-1440');
  await goto('/admin/taxonomy', 'دسته‌بندی‌ها و برچسب‌ها');
  await waitText('الکترونیک خودرو');
  await shot('admin-taxonomy-1440');
});

await check('Admin logout via UI returns to login screen', async () => {
  await goto('/admin', 'سلام،');
  await clickText('button.a-sidebar-link.is-danger', 'خروج');
  await page.waitForSelector('#login-username', { timeout: 10000 });
  const notice = await page.evaluate(() => document.body.innerText);
  assert(notice.includes('با موفقیت از پنل مدیریت خارج شدید.'), 'logout notice missing');
});

await check('No unexpected browser console errors during the UI run', async () => {
  const meaningful = consoleErrors.filter((e) => !/favicon|Failed to load resource: the server responded with a status of (400|401|404|409|422|429)/.test(e));
  assert(meaningful.length === 0, meaningful.slice(0, 5).join(' | '));
});

// ---------------------------------------------------------------------------
// Cleanup & summary
// ---------------------------------------------------------------------------
const relogin = await api('/login', { method: 'POST', body: { username: USERNAME, password: PASSWORD } });
if (relogin.status === 200) {
  apiCsrf = relogin.json.csrfToken;
  if (fixturePostId) {
    const del = await api(`/posts/${fixturePostId}`, { method: 'DELETE' });
    if (del.status !== 200) console.log(`  warning: fixture post cleanup returned ${del.status}`);
  }
} else {
  console.log(`  warning: cleanup login returned ${relogin.status}`);
}
await browser.close();

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log('\nFailures:');
  for (const f of failures) console.log(` - ${f.name}: ${f.message}`);
  process.exit(1);
}
console.log(`All UI checks passed. Screenshots saved in ${OUT}`);
