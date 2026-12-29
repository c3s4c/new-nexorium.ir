// Copies the public/ directory into dist/ after the admin bundle has been built,
// and writes Cloudflare Pages routing/header configuration.
import { cp, mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pub = resolve(root, 'public');
const dist = resolve(root, 'dist');

await mkdir(dist, { recursive: true });
await cp(pub, dist, { recursive: true, force: true });

// Astryx design-system stylesheets + the built Nexorium theme, served from /css/* for the
// server-rendered public website (the admin bundle imports the same files through Vite).
await mkdir(resolve(dist, 'css'), { recursive: true });
await cp(resolve(root, 'node_modules/@astryxdesign/core/src/reset.css'), resolve(dist, 'css/astryx-reset.css'));
await cp(resolve(root, 'node_modules/@astryxdesign/core/dist/astryx.css'), resolve(dist, 'css/astryx.css'));
await cp(resolve(root, 'src/themes/nexorium/nexorium.css'), resolve(dist, 'css/nexorium.css'));

// Static asset paths bypass Pages Functions entirely (served directly by the edge),
// everything else is routed through the Hono app in functions/[[path]].ts.
const routes = {
  version: 1,
  include: ['/*'],
  exclude: [
    '/admin/assets/*',
    '/css/*',
    '/js/*',
    '/fonts/*',
    '/images/*',
    '/favicon.svg',
    '/favicon-32.png',
    '/apple-touch-icon.png',
    '/og-default.png',
    '/site.webmanifest',
  ],
};
await writeFile(resolve(dist, '_routes.json'), JSON.stringify(routes, null, 2), 'utf8');

const headers = `/admin/assets/*
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
  Access-Control-Allow-Origin: *
/images/*
  Cache-Control: public, max-age=86400
/css/*
  Cache-Control: public, max-age=3600, must-revalidate
/js/*
  Cache-Control: public, max-age=3600, must-revalidate
/favicon.svg
  Cache-Control: public, max-age=86400
/favicon-32.png
  Cache-Control: public, max-age=86400
/apple-touch-icon.png
  Cache-Control: public, max-age=86400
/og-default.png
  Cache-Control: public, max-age=86400
/site.webmanifest
  Cache-Control: public, max-age=86400
  Content-Type: application/manifest+json
`;
await writeFile(resolve(dist, '_headers'), headers, 'utf8');

try {
  await access(resolve(dist, 'admin/index.html'));
} catch {
  throw new Error('dist/admin/index.html is missing — did the Vite build run?');
}

console.log('Copied public assets and wrote _routes.json / _headers.');
