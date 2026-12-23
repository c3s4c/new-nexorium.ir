import { useCallback, useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  FilePlus2,
  FolderPlus,
  Globe,
  Package,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { BlogPost, Category, CategoryKind, ContentStatus, PageItem, Paginated, Product, Project } from '../shared/types';
import { api, ApiError, formatDateFa } from './api';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBox,
  PageHeader,
  Pagination,
  StatusBadge,
  cx,
  toast,
  useDebounced,
} from './ui';

export type ContentKind = 'products' | 'projects' | 'posts' | 'pages';
type ContentItem = Product | Project | BlogPost | PageItem;

interface KindConfig {
  title: string;
  description: string;
  singular: string;
  addLabel: string;
  basePath: string;
  apiPath: string;
  categoryKind?: CategoryKind;
  viewPrefix: string | null;
  icon: typeof Package;
}

export const KIND_CONFIG: Record<ContentKind, KindConfig> = {
  products: {
    title: 'مدیریت محصولات',
    description: 'محصولات نکسوریوم را معرفی، ویرایش، منتشر یا حذف کنید. این بخش برای معرفی محصولات است و فروش از طریق لینک فروشگاه بیرونی انجام می‌شود.',
    singular: 'محصول',
    addLabel: 'افزودن محصول',
    basePath: '/admin/products',
    apiPath: '/products',
    categoryKind: 'product',
    viewPrefix: '/products',
    icon: Package,
  },
  projects: {
    title: 'مدیریت پروژه‌ها',
    description: 'پروژه‌ها و محصولات دیجیتال نکسوریوم را مدیریت کنید؛ از وضعیت توسعه تا نشانی پروژه و تصاویر.',
    singular: 'پروژه',
    addLabel: 'افزودن پروژه',
    basePath: '/admin/projects',
    apiPath: '/projects',
    categoryKind: 'project',
    viewPrefix: '/projects',
    icon: FolderPlus,
  },
  posts: {
    title: 'مدیریت وبلاگ',
    description: 'نوشته‌های وبلاگ را بنویسید، ویرایش کنید، به‌صورت پیش‌نویس نگه دارید یا منتشر کنید.',
    singular: 'نوشته',
    addLabel: 'نوشته جدید',
    basePath: '/admin/blog',
    apiPath: '/posts',
    categoryKind: 'post',
    viewPrefix: '/blog',
    icon: FilePlus2,
  },
  pages: {
    title: 'صفحات و محتوا',
    description: 'برگه‌های اطلاعاتی سفارشی را با Markdown بسازید. برگه‌های منتشرشده در نشانی‌هایی مانند nexorium.ir/your-page در دسترس قرار می‌گیرند.',
    singular: 'برگه',
    addLabel: 'برگه جدید',
    basePath: '/admin/pages',
    apiPath: '/pages',
    viewPrefix: '',
    icon: FilePlus2,
  },
};

function itemTitle(item: ContentItem): string {
  return item.title;
}

function itemCategory(item: ContentItem): { name: string; slug: string } | null {
  if ('category_name' in item && item.category_name) {
    return { name: item.category_name, slug: item.category_slug ?? '' };
  }
  return null;
}

function itemHasFeatured(kind: ContentKind): boolean {
  return kind !== 'pages';
}

function buildTogglePayload(kind: ContentKind, item: ContentItem, status: ContentStatus): Record<string, unknown> {
  const seo = {
    seo_title: item.seo_title,
    seo_description: item.seo_description,
    canonical_url: item.canonical_url,
    og_title: item.og_title,
    og_description: item.og_description,
    og_image_id: item.og_image_id,
    robots: item.robots,
  };
  const published_at = status === 'draft' ? item.published_at : item.published_at && new Date(item.published_at).getTime() <= Date.now() ? item.published_at : new Date().toISOString();
  if (kind === 'products') {
    const p = item as Product;
    return {
      title: p.title,
      slug: p.slug,
      short_description: p.short_description,
      content_md: p.content_md,
      featured_image_id: p.featured_image_id,
      gallery: p.gallery,
      category_id: p.category_id,
      features: p.features,
      store_url: p.store_url,
      status,
      is_featured: Boolean(p.is_featured),
      ...seo,
      published_at,
    };
  }
  if (kind === 'projects') {
    const p = item as Project;
    return {
      title: p.title,
      slug: p.slug,
      summary: p.summary,
      content_md: p.content_md,
      project_url: p.project_url,
      image_id: p.image_id,
      category_id: p.category_id,
      project_status: p.project_status,
      status,
      is_featured: Boolean(p.is_featured),
      ...seo,
      published_at,
    };
  }
  if (kind === 'posts') {
    const p = item as BlogPost;
    return {
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      content_md: p.content_md,
      featured_image_id: p.featured_image_id,
      category_id: p.category_id,
      author_name: p.author_name,
      tag_ids: (p.tags ?? []).map((t) => t.id),
      status,
      is_featured: Boolean(p.is_featured),
      ...seo,
      published_at,
    };
  }
  const p = item as PageItem;
  return {
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    content_md: p.content_md,
    featured_image_id: p.featured_image_id,
    status,
    ...seo,
    published_at,
  };
}

export function ContentListPage({
  kind,
  navigate,
}: {
  kind: ContentKind;
  navigate: (to: string) => void;
}) {
  const config = KIND_CONFIG[kind];
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('updated_desc');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<ContentItem> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<ContentItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    setCategory('');
    setStatus('');
    setQ('');
    setPage(1);
    if (config.categoryKind) {
      api<Category[]>(`/categories?kind=${config.categoryKind}`)
        .then((cats) => setCategories(cats.filter((c) => c.kind === config.categoryKind)))
        .catch(() => setCategories([]));
    } else {
      setCategories([]);
    }
  }, [kind, config.categoryKind]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, status, category, sort]);

  const load = useCallback(() => {
    let alive = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('pageSize', kind === 'pages' ? '20' : '15');
    params.set('sort', sort);
    if (debouncedQ.trim()) params.set('q', debouncedQ.trim());
    if (status) params.set('status', status);
    if (category) params.set('category', category);
    api<Paginated<ContentItem>>(`${config.apiPath}?${params.toString()}`)
      .then((res) => {
        if (!alive) return;
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setError(err instanceof ApiError ? err.message : 'دریافت فهرست ناموفق بود.');
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [config.apiPath, debouncedQ, status, category, sort, page, kind]);

  useEffect(() => load(), [load, reloadKey]);

  function reload() {
    setReloadKey((k) => k + 1);
  }

  async function togglePublish(item: ContentItem) {
    setBusyId(item.id);
    try {
      const nextStatus: ContentStatus = item.status === 'published' ? 'draft' : 'published';
      const full = await api<ContentItem>(`${config.apiPath}/${item.id}`);
      await api(`${config.apiPath}/${item.id}`, { method: 'PUT', body: buildTogglePayload(kind, full, nextStatus) });
      toast(nextStatus === 'published' ? `${config.singular} منتشر شد.` : `انتشار ${config.singular} لغو شد و به پیش‌نویس منتقل شد.`);
      reload();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'تغییر وضعیت انتشار ناموفق بود.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`${config.apiPath}/${deleteTarget.id}`, { method: 'DELETE' });
      toast(`${config.singular} «${itemTitle(deleteTarget)}» حذف شد.`);
      setDeleteTarget(null);
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'حذف ناموفق بود.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  function viewHref(item: ContentItem): string | null {
    if (item.status !== 'published') return null;
    if (config.viewPrefix === null) return null;
    return `${config.viewPrefix}/${item.slug}`;
  }

  const items = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title={config.title}
        description={config.description}
        actions={
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => navigate(`${config.basePath}/new`)}>
            {config.addLabel}
          </Button>
        }
      />

      <div className="a-card mb-4 p-3.5">
        <div className="grid gap-2.5 md:grid-cols-[minmax(0,1fr)_150px_180px_170px]">
          <div className="relative">
            <Search className="pointer-events-none absolute inset-y-0 right-3 my-auto size-4 text-muted2" />
            <input
              className="a-input pr-9"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder={`جستجو در ${config.title.replace('مدیریت ', '')}…`}
              aria-label="جستجو"
            />
          </div>
          <select className="a-input" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="فیلتر وضعیت">
            <option value="">همه وضعیت‌ها</option>
            <option value="published">منتشرشده</option>
            <option value="draft">پیش‌نویس</option>
          </select>
          {config.categoryKind ? (
            <select className="a-input" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="فیلتر دسته‌بندی">
              <option value="">همه دسته‌بندی‌ها</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          ) : (
            <div className="hidden md:block" />
          )}
          <select className="a-input" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="مرتب‌سازی">
            <option value="updated_desc">آخرین ویرایش</option>
            <option value="created_desc">تازه‌ترین ایجاد</option>
            <option value="published_desc">تاریخ انتشار</option>
            <option value="title_asc">عنوان (الفبا)</option>
          </select>
        </div>
      </div>

      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading && !data ? (
        <div className="a-card">
          <EmptyState icon={<config.icon className="size-6" />} title="در حال بارگذاری…" text="فهرست در حال دریافت از پایگاه داده است." />
        </div>
      ) : items.length === 0 ? (
        <div className="a-card">
          <EmptyState
            icon={<config.icon className="size-6" />}
            title={`${config.singular}ی یافت نشد`}
            text={debouncedQ || status || category ? 'با فیلترهای فعلی موردی پیدا نشد. فیلترها را تغییر دهید.' : `هنوز ${config.singular}ی ثبت نشده است. نخستین ${config.singular} را ایجاد کنید.`}
            action={
              <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => navigate(`${config.basePath}/new`)}>
                {config.addLabel}
              </Button>
            }
          />
        </div>
      ) : (
        <div className={cx('a-card overflow-hidden transition-opacity', loading && 'opacity-60')}>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="a-table">
              <thead>
                <tr>
                  <th>عنوان</th>
                  {config.categoryKind ? <th>دسته‌بندی</th> : null}
                  <th>وضعیت</th>
                  {itemHasFeatured(kind) ? <th>شاخص</th> : null}
                  <th>آخرین ویرایش</th>
                  <th className="text-end">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const categoryInfo = itemCategory(item);
                  const href = viewHref(item);
                  return (
                    <tr key={item.id}>
                      <td className="max-w-[320px]">
                        <p className="truncate font-semibold text-ink">{item.title}</p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-muted2" dir="ltr">
                          /{item.slug}
                        </p>
                      </td>
                      {config.categoryKind ? <td>{categoryInfo ? <span className="a-badge">{categoryInfo.name}</span> : <span className="text-muted2">—</span>}</td> : null}
                      <td>
                        <StatusBadge status={item.status} publishedAt={item.published_at} />
                      </td>
                      {itemHasFeatured(kind) ? (
                        <td>
                          {(item as Product).is_featured ? (
                            <span className="inline-flex items-center gap-1 text-xs text-warn">
                              <Star className="size-3.5 fill-current" />
                              شاخص
                            </span>
                          ) : (
                            <span className="text-muted2">—</span>
                          )}
                        </td>
                      ) : null}
                      <td className="whitespace-nowrap text-xs text-muted">{formatDateFa(item.updated_at, true)}</td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <a
                            className="a-btn a-btn-subtle a-btn-icon"
                            href={`${config.basePath}/${item.id}`}
                            onClick={(event) => {
                              event.preventDefault();
                              navigate(`${config.basePath}/${item.id}`);
                            }}
                            title="ویرایش"
                            aria-label={`ویرایش ${item.title}`}
                          >
                            <Pencil className="size-4" />
                          </a>
                          {href ? (
                            <a className="a-btn a-btn-subtle a-btn-icon" href={href} target="_blank" rel="noopener noreferrer" title="مشاهده در سایت" aria-label="مشاهده در سایت">
                              <Eye className="size-4" />
                            </a>
                          ) : null}
                          <button
                            type="button"
                            className="a-btn a-btn-subtle a-btn-icon"
                            onClick={() => togglePublish(item)}
                            disabled={busyId === item.id}
                            title={item.status === 'published' ? 'لغو انتشار (انتقال به پیش‌نویس)' : 'انتشار'}
                            aria-label={item.status === 'published' ? 'لغو انتشار' : 'انتشار'}
                          >
                            {item.status === 'published' ? <EyeOff className="size-4" /> : <Globe className="size-4" />}
                          </button>
                          <button
                            type="button"
                            className="a-btn a-btn-subtle a-btn-icon text-bad hover:bg-bad/10 hover:text-bad"
                            onClick={() => setDeleteTarget(item)}
                            title="حذف"
                            aria-label={`حذف ${item.title}`}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="divide-y divide-line md:hidden">
            {items.map((item) => {
              const categoryInfo = itemCategory(item);
              const href = viewHref(item);
              return (
                <li key={item.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold leading-7 text-ink">{item.title}</p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-muted2" dir="ltr">
                        /{item.slug}
                      </p>
                    </div>
                    <StatusBadge status={item.status} publishedAt={item.published_at} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted2">
                    {categoryInfo ? <span className="a-badge">{categoryInfo.name}</span> : null}
                    <span>{formatDateFa(item.updated_at, true)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Button size="sm" variant="ghost" icon={<Pencil className="size-3.5" />} onClick={() => navigate(`${config.basePath}/${item.id}`)}>
                      ویرایش
                    </Button>
                    {href ? (
                      <a className="a-btn a-btn-ghost a-btn-sm" href={href} target="_blank" rel="noopener noreferrer">
                        <Eye className="size-3.5" />
                        مشاهده
                      </a>
                    ) : null}
                    <Button size="sm" variant="ghost" loading={busyId === item.id} icon={item.status === 'published' ? <EyeOff className="size-3.5" /> : <Globe className="size-3.5" />} onClick={() => togglePublish(item)}>
                      {item.status === 'published' ? 'لغو انتشار' : 'انتشار'}
                    </Button>
                    <Button size="sm" variant="danger" icon={<Trash2 className="size-3.5" />} onClick={() => setDeleteTarget(item)}>
                      حذف
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          {data ? (
            <div className="border-t border-line px-4 pb-4">
              <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />
            </div>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`حذف ${config.singular}`}
        message={
          deleteTarget ? (
            <>
              آیا از حذف {config.singular} «<strong className="text-ink">{deleteTarget.title}</strong>» اطمینان دارید؟ این عملیات قابل بازگشت نیست و محتوای
              منتشرشده نیز از سایت حذف خواهد شد.
            </>
          ) : null
        }
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
