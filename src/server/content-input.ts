import type { PageInput, PostInput, ProductInput, ProjectInput } from '../shared/types';
import type { D1Database } from './env';
import { nowIso } from './util';
import {
  ValidationError,
  cleanText,
  validateCanonical,
  validateDateTime,
  validateHttpUrl,
  validateIdArray,
  validateNumberArray,
  validateOptionalMediaId,
  validateRequired,
  validateRobots,
  validateSlug,
  validateStatus,
  validateStringArray,
} from './validation';

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('داده‌های ارسالی نامعتبر است.');
  }
  return body as Record<string, unknown>;
}

function optionalText(value: unknown, max: number): string {
  return cleanText(value, max, true);
}

function seoFields(body: Record<string, unknown>) {
  return {
    seo_title: cleanText(body.seo_title, 200),
    seo_description: cleanText(body.seo_description, 400),
    canonical_url: validateCanonical(body.canonical_url),
    og_title: cleanText(body.og_title, 200),
    og_description: cleanText(body.og_description, 400),
    og_image_id: validateOptionalMediaId(body.og_image_id),
    robots: validateRobots(body.robots),
  };
}

function resolvePublishedAt(value: unknown, status: 'draft' | 'published'): string | null {
  const parsed = validateDateTime(value);
  if (parsed) return parsed;
  return status === 'published' ? nowIso() : null;
}

export function parseProductInput(raw: unknown): ProductInput {
  const body = asRecord(raw);
  const status = validateStatus(body.status);
  const title = validateRequired(body.title, 'title', 'عنوان محصول الزامی است.', 200);
  const slug = validateSlug(body.slug);
  return {
    title,
    slug,
    short_description: optionalText(body.short_description, 600),
    content_md: optionalText(body.content_md, 100_000),
    featured_image_id: validateOptionalMediaId(body.featured_image_id),
    gallery: validateIdArray(body.gallery, 12),
    category_id: body.category_id == null || body.category_id === '' ? null : Number(body.category_id) || null,
    features: validateStringArray(body.features, 20, 300),
    store_url: validateHttpUrl(body.store_url, { field: 'store_url' }),
    status,
    is_featured: Boolean(body.is_featured),
    ...seoFields(body),
    published_at: resolvePublishedAt(body.published_at, status),
  };
}

export function parseProjectInput(raw: unknown): ProjectInput {
  const body = asRecord(raw);
  const status = validateStatus(body.status);
  const title = validateRequired(body.title, 'title', 'نام پروژه الزامی است.', 200);
  const slug = validateSlug(body.slug);
  const projectStatus = cleanText(body.project_status, 60) || 'در حال توسعه';
  return {
    title,
    slug,
    summary: optionalText(body.summary, 800),
    content_md: optionalText(body.content_md, 100_000),
    project_url: validateHttpUrl(body.project_url, { field: 'project_url' }),
    image_id: validateOptionalMediaId(body.image_id),
    category_id: body.category_id == null || body.category_id === '' ? null : Number(body.category_id) || null,
    project_status: projectStatus,
    status,
    is_featured: Boolean(body.is_featured),
    ...seoFields(body),
    published_at: resolvePublishedAt(body.published_at, status),
  };
}

export function parsePostInput(raw: unknown, defaultAuthor: string): PostInput {
  const body = asRecord(raw);
  const status = validateStatus(body.status);
  const title = validateRequired(body.title, 'title', 'عنوان نوشته الزامی است.', 200);
  const slug = validateSlug(body.slug);
  return {
    title,
    slug,
    excerpt: optionalText(body.excerpt, 600),
    content_md: optionalText(body.content_md, 100_000),
    featured_image_id: validateOptionalMediaId(body.featured_image_id),
    category_id: body.category_id == null || body.category_id === '' ? null : Number(body.category_id) || null,
    author_name: cleanText(body.author_name, 120) || defaultAuthor,
    tag_ids: validateNumberArray(body.tag_ids, 20),
    status,
    is_featured: Boolean(body.is_featured),
    ...seoFields(body),
    published_at: resolvePublishedAt(body.published_at, status),
  };
}

export function parsePageInput(raw: unknown): PageInput {
  const body = asRecord(raw);
  const status = validateStatus(body.status);
  const title = validateRequired(body.title, 'title', 'عنوان برگه الزامی است.', 200);
  const slug = validateSlug(body.slug, { reserved: true });
  return {
    title,
    slug,
    excerpt: optionalText(body.excerpt, 600),
    content_md: optionalText(body.content_md, 100_000),
    featured_image_id: validateOptionalMediaId(body.featured_image_id),
    status,
    ...seoFields(body),
    published_at: resolvePublishedAt(body.published_at, status),
  };
}

/** Verifies that referenced media records exist; throws a ValidationError otherwise. */
export async function assertMediaExist(db: D1Database, ids: Array<string | null | undefined>): Promise<void> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!unique.length) return;
  const placeholders = unique.map(() => '?').join(',');
  const { results } = await db
    .prepare(`SELECT id FROM media WHERE id IN (${placeholders})`)
    .bind(...unique)
    .all<{ id: string }>();
  const found = new Set(results.map((r) => r.id));
  const missing = unique.filter((id) => !found.has(id));
  if (missing.length) {
    throw new ValidationError('تصویر انتخاب‌شده در کتابخانه رسانه یافت نشد. لطفاً دوباره انتخاب کنید.', {
      image: 'تصویر یافت نشد.',
    });
  }
}

export async function assertCategory(db: D1Database, categoryId: number | null, kind: 'product' | 'project' | 'post'): Promise<void> {
  if (categoryId == null) return;
  const row = await db.prepare('SELECT id, kind FROM categories WHERE id = ?').bind(categoryId).first<{ id: number; kind: string }>();
  if (!row || row.kind !== kind) {
    throw new ValidationError('دسته‌بندی انتخاب‌شده نامعتبر است.', { category_id: 'دسته‌بندی را دوباره انتخاب کنید.' });
  }
}

export async function filterExistingTagIds(db: D1Database, ids: number[]): Promise<number[]> {
  if (!ids.length) return [];
  const placeholders = ids.map(() => '?').join(',');
  const { results } = await db
    .prepare(`SELECT id FROM tags WHERE id IN (${placeholders})`)
    .bind(...ids)
    .all<{ id: number }>();
  return results.map((r) => r.id);
}

/** Maps SQLite UNIQUE constraint failures to a friendly Persian validation error. */
export function mapUniqueError(err: unknown, field: string, message: string): never {
  const text = err instanceof Error ? err.message : String(err);
  if (/UNIQUE constraint failed/i.test(text)) {
    throw new ValidationError(message, { [field]: message }, 409);
  }
  throw err;
}
