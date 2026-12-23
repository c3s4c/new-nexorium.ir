import { Hono } from 'hono';
import type { Context } from 'hono';
import { DEFAULT_SETTINGS } from '../../shared/constants';
import type {
  AdminProfile,
  ContactMessage,
  ContentStatus,
  MeResponse,
  MessageStatus,
  SetupStatus,
} from '../../shared/types';
import {
  burnPasswordTime,
  checkLoginRateLimit,
  clearSessionCookie,
  createSession,
  destroySession,
  hashPassword,
  isValidUsername,
  recordLoginAttempt,
  requireAdmin,
  setSessionCookie,
  validatePasswordStrength,
  verifyPassword,
} from '../auth';
import {
  assertCategory,
  assertMediaExist,
  filterExistingTagIds,
  mapUniqueError,
  parsePageInput,
  parsePostInput,
  parseProductInput,
  parseProjectInput,
} from '../content-input';
import {
  categoryUsageMap,
  getDashboardData,
  getMediaMeta,
  getMediaUsage,
  getMessageById,
  getPageById,
  getPostById,
  getProductById,
  getProjectById,
  getSettings,
  listActivity,
  listCategories,
  listMedia,
  listMessages,
  listPages,
  listPosts,
  listProducts,
  listProjects,
  listTags,
  logActivity,
  updateSettings,
} from '../db';
import type { AppEnv, D1Database } from '../env';
import { markdownExcerpt, renderMarkdown } from '../markdown';
import { generateMediaId, insertUploadedMedia, validateUpload } from '../media';
import { nowIso, timingSafeEqual } from '../util';
import {
  ValidationError,
  cleanText,
  getClientIp,
  isValidIranianPhone,
  normalizePhone,
  validateHttpsImageUrl,
  validateHttpUrl,
  validateOptionalMediaId,
  validateSlug,
} from '../validation';

export const adminApi = new Hono<AppEnv>();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
async function readJson(c: Context<AppEnv>): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new ValidationError('ساختار درخواست نامعتبر است.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('داده‌های ارسالی نامعتبر است.');
  }
  return body as Record<string, unknown>;
}

function parseIdParam(c: Context<AppEnv>): number {
  const id = Number.parseInt(c.req.param('id') ?? '', 10);
  if (!Number.isFinite(id) || id < 1) throw new ValidationError('شناسه نامعتبر است.', undefined, 400);
  return id;
}

function parsePaging(c: Context<AppEnv>, defaultSize = 20): { page: number; pageSize: number } {
  const page = Math.max(1, Number.parseInt(c.req.query('page') ?? '1', 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(c.req.query('pageSize') ?? String(defaultSize), 10) || defaultSize));
  return { page, pageSize };
}

function statusQuery(c: Context<AppEnv>): ContentStatus | undefined {
  const s = c.req.query('status');
  return s === 'published' || s === 'draft' ? s : undefined;
}

async function loadAdminProfile(db: D1Database, id: number): Promise<AdminProfile | null> {
  return db
    .prepare('SELECT id, username, display_name, last_login_at, created_at FROM admins WHERE id = ?')
    .bind(id)
    .first<AdminProfile>();
}

async function requireAdminCount(db: D1Database): Promise<number> {
  const row = await db.prepare('SELECT COUNT(*) AS cnt FROM admins').first<{ cnt: number }>();
  return Number(row?.cnt ?? 0);
}

// ---------------------------------------------------------------------------
// Public (unauthenticated) admin endpoints: setup status, one-time setup, login
// ---------------------------------------------------------------------------
adminApi.get('/setup/status', async (c) => {
  const count = await requireAdminCount(c.env.DB);
  const token = c.env.SETUP_TOKEN ?? '';
  const status: SetupStatus = { needsSetup: count === 0, setupEnabled: token.length >= 16 };
  return c.json(status);
});

adminApi.post('/setup', async (c) => {
  const db = c.env.DB;
  if ((await requireAdminCount(db)) > 0) {
    return c.json({ error: 'راه‌اندازی اولیه پیش‌تر انجام شده است. این مسیر دیگر در دسترس نیست.' }, 403);
  }
  const setupToken = c.env.SETUP_TOKEN ?? '';
  if (setupToken.length < 16) {
    return c.json(
      { error: 'راه‌اندازی اولیه فعال نیست. متغیر محرمانه SETUP_TOKEN را برای پروژه تنظیم کنید.' },
      503
    );
  }
  const body = await readJson(c);
  const token = typeof body.token === 'string' ? body.token : '';
  if (!token || !timingSafeEqual(token, setupToken)) {
    await new Promise((r) => setTimeout(r, 300));
    return c.json({ error: 'توکن راه‌اندازی نامعتبر است.' }, 403);
  }
  const username = cleanText(body.username, 64).toLowerCase();
  if (!isValidUsername(username)) {
    throw new ValidationError('نام کاربری نامعتبر است.', {
      username: 'نام کاربری باید ۳ تا ۳۲ کاراکتر و شامل حروف انگلیسی، اعداد، نقطه، خط تیره یا زیرخط باشد.',
    });
  }
  const password = typeof body.password === 'string' ? body.password : '';
  const weak = validatePasswordStrength(password);
  if (weak) throw new ValidationError(weak, { password: weak });
  const displayName = cleanText(body.display_name, 80) || username;

  const passwordHash = await hashPassword(password);
  const now = nowIso();
  try {
    await db
      .prepare('INSERT INTO admins (username, password_hash, display_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
      .bind(username, passwordHash, displayName, now, now)
      .run();
  } catch (err) {
    return mapUniqueError(err, 'username', 'این نام کاربری قبلاً ثبت شده است.');
  }
  const admin = await db.prepare('SELECT id, username, display_name FROM admins WHERE username = ?').bind(username).first<{
    id: number;
    username: string;
    display_name: string;
  }>();
  if (!admin) return c.json({ error: 'ایجاد حساب مدیر ناموفق بود.' }, 500);

  const ip = getClientIp(c.req.raw.headers);
  const session = await createSession(db, admin.id, ip, c.req.header('user-agent') ?? '');
  setSessionCookie(c, session.token);
  await logActivity(db, admin.id, 'setup', 'admin', admin.id, 'راه‌اندازی اولیه حساب مدیر', ip);
  const profile = await loadAdminProfile(db, admin.id);
  const response: MeResponse = { admin: profile!, csrfToken: session.csrfToken };
  return c.json(response, 201);
});

adminApi.post('/login', async (c) => {
  const db = c.env.DB;
  const body = await readJson(c);
  const username = cleanText(body.username, 64).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!username || !password) {
    throw new ValidationError('نام کاربری و رمز عبور الزامی است.', {
      username: 'نام کاربری را وارد کنید.',
      password: 'رمز عبور را وارد کنید.',
    });
  }
  const ip = getClientIp(c.req.raw.headers);

  const rate = await checkLoginRateLimit(db, ip, username);
  if (rate.blocked) {
    return c.json(
      { error: `تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ${rate.retryAfterMinutes} دقیقه دیگر دوباره تلاش کنید.` },
      429
    );
  }

  const row = await db
    .prepare('SELECT id, username, password_hash, display_name FROM admins WHERE username = ?')
    .bind(username)
    .first<{ id: number; username: string; password_hash: string; display_name: string }>();

  let valid = false;
  if (row) {
    valid = await verifyPassword(password, row.password_hash);
  } else {
    await burnPasswordTime(password);
  }

  if (!row || !valid) {
    await recordLoginAttempt(db, ip, username, false);
    return c.json({ error: 'نام کاربری یا رمز عبور نادرست است.' }, 401);
  }

  await recordLoginAttempt(db, ip, username, true);
  const now = nowIso();
  await db.prepare('UPDATE admins SET last_login_at = ?, updated_at = ? WHERE id = ?').bind(now, now, row.id).run();
  const session = await createSession(db, row.id, ip, c.req.header('user-agent') ?? '');
  setSessionCookie(c, session.token);
  await logActivity(db, row.id, 'login', 'admin', row.id, 'ورود موفق به پنل مدیریت', ip);
  const profile = await loadAdminProfile(db, row.id);
  const response: MeResponse = { admin: profile!, csrfToken: session.csrfToken };
  return c.json(response);
});

// ---------------------------------------------------------------------------
// Everything below requires an authenticated admin session + CSRF token
// ---------------------------------------------------------------------------
adminApi.use('*', requireAdmin);

adminApi.get('/me', async (c) => {
  const admin = c.get('admin');
  const profile = await loadAdminProfile(c.env.DB, admin.id);
  if (!profile) return c.json({ error: 'حساب مدیر یافت نشد.' }, 401);
  const response: MeResponse = { admin: profile, csrfToken: admin.csrfToken };
  return c.json(response);
});

adminApi.post('/logout', async (c) => {
  const admin = c.get('admin');
  await destroySession(c.env.DB, admin.sessionId);
  clearSessionCookie(c);
  await logActivity(c.env.DB, admin.id, 'logout', 'admin', admin.id, 'خروج از پنل مدیریت', getClientIp(c.req.raw.headers));
  return c.json({ ok: true });
});

adminApi.get('/dashboard', async (c) => {
  return c.json(await getDashboardData(c.env.DB));
});

adminApi.post('/markdown/preview', async (c) => {
  const body = await readJson(c);
  const markdown = typeof body.markdown === 'string' ? body.markdown : '';
  if (markdown.length > 100_000) throw new ValidationError('متن بیش از حد طولانی است.');
  const result = renderMarkdown(markdown);
  return c.json({ html: result.html, readingMinutes: result.readingMinutes, wordCount: result.wordCount });
});

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
adminApi.get('/products', async (c) => {
  const { page, pageSize } = parsePaging(c);
  const data = await listProducts(c.env.DB, {
    q: cleanText(c.req.query('q'), 100) || undefined,
    status: statusQuery(c),
    categorySlug: cleanText(c.req.query('category'), 80) || undefined,
    sort: c.req.query('sort') ?? 'updated_desc',
    page,
    pageSize,
  });
  return c.json(data);
});

adminApi.get('/products/:id', async (c) => {
  const product = await getProductById(c.env.DB, parseIdParam(c));
  if (!product) return c.json({ error: 'محصول یافت نشد.' }, 404);
  return c.json(product);
});

async function persistProduct(c: Context<AppEnv>, id: number | null) {
  const db = c.env.DB;
  const body = await readJson(c);
  const input = parseProductInput(body);
  if (id != null && !(await getProductById(db, id))) {
    return c.json({ error: 'محصول یافت نشد.' }, 404);
  }
  await assertCategory(db, input.category_id, 'product');
  await assertMediaExist(db, [input.featured_image_id, input.og_image_id, ...input.gallery]);
  const now = nowIso();
  const params = [
    input.title,
    input.slug,
    input.short_description,
    input.content_md,
    input.featured_image_id,
    JSON.stringify(input.gallery),
    input.category_id,
    JSON.stringify(input.features),
    input.store_url,
    input.status,
    input.is_featured ? 1 : 0,
    input.seo_title,
    input.seo_description,
    input.canonical_url,
    input.og_title,
    input.og_description,
    input.og_image_id,
    input.robots,
    input.published_at,
  ];
  let productId: number;
  try {
    if (id == null) {
      const row = await db
        .prepare(
          `INSERT INTO products (title, slug, short_description, content_md, featured_image_id, gallery, category_id, features, store_url, status, is_featured, seo_title, seo_description, canonical_url, og_title, og_description, og_image_id, robots, published_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
        )
        .bind(...params, now, now)
        .first<{ id: number }>();
      productId = Number(row!.id);
    } else {
      productId = id;
      await db
        .prepare(
          `UPDATE products SET title = ?, slug = ?, short_description = ?, content_md = ?, featured_image_id = ?, gallery = ?, category_id = ?, features = ?, store_url = ?, status = ?, is_featured = ?, seo_title = ?, seo_description = ?, canonical_url = ?, og_title = ?, og_description = ?, og_image_id = ?, robots = ?, published_at = ?, updated_at = ? WHERE id = ?`
        )
        .bind(...params, now, productId)
        .run();
    }
  } catch (err) {
    return mapUniqueError(err, 'slug', 'این نامک قبلاً برای محصول دیگری استفاده شده است.');
  }
  const admin = c.get('admin');
  await logActivity(
    db,
    admin.id,
    id == null ? 'create' : 'update',
    'product',
    productId,
    `${id == null ? 'ایجاد' : 'ویرایش'} محصول: ${input.title}`,
    getClientIp(c.req.raw.headers)
  );
  return c.json(await getProductById(db, productId), id == null ? 201 : 200);
}

adminApi.post('/products', (c) => persistProduct(c, null));
adminApi.put('/products/:id', (c) => persistProduct(c, parseIdParam(c)));

adminApi.delete('/products/:id', async (c) => {
  const db = c.env.DB;
  const id = parseIdParam(c);
  const product = await getProductById(db, id);
  if (!product) return c.json({ error: 'محصول یافت نشد.' }, 404);
  await db.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
  await logActivity(db, c.get('admin').id, 'delete', 'product', id, `حذف محصول: ${product.title}`, getClientIp(c.req.raw.headers));
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------
adminApi.get('/projects', async (c) => {
  const { page, pageSize } = parsePaging(c);
  const data = await listProjects(c.env.DB, {
    q: cleanText(c.req.query('q'), 100) || undefined,
    status: statusQuery(c),
    categorySlug: cleanText(c.req.query('category'), 80) || undefined,
    sort: c.req.query('sort') ?? 'updated_desc',
    page,
    pageSize,
  });
  return c.json(data);
});

adminApi.get('/projects/:id', async (c) => {
  const project = await getProjectById(c.env.DB, parseIdParam(c));
  if (!project) return c.json({ error: 'پروژه یافت نشد.' }, 404);
  return c.json(project);
});

async function persistProject(c: Context<AppEnv>, id: number | null) {
  const db = c.env.DB;
  const body = await readJson(c);
  const input = parseProjectInput(body);
  if (id != null && !(await getProjectById(db, id))) {
    return c.json({ error: 'پروژه یافت نشد.' }, 404);
  }
  await assertCategory(db, input.category_id, 'project');
  await assertMediaExist(db, [input.image_id, input.og_image_id]);
  const now = nowIso();
  const params = [
    input.title,
    input.slug,
    input.summary,
    input.content_md,
    input.project_url,
    input.image_id,
    input.category_id,
    input.project_status,
    input.status,
    input.is_featured ? 1 : 0,
    input.seo_title,
    input.seo_description,
    input.canonical_url,
    input.og_title,
    input.og_description,
    input.og_image_id,
    input.robots,
    input.published_at,
  ];
  let projectId: number;
  try {
    if (id == null) {
      const row = await db
        .prepare(
          `INSERT INTO projects (title, slug, summary, content_md, project_url, image_id, category_id, project_status, status, is_featured, seo_title, seo_description, canonical_url, og_title, og_description, og_image_id, robots, published_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
        )
        .bind(...params, now, now)
        .first<{ id: number }>();
      projectId = Number(row!.id);
    } else {
      projectId = id;
      await db
        .prepare(
          `UPDATE projects SET title = ?, slug = ?, summary = ?, content_md = ?, project_url = ?, image_id = ?, category_id = ?, project_status = ?, status = ?, is_featured = ?, seo_title = ?, seo_description = ?, canonical_url = ?, og_title = ?, og_description = ?, og_image_id = ?, robots = ?, published_at = ?, updated_at = ? WHERE id = ?`
        )
        .bind(...params, now, projectId)
        .run();
    }
  } catch (err) {
    return mapUniqueError(err, 'slug', 'این نامک قبلاً برای پروژه دیگری استفاده شده است.');
  }
  const admin = c.get('admin');
  await logActivity(
    db,
    admin.id,
    id == null ? 'create' : 'update',
    'project',
    projectId,
    `${id == null ? 'ایجاد' : 'ویرایش'} پروژه: ${input.title}`,
    getClientIp(c.req.raw.headers)
  );
  return c.json(await getProjectById(db, projectId), id == null ? 201 : 200);
}

adminApi.post('/projects', (c) => persistProject(c, null));
adminApi.put('/projects/:id', (c) => persistProject(c, parseIdParam(c)));

adminApi.delete('/projects/:id', async (c) => {
  const db = c.env.DB;
  const id = parseIdParam(c);
  const project = await getProjectById(db, id);
  if (!project) return c.json({ error: 'پروژه یافت نشد.' }, 404);
  await db.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
  await logActivity(db, c.get('admin').id, 'delete', 'project', id, `حذف پروژه: ${project.title}`, getClientIp(c.req.raw.headers));
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Blog posts
// ---------------------------------------------------------------------------
adminApi.get('/posts', async (c) => {
  const { page, pageSize } = parsePaging(c);
  const data = await listPosts(c.env.DB, {
    q: cleanText(c.req.query('q'), 100) || undefined,
    status: statusQuery(c),
    categorySlug: cleanText(c.req.query('category'), 80) || undefined,
    sort: c.req.query('sort') ?? 'updated_desc',
    page,
    pageSize,
  });
  return c.json(data);
});

adminApi.get('/posts/:id', async (c) => {
  const post = await getPostById(c.env.DB, parseIdParam(c));
  if (!post) return c.json({ error: 'نوشته یافت نشد.' }, 404);
  return c.json(post);
});

async function persistPost(c: Context<AppEnv>, id: number | null) {
  const db = c.env.DB;
  const settings = await getSettings(db);
  const body = await readJson(c);
  const input = parsePostInput(body, settings.default_author);
  if (id != null && !(await getPostById(db, id))) {
    return c.json({ error: 'نوشته یافت نشد.' }, 404);
  }
  await assertCategory(db, input.category_id, 'post');
  await assertMediaExist(db, [input.featured_image_id, input.og_image_id]);
  const tagIds = await filterExistingTagIds(db, input.tag_ids);
  const excerpt = input.excerpt || markdownExcerpt(input.content_md, 180);
  const now = nowIso();
  const params = [
    input.title,
    input.slug,
    excerpt,
    input.content_md,
    input.featured_image_id,
    input.category_id,
    input.author_name,
    input.status,
    input.is_featured ? 1 : 0,
    input.seo_title,
    input.seo_description,
    input.canonical_url,
    input.og_title,
    input.og_description,
    input.og_image_id,
    input.robots,
    input.published_at,
  ];
  let postId: number;
  try {
    if (id == null) {
      const stmts = [
        db
          .prepare(
            `INSERT INTO blog_posts (title, slug, excerpt, content_md, featured_image_id, category_id, author_name, status, is_featured, seo_title, seo_description, canonical_url, og_title, og_description, og_image_id, robots, published_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
          )
          .bind(...params, now, now),
        ...tagIds.map((tagId) =>
          db.prepare('INSERT INTO post_tags (post_id, tag_id) SELECT id, ? FROM blog_posts WHERE slug = ?').bind(tagId, input.slug)
        ),
      ];
      const results = await db.batch(stmts);
      postId = Number((results[0].results[0] as { id: number }).id);
    } else {
      postId = id;
      const stmts = [
        db
          .prepare(
            `UPDATE blog_posts SET title = ?, slug = ?, excerpt = ?, content_md = ?, featured_image_id = ?, category_id = ?, author_name = ?, status = ?, is_featured = ?, seo_title = ?, seo_description = ?, canonical_url = ?, og_title = ?, og_description = ?, og_image_id = ?, robots = ?, published_at = ?, updated_at = ? WHERE id = ?`
          )
          .bind(...params, now, postId),
        db.prepare('DELETE FROM post_tags WHERE post_id = ?').bind(postId),
        ...tagIds.map((tagId) => db.prepare('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)').bind(postId, tagId)),
      ];
      await db.batch(stmts);
    }
  } catch (err) {
    return mapUniqueError(err, 'slug', 'این نامک قبلاً برای نوشته دیگری استفاده شده است.');
  }
  const admin = c.get('admin');
  await logActivity(
    db,
    admin.id,
    id == null ? 'create' : 'update',
    'post',
    postId,
    `${id == null ? 'ایجاد' : 'ویرایش'} نوشته: ${input.title}`,
    getClientIp(c.req.raw.headers)
  );
  return c.json(await getPostById(db, postId), id == null ? 201 : 200);
}

adminApi.post('/posts', (c) => persistPost(c, null));
adminApi.put('/posts/:id', (c) => persistPost(c, parseIdParam(c)));

adminApi.delete('/posts/:id', async (c) => {
  const db = c.env.DB;
  const id = parseIdParam(c);
  const post = await getPostById(db, id);
  if (!post) return c.json({ error: 'نوشته یافت نشد.' }, 404);
  await db.prepare('DELETE FROM blog_posts WHERE id = ?').bind(id).run();
  await logActivity(db, c.get('admin').id, 'delete', 'post', id, `حذف نوشته: ${post.title}`, getClientIp(c.req.raw.headers));
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Custom pages
// ---------------------------------------------------------------------------
adminApi.get('/pages', async (c) => {
  const { page, pageSize } = parsePaging(c);
  const data = await listPages(c.env.DB, {
    q: cleanText(c.req.query('q'), 100) || undefined,
    status: statusQuery(c),
    sort: c.req.query('sort') ?? 'updated_desc',
    page,
    pageSize,
  });
  return c.json(data);
});

adminApi.get('/pages/:id', async (c) => {
  const page = await getPageById(c.env.DB, parseIdParam(c));
  if (!page) return c.json({ error: 'برگه یافت نشد.' }, 404);
  return c.json(page);
});

async function persistPage(c: Context<AppEnv>, id: number | null) {
  const db = c.env.DB;
  const body = await readJson(c);
  const input = parsePageInput(body);
  if (id != null && !(await getPageById(db, id))) {
    return c.json({ error: 'برگه یافت نشد.' }, 404);
  }
  await assertMediaExist(db, [input.featured_image_id, input.og_image_id]);
  const now = nowIso();
  const params = [
    input.title,
    input.slug,
    input.excerpt,
    input.content_md,
    input.featured_image_id,
    input.status,
    input.seo_title,
    input.seo_description,
    input.canonical_url,
    input.og_title,
    input.og_description,
    input.og_image_id,
    input.robots,
    input.published_at,
  ];
  let pageId: number;
  try {
    if (id == null) {
      const row = await db
        .prepare(
          `INSERT INTO pages (title, slug, excerpt, content_md, featured_image_id, status, seo_title, seo_description, canonical_url, og_title, og_description, og_image_id, robots, published_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
        )
        .bind(...params, now, now)
        .first<{ id: number }>();
      pageId = Number(row!.id);
    } else {
      pageId = id;
      await db
        .prepare(
          `UPDATE pages SET title = ?, slug = ?, excerpt = ?, content_md = ?, featured_image_id = ?, status = ?, seo_title = ?, seo_description = ?, canonical_url = ?, og_title = ?, og_description = ?, og_image_id = ?, robots = ?, published_at = ?, updated_at = ? WHERE id = ?`
        )
        .bind(...params, now, pageId)
        .run();
    }
  } catch (err) {
    return mapUniqueError(err, 'slug', 'این نامک قبلاً استفاده شده یا با مسیرهای سیستمی تداخل دارد.');
  }
  const admin = c.get('admin');
  await logActivity(
    db,
    admin.id,
    id == null ? 'create' : 'update',
    'page',
    pageId,
    `${id == null ? 'ایجاد' : 'ویرایش'} برگه: ${input.title}`,
    getClientIp(c.req.raw.headers)
  );
  return c.json(await getPageById(db, pageId), id == null ? 201 : 200);
}

adminApi.post('/pages', (c) => persistPage(c, null));
adminApi.put('/pages/:id', (c) => persistPage(c, parseIdParam(c)));

adminApi.delete('/pages/:id', async (c) => {
  const db = c.env.DB;
  const id = parseIdParam(c);
  const page = await getPageById(db, id);
  if (!page) return c.json({ error: 'برگه یافت نشد.' }, 404);
  await db.prepare('DELETE FROM pages WHERE id = ?').bind(id).run();
  await logActivity(db, c.get('admin').id, 'delete', 'page', id, `حذف برگه: ${page.title}`, getClientIp(c.req.raw.headers));
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
const CATEGORY_KINDS = ['product', 'project', 'post', 'page'] as const;

adminApi.get('/categories', async (c) => {
  const db = c.env.DB;
  const [categories, usage] = await Promise.all([listCategories(db), categoryUsageMap(db)]);
  return c.json(categories.map((cat) => ({ ...cat, usage_count: usage.get(cat.id) ?? 0 })));
});

function parseCategoryBody(body: Record<string, unknown>) {
  const name = cleanText(body.name, 100);
  if (!name) throw new ValidationError('نام دسته‌بندی الزامی است.', { name: 'نام دسته‌بندی را وارد کنید.' });
  const slug = validateSlug(body.slug);
  const kind = body.kind as (typeof CATEGORY_KINDS)[number];
  if (!CATEGORY_KINDS.includes(kind)) {
    throw new ValidationError('نوع دسته‌بندی نامعتبر است.', { kind: 'نوع دسته‌بندی را انتخاب کنید.' });
  }
  const description = cleanText(body.description, 300);
  return { name, slug, kind, description };
}

adminApi.post('/categories', async (c) => {
  const db = c.env.DB;
  const input = parseCategoryBody(await readJson(c));
  const now = nowIso();
  try {
    const row = await db
      .prepare('INSERT INTO categories (name, slug, kind, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id')
      .bind(input.name, input.slug, input.kind, input.description, now, now)
      .first<{ id: number }>();
    await logActivity(db, c.get('admin').id, 'create', 'category', row!.id, `ایجاد دسته‌بندی: ${input.name}`);
    return c.json({ id: row!.id, ...input, created_at: now, updated_at: now }, 201);
  } catch (err) {
    return mapUniqueError(err, 'slug', 'این نامک قبلاً برای دسته‌بندی دیگری استفاده شده است.');
  }
});

adminApi.put('/categories/:id', async (c) => {
  const db = c.env.DB;
  const id = parseIdParam(c);
  const existing = await db.prepare('SELECT id FROM categories WHERE id = ?').bind(id).first<{ id: number }>();
  if (!existing) return c.json({ error: 'دسته‌بندی یافت نشد.' }, 404);
  const input = parseCategoryBody(await readJson(c));
  try {
    await db
      .prepare('UPDATE categories SET name = ?, slug = ?, kind = ?, description = ?, updated_at = ? WHERE id = ?')
      .bind(input.name, input.slug, input.kind, input.description, nowIso(), id)
      .run();
  } catch (err) {
    return mapUniqueError(err, 'slug', 'این نامک قبلاً برای دسته‌بندی دیگری استفاده شده است.');
  }
  await logActivity(db, c.get('admin').id, 'update', 'category', id, `ویرایش دسته‌بندی: ${input.name}`);
  return c.json({ id, ...input });
});

adminApi.delete('/categories/:id', async (c) => {
  const db = c.env.DB;
  const id = parseIdParam(c);
  const category = await db.prepare('SELECT id, name FROM categories WHERE id = ?').bind(id).first<{ id: number; name: string }>();
  if (!category) return c.json({ error: 'دسته‌بندی یافت نشد.' }, 404);
  const usage = await categoryUsageMap(db);
  const count = usage.get(id) ?? 0;
  if (count > 0) {
    return c.json(
      {
        error: `این دسته‌بندی در ${count} محتوا استفاده شده است و قابل حذف نیست. ابتدا محتوای مرتبط را به دسته‌بندی دیگری منتقل کنید.`,
      },
      409
    );
  }
  await db.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  await logActivity(db, c.get('admin').id, 'delete', 'category', id, `حذف دسته‌بندی: ${category.name}`);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------
adminApi.get('/tags', async (c) => {
  return c.json(await listTags(c.env.DB));
});

function parseTagBody(body: Record<string, unknown>) {
  const name = cleanText(body.name, 60);
  if (!name) throw new ValidationError('نام برچسب الزامی است.', { name: 'نام برچسب را وارد کنید.' });
  const slug = validateSlug(body.slug);
  return { name, slug };
}

adminApi.post('/tags', async (c) => {
  const db = c.env.DB;
  const input = parseTagBody(await readJson(c));
  const now = nowIso();
  try {
    const row = await db
      .prepare('INSERT INTO tags (name, slug, created_at, updated_at) VALUES (?, ?, ?, ?) RETURNING id')
      .bind(input.name, input.slug, now, now)
      .first<{ id: number }>();
    await logActivity(db, c.get('admin').id, 'create', 'tag', row!.id, `ایجاد برچسب: ${input.name}`);
    return c.json({ id: row!.id, ...input, usage_count: 0 }, 201);
  } catch (err) {
    const text = err instanceof Error ? err.message : '';
    if (/UNIQUE constraint failed: tags\.name/i.test(text)) {
      throw new ValidationError('این نام برچسب قبلاً ثبت شده است.', { name: 'نام برچسب تکراری است.' }, 409);
    }
    return mapUniqueError(err, 'slug', 'این نامک قبلاً برای برچسب دیگری استفاده شده است.');
  }
});

adminApi.put('/tags/:id', async (c) => {
  const db = c.env.DB;
  const id = parseIdParam(c);
  const existing = await db.prepare('SELECT id FROM tags WHERE id = ?').bind(id).first<{ id: number }>();
  if (!existing) return c.json({ error: 'برچسب یافت نشد.' }, 404);
  const input = parseTagBody(await readJson(c));
  try {
    await db.prepare('UPDATE tags SET name = ?, slug = ?, updated_at = ? WHERE id = ?').bind(input.name, input.slug, nowIso(), id).run();
  } catch (err) {
    const text = err instanceof Error ? err.message : '';
    if (/UNIQUE constraint failed: tags\.name/i.test(text)) {
      throw new ValidationError('این نام برچسب قبلاً ثبت شده است.', { name: 'نام برچسب تکراری است.' }, 409);
    }
    return mapUniqueError(err, 'slug', 'این نامک قبلاً برای برچسب دیگری استفاده شده است.');
  }
  await logActivity(db, c.get('admin').id, 'update', 'tag', id, `ویرایش برچسب: ${input.name}`);
  return c.json({ id, ...input });
});

adminApi.delete('/tags/:id', async (c) => {
  const db = c.env.DB;
  const id = parseIdParam(c);
  const tag = await db
    .prepare('SELECT t.id, t.name, (SELECT COUNT(*) FROM post_tags pt WHERE pt.tag_id = t.id) AS cnt FROM tags t WHERE t.id = ?')
    .bind(id)
    .first<{ id: number; name: string; cnt: number }>();
  if (!tag) return c.json({ error: 'برچسب یافت نشد.' }, 404);
  if (Number(tag.cnt) > 0) {
    return c.json(
      { error: `این برچسب در ${tag.cnt} نوشته استفاده شده است و قابل حذف نیست. ابتدا آن را از نوشته‌ها حذف کنید.` },
      409
    );
  }
  await db.prepare('DELETE FROM tags WHERE id = ?').bind(id).run();
  await logActivity(db, c.get('admin').id, 'delete', 'tag', id, `حذف برچسب: ${tag.name}`);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Media library
// ---------------------------------------------------------------------------
adminApi.get('/media', async (c) => {
  const { page, pageSize } = parsePaging(c, 24);
  return c.json(
    await listMedia(c.env.DB, { q: cleanText(c.req.query('q'), 100) || undefined, page, pageSize })
  );
});

adminApi.post('/media/upload', async (c) => {
  const db = c.env.DB;
  const length = Number(c.req.header('content-length') ?? '0');
  if (length > 700 * 1024) {
    return c.json({ error: 'حجم فایل ارسالی بیش از حد مجاز است. حداکثر حجم تصویر ۵۱۲ کیلوبایت است.' }, 413);
  }
  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    throw new ValidationError('ساختار فرم ارسالی نامعتبر است.');
  }
  const file = form.get('file');
  if (!file || typeof file === 'string' || typeof (file as File).arrayBuffer !== 'function') {
    throw new ValidationError('فایل تصویر انتخاب نشده است.', { file: 'فایل تصویر را انتخاب کنید.' });
  }
  const blob = file as File;
  const altText = cleanText(form.get('alt_text'), 300);
  const filename = cleanText(blob.name || 'image', 200);
  if (blob.size > 512 * 1024) {
    return c.json({ error: 'حجم تصویر بیش از ۵۱۲ کیلوبایت است. لطفاً تصویر را بهینه‌سازی کنید.' }, 413);
  }
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const upload = await validateUpload(bytes, filename);
  const id = await insertUploadedMedia(db, upload, altText);
  await logActivity(db, c.get('admin').id, 'upload', 'media', id, `بارگذاری تصویر: ${filename} (${upload.size} بایت)`);
  return c.json(await getMediaMeta(db, id), 201);
});

adminApi.post('/media/url', async (c) => {
  const db = c.env.DB;
  const body = await readJson(c);
  const url = validateHttpsImageUrl(body.url);
  const altText = cleanText(body.alt_text, 300);
  const id = generateMediaId();
  const now = nowIso();
  const host = new URL(url).hostname.slice(0, 100);
  await db
    .prepare(
      `INSERT INTO media (id, source, original_filename, mime_type, size_bytes, width, height, alt_text, data, url, content_hash, created_at, updated_at)
       VALUES (?, 'url', ?, '', 0, 0, 0, ?, NULL, ?, '', ?, ?)`
    )
    .bind(id, host, altText, url, now, now)
    .run();
  await logActivity(db, c.get('admin').id, 'create', 'media', id, `افزودن تصویر با نشانی خارجی: ${host}`);
  return c.json(await getMediaMeta(db, id), 201);
});

adminApi.get('/media/:id', async (c) => {
  const meta = await getMediaMeta(c.env.DB, c.req.param('id'));
  if (!meta) return c.json({ error: 'تصویر یافت نشد.' }, 404);
  return c.json(meta);
});

adminApi.get('/media/:id/usage', async (c) => {
  const id = c.req.param('id');
  const meta = await getMediaMeta(c.env.DB, id);
  if (!meta) return c.json({ error: 'تصویر یافت نشد.' }, 404);
  return c.json({ usages: await getMediaUsage(c.env.DB, id) });
});

adminApi.patch('/media/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const meta = await getMediaMeta(db, id);
  if (!meta) return c.json({ error: 'تصویر یافت نشد.' }, 404);
  const body = await readJson(c);
  const altText = cleanText(body.alt_text, 300);
  await db.prepare('UPDATE media SET alt_text = ?, updated_at = ? WHERE id = ?').bind(altText, nowIso(), id).run();
  await logActivity(db, c.get('admin').id, 'update', 'media', id, 'ویرایش متن جایگزین تصویر');
  return c.json(await getMediaMeta(db, id));
});

adminApi.delete('/media/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');
  const meta = await getMediaMeta(db, id);
  if (!meta) return c.json({ error: 'تصویر یافت نشد.' }, 404);
  const usages = await getMediaUsage(db, id);
  if (usages.length) {
    return c.json(
      {
        error: 'این تصویر در محتوای سایت استفاده شده است و قابل حذف نیست. ابتدا آن را از محتوای مرتبط جایگزین یا حذف کنید.',
        usages,
      },
      409
    );
  }
  await db.prepare('DELETE FROM media WHERE id = ?').bind(id).run();
  await logActivity(db, c.get('admin').id, 'delete', 'media', id, 'حذف تصویر از کتابخانه رسانه');
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Contact inbox
// ---------------------------------------------------------------------------
const MESSAGE_STATUSES: MessageStatus[] = ['new', 'read', 'handled', 'archived'];

adminApi.get('/messages', async (c) => {
  const { page, pageSize } = parsePaging(c);
  const status = c.req.query('status');
  return c.json(
    await listMessages(c.env.DB, {
      q: cleanText(c.req.query('q'), 100) || undefined,
      status: MESSAGE_STATUSES.includes(status as MessageStatus) ? (status as MessageStatus) : undefined,
      sort: c.req.query('sort') === 'created_asc' ? 'created_asc' : 'created_desc',
      page,
      pageSize,
    })
  );
});

adminApi.get('/messages/:id', async (c) => {
  const message = await getMessageById(c.env.DB, parseIdParam(c));
  if (!message) return c.json({ error: 'پیام یافت نشد.' }, 404);
  return c.json(message);
});

adminApi.patch('/messages/:id', async (c) => {
  const db = c.env.DB;
  const id = parseIdParam(c);
  const existing = await getMessageById(db, id);
  if (!existing) return c.json({ error: 'پیام یافت نشد.' }, 404);
  const body = await readJson(c);
  const status = body.status as MessageStatus;
  if (!MESSAGE_STATUSES.includes(status)) {
    throw new ValidationError('وضعیت پیام نامعتبر است.', { status: 'وضعیت نامعتبر است.' });
  }
  await db.prepare('UPDATE contact_messages SET status = ?, updated_at = ? WHERE id = ?').bind(status, nowIso(), id).run();
  const updated: ContactMessage | null = await getMessageById(db, id);
  return c.json(updated);
});

adminApi.delete('/messages/:id', async (c) => {
  const db = c.env.DB;
  const id = parseIdParam(c);
  const existing = await getMessageById(db, id);
  if (!existing) return c.json({ error: 'پیام یافت نشد.' }, 404);
  await db.prepare('DELETE FROM contact_messages WHERE id = ?').bind(id).run();
  await logActivity(db, c.get('admin').id, 'delete', 'message', id, 'حذف پیام دریافتی', getClientIp(c.req.raw.headers));
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Site settings
// ---------------------------------------------------------------------------
const TEXT_RULES: Record<string, { max: number; multiline?: boolean }> = {
  site_name: { max: 80 },
  brand_name_en: { max: 80 },
  slogan_en: { max: 160 },
  tagline_fa: { max: 200 },
  default_seo_title: { max: 200 },
  default_seo_description: { max: 400 },
  footer_description: { max: 600, multiline: true },
  copyright_text: { max: 200 },
  default_author: { max: 120 },
};
const URL_SETTING_KEYS = ['whatsapp', 'instagram', 'telegram', 'bale'] as const;
const MEDIA_SETTING_KEYS = ['logo_media_id', 'favicon_media_id', 'default_og_media_id'] as const;
const INT_SETTING_RANGES: Record<string, [number, number]> = {
  blog_page_size: [1, 24],
  products_page_size: [1, 24],
  home_featured_products: [1, 12],
  home_featured_projects: [1, 12],
  home_blog_count: [1, 12],
};

function parseSettingsBody(body: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  const allowedKeys = Object.keys(DEFAULT_SETTINGS);
  for (const key of Object.keys(body)) {
    if (!allowedKeys.includes(key)) continue;
    const value = body[key];
    if (key in TEXT_RULES) {
      const rule = TEXT_RULES[key];
      out[key] = cleanText(value, rule.max, rule.multiline);
    } else if (key === 'phone') {
      const phone = normalizePhone(value);
      if (phone && !isValidIranianPhone(phone)) {
        throw new ValidationError('شماره تلفن نامعتبر است.', { phone: 'شماره تلفن معتبر وارد کنید (مثلاً ۰۹۹۹۳۰۱۹۶۶۹).' });
      }
      out[key] = phone;
    } else if ((URL_SETTING_KEYS as readonly string[]).includes(key)) {
      out[key] = validateHttpUrl(value, { field: key });
    } else if ((MEDIA_SETTING_KEYS as readonly string[]).includes(key)) {
      out[key] = validateOptionalMediaId(value) ?? '';
    } else if (key in INT_SETTING_RANGES) {
      const [min, max] = INT_SETTING_RANGES[key];
      const n = Number.parseInt(String(value ?? ''), 10);
      if (!Number.isFinite(n) || n < min || n > max) {
        throw new ValidationError(`مقدار «${key}» باید بین ${min} تا ${max} باشد.`, { [key]: `عدد بین ${min} تا ${max}` });
      }
      out[key] = String(Math.trunc(n));
    }
  }
  return out;
}

adminApi.get('/settings', async (c) => {
  return c.json(await getSettings(c.env.DB));
});

adminApi.put('/settings', async (c) => {
  const db = c.env.DB;
  const body = await readJson(c);
  const updates = parseSettingsBody(body);
  await assertMediaExist(db, MEDIA_SETTING_KEYS.map((k) => updates[k]));
  await updateSettings(db, updates);
  await logActivity(db, c.get('admin').id, 'update', 'settings', 'site', 'ویرایش تنظیمات سایت');
  return c.json(await getSettings(db));
});

// ---------------------------------------------------------------------------
// Account management
// ---------------------------------------------------------------------------
adminApi.get('/account/sessions', async (c) => {
  const admin = c.get('admin');
  const { results } = await c.env.DB.prepare(
    'SELECT id, created_at, last_seen_at, ip, user_agent, expires_at FROM sessions WHERE admin_id = ? AND expires_at > ? ORDER BY created_at DESC'
  )
    .bind(admin.id, nowIso())
    .all<{ id: string; created_at: string; last_seen_at: string; ip: string; user_agent: string; expires_at: string }>();
  return c.json({
    sessions: results.map((s) => ({
      created_at: s.created_at,
      last_seen_at: s.last_seen_at,
      ip: s.ip,
      user_agent: s.user_agent,
      expires_at: s.expires_at,
      current: s.id === admin.sessionId,
    })),
  });
});

adminApi.put('/account', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const body = await readJson(c);
  const username = cleanText(body.username, 64).toLowerCase();
  if (!isValidUsername(username)) {
    throw new ValidationError('نام کاربری نامعتبر است.', {
      username: 'نام کاربری باید ۳ تا ۳۲ کاراکتر و شامل حروف انگلیسی، اعداد، نقطه، خط تیره یا زیرخط باشد.',
    });
  }
  const displayName = cleanText(body.display_name, 80) || username;
  try {
    await db.prepare('UPDATE admins SET username = ?, display_name = ?, updated_at = ? WHERE id = ?').bind(username, displayName, nowIso(), admin.id).run();
  } catch (err) {
    return mapUniqueError(err, 'username', 'این نام کاربری قبلاً ثبت شده است.');
  }
  await logActivity(db, admin.id, 'update', 'account', admin.id, 'ویرایش اطلاعات حساب مدیر');
  return c.json(await loadAdminProfile(db, admin.id));
});

adminApi.put('/account/password', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const body = await readJson(c);
  const currentPassword = typeof body.current_password === 'string' ? body.current_password : '';
  const newPassword = typeof body.new_password === 'string' ? body.new_password : '';
  const row = await db.prepare('SELECT password_hash FROM admins WHERE id = ?').bind(admin.id).first<{ password_hash: string }>();
  if (!row) return c.json({ error: 'حساب مدیر یافت نشد.' }, 404);
  const valid = await verifyPassword(currentPassword, row.password_hash);
  if (!valid) {
    throw new ValidationError('رمز عبور فعلی نادرست است.', { current_password: 'رمز عبور فعلی را درست وارد کنید.' });
  }
  const weak = validatePasswordStrength(newPassword);
  if (weak) throw new ValidationError(weak, { new_password: weak });
  if (currentPassword === newPassword) {
    throw new ValidationError('رمز عبور جدید باید با رمز عبور فعلی متفاوت باشد.', { new_password: 'رمز عبور جدید را متفاوت انتخاب کنید.' });
  }
  const hash = await hashPassword(newPassword);
  const now = nowIso();
  await db.batch([
    db.prepare('UPDATE admins SET password_hash = ?, updated_at = ? WHERE id = ?').bind(hash, now, admin.id),
    db.prepare('DELETE FROM sessions WHERE admin_id = ?').bind(admin.id),
  ]);
  clearSessionCookie(c);
  await logActivity(db, admin.id, 'password_change', 'account', admin.id, 'تغییر رمز عبور و ابطال تمام نشست‌ها', getClientIp(c.req.raw.headers));
  return c.json({ ok: true, relogin: true });
});

adminApi.post('/account/logout-others', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  await db.prepare('DELETE FROM sessions WHERE admin_id = ? AND id != ?').bind(admin.id, admin.sessionId).run();
  await logActivity(db, admin.id, 'logout', 'account', admin.id, 'خروج از سایر دستگاه‌ها');
  return c.json({ ok: true });
});

adminApi.get('/activity', async (c) => {
  return c.json({ items: await listActivity(c.env.DB, 50) });
});

export { parseSettingsBody };
