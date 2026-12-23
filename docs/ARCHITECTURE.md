# Nexorium — Architecture

This document explains how the production system is put together, why each technical choice was
made for Cloudflare Pages, and where the security boundaries are.

## 1. High-level shape

```
Browser ──► Cloudflare Pages (edge)
              ├─ static assets (public/ → dist/): CSS, JS, fonts, images, favicon, OG image, manifest
              │    excluded from Functions via dist/_routes.json
              └─ Pages Functions (functions/[[path]].ts)
                   └─ Hono 5 app (src/server/app.tsx)
                        ├─ /api/admin/*  → adminApi (Hono)         ← auth + CSRF middleware
                        ├─ /api/contact  → contact submission
                        ├─ /api/health
                        ├─ /admin, /admin/* → serves dist/admin/index.html (React SPA shell)
                        ├─ /media/:id    → D1 BLOB delivery / URL redirect
                        ├─ /sitemap.xml, /robots.txt, /rss.xml, /feed
                        └─ public routes → Hono JSX SSR views (D1 data) + 404/500

Admin SPA (React, /admin/*) ──fetch /api/admin/*──► same Pages Function (cookie + CSRF header)
```

- **No Cloudflare Workers, no R2, no external database, no paid APIs.** Pages Functions bundle
  the Hono app and are deployed with `wrangler pages deploy dist`.
- **SSR for the public site.** Google receives complete HTML (content, title, description,
  canonical, JSON-LD) in the first response. Client JavaScript is optional; the only public script
  (`public/js/site.js`) enhances the contact form, image fallbacks and mobile-menu closing.
- **React only powers `/admin`.** Vite builds `src/admin` into `dist/admin` with base `/admin/`.
- **Hono 5** has no separate Pages adapter export; `functions/[[path]].ts` passes the Pages
  `context` straight to `app.fetch(request, env, context)`. `env.DB` and `env.ASSETS` are Pages
  bindings (`ASSETS` is implicit in Pages Functions and used to serve the admin shell).

### Why not a full-stack framework?

The requirement is Cloudflare **Pages** + Pages Functions, not Workers. Modern full-stack
frameworks built on Workers-only adapters would either not run on Pages or push the project onto
Workers. Hono + Hono JSX is runtime-light, works as a Pages Function as-is, keeps the server
bundle small, and gives one process for SSR, SEO endpoints, media delivery and the API.

## 2. Request lifecycle (public page)

1. Request hits the edge. Static paths are served directly by Pages (not counted as Function
   invocations); everything else reaches `functions/[[path]].ts`.
2. Global middleware (`src/server/app.tsx`) runs `next()` and then adds security headers (CSP
   split by path: public / admin / API / media; `nosniff`, `frame-ancestors 'none'`/
   `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP, HSTS on HTTPS, cache policy).
3. Body limits apply to `/api/contact` (32 KB), `/api/admin/*` (2 MB) and `POST /contact` (64 KB).
4. The route loads `settings` + published custom pages (footer links) in parallel, queries D1
   with prepared statements, renders Markdown if needed via the sanitizing pipeline, builds
   metadata and JSON-LD (`src/server/seo.ts`), and returns `c.html('<!DOCTYPE html>' + <Layout>…)`.
5. `app.notFound` renders the 404 view with status 404 and `noindex,follow`; `app.onError` maps
   `ValidationError` to JSON (API) or text, and every other error to a generic 500 (stack traces
   only go to the server log as a one-line message).

`<!DOCTYPE html>` is prepended explicitly (`withDoctype`) because Hono JSX does not emit a
doctype, and Lighthouse reported quirks-mode without it.

## 3. Data model (D1 / SQLite)

Migration: `migrations/0001_initial_schema.sql`. Timestamps are ISO-8601 UTC text
(`strftime('%Y-%m-%dT%H:%M:%fZ','now')`), compared lexicographically.

| Table | Purpose / key columns |
| --- | --- |
| `admins` | `id`, unique `username COLLATE NOCASE`, `password_hash`, `display_name`, `last_login_at`, timestamps |
| `sessions` | `id` = SHA-256(raw token) PK, `admin_id` FK CASCADE, `csrf_token`, `expires_at`, `last_seen_at`, `ip`, `user_agent` |
| `login_attempts` | `ip`, `username`, `success`, `created_at` — throttling & cleanup |
| `media` | `id` (immutable `m` + 18 hex), `source` (`upload`/`url`), filename, `mime_type`, `size_bytes`, `width`, `height`, `alt_text`, `data BLOB`, `url`, `content_hash`, timestamps, CHECK constraints tying source ↔ data/url |
| `categories` | `name`, unique `slug`, `kind` (`product`/`project`/`post`/`page`), `description` |
| `tags` | unique `name`, unique `slug` |
| `products` | title, slug, short_description, content_md, featured_image_id, `gallery` JSON ids, category_id, `features` JSON array, store_url, status, is_featured, SEO fields, published_at, timestamps |
| `projects` | title, slug, summary, content_md, project_url, image_id, category_id, project_status, status, is_featured, SEO fields, published_at, timestamps |
| `blog_posts` | title, slug, excerpt, content_md, featured_image_id, category_id, author_name, status, is_featured, SEO fields, published_at, timestamps |
| `post_tags` | `(post_id, tag_id)` PK; post CASCADE, tag RESTRICT |
| `pages` | title, slug, excerpt, content_md, featured_image_id, status, SEO fields, published_at, timestamps |
| `contact_messages` | name, phone, email, subject, message, status (`new`/`read`/`handled`/`archived`), `ip_hash`, timestamps |
| `site_settings` | `key` PK, `value`, `updated_at` |
| `activity_logs` | admin_id (SET NULL), action, entity_type/id, summary, ip, created_at |

SEO columns on content tables: `seo_title`, `seo_description`, `canonical_url`, `og_title`,
`og_description`, `og_image_id`, `robots`.

Referential integrity:

- Media: `featured_image_id` / `image_id` / `og_image_id` use `ON DELETE RESTRICT`. Before any
  media delete, `getMediaUsage()` counts references across all content tables, JSON galleries and
  the three media settings, returning 409 with a Persian usage list. This also protects settings
  references that a plain FK could not express.
- Categories/tags: deletes are checked (`categoryUsageMap`, tag post count) before deletion and
  return 409 while referenced; FK RESTRICT is the second line of defense.
- `post_tags` are replaced inside a D1 `batch()` together with the post update/insert, which is
  atomic in D1.

Indexes cover slugs, status, published_at, category_id, featured flags, session expiry,
login_attempt lookups, contact status/date/phone, media hash/date and activity date.

### Search

D1's SQLite build limits `LIKE`/`GLOB` patterns to 50 bytes ("LIKE or GLOB pattern too complex"),
which Persian queries exceed after ~24 characters. All search filters therefore use
`instr(lower(COALESCE(col,'')), lower(?)) > 0` via `containsClause()` in `src/server/db.ts`.
Dynamic `ORDER BY` is chosen only from hard-coded variants; values are always bound parameters.

### Publication visibility

Public queries require `status = 'published' AND published_at IS NOT NULL AND published_at <= now`.
Drafts and future-scheduled items return 404 on public pages, are absent from listings/search/RSS,
and are excluded from the sitemap. Rows with `robots LIKE 'noindex%'` are also excluded from the
sitemap. Admin list queries intentionally include all states.

### Initial seed

`seed.sql` uses `INSERT OR IGNORE` / `WHERE NOT EXISTS` keyed by unique slugs/keys, so re-running
it never overwrites administrator edits and never duplicates rows. Seeded content: the two
products (store_url empty → pending state), NexoPaste (active, URL set) and Parpar (status
«در حال توسعه», URL empty), two published posts with categories/tags, and 22 settings keys.

## 4. Authentication & session security

- **Passwords:** `PBKDF2-SHA256`, 100,000 iterations (the Workers WebCrypto maximum), 16-byte
  random salt, 256-bit output, stored as `pbkdf2_sha256$100000$<salt>$<hash>` (base64url).
  `verifyPassword` parses and bounds the iteration count, re-derives, and compares in constant
  time. Unknown usernames run a dummy derivation of equivalent cost.
- **Sessions:** raw token = 32 random bytes (base64url), sent only in the cookie; D1 stores
  SHA-256(token) as `sessions.id`. Cookie `nex_admin_session`: `HttpOnly`, `SameSite=Lax`,
  `Path=/`, `Max-Age=43200` (12 h), `Secure` whenever the request is HTTPS or a non-localhost host.
  Expired sessions are rejected and cleaned up on login. `last_seen_at` is updated per request.
- **Logout / revocation:** delete the session row and clear the cookie. Password change updates the
  hash and deletes **all** sessions of that admin. "Sign out other devices" deletes all sessions
  except the current one. Stolen/old cookies stop working immediately (verified in E2E).
- **CSRF:** each session carries a random `csrf_token`; every non-GET/HEAD admin API request must
  send it in `X-CSRF-Token` (constant-time compare) and, when an `Origin` header is present, it
  must match the request host. Missing/wrong token or cross-origin → 403, even with a valid cookie.
- **Rate limiting:** `login_attempts` counts failures in a 15-minute window: 15 per IP, 7 per
  username → 429 with a retry hint. A successful login clears recent failures for that IP/username
  and deletes attempts older than 7 days.
- **One-time setup:** `GET /api/admin/setup/status` reports `{needsSetup, setupEnabled}`.
  `POST /api/admin/setup` returns 403 if any admin exists, 503 if `SETUP_TOKEN` is unset or shorter
  than 16 chars, 403 on token mismatch (constant-time compare + 300 ms delay), and validates
  username/password before hashing. It creates the admin, starts a session, and logs the event.
- **Authorization:** `requireAdmin` middleware is mounted after `/setup*` and `/login`, so every
  other `/api/admin/*` route requires a live session + CSRF. The admin SPA never makes authorization
  decisions; it reacts to 401 by returning to the login screen.
- **Not exposed:** `password_hash`, session IDs, `ip_hash` never leave the server. Admin message
  queries select explicit columns (no `ip_hash`). Activity logs contain summaries and admin IDs
  only. Public errors are generic.

## 5. Media subsystem (no R2)

### Upload path

1. **Browser** (`src/admin/imageTools.ts`): reads the selected JPEG/PNG/WebP (up to 30 MB source),
   decodes with `createImageBitmap` (fallback `<img>`), scales the longest edge to ≤ 1920 px,
   draws to canvas (dark backdrop only for JPEG fallback), and encodes WebP at quality steps
   `0.86 → 0.78 → 0.70 → 0.62 → 0.55 → 0.50 → 0.45` with scale reductions after the first passes.
   It stops at the first result ≤ 512 KB and reports the final size/dimensions in the UI. If the
   limit cannot be met it shows an explanatory Persian error and nothing is uploaded.
2. **Server** (`POST /api/admin/media/upload`): rejects `Content-Length > 700 KB` and files > 512 KB
   (413); sniffs real MIME from magic bytes (JPEG/PNG/WebP), parses dimensions from the file
   headers (PNG IHDR, JPEG SOF segments, WebP `VP8X`/`VP8L`/`VP8 ` little-endian), rejects
   invalid/truncated files and dimensions > 6000 px (400), computes SHA-256, generates an
   immutable media ID, and inserts the binary as a `Uint8Array` bound to a SQLite BLOB column.
   No filesystem, no R2, no Base64 in text columns.
3. Alt text is stored alongside; multiple items can be reused anywhere via media pickers.

### URL path

`POST /api/admin/media/url` accepts only absolute `https://` URLs without credentials, stores the
URL with `source='url'` and never fetches it (no SSRF). The admin UI previews the image in the
browser. Broken external images fall back client-side to `/images/fallback.svg`.

### Delivery (`GET /media/:id`)

- Upload: re-reads metadata + BLOB from D1, returns the stored MIME type with
  `Cache-Control: public, max-age=31536000, immutable`, strong `ETag` (`"<id>-<hash16>"`, 304 on
  `If-None-Match`), `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`,
  `Cross-Origin-Resource-Policy: cross-origin`.
- URL: `302` redirect to the external URL (short cache), never proxied.
- Unknown/invalid IDs → 404. IDs never change when an image is "replaced" (a replacement creates a
  new media row), so immutable caching can never serve stale content.

### 512 KB limit

The limit is enforced twice: in the browser before bytes leave the device (with a visible final
size + rejection message) and on the server regardless of what the client sends (413/400). This is
an intentional application-level limit independent of D1's technical capacity.

## 6. Markdown pipeline

`src/server/markdown.ts`:

```
markdown → remark-parse → remark-gfm → remark-rehype (allowDangerousHtml=false) → rehype-sanitize → rehype-stringify
```

- GFM gives headings, paragraphs, emphasis/strong, ordered/unordered lists, links, images (GFM
  block images render as links), blockquotes, fenced code with `language-*` classes, inline code,
  tables and thematic breaks.
- Raw embedded HTML nodes are dropped by `remark-rehype` because `allowDangerousHtml` is false.
  As defense in depth, `rehype-sanitize` runs with the GitHub schema restricted to `http`, `https`
  and `mailto` for `href` and `http`/`https` for `src`; only `language-*` classes pass on `<code>`.
  `javascript:`, `data:` URLs, event handlers, `<script>`, `<iframe>`, `<svg>` etc. cannot survive.
- Word count and reading time (180 words/min) are derived from `mdast-util-to-string`.
- The same function renders public content and the admin preview (`POST /api/admin/markdown/preview`),
  so what the editor previews is exactly what visitors get. The admin renders preview HTML via
  `dangerouslySetInnerHTML` only with this server-sanitized output.
- Public CSS keeps prose RTL while `pre`, `code` and tables use `direction: ltr` /
  `unicode-bidi: isolate` and contained horizontal scroll.

## 7. SSR views, design system and assets

- Server components live in `src/server/views/*.tsx` with `/** @jsxImportSource hono/jsx */`
  (per-file pragma; `tsconfig` is configured for React JSX so the admin app type-checks normally).
- Typography: self-hosted **Vazirmatn Variable** (Arabic + Latin + Latin-ext woff2, OFL) with
  `font-display: swap`, preloaded in `<head>`. No Google Fonts.
- Visual identity: dark navy/graphite surfaces, one restrained cyan accent (`--accent-rgb`) with
  controlled secondary tones for divisions (Digital sky, Electronics indigo, Automotive amber) and
  a distinct teal Nexo Service sub-brand theme (`theme-nexo`, own display wordmark, rounded icon
  treatment). Wordmark and favicon are typographic (geometric "N" + NEXORIUM); `og-default.png`,
  `apple-touch-icon.png`, `favicon-32.png`, fallback SVG and manifest are generated by
  `scripts/generate-assets.mjs` with `sharp`.
- `public/css/site.css` is hand-written (design tokens, logical properties for RTL, grid/flex,
  responsive breakpoints at 1100/1023/960/760/680/520/360 px, reduced-motion and print rules).
- Generated covers (CSS gradient + grid + icon + category label) are used whenever no image is
  chosen, so the site looks complete without stock photos, and no fake product imagery is implied.
- Service pages and About content are structural site content in `src/server/content.ts`
  (verbatim from the brief). Products, projects, posts, custom pages, taxonomy, media and settings
  are database-driven; services list, home counts and footer text are settings/DB-driven where it
  matters.

## 8. SEO implementation

- `buildMeta()` produces title, description, canonical (explicit override or self path), robots,
  OG/Twitter fields. `mediaPublicUrl()` turns media IDs into absolute `https://nexorium.ir/media/...`
  or `/og-default.png`.
- Canonicals: filtered/paginated listing pages self-canonicalize with their category/page query;
  search (`?q=`) canonicalizes to the base listing and is `noindex,follow`. Page > 1 adds a suffix
  and is self-canonical.
- JSON-LD is generated per route with `@graph` (`graphJsonLd`) including `Organization` when
  `settings` is passed, and escaped via `serializeJsonLd` (`<`, `>`, `&`, U+2028/2029) to prevent
  script breakout.
- `sitemap.xml` is generated per request from D1 (static routes + divisions + published products,
  projects, posts, pages, plus blog categories) with `lastmod` from `updated_at`; drafts and
  `noindex` rows are excluded. `robots.txt` disallows `/admin`, `/api/`, `/contact?` and links the
  sitemap. RSS 2.0 feed (latest 30 posts) includes title/link/guid/pubDate/author/category/description.
- Persian dates use `Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran' })`.

## 9. Admin SPA

- `src/admin/App.tsx` handles auth bootstrapping (`/me` → 401 → `/setup/status`), a small History
  API router (no router dependency), the responsive shell (sticky sidebar on `lg+`, overlay drawer
  on mobile), toasts and focus handling.
- `api.ts` wraps fetch: JSON + `X-CSRF-Token` on writes, error normalization (`ApiError` with
  `fields`), global 401 handler that returns to login.
- Content editors share `SlugField` (auto-suggest from Latin titles + random fallback for Persian),
  `ImageField`, `GalleryField` (multi-select picker), `FeaturesEditor`, `SeoSection`, `PublishCard`
  (status, publish date with scheduling hint, featured flag, save/back/view), and `MarkdownEditor`.
- `MediaPicker` reuses the same library/upload/URL panels as the Media page; already-attached
  gallery images are not re-addable from the picker (they are removed from the form instead).
- Lists (`ListPages.tsx`) handle all four content kinds with server-side search/filter/sort/page,
  desktop tables and mobile cards, publish toggles (fetch full record → PUT with flipped status),
  and delete confirmations.
- Styling: Tailwind v4 utilities + a small component layer in `src/admin/styles.css` using
  `@theme` tokens shared with the public palette. Admin bundle: ~397 KB JS (110 KB gzip) and
  ~40 KB CSS (8.8 KB gzip); fonts are served from the same `/fonts` files.

## 10. Contact pipeline

`src/server/contact.ts` is shared by the HTML form handler (`POST /contact` → 303 redirect to
`/contact?sent=1#contact-form`) and the JSON endpoint (`POST /api/contact`). Validation errors are
returned per field (422). Phone numbers are normalized from Persian/Arabic digits and `+98` forms
to `09…`; mobile (`09xxxxxxxxx`) and landline (`0[1-8]…`) formats are accepted. Spam controls:
honeypot `website` (returns 200 success without storing), >3 links rejected, duplicate
(phone + exact message within 10 min) → 409, rate limit counted from stored messages for a hashed
IP (3 per 10 min, 12 per 24 h) → 429. No IP addresses are exposed to the admin UI; only an
`ip_hash` is stored.

The browser script submits JSON, renders field errors inline and shows success alert text; without
JS the normal form POST works and the server re-renders the page with errors or redirects.

## 11. Testing strategy

| Layer | Tool | What it covers |
| --- | --- | --- |
| Unit | Vitest (`tests/unit`) | Markdown features + XSS vectors, slug/URL/phone/email validation, PBKDF2 hashing, image sniffing/dimension parsing (PNG, JPEG, WebP VP8/VP8L/VP8X), 512 KB rejection, BLOB conversions |
| API/SSR E2E | `scripts/e2e.mjs` (Node fetch against `wrangler pages dev`) | SSR metadata uniqueness/JSON-LD/doctype/CSP, 404s, sitemap/robots/RSS, full admin auth/CSRF/Origin/rate-limit/session revocation matrix, CRUD + publish flows for all content types, Markdown XSS, media upload/serve/ETag/304/limits/redirects/reference protection, settings reflection, contact flow + inbox |
| Browser/UI | `scripts/ui-check.mjs` (puppeteer-core + system Edge/Chrome) | Real layout at 320/375/390/768/1024/1440 px (overflow, nav switching, tap targets, contained table/code scroll), font loading, mobile menu, contact AJAX, admin login/navigation/mobile drawer, product editor + preview + delete dialog, browser image compression and upload flow, inbox, settings, logout |
| Production | `scripts/verify-prod.mjs` | Read-only checks of the deployed site (and optional one-time provisioning) |
| Lighthouse | In-app browser `lighthouse` tool | Accessibility / Best Practices / SEO on home, product and blog pages |

No credentials are embedded in tests: E2E/UI/verify scripts read the gitignored
`admin-credentials*.txt` files. The local D1 state can be reset with `npm run db:reset:local`
(never remote).

## 12. Deployment topology

- **Pages project:** `new-nexorium-ir`, production branch `main`, output `dist/`, functions
  auto-detected in `functions/`.
- **D1:** `new-nexorium-db` (id `c4dc48a9-461c-42e7-8a84-1777df09d4be`, ENAM), binding `DB`
  declared in `wrangler.jsonc` (so both `wrangler pages dev` and `pages deploy` bind it).
- **Secrets:** `SETUP_TOKEN` set on the Pages project (`wrangler pages secret put SETUP_TOKEN
  --project-name new-nexorium-ir`); local `.dev.vars` ignored by git.
- **Static routing:** `scripts/copy-static.mjs` copies `public/` to `dist/` and emits
  `_routes.json` (include `/*`, exclude static prefixes/files) and `_headers` (immutable cache for
  `/admin/assets/*` and `/fonts/*`, short cache for CSS/JS/images, manifest content type).
- **Custom domain:** `nexorium.ir` was added to the Pages project via the Cloudflare API
  (`POST /accounts/.../pages/projects/new-nexorium-ir/domains`), which succeeded and set the
  domain to `pending` with reason "CNAME record not set". The OAuth token used by Wrangler lacks
  DNS edit permission (403 on `POST /zones/.../dns_records`), so the apex CNAME record
  `nexorium.ir → new-nexorium-ir.pages.dev` (proxied) must be added manually in the Cloudflare
  dashboard. Existing records (zone TXT verification, NS, `nexopaste` subdomain) were not touched.

## 13. Key trade-offs and edge-case decisions

- **Hono JSX over React SSR:** smaller bundle, no hydration, direct control over HTML; the cost is
  writing components against Hono's JSX typings (numeric attributes like `maxlength`, SVG via
  trusted raw strings in `icons.ts`).
- **Hand-written public CSS vs utility framework:** keeps the public payload tiny and lets the
  design be RTL-first with logical properties; Tailwind is used only in the admin app.
- **D1 BLOBs + URL media vs R2:** satisfies the "no R2" constraint with immutable caching and
  ETags; the 512 KB limit keeps D1 rows and egress small. External URLs cover larger art without
  server-side fetching.
- **PBKDF2 100k iterations:** mandated by Workers WebCrypto limits; mitigated with rate limiting,
  strong password policy, generic errors, and dummy derivations.
- **Markdown sanitization:** dropping raw HTML (rather than allowing a subset) is the smallest
  attack surface; Markdown itself still covers every required construct.
- **Content rendering strategy:** pages are rendered per request (D1 read + small Markdown parse)
  so admin edits appear immediately and sitemap/canonical logic stays dynamic; static assets are
  long-cached via `_headers` and immutable hashed admin bundles.
- **Search:** `instr()` instead of `LIKE` due to D1's 50-byte pattern cap; ASCII case-insensitivity
  comes from `lower()` and Persian/Arabic script is caseless for this purpose.
- **Admin SPA shell:** served from `env.ASSETS` (`/admin/index.html`) for `/admin` and any deep
  link, with `Cache-Control: no-cache`, `X-Robots-Tag: noindex, nofollow`, and admin CSP; hashed
  `/admin/assets/*` bypass Functions and are served by Pages with immutable caching.
