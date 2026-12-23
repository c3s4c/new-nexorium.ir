import { DEFAULT_SETTINGS, SERVICE_DIVISIONS } from '../shared/constants';
import type {
  ActivityLog,
  BlogPost,
  Category,
  CategoryKind,
  ContactMessage,
  ContentStatus,
  DashboardData,
  MediaItem,
  MessageStatus,
  PageItem,
  Paginated,
  Product,
  Project,
  SiteSettings,
  Tag,
} from '../shared/types';
import type { D1Database } from './env';
import { nowIso, safeJsonArray } from './util';

// Note: D1's SQLite build caps LIKE patterns at 50 bytes, which is too small for Persian
// search queries. Substring search therefore uses instr(lower(col), lower(?)) instead of LIKE.
function containsClause(columns: string[]): string {
  return `(${columns.map((c) => `instr(lower(COALESCE(${c}, '')), lower(?)) > 0`).join(' OR ')})`;
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
export async function getSettings(db: D1Database): Promise<SiteSettings> {
  const { results } = await db.prepare('SELECT key, value FROM site_settings').all<{ key: string; value: string }>();
  const settings: SiteSettings = { ...DEFAULT_SETTINGS };
  for (const row of results) {
    if (row.key in settings) (settings as Record<string, string>)[row.key] = row.value;
  }
  return settings;
}

export async function updateSettings(db: D1Database, updates: Record<string, string>): Promise<void> {
  const now = nowIso();
  const stmts = Object.entries(updates).map(([key, value]) =>
    db
      .prepare(
        'INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
      )
      .bind(key, value, now)
  );
  if (stmts.length) await db.batch(stmts);
}

export function settingInt(settings: SiteSettings, key: keyof SiteSettings, fallback: number, min = 0, max = 100): number {
  const n = Number.parseInt(settings[key], 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// ---------------------------------------------------------------------------
// Pagination helpers
// ---------------------------------------------------------------------------
export function emptyPage<T>(pageSize: number): Paginated<T> {
  return { items: [], total: 0, page: 1, pageSize, totalPages: 0 };
}

function toPage<T>(items: T[], total: number, page: number, pageSize: number): Paginated<T> {
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

const PUBLIC_CONDITION = "p.status = 'published' AND p.published_at IS NOT NULL AND p.published_at <= ?";

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
const PRODUCT_SELECT = `
  SELECT p.*, m.alt_text AS featured_image_alt, c.name AS category_name, c.slug AS category_slug
  FROM products p
  LEFT JOIN media m ON m.id = p.featured_image_id
  LEFT JOIN categories c ON c.id = p.category_id`;

type ProductRow = Omit<Product, 'gallery' | 'features'> & { gallery: string; features: string };

function mapProduct(row: ProductRow): Product {
  return {
    ...row,
    is_featured: Number(row.is_featured) || 0,
    gallery: safeJsonArray(row.gallery, 20),
    features: safeJsonArray(row.features, 30),
  };
}

export interface ProductListOptions {
  q?: string;
  categorySlug?: string;
  categoryId?: number;
  status?: ContentStatus;
  publicOnly?: boolean;
  featuredOnly?: boolean;
  page?: number;
  pageSize?: number;
  sort?: string;
}

export async function listProducts(db: D1Database, opts: ProductListOptions = {}): Promise<Paginated<Product>> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? 9));
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (opts.publicOnly) {
    clauses.push(PUBLIC_CONDITION);
    params.push(nowIso());
  } else if (opts.status) {
    clauses.push('p.status = ?');
    params.push(opts.status);
  }
  if (opts.featuredOnly) clauses.push('p.is_featured = 1');
  if (opts.categoryId) {
    clauses.push('p.category_id = ?');
    params.push(opts.categoryId);
  } else if (opts.categorySlug) {
    clauses.push('c.slug = ?');
    params.push(opts.categorySlug);
  }
  if (opts.q) {
    clauses.push(containsClause(['p.title', 'p.slug', 'p.short_description']));
    params.push(opts.q, opts.q, opts.q);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  let orderBy = 'p.is_featured DESC, p.published_at DESC, p.id DESC';
  if (!opts.publicOnly) {
    switch (opts.sort) {
      case 'created_desc':
        orderBy = 'p.created_at DESC, p.id DESC';
        break;
      case 'title_asc':
        orderBy = 'p.title COLLATE NOCASE ASC';
        break;
      case 'published_desc':
        orderBy = 'p.published_at DESC, p.id DESC';
        break;
      default:
        orderBy = 'p.updated_at DESC, p.id DESC';
    }
  }

  const countRow = await db
    .prepare(`SELECT COUNT(*) AS cnt FROM products p LEFT JOIN categories c ON c.id = p.category_id ${where}`)
    .bind(...params)
    .first<{ cnt: number }>();
  const total = Number(countRow?.cnt ?? 0);

  const { results } = await db
    .prepare(`${PRODUCT_SELECT} ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .bind(...params, pageSize, (page - 1) * pageSize)
    .all<ProductRow>();

  return toPage(results.map(mapProduct), total, page, pageSize);
}

export async function getProductBySlug(db: D1Database, slug: string, publicOnly = true): Promise<Product | null> {
  const extra = publicOnly ? `AND ${PUBLIC_CONDITION}` : '';
  const params: unknown[] = [slug];
  if (publicOnly) params.push(nowIso());
  const row = await db.prepare(`${PRODUCT_SELECT} WHERE p.slug = ? ${extra}`).bind(...params).first<ProductRow>();
  return row ? mapProduct(row) : null;
}

export async function getProductById(db: D1Database, id: number): Promise<Product | null> {
  const row = await db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).bind(id).first<ProductRow>();
  return row ? mapProduct(row) : null;
}

export async function listFeaturedProducts(db: D1Database, limit: number): Promise<Product[]> {
  const { results } = await db
    .prepare(
      `${PRODUCT_SELECT} WHERE ${PUBLIC_CONDITION} AND p.is_featured = 1 ORDER BY p.published_at DESC, p.id DESC LIMIT ?`
    )
    .bind(nowIso(), limit)
    .all<ProductRow>();
  return results.map(mapProduct);
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------
const PROJECT_SELECT = `
  SELECT p.*, m.alt_text AS image_alt, c.name AS category_name, c.slug AS category_slug
  FROM projects p
  LEFT JOIN media m ON m.id = p.image_id
  LEFT JOIN categories c ON c.id = p.category_id`;

type ProjectRow = Omit<Project, 'is_featured'> & { is_featured: number };

function mapProject(row: ProjectRow): Project {
  return { ...row, is_featured: Number(row.is_featured) || 0 };
}

export interface ProjectListOptions {
  q?: string;
  categorySlug?: string;
  status?: ContentStatus;
  publicOnly?: boolean;
  featuredOnly?: boolean;
  page?: number;
  pageSize?: number;
  sort?: string;
}

export async function listProjects(db: D1Database, opts: ProjectListOptions = {}): Promise<Paginated<Project>> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? 9));
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (opts.publicOnly) {
    clauses.push(PUBLIC_CONDITION);
    params.push(nowIso());
  } else if (opts.status) {
    clauses.push('p.status = ?');
    params.push(opts.status);
  }
  if (opts.featuredOnly) clauses.push('p.is_featured = 1');
  if (opts.categorySlug) {
    clauses.push('c.slug = ?');
    params.push(opts.categorySlug);
  }
  if (opts.q) {
    clauses.push(containsClause(['p.title', 'p.slug', 'p.summary']));
    params.push(opts.q, opts.q, opts.q);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  let orderBy = 'p.is_featured DESC, p.published_at DESC, p.id DESC';
  if (!opts.publicOnly) {
    switch (opts.sort) {
      case 'created_desc':
        orderBy = 'p.created_at DESC, p.id DESC';
        break;
      case 'title_asc':
        orderBy = 'p.title COLLATE NOCASE ASC';
        break;
      default:
        orderBy = 'p.updated_at DESC, p.id DESC';
    }
  }

  const countRow = await db
    .prepare(`SELECT COUNT(*) AS cnt FROM projects p LEFT JOIN categories c ON c.id = p.category_id ${where}`)
    .bind(...params)
    .first<{ cnt: number }>();
  const total = Number(countRow?.cnt ?? 0);

  const { results } = await db
    .prepare(`${PROJECT_SELECT} ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .bind(...params, pageSize, (page - 1) * pageSize)
    .all<ProjectRow>();

  return toPage(results.map(mapProject), total, page, pageSize);
}

export async function getProjectBySlug(db: D1Database, slug: string, publicOnly = true): Promise<Project | null> {
  const extra = publicOnly ? `AND ${PUBLIC_CONDITION}` : '';
  const params: unknown[] = [slug];
  if (publicOnly) params.push(nowIso());
  const row = await db.prepare(`${PROJECT_SELECT} WHERE p.slug = ? ${extra}`).bind(...params).first<ProjectRow>();
  return row ? mapProject(row) : null;
}

export async function getProjectById(db: D1Database, id: number): Promise<Project | null> {
  const row = await db.prepare(`${PROJECT_SELECT} WHERE p.id = ?`).bind(id).first<ProjectRow>();
  return row ? mapProject(row) : null;
}

export async function listFeaturedProjects(db: D1Database, limit: number): Promise<Project[]> {
  const { results } = await db
    .prepare(
      `${PROJECT_SELECT} WHERE ${PUBLIC_CONDITION} AND p.is_featured = 1 ORDER BY p.published_at DESC, p.id DESC LIMIT ?`
    )
    .bind(nowIso(), limit)
    .all<ProjectRow>();
  return results.map(mapProject);
}

// ---------------------------------------------------------------------------
// Blog posts
// ---------------------------------------------------------------------------
const POST_SELECT = `
  SELECT p.*, m.alt_text AS featured_image_alt, c.name AS category_name, c.slug AS category_slug
  FROM blog_posts p
  LEFT JOIN media m ON m.id = p.featured_image_id
  LEFT JOIN categories c ON c.id = p.category_id`;

type PostRow = Omit<BlogPost, 'is_featured' | 'tags'> & { is_featured: number };

function mapPost(row: PostRow): BlogPost {
  return { ...row, is_featured: Number(row.is_featured) || 0 };
}

async function attachTags(db: D1Database, posts: BlogPost[]): Promise<BlogPost[]> {
  if (!posts.length) return posts;
  const placeholders = posts.map(() => '?').join(',');
  const { results } = await db
    .prepare(
      `SELECT pt.post_id, t.id, t.name, t.slug FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id IN (${placeholders}) ORDER BY t.name COLLATE NOCASE`
    )
    .bind(...posts.map((p) => p.id))
    .all<Tag & { post_id: number }>();
  const byPost = new Map<number, Tag[]>();
  for (const row of results) {
    const list = byPost.get(row.post_id) ?? [];
    list.push({ id: row.id, name: row.name, slug: row.slug });
    byPost.set(row.post_id, list);
  }
  return posts.map((p) => ({ ...p, tags: byPost.get(p.id) ?? [] }));
}

export async function getPostTags(db: D1Database, postId: number): Promise<Tag[]> {
  const { results } = await db
    .prepare('SELECT t.id, t.name, t.slug FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = ? ORDER BY t.name COLLATE NOCASE')
    .bind(postId)
    .all<Tag>();
  return results;
}

export interface PostListOptions {
  q?: string;
  categorySlug?: string;
  tagSlug?: string;
  status?: ContentStatus;
  publicOnly?: boolean;
  page?: number;
  pageSize?: number;
  sort?: string;
}

export async function listPosts(db: D1Database, opts: PostListOptions = {}): Promise<Paginated<BlogPost>> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? 6));
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (opts.publicOnly) {
    clauses.push(PUBLIC_CONDITION);
    params.push(nowIso());
  } else if (opts.status) {
    clauses.push('p.status = ?');
    params.push(opts.status);
  }
  if (opts.categorySlug) {
    clauses.push('c.slug = ?');
    params.push(opts.categorySlug);
  }
  if (opts.tagSlug) {
    clauses.push('EXISTS (SELECT 1 FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = p.id AND t.slug = ?)');
    params.push(opts.tagSlug);
  }
  if (opts.q) {
    clauses.push(containsClause(['p.title', 'p.slug', 'p.excerpt', 'p.content_md']));
    params.push(opts.q, opts.q, opts.q, opts.q);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  let orderBy = 'p.is_featured DESC, p.published_at DESC, p.id DESC';
  if (!opts.publicOnly) {
    switch (opts.sort) {
      case 'created_desc':
        orderBy = 'p.created_at DESC, p.id DESC';
        break;
      case 'title_asc':
        orderBy = 'p.title COLLATE NOCASE ASC';
        break;
      case 'published_desc':
        orderBy = 'p.published_at DESC, p.id DESC';
        break;
      default:
        orderBy = 'p.updated_at DESC, p.id DESC';
    }
  }

  const countRow = await db
    .prepare(`SELECT COUNT(*) AS cnt FROM blog_posts p LEFT JOIN categories c ON c.id = p.category_id ${where}`)
    .bind(...params)
    .first<{ cnt: number }>();
  const total = Number(countRow?.cnt ?? 0);

  const { results } = await db
    .prepare(`${POST_SELECT} ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .bind(...params, pageSize, (page - 1) * pageSize)
    .all<PostRow>();

  const posts = await attachTags(db, results.map(mapPost));
  return toPage(posts, total, page, pageSize);
}

export async function getPostBySlug(db: D1Database, slug: string, publicOnly = true): Promise<BlogPost | null> {
  const extra = publicOnly ? `AND ${PUBLIC_CONDITION}` : '';
  const params: unknown[] = [slug];
  if (publicOnly) params.push(nowIso());
  const row = await db.prepare(`${POST_SELECT} WHERE p.slug = ? ${extra}`).bind(...params).first<PostRow>();
  if (!row) return null;
  const post = mapPost(row);
  post.tags = await getPostTags(db, post.id);
  return post;
}

export async function getPostById(db: D1Database, id: number): Promise<BlogPost | null> {
  const row = await db.prepare(`${POST_SELECT} WHERE p.id = ?`).bind(id).first<PostRow>();
  if (!row) return null;
  const post = mapPost(row);
  post.tags = await getPostTags(db, post.id);
  return post;
}

export async function getLatestPosts(db: D1Database, limit: number): Promise<BlogPost[]> {
  const { results } = await db
    .prepare(`${POST_SELECT} WHERE ${PUBLIC_CONDITION} ORDER BY p.published_at DESC, p.id DESC LIMIT ?`)
    .bind(nowIso(), limit)
    .all<PostRow>();
  return attachTags(db, results.map(mapPost));
}

export async function getRelatedPosts(db: D1Database, post: BlogPost, limit = 3): Promise<BlogPost[]> {
  const now = nowIso();
  const { results } = await db
    .prepare(
      `${POST_SELECT}
       WHERE ${PUBLIC_CONDITION} AND p.id != ?
         AND (
           (p.category_id IS NOT NULL AND p.category_id = ?)
           OR EXISTS (
             SELECT 1 FROM post_tags pt
             WHERE pt.post_id = p.id
               AND pt.tag_id IN (SELECT tag_id FROM post_tags WHERE post_id = ?)
           )
         )
       ORDER BY CASE WHEN p.category_id = ? THEN 0 ELSE 1 END, p.published_at DESC, p.id DESC
       LIMIT ?`
    )
    .bind(now, post.id, post.category_id ?? -1, post.id, post.category_id ?? -1, limit)
    .all<PostRow>();
  return attachTags(db, results.map(mapPost));
}

// ---------------------------------------------------------------------------
// Custom pages
// ---------------------------------------------------------------------------
export async function listPages(
  db: D1Database,
  opts: { q?: string; status?: ContentStatus; publicOnly?: boolean; page?: number; pageSize?: number; sort?: string } = {}
): Promise<Paginated<PageItem>> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? 20));
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (opts.publicOnly) {
    clauses.push(PUBLIC_CONDITION);
    params.push(nowIso());
  } else if (opts.status) {
    clauses.push('p.status = ?');
    params.push(opts.status);
  }
  if (opts.q) {
    clauses.push(containsClause(['p.title', 'p.slug', 'p.excerpt']));
    params.push(opts.q, opts.q, opts.q);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  let orderBy = 'p.updated_at DESC, p.id DESC';
  if (opts.publicOnly) orderBy = 'p.title COLLATE NOCASE ASC';
  else if (opts.sort === 'title_asc') orderBy = 'p.title COLLATE NOCASE ASC';
  else if (opts.sort === 'created_desc') orderBy = 'p.created_at DESC, p.id DESC';

  const countRow = await db.prepare(`SELECT COUNT(*) AS cnt FROM pages p ${where}`).bind(...params).first<{ cnt: number }>();
  const total = Number(countRow?.cnt ?? 0);
  const { results } = await db
    .prepare(
      `SELECT p.*, m.alt_text AS featured_image_alt FROM pages p LEFT JOIN media m ON m.id = p.featured_image_id ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`
    )
    .bind(...params, pageSize, (page - 1) * pageSize)
    .all<PageItem>();
  return toPage(results, total, page, pageSize);
}

export async function getPageBySlug(db: D1Database, slug: string, publicOnly = true): Promise<PageItem | null> {
  const extra = publicOnly ? `AND ${PUBLIC_CONDITION}` : '';
  const params: unknown[] = [slug];
  if (publicOnly) params.push(nowIso());
  return db
    .prepare(
      `SELECT p.*, m.alt_text AS featured_image_alt FROM pages p LEFT JOIN media m ON m.id = p.featured_image_id WHERE p.slug = ? ${extra}`
    )
    .bind(...params)
    .first<PageItem>();
}

export async function getPageById(db: D1Database, id: number): Promise<PageItem | null> {
  return db
    .prepare(
      'SELECT p.*, m.alt_text AS featured_image_alt FROM pages p LEFT JOIN media m ON m.id = p.featured_image_id WHERE p.id = ?'
    )
    .bind(id)
    .first<PageItem>();
}

// ---------------------------------------------------------------------------
// Categories, tags
// ---------------------------------------------------------------------------
export async function listCategories(db: D1Database, kind?: CategoryKind): Promise<Category[]> {
  const { results } = kind
    ? await db.prepare('SELECT * FROM categories WHERE kind = ? ORDER BY name COLLATE NOCASE ASC').bind(kind).all<Category>()
    : await db.prepare('SELECT * FROM categories ORDER BY kind ASC, name COLLATE NOCASE ASC').all<Category>();
  return results;
}

export async function categoryUsageMap(db: D1Database): Promise<Map<number, number>> {
  const { results } = await db
    .prepare(
      `SELECT category_id, SUM(cnt) AS total FROM (
         SELECT category_id, COUNT(*) AS cnt FROM products WHERE category_id IS NOT NULL GROUP BY category_id
         UNION ALL
         SELECT category_id, COUNT(*) AS cnt FROM projects WHERE category_id IS NOT NULL GROUP BY category_id
         UNION ALL
         SELECT category_id, COUNT(*) AS cnt FROM blog_posts WHERE category_id IS NOT NULL GROUP BY category_id
       ) GROUP BY category_id`
    )
    .all<{ category_id: number; total: number }>();
  const map = new Map<number, number>();
  for (const row of results) map.set(row.category_id, Number(row.total) || 0);
  return map;
}

export async function publishedPostCountsByCategory(db: D1Database): Promise<Map<number, number>> {
  const { results } = await db
    .prepare(
      `SELECT category_id, COUNT(*) AS cnt FROM blog_posts
       WHERE status = 'published' AND published_at IS NOT NULL AND published_at <= ? AND category_id IS NOT NULL
       GROUP BY category_id`
    )
    .bind(nowIso())
    .all<{ category_id: number; cnt: number }>();
  const map = new Map<number, number>();
  for (const row of results) map.set(row.category_id, Number(row.cnt) || 0);
  return map;
}

export async function listTags(db: D1Database): Promise<Tag[]> {
  const { results } = await db
    .prepare(
      'SELECT t.*, (SELECT COUNT(*) FROM post_tags pt WHERE pt.tag_id = t.id) AS usage_count FROM tags t ORDER BY t.name COLLATE NOCASE ASC'
    )
    .all<Tag>();
  return results.map((t) => ({ ...t, usage_count: Number(t.usage_count) || 0 }));
}

// ---------------------------------------------------------------------------
// Media library (metadata only — binary data is never selected for lists)
// ---------------------------------------------------------------------------
const MEDIA_META_COLUMNS =
  'id, source, original_filename, mime_type, size_bytes, width, height, alt_text, url, content_hash, created_at, updated_at, (data IS NOT NULL) AS has_data';

export async function listMedia(
  db: D1Database,
  opts: { q?: string; page?: number; pageSize?: number } = {}
): Promise<Paginated<MediaItem>> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? 24));
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (opts.q) {
    clauses.push(containsClause(['alt_text', 'original_filename', 'id']));
    params.push(opts.q, opts.q, opts.q);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const countRow = await db.prepare(`SELECT COUNT(*) AS cnt FROM media ${where}`).bind(...params).first<{ cnt: number }>();
  const total = Number(countRow?.cnt ?? 0);
  const { results } = await db
    .prepare(`SELECT ${MEDIA_META_COLUMNS} FROM media ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`)
    .bind(...params, pageSize, (page - 1) * pageSize)
    .all<MediaItem>();
  return toPage(results, total, page, pageSize);
}

export async function getMediaMeta(db: D1Database, id: string): Promise<MediaItem | null> {
  return db.prepare(`SELECT ${MEDIA_META_COLUMNS} FROM media WHERE id = ?`).bind(id).first<MediaItem>();
}

export async function getMediaForDelivery(db: D1Database, id: string): Promise<(MediaItem & { data: unknown }) | null> {
  return db
    .prepare(`SELECT ${MEDIA_META_COLUMNS}, data FROM media WHERE id = ?`)
    .bind(id)
    .first<MediaItem & { data: unknown }>();
}

/** Lists every content record that references a media item. */
export async function getMediaUsage(db: D1Database, id: string): Promise<string[]> {
  const usages: string[] = [];
  const checks: Array<{ label: string; sql: string }> = [
    { label: 'محصول (تصویر شاخص)', sql: 'SELECT title FROM products WHERE featured_image_id = ?' },
    { label: 'محصول (گالری)', sql: "SELECT title FROM products WHERE gallery LIKE ? ESCAPE '\\'" },
    { label: 'محصول (تصویر OG)', sql: 'SELECT title FROM products WHERE og_image_id = ?' },
    { label: 'پروژه (تصویر)', sql: 'SELECT title FROM projects WHERE image_id = ?' },
    { label: 'پروژه (تصویر OG)', sql: 'SELECT title FROM projects WHERE og_image_id = ?' },
    { label: 'نوشته وبلاگ (تصویر شاخص)', sql: 'SELECT title FROM blog_posts WHERE featured_image_id = ?' },
    { label: 'نوشته وبلاگ (تصویر OG)', sql: 'SELECT title FROM blog_posts WHERE og_image_id = ?' },
    { label: 'برگه (تصویر شاخص)', sql: 'SELECT title FROM pages WHERE featured_image_id = ?' },
    { label: 'برگه (تصویر OG)', sql: 'SELECT title FROM pages WHERE og_image_id = ?' },
  ];
  for (const check of checks) {
    const isGallery = check.label.includes('گالری');
    const value = isGallery ? `%"${id}"%` : id;
    const { results } = await db.prepare(check.sql).bind(value).all<{ title: string }>();
    for (const row of results) usages.push(`${check.label}: ${row.title}`);
  }
  const { results: settings } = await db
    .prepare("SELECT key FROM site_settings WHERE key IN ('logo_media_id', 'favicon_media_id', 'default_og_media_id') AND value = ?")
    .bind(id)
    .all<{ key: string }>();
  const labels: Record<string, string> = {
    logo_media_id: 'تنظیمات سایت (لوگو)',
    favicon_media_id: 'تنظیمات سایت (فاوآیکون)',
    default_og_media_id: 'تنظیمات سایت (تصویر OG پیش‌فرض)',
  };
  for (const row of settings) usages.push(labels[row.key] ?? row.key);
  return usages;
}

// ---------------------------------------------------------------------------
// Contact messages (ip_hash is intentionally never selected into API responses)
// ---------------------------------------------------------------------------
const MESSAGE_COLUMNS = 'id, name, phone, email, subject, message, status, created_at, updated_at';

export async function listMessages(
  db: D1Database,
  opts: { q?: string; status?: MessageStatus; sort?: string; page?: number; pageSize?: number } = {}
): Promise<Paginated<ContactMessage>> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? 20));
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (opts.status) {
    clauses.push('status = ?');
    params.push(opts.status);
  }
  if (opts.q) {
    clauses.push(containsClause(['name', 'phone', 'subject']));
    params.push(opts.q, opts.q, opts.q);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const orderBy = opts.sort === 'created_asc' ? 'created_at ASC, id ASC' : 'created_at DESC, id DESC';
  const countRow = await db.prepare(`SELECT COUNT(*) AS cnt FROM contact_messages ${where}`).bind(...params).first<{ cnt: number }>();
  const total = Number(countRow?.cnt ?? 0);
  const { results } = await db
    .prepare(`SELECT ${MESSAGE_COLUMNS} FROM contact_messages ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .bind(...params, pageSize, (page - 1) * pageSize)
    .all<ContactMessage>();
  return toPage(results, total, page, pageSize);
}

export async function getMessageById(db: D1Database, id: number): Promise<ContactMessage | null> {
  return db.prepare(`SELECT ${MESSAGE_COLUMNS} FROM contact_messages WHERE id = ?`).bind(id).first<ContactMessage>();
}

// ---------------------------------------------------------------------------
// Dashboard & activity
// ---------------------------------------------------------------------------
export async function logActivity(
  db: D1Database,
  adminId: number | null,
  action: string,
  entityType: string,
  entityId: string | number,
  summary: string,
  ip = ''
): Promise<void> {
  try {
    await db
      .prepare('INSERT INTO activity_logs (admin_id, action, entity_type, entity_id, summary, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(adminId, action, entityType, String(entityId), summary.slice(0, 300), ip.slice(0, 100), nowIso())
      .run();
  } catch (err) {
    // Activity logging must never break the main operation.
    console.error('activity log failed', err instanceof Error ? err.message : 'unknown');
  }
}

export async function listActivity(db: D1Database, limit = 20): Promise<ActivityLog[]> {
  const { results } = await db
    .prepare(
      `SELECT a.*, ad.display_name AS admin_name, ad.username AS admin_username
       FROM activity_logs a LEFT JOIN admins ad ON ad.id = a.admin_id
       ORDER BY a.created_at DESC, a.id DESC LIMIT ?`
    )
    .bind(limit)
    .all<ActivityLog & { admin_username?: string }>();
  return results.map((r) => ({ ...r, admin_name: r.admin_name || r.admin_username || null }));
}

export async function getDashboardData(db: D1Database): Promise<DashboardData> {
  const counts = await db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM products WHERE status = 'published') AS publishedProducts,
        (SELECT COUNT(*) FROM products WHERE status = 'draft') AS draftProducts,
        (SELECT COUNT(*) FROM projects) AS projects,
        (SELECT COUNT(*) FROM blog_posts WHERE status = 'published') AS publishedPosts,
        (SELECT COUNT(*) FROM blog_posts WHERE status = 'draft') AS draftPosts,
        (SELECT COUNT(*) FROM pages) AS pages,
        (SELECT COUNT(*) FROM contact_messages WHERE status = 'new') AS newMessages,
        (SELECT COUNT(*) FROM media) AS mediaCount`
    )
    .first<Record<string, number>>();

  const { results: recentMessages } = await db
    .prepare(`SELECT ${MESSAGE_COLUMNS} FROM contact_messages ORDER BY created_at DESC, id DESC LIMIT 5`)
    .all<ContactMessage>();

  const { results: recentContent } = await db
    .prepare(
      `SELECT 'product' AS type, id, title, slug, status, updated_at FROM products
       UNION ALL SELECT 'project', id, title, slug, status, updated_at FROM projects
       UNION ALL SELECT 'post', id, title, slug, status, updated_at FROM blog_posts
       UNION ALL SELECT 'page', id, title, slug, status, updated_at FROM pages
       ORDER BY updated_at DESC LIMIT 8`
    )
    .all<DashboardData['recentContent'][number]>();

  const recentActivity = await listActivity(db, 8);

  return {
    stats: {
      publishedProducts: Number(counts?.publishedProducts ?? 0),
      draftProducts: Number(counts?.draftProducts ?? 0),
      projects: Number(counts?.projects ?? 0),
      publishedPosts: Number(counts?.publishedPosts ?? 0),
      draftPosts: Number(counts?.draftPosts ?? 0),
      pages: Number(counts?.pages ?? 0),
      newMessages: Number(counts?.newMessages ?? 0),
      mediaCount: Number(counts?.mediaCount ?? 0),
    },
    recentMessages,
    recentContent,
    recentActivity,
  };
}

/** Summary of published routes, used by the sitemap generator. */
export async function getSitemapEntries(
  db: D1Database
): Promise<Array<{ path: string; lastmod: string | null; priority?: string }>> {
  const now = nowIso();
  const entries: Array<{ path: string; lastmod: string | null }> = [];
  const push = (rows: Array<{ slug: string; updated_at: string }>, prefix: string) => {
    for (const row of rows) entries.push({ path: `${prefix}/${row.slug}`, lastmod: row.updated_at });
  };

  const [products, projects, posts, pages] = await Promise.all([
    db
      .prepare("SELECT slug, updated_at FROM products WHERE status = 'published' AND published_at IS NOT NULL AND published_at <= ? AND robots NOT LIKE 'noindex%' ORDER BY published_at DESC")
      .bind(now)
      .all<{ slug: string; updated_at: string }>(),
    db
      .prepare("SELECT slug, updated_at FROM projects WHERE status = 'published' AND published_at IS NOT NULL AND published_at <= ? AND robots NOT LIKE 'noindex%' ORDER BY published_at DESC")
      .bind(now)
      .all<{ slug: string; updated_at: string }>(),
    db
      .prepare("SELECT slug, updated_at FROM blog_posts WHERE status = 'published' AND published_at IS NOT NULL AND published_at <= ? AND robots NOT LIKE 'noindex%' ORDER BY published_at DESC")
      .bind(now)
      .all<{ slug: string; updated_at: string }>(),
    db
      .prepare("SELECT slug, updated_at FROM pages WHERE status = 'published' AND published_at IS NOT NULL AND published_at <= ? AND robots NOT LIKE 'noindex%' ORDER BY updated_at DESC")
      .bind(now)
      .all<{ slug: string; updated_at: string }>(),
  ]);

  push(products.results, '/products');
  push(projects.results, '/projects');
  push(posts.results, '/blog');
  push(pages.results, '');

  const staticRoutes: Array<[string, string | null]> = [
    ['/', null],
    ['/about', null],
    ['/services', null],
    ...SERVICE_DIVISIONS.map((d) => [d.path, null] as [string, string | null]),
    ['/products', null],
    ['/projects', null],
    ['/blog', null],
    ['/contact', null],
  ];
  return [...staticRoutes.map(([path, lastmod]) => ({ path, lastmod })), ...entries];
}
