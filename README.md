# Nexorium — Official Website (`new-nexorium.ir`)

Production website and admin dashboard for **Nexorium** — _Technology Beyond Limits._
Persian (fa-IR), RTL, server-rendered on **Cloudflare Pages + Pages Functions + D1**, with a
React admin dashboard at `/admin`.

| Item | Value |
| --- | --- |
| Intended canonical origin | https://nexorium.ir/ |
| Cloudflare Pages project | `new-nexorium-ir` (production branch `main`) |
| Pages URL (live now) | https://new-nexorium-ir.pages.dev |
| Production alias / deployment URLs | https://new-nexorium-ir.pages.dev (per-deploy URLs: `npx wrangler pages deployment list --project-name new-nexorium-ir`) |
| D1 database / binding | `new-nexorium-db` / `DB` (`c4dc48a9-461c-42e7-8a84-1777df09d4be`) |
| Admin panel | `/admin` (no public registration; one-time `SETUP_TOKEN` provisioning) |
| Hosting architecture | Cloudflare Pages + Pages Functions only (no Workers, no R2, no external DB) |

> **Custom domain status:** `nexorium.ir` is attached to the `new-nexorium-ir` Pages project and
> its verification is **pending a DNS record**. The authenticated Cloudflare OAuth token has
> `pages:write` but not `dns_records:write`, so the CNAME could not be created by tooling
> (API returned 403). Add this single record in Cloudflare → zone `nexorium.ir` → **DNS → Records**:
>
> | Type | Name | Target | Proxy status | TTL |
> | --- | --- | --- | --- | --- |
> | CNAME | `@` (`nexorium.ir`) | `new-nexorium-ir.pages.dev` | Proxied | Auto |
>
> Keep every other record as-is (the zone's `google-site-verification` TXT, nameservers, and
> subdomains such as `nexopaste.nexorium.ir`). Pages validates the domain and issues the
> certificate automatically after the record resolves. No other DNS change is required.

---

## 1. What is implemented

### Public website (server-rendered HTML, Persian/RTL)

- `/` — complete homepage: hero, about, four divisions, products, projects, latest blog posts,
  "Why Nexorium", collaboration CTA. All dynamic sections come from D1.
- `/about`, `/services`, `/services/digital`, `/services/electronics`, `/services/automotive`,
  `/services/nexo-service` (Nexo Service has its own teal sub-brand identity).
- `/products` + `/products/[slug]` — informational product showcase (no cart/checkout/orders).
  External store button opens in a new tab with `rel="noopener noreferrer"`; when no store URL
  is configured it is disabled and shows «لینک فروشگاه به‌زودی اضافه می‌شود».
- `/projects` + `/projects/[slug]` — projects with status label (Parpar ships as «در حال توسعه»
  without a fake URL), optional external project link.
- `/blog`, `/blog/[slug]`, `/blog/category/[slug]`, `/blog/tag/[slug]` — Markdown articles,
  search, categories, tags, related posts, reading time, pagination, featured post.
- `/contact` — contact cards (phone, WhatsApp, Instagram, Telegram, Bale) and a message form with
  the required notice. Works **without JavaScript** (POST + server render/redirect) and is
  progressively enhanced with an AJAX submit.
- Admin-created custom pages at `/[slug]` (reserved system slugs rejected).
- `/media/[id]` — image delivery from D1 BLOBs (strong ETag, 304, immutable caching, `nosniff`,
  sandbox CSP) or redirect for external URL media.
- 404/500 handling with proper status codes; 500 responses never expose stack traces.
- `sitemap.xml` (generated from D1 per request), `robots.txt`, `rss.xml` (`/feed` alias).
- Self-hosted Vazirmatn Variable font (woff2), no external font/CDN requests, no framework on the
  public site, one tiny progressive-enhancement script (`/js/site.js`).

### SEO

- Unique `<title>`, meta description, canonical, robots, Open Graph and Twitter Card on every page.
- `<!DOCTYPE html>`, `lang="fa" dir="rtl"`, single H1 per page, semantic landmarks, skip link.
- JSON-LD: `Organization`, `WebSite`, `WebPage`/`AboutPage`/`ContactPage`/`CollectionPage`/`ItemPage`,
  `BreadcrumbList`, `Service` (with `OfferCatalog`), `Product` (no fabricated offers/prices),
  `SoftwareApplication` (projects), `Blog`/`BlogPosting`, `ItemList`.
- Draft/scheduled content, search result pages (`?q=`), 404/500 and `/admin` are `noindex` and
  excluded from the sitemap; published content appears in the sitemap dynamically.
- Per-content overrides: SEO title, meta description, canonical URL, OG title/description/image,
  robots (`index|noindex`, `follow|nofollow`).
- Breadcrumbs and internal links throughout; clean lowercase Latin slugs, editable in admin.

### Admin dashboard (`/admin`, React + TypeScript + Vite + Tailwind CSS v4 + Lucide)

- Dedicated responsive app: login, one-time setup screen, dashboard, mobile drawer.
- Sections: داشبورد، محصولات، پروژه‌ها، وبلاگ، صفحات و محتوا، دسته‌بندی‌ها و برچسب‌ها،
  کتابخانه تصاویر، پیام‌های دریافتی، تنظیمات سایت، مدیریت حساب کاربری، خروج.
- Full CRUD for products, projects, posts, custom pages, categories, tags, media and messages.
  Lists support search, status/category filters, sorting, pagination, publish/unpublish and
  delete with confirmation dialogs.
- Markdown editor with toolbar, debounced live preview rendered by the same secure server
  pipeline, reading-time/word count, edit/preview/split modes (RTL-friendly; code/table LTR).
- Media library: library browser, upload (browser-side resize + WebP compression, final size
  shown, hard 512 KB limit), external HTTPS image URL with client-side preview, alt text editing,
  copy link, reference-protected deletion (lists where the image is used).
- Contact inbox: search by name/phone/subject, status filters (`new`, `read`, `handled`,
  `archived`), sort, detail modal (auto-marks new as read), delete confirmation.
- Site settings: brand, logo/favicon/default OG media, default SEO, contact channels, footer,
  copyright, default author, page sizes and homepage counts. Reflected on the public site
  immediately.
- Account: profile, password change (revokes all sessions), active sessions list, sign out other
  devices, logout.
- Activity log for admin actions (never logs passwords, hashes or tokens).

### Media without R2

- **Option A — direct image URL:** HTTPS-only validated, previewed in the browser, stored in D1 as
  a URL. The server never downloads or proxies external images (no SSRF); `/media/[id]` returns a
  302 redirect. Broken external images fall back to `/images/fallback.svg`.
- **Option B — upload into D1:** accepted JPEG/PNG/WebP only, final file must be ≤ **512 KB**
  (`512 * 1024` bytes). The browser decodes, resizes (max edge 1920 px) and compresses to WebP
  (quality/scale steps) before upload; the server independently enforces the 512 KB limit, checks
  real MIME via magic bytes, reads dimensions from image headers, stores the binary as a real
  SQLite **BLOB** (`media.data`), and computes a SHA-256 content hash. No Base64 is stored in text
  columns. Media IDs are immutable random IDs (`m` + 18 hex chars).
- Uploads store: id, original filename, MIME, size, width, height, alt text, BLOB, URL (for URL
  source), hash, created/updated timestamps.
- Deleting media that is referenced by any product/project/post/page/settings is blocked (409 with
  usage list); replacing an image creates a new media record so cached URLs never change content.

### Security

- Admin auth: PBKDF2-SHA256 (100,000 iterations — Workers WebCrypto cap) with per-password random
  salt; constant-time compare; dummy derivation for unknown usernames.
- Sessions: random 256-bit token, only its SHA-256 hash is stored; 12-hour expiry; `HttpOnly`,
  `SameSite=Lax`, `Secure` on HTTPS (production); token rotated on login; revoked server-side on
  logout, password change, and (optionally) other devices.
- CSRF: per-session token required in `X-CSRF-Token` on every non-GET admin API call, plus Origin
  host check; SameSite cookie.
- Login throttling: 15 failed attempts / 15 min per IP and 7 per username → HTTP 429; successful
  login clears recent failures for that IP/username.
- One-time setup: `POST /api/admin/setup` works only when zero admins exist **and** a valid
  `SETUP_TOKEN` secret (≥16 chars) is supplied; otherwise 403/503. It closes permanently after
  the first admin is created.
- Server-side validation on every field; parameterized SQL only (dynamic `ORDER BY` comes from
  fixed whitelists); whitelisted pagination; HTML escaping by Hono JSX.
- Markdown: `remark`/`remark-gfm` → `remark-rehype` (raw HTML dropped) → `rehype-sanitize`
  (http/https/mailto links, http/https images) → `rehype-stringify`. Stored XSS payloads are
  neutralized in public pages and in the admin preview.
- Contact form: server-side validation, normalized Iranian phone numbers, honeypot field
  (silently accepted, never stored), link-count spam heuristic, duplicate protection (same phone +
  message within 10 min), rate limit (3 per 10 min / 12 per 24 h per hashed IP).
- Headers: CSP (separate public/admin/API/media policies), `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, COOP, HSTS on HTTPS,
  `X-Robots-Tag: noindex` on `/admin`; request body limits (32 KB contact, 2 MB admin API).
- Secrets never in repo or bundles; API responses never include password hashes, session IDs,
  `ip_hash`; central error handler logs only a short message and shows generic errors.

---

## 2. Technology stack

| Layer | Choice |
| --- | --- |
| Hosting | Cloudflare Pages (static assets + Pages Functions) |
| SSR | Hono 5 + `hono/jsx` inside `functions/[[path]].ts` (no Workers-only adapters) |
| Admin SPA | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide icons |
| Database | Cloudflare D1 (SQLite), prepared statements, versioned migrations |
| Markdown | `unified`, `remark-parse`, `remark-gfm`, `remark-rehype`, `rehype-sanitize`, `rehype-stringify` |
| Images (Node scripts/tests only) | `sharp` (asset generation, browser-compression fixture, unit tests) |
| Tests | Vitest (unit), Node scripts (API E2E), `puppeteer-core` + system Edge/Chrome (browser/UI) |
| Tooling | Wrangler 4, ESLint 10 (flat config), TypeScript 6 |

No UI framework is shipped to public visitors: the homepage and all public pages are HTML + CSS +
~6 KB of optional JS.

---

## 3. Repository layout

```
functions/[[path]].ts        Pages Functions catch-all → Hono app
src/server/                  SSR app: routes, views (Hono JSX), API, auth, DB, media, SEO
  api/admin.ts               Admin REST API (products, projects, posts, pages, taxonomy, media, messages, settings, account)
  views/                     layout, components, home, services, products, projects, blog, contact, pages
  app.tsx                    middleware (security headers, body limits), API routing, admin shell, 404/error handlers
src/admin/                   React admin SPA (Vite root)
src/shared/                  Types + constants shared by server and admin
migrations/0001_initial_schema.sql
seed.sql                     Idempotent initial content + default settings (INSERT OR IGNORE)
public/                      Static assets: css, js, fonts (Vazirmatn), images, favicon, og-default.png
scripts/                     build/asset helpers, reset-local-db, e2e, ui-check, verify-prod, gen-prod-creds
tests/unit/                  Vitest unit tests
docs/ARCHITECTURE.md         Deeper architecture, data model and design decisions
wrangler.jsonc               Pages config, D1 binding DB, compatibility date 2026-12-23
```

---

## 4. Local development

Requirements: Node.js ≥ 20 (tested on 22), npm, Wrangler (installed locally).

```bash
npm install
cp .dev.vars.example .dev.vars          # then set a long random SETUP_TOKEN
npm run db:migrate:local                # applies migrations to the local D1 (.wrangler/state)
npm run db:seed:local                   # idempotent seed data
npm run build                           # builds dist/admin and copies public/ + _routes.json + _headers
npm run dev                             # wrangler pages dev dist --port 8788 --persist-to .wrangler/state
```

Open http://127.0.0.1:8788/ for the site and http://127.0.0.1:8788/admin for the dashboard.
The admin setup screen appears only while the local database has no admin and `SETUP_TOKEN` is set
in `.dev.vars`; after creating the first admin the setup endpoint returns 403.

Local scripts:

- `npm run db:reset:local` — removes **local** Wrangler state only (`.wrangler/state`) and the dev
  log; then re-run migrate/seed and create the admin again. Never touches production.
- `npm run assets:generate` — regenerates favicon PNGs, `og-default.png`, fallback image and
  manifest from the scripts (typographic mark, no external assets).
- `npm run dev` assumes a current `dist/`; run `npm run build` after frontend changes (Wrangler
  reloads Functions automatically when server source files change).

---

## 5. Admin provisioning

No credentials exist in source, seed SQL, or tests. The first admin is created through a one-time
protected setup flow:

### Local

1. Put a long random `SETUP_TOKEN` in `.dev.vars` (see `.dev.vars.example`).
2. Start the dev server and open `/admin`; the setup form is shown while no admin exists.
3. Enter the token, username, display name and a password (≥ 12 chars, letters + digits).
4. The setup route is closed immediately after creation.

### Production (already performed once)

```bash
# 1. Set the one-time secret on the Pages project (value is never echoed)
npx wrangler pages secret put SETUP_TOKEN --project-name new-nexorium-ir
# 2. Deploy (so the new deployment uses the secret / latest code)
npm run build && npx wrangler pages deploy dist --project-name new-nexorium-ir --branch main
# 3. Open https://new-nexorium-ir.pages.dev/admin (or https://nexorium.ir/admin after DNS),
#    complete the setup form with the token and a strong password.
```

The setup call can also be automated with `scripts/verify-prod.mjs --provision` when
`admin-credentials.production.local.txt` exists locally (see `scripts/gen-prod-creds.mjs`; both
files it writes/reads are gitignored). **Production credentials are stored only in the local,
gitignored `admin-credentials.production.local.txt`** — they are not printed in reports or logs.
Change the password from «مدیریت حساب کاربری» if you want a different one; a password change
revokes all sessions.

---

## 6. Database

- 15 tables: `admins`, `sessions`, `login_attempts`, `media`, `categories`, `tags`, `products`,
  `projects`, `blog_posts`, `post_tags`, `pages`, `contact_messages`, `site_settings`,
  `activity_logs` (plus D1's migration bookkeeping table).
- ISO-8601 UTC timestamps, foreign keys enforced, unique slugs, indexes on slugs, status,
  publication dates, categories, featured flags, sessions, login attempts, message status, media.
- Categories are typed (`product`, `project`, `post`, `page`); deleting a category or tag that is
  still referenced is rejected with 409 and an explanatory message. Media references use
  `ON DELETE RESTRICT` and are additionally checked by `getMediaUsage` before deletion.
- Migrations (tracked in `migrations/`; never drop/recreate production):

```bash
npm run db:migrate:local     # local D1
npm run db:migrate:remote    # remote D1 (new-nexorium-db)
npm run db:seed:local        # idempotent seed (INSERT OR IGNORE, never overwrites edited content)
npm run db:seed:remote       # idempotent seed on production
```

Production status: `0001_initial_schema.sql` applied, `seed.sql` applied (2 products, 2 projects,
2 published posts, 5 categories, 4 tags, 4 post-tag links, 22 settings).

Add new schema changes as new numbered files in `migrations/`; do not edit an applied migration.

---

## 7. Testing

```bash
npm run typecheck            # tsc --noEmit
npm run lint                 # eslint . (flat config)
npm test                     # Vitest unit tests (27)
npm run build                # production build + static copy + _routes.json/_headers

# With the local dev server running (npm run dev) and local admin credentials present:
npm run test:e2e             # 55 API/SSR/SEO/security checks (scripts/e2e.mjs)
npm run test:ui              # 19 real-browser checks at 320–1440 px (scripts/ui-check.mjs, Edge/Chrome)
node scripts/verify-prod.mjs https://new-nexorium-ir.pages.dev   # read-only production checks (+ --provision)
```

`test:e2e` and `test:ui` read the local admin credentials from the gitignored
`admin-credentials.local.txt` (URL/username/password) and never print them. `ui-check` writes
screenshots to `test-results/screens/` (gitignored).

Last results (this build):

| Check | Result |
| --- | --- |
| TypeScript `tsc --noEmit` | pass, 0 errors |
| ESLint | pass, 0 errors / 0 warnings |
| Vitest unit tests | 27/27 pass (Markdown rendering + XSS sanitization, validation/URL/phone, PBKDF2 auth, WebP/JPEG/PNG sniffing + dimensions, 512 KB limit, BLOB conversion) |
| API/SSR E2E | 55/55 pass (all public routes, unique SSR metadata/JSON-LD/doctype, drafts hidden, sitemap/robots/RSS, product/project/post/page/tag/category CRUD, unpublish, Markdown stored-XSS, settings reflection & validation, media upload/ETag/304/redirect/limits/reference protection, contact form HTML + JSON + honeypot + dedupe + rate limit + inbox, CSRF, Origin check, login throttling, session revocation, logout) |
| Browser/UI (Edge headless via puppeteer-core) | 19/19 pass (overflow sweep at 320/375/390/768/1024/1440 px; nav switch at 1024; mobile menu; Vazirmatn; prose table/code contained scroll at 375; contact AJAX; admin login/logout, sidebar navigation, mobile drawer, product create + Markdown preview + delete via dialog, browser compression of a 6 MB PNG to 376.6 KB then D1 upload/delete, inbox handling, settings save, no console errors) |
| Production verification (`new-nexorium-ir.pages.dev`) | 38/38 pass with `--provision` (first run, including one-time admin provisioning) and 33/33 on the read-only rerun (SSR + seeded D1 content, assets, admin shell, security headers, setup closed after provisioning, login, `HttpOnly`+`Secure`+`SameSite` cookie, D1 dashboard, logout revocation) |
| Lighthouse (in-app browser, local build, `/`, `/products/car-flasher-kit`, `/blog/…`) | Accessibility 100, Best Practices 100, SEO 100 on all three pages; the available Lighthouse tool does not run the performance category, so no performance score is claimed here |

---

## 8. Deployment

```bash
npm run verify               # typecheck + lint + unit tests + build
npx wrangler pages deploy dist --project-name new-nexorium-ir --branch main --commit-dirty=true
```

- Pages project `new-nexorium-ir` already exists (production branch `main`). If recreating:
  `npx wrangler pages project create new-nexorium-ir --production-branch main`.
- `wrangler.jsonc` sets `pages_build_output_dir: "./dist"`, compatibility date `2026-12-23`, and
  the D1 binding `DB` → `new-nexorium-db` (`c4dc48a9-461c-42e7-8a84-1777df09d4be`).
- `dist/_routes.json` excludes static asset paths (`/admin/assets/*`, `/css/*`, `/js/*`,
  `/fonts/*`, `/images/*`, favicon/og files, manifest) from Functions so Pages serves them
  directly; everything else goes through Hono. `dist/_headers` sets immutable caching for hashed
  admin assets and fonts.

### Environment variables / secrets

| Name | Where | Purpose |
| --- | --- | --- |
| `SETUP_TOKEN` | Pages secret (production), `.dev.vars` (local) | One-time `/admin` setup token. Required only while no admin exists; keep it set (the endpoint still returns 403 once an admin exists) or delete the secret afterwards. Never commit. |

No other environment variables, API keys or paid services are required. There is no R2 bucket,
no external database, and no email provider; contact messages live in D1 and appear in the admin
inbox.

---

## 9. Notes & known limitations

- **Custom domain DNS:** see the status box at the top. Everything is ready on the Pages side;
  only the apex CNAME record needs to be added by someone with DNS edit permission on the zone.
  Until then the production site is reachable at https://new-nexorium-ir.pages.dev (canonical URLs
  intentionally point to `https://nexorium.ir`).
- **D1 `LIKE` pattern cap:** D1's SQLite build limits `LIKE` patterns to 50 bytes (too small for
  Persian queries). All search filters use `instr(lower(col), lower(?)) > 0` instead.
- **PBKDF2 iterations:** Workers WebCrypto caps PBKDF2 at 100,000 iterations; the app uses
  100,000 with SHA-256, 16-byte random salts, 256-bit derived keys, and login throttling.
- **Scheduled posts:** publishing with a future `published_at` keeps the item hidden and out of
  the sitemap until that time; the admin list shows «زمان‌بندی‌شده».
- **Media URL images:** external hosts can block hotlinking or change content; broken images fall
  back to a local placeholder. Upload to D1 when reliability matters.
- **`nexurium_icon.png`** in the repo root is a pre-existing workspace asset kept untouched; the
  new site uses the typographic "NEXORIUM" wordmark/favicon generated by
  `scripts/generate-assets.mjs` and does not present that file as an official logo.
- **Fonts:** Vazirmatn Variable (SIL OFL) is self-hosted under `public/fonts/` with its license.
- No performance score is claimed from Lighthouse (the in-app tool used does not run that
  category); no perfect-score claims are made beyond the measured Accessibility / Best Practices
  / SEO categories above.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the deeper technical design.
