import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Activity,
  ExternalLink,
  FilePenLine,
  FilePlus2,
  FileText,
  FolderKanban,
  FolderPlus,
  ImagePlus,
  Images,
  Inbox,
  Package,
  Plus,
  Settings,
  Sparkles,
} from 'lucide-react';
import type { AdminProfile, DashboardData, MessageStatus } from '../shared/types';
import { api, ApiError, formatDateFa } from './api';
import { Button, ErrorBox, LoadingBlock, PageHeader, StatusBadge, toast } from './ui';

const CONTENT_LABELS: Record<string, { label: string; path: string }> = {
  product: { label: 'محصول', path: '/admin/products' },
  project: { label: 'پروژه', path: '/admin/projects' },
  post: { label: 'نوشته', path: '/admin/blog' },
  page: { label: 'برگه', path: '/admin/pages' },
};

const MESSAGE_STATUS: Record<MessageStatus, { label: string; cls: string }> = {
  new: { label: 'جدید', cls: 'a-badge-accent' },
  read: { label: 'خوانده‌شده', cls: '' },
  handled: { label: 'بررسی‌شده', cls: 'a-badge-ok' },
  archived: { label: 'بایگانی', cls: 'a-badge-muted' },
};

export function editPathFor(type: string, id: number): string {
  return `${CONTENT_LABELS[type]?.path ?? '/admin'}/${id}`;
}

export function DashboardPage({ navigate, admin }: { navigate: (to: string) => void; admin: AdminProfile }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api<DashboardData>('/dashboard')
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'دریافت اطلاعات داشبورد ناموفق بود.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = data?.stats;

  return (
    <div>
      <PageHeader
        title={`سلام، ${admin.display_name || admin.username}`}
        description="خلاصه‌ای از وضعیت محتوای وب‌سایت نکسوریوم و فعالیت‌های اخیر پنل مدیریت."
        actions={
          <>
            <a className="a-btn a-btn-ghost" href="/" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" />
              مشاهده سایت
            </a>
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => navigate('/admin/products/new')}>
              افزودن محصول
            </Button>
          </>
        }
      />

      {error ? <ErrorBox message={error} onRetry={load} /> : null}

      {loading && !data ? (
        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="a-card p-4">
                <LoadingBlock rows={1} />
              </div>
            ))}
          </div>
          <div className="a-card p-5">
            <LoadingBlock rows={5} />
          </div>
        </div>
      ) : null}

      {data && stats ? (
        <div className="grid gap-4">
          {/* Stats */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              icon={<Package className="size-5" />}
              label="محصولات منتشرشده"
              value={stats.publishedProducts}
              sub={stats.draftProducts ? `${stats.draftProducts.toLocaleString('fa-IR')} پیش‌نویس` : 'همه محصولات منتشر شده‌اند'}
              onClick={() => navigate('/admin/products')}
            />
            <StatCard icon={<FolderKanban className="size-5" />} label="پروژه‌ها" value={stats.projects} sub="پروژه‌ها و محصولات دیجیتال" onClick={() => navigate('/admin/projects')} />
            <StatCard
              icon={<FileText className="size-5" />}
              label="نوشته‌های وبلاگ"
              value={stats.publishedPosts}
              sub={`${stats.draftPosts.toLocaleString('fa-IR')} پیش‌نویس`}
              onClick={() => navigate('/admin/blog')}
            />
            <StatCard icon={<FilePenLine className="size-5" />} label="پیش‌نویس‌ها" value={stats.draftPosts + stats.draftProducts} sub="نوشته‌ها و محصولات منتشرنشده" onClick={() => navigate('/admin/blog')} />
            <StatCard
              icon={<Inbox className="size-5" />}
              label="پیام‌های جدید"
              value={stats.newMessages}
              sub={stats.newMessages > 0 ? 'در انتظار بررسی' : 'پیام خوانده‌نشده‌ای وجود ندارد'}
              highlight={stats.newMessages > 0}
              onClick={() => navigate('/admin/messages')}
            />
            <StatCard icon={<Images className="size-5" />} label="تصاویر کتابخانه" value={stats.mediaCount} sub={`${stats.pages.toLocaleString('fa-IR')} برگه سفارشی`} onClick={() => navigate('/admin/media')} />
          </div>

          {/* Quick actions */}
          <section className="a-card p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="size-4 text-accent" />
              <h2 className="a-card-title">اقدامات سریع</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" icon={<Plus className="size-4" />} onClick={() => navigate('/admin/products/new')}>
                محصول جدید
              </Button>
              <Button variant="ghost" icon={<FolderPlus className="size-4" />} onClick={() => navigate('/admin/projects/new')}>
                پروژه جدید
              </Button>
              <Button variant="ghost" icon={<FilePlus2 className="size-4" />} onClick={() => navigate('/admin/blog/new')}>
                نوشته جدید
              </Button>
              <Button variant="ghost" icon={<FileText className="size-4" />} onClick={() => navigate('/admin/pages/new')}>
                برگه جدید
              </Button>
              <Button variant="ghost" icon={<ImagePlus className="size-4" />} onClick={() => navigate('/admin/media')}>
                کتابخانه تصاویر
              </Button>
              <Button variant="ghost" icon={<Settings className="size-4" />} onClick={() => navigate('/admin/settings')}>
                تنظیمات سایت
              </Button>
            </div>
          </section>

          <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
            {/* Recently updated content */}
            <section className="a-card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <h2 className="a-card-title">آخرین محتوای به‌روزرسانی‌شده</h2>
              </div>
              {data.recentContent.length === 0 ? (
                <p className="px-5 py-8 text-sm text-muted">هنوز محتوایی ثبت نشده است.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {data.recentContent.map((item) => (
                    <li key={`${item.type}-${item.id}`}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 px-5 py-3 text-start transition hover:bg-white/[0.03]"
                        onClick={() => navigate(editPathFor(item.type, item.id))}
                      >
                        <span className="a-badge shrink-0">{CONTENT_LABELS[item.type]?.label ?? item.type}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{item.title}</span>
                          <span className="mt-0.5 block truncate font-mono text-[11px] text-muted2" dir="ltr">
                            /{item.slug}
                          </span>
                        </span>
                        <StatusBadge status={item.status} />
                        <span className="hidden shrink-0 text-[11px] text-muted2 sm:inline">{formatDateFa(item.updated_at, true)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Recent messages */}
            <section className="a-card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <h2 className="a-card-title">آخرین پیام‌های دریافتی</h2>
                <button type="button" className="text-xs font-semibold text-accent hover:text-white" onClick={() => navigate('/admin/messages')}>
                  مشاهده همه
                </button>
              </div>
              {data.recentMessages.length === 0 ? (
                <p className="px-5 py-8 text-sm text-muted">هنوز پیامی از فرم ارتباط با ما دریافت نشده است.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {data.recentMessages.map((msg) => (
                    <li key={msg.id}>
                      <button
                        type="button"
                        className="flex w-full items-start gap-3 px-5 py-3 text-start transition hover:bg-white/[0.03]"
                        onClick={() => navigate(`/admin/messages/${msg.id}`)}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-semibold text-ink">{msg.name}</span>
                            <span className={`a-badge ${MESSAGE_STATUS[msg.status].cls}`}>{MESSAGE_STATUS[msg.status].label}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted">{msg.subject}</span>
                          <span className="mt-0.5 block text-[11px] text-muted2">{formatDateFa(msg.created_at, true)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Recent activity */}
          <section className="a-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line px-5 py-4">
              <Activity className="size-4 text-accent" />
              <h2 className="a-card-title">فعالیت‌های اخیر مدیران</h2>
            </div>
            {data.recentActivity.length === 0 ? (
              <p className="px-5 py-8 text-sm text-muted">فعالیتی ثبت نشده است.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.recentActivity.map((log) => (
                  <li key={log.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm">
                    <span className="font-semibold text-ink2">{log.admin_name || 'مدیر'}</span>
                    <span className="min-w-0 flex-1 text-muted">{log.summary}</span>
                    <span className="shrink-0 text-[11px] text-muted2">{formatDateFa(log.created_at, true)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  highlight = false,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  sub?: string;
  highlight?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`a-card group flex items-start gap-3.5 p-4 text-start transition hover:border-line2 sm:p-5 ${highlight ? 'border-accent/35' : ''}`}
    >
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl border ${highlight ? 'border-accent/35 bg-accent/12 text-accent' : 'border-line bg-white/[0.03] text-ink2'}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted">{label}</span>
        <span className="mt-1 block text-2xl font-extrabold text-ink">{value.toLocaleString('fa-IR')}</span>
        {sub ? <span className="mt-1 block truncate text-[11px] text-muted2">{sub}</span> : null}
      </span>
    </button>
  );
}

export { toast };
