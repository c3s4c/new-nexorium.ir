// Generates brand-neutral static assets (favicon, touch icon, default Open Graph image).
// Run with: npm run assets:generate
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pub = resolve(root, 'public');
await mkdir(resolve(pub, 'images'), { recursive: true });

const mark = (x, y, size, stroke = '#38bdf8', width = 6) => {
  // Geometric "N" monogram drawn with strokes only (no font dependency).
  const w = size;
  const h = size;
  return `<path d="M ${x} ${y + h} V ${y} L ${x + w} ${y + h} V ${y}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
};

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#0a1220"/>
  <rect x="1.5" y="1.5" width="61" height="61" rx="12.5" fill="none" stroke="#1e3a52" stroke-width="2"/>
  ${mark(21, 18, 22, '#38bdf8', 6)}
</svg>`;
await writeFile(resolve(pub, 'favicon.svg'), faviconSvg, 'utf8');

const touchSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
  <rect width="180" height="180" fill="#070b12"/>
  <rect x="4" y="4" width="172" height="172" rx="36" fill="#0a1220" stroke="#1e3a52" stroke-width="4"/>
  ${mark(58, 50, 64, '#38bdf8', 16)}
</svg>`;
await sharp(Buffer.from(touchSvg)).png().toFile(resolve(pub, 'apple-touch-icon.png'));
await sharp(Buffer.from(faviconSvg)).resize(32, 32).png().toFile(resolve(pub, 'favicon-32.png'));

const grid = Array.from({ length: 14 }, (_, i) => `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="630" stroke="#94a3b8" stroke-opacity="0.055" stroke-width="1"/>`).join('') +
  Array.from({ length: 8 }, (_, i) => `<line x1="0" y1="${i * 90}" x2="1200" y2="${i * 90}" stroke="#94a3b8" stroke-opacity="0.055" stroke-width="1"/>`).join('');

const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glow" cx="78%" cy="18%" r="70%">
      <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.30"/>
      <stop offset="55%" stop-color="#0ea5e9" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#070b12" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="line" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#6366f1" stop-opacity="0.2"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#070b12"/>
  ${grid}
  <rect width="1200" height="630" fill="url(#glow)"/>
  <circle cx="985" cy="150" r="230" fill="none" stroke="#38bdf8" stroke-opacity="0.16" stroke-width="1.5"/>
  <circle cx="985" cy="150" r="160" fill="none" stroke="#38bdf8" stroke-opacity="0.22" stroke-width="1.5"/>
  <circle cx="985" cy="150" r="90" fill="none" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="1.5"/>
  <circle cx="985" cy="60" r="7" fill="#38bdf8"/>
  <circle cx="835" cy="150" r="5" fill="#7dd3fc"/>
  <circle cx="1075" cy="240" r="4" fill="#7dd3fc"/>
  <rect x="66" y="64" width="62" height="62" rx="15" fill="#0a1220" stroke="#1e3a52" stroke-width="2"/>
  ${mark(85, 81, 24, '#38bdf8', 6)}
  <text x="148" y="108" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="700" letter-spacing="7" fill="#e7eef8">NEXORIUM</text>
  <rect x="66" y="236" width="56" height="5" rx="2.5" fill="#38bdf8"/>
  <text x="66" y="322" font-family="Arial, Helvetica, sans-serif" font-size="68" font-weight="700" fill="#f1f5f9">Technology</text>
  <text x="66" y="400" font-family="Arial, Helvetica, sans-serif" font-size="68" font-weight="700" fill="url(#line)">Beyond Limits.</text>
  <text x="66" y="474" font-family="Arial, Helvetica, sans-serif" font-size="25" fill="#94a3b8">Software &#183; Electronics &#183; Automotive Technology &#183; Digital Products</text>
  <line x1="66" y1="540" x2="1134" y2="540" stroke="#94a3b8" stroke-opacity="0.18" stroke-width="1"/>
  <text x="66" y="584" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700" letter-spacing="1.5" fill="#38bdf8">nexorium.ir</text>
  <text x="1134" y="584" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="20" letter-spacing="2" fill="#64748b">NEXORIUM TECHNOLOGIES</text>
</svg>`;
await sharp(Buffer.from(ogSvg)).png({ compressionLevel: 9 }).toFile(resolve(pub, 'og-default.png'));

const faviconFallback = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <rect width="640" height="400" fill="#0c1422"/>
  <circle cx="320" cy="176" r="86" fill="none" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="2"/>
  ${mark(292, 140, 56, '#38bdf8', 10)}
  <text x="320" y="322" text-anchor="middle" font-family="Tahoma, Arial, sans-serif" font-size="26" fill="#cbd5e1">تصویر در دسترس نیست</text>
</svg>`;
await writeFile(resolve(pub, 'images/fallback.svg'), faviconFallback, 'utf8');

const manifest = {
  name: 'نکسوریوم',
  short_name: 'Nexorium',
  description: 'مجموعه فناوری، نرم‌افزار و مهندسی نکسوریوم',
  lang: 'fa',
  dir: 'rtl',
  start_url: '/',
  display: 'standalone',
  background_color: '#070b12',
  theme_color: '#070b12',
  icons: [
    { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
  ],
};
await writeFile(resolve(pub, 'site.webmanifest'), JSON.stringify(manifest, null, 2), 'utf8');
console.log('Generated static brand assets.');
