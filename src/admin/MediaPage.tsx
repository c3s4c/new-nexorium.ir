import { useCallback, useEffect, useState } from 'react';
import { Copy, ExternalLink, ImagePlus, Images, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { MediaItem, Paginated } from '../shared/types';
import { api, ApiError, formatBytes, formatDateFa } from './api';
import { MediaAddModal } from './MediaPicker';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBox,
  Field,
  MediaThumb,
  Modal,
  PageHeader,
  Pagination,
  Skeleton,
  toast,
  useDebounced,
} from './ui';

export function MediaPage() {
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<MediaItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [addOpen, setAddOpen] = useState(false);

  const [altTarget, setAltTarget] = useState<MediaItem | null>(null);
  const [altValue, setAltValue] = useState('');
  const [altSaving, setAltSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleteUsages, setDeleteUsages] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ]);

  const load = useCallback(() => {
    let alive = true;
    setLoading(true);
    setError('');
    api<Paginated<MediaItem>>(`/media?page=${page}&pageSize=24&q=${encodeURIComponent(debouncedQ)}`)
      .then((res) => {
        if (!alive) return;
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setError(err instanceof ApiError ? err.message : 'دریافت کتابخانه تصاویر ناموفق بود.');
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [page, debouncedQ]);

  useEffect(() => load(), [load, reloadKey]);

  function reload() {
    setReloadKey((k) => k + 1);
  }

  async function copyLink(item: MediaItem) {
    const url = `${window.location.origin}/media/${item.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast('نشانی تصویر کپی شد.');
    } catch {
      window.prompt('نشانی تصویر را کپی کنید:', url);
    }
  }

  async function saveAlt() {
    if (!altTarget) return;
    setAltSaving(true);
    try {
      await api(`/media/${altTarget.id}`, { method: 'PATCH', body: { alt_text: altValue.trim() } });
      toast('متن جایگزین تصویر ذخیره شد.');
      setAltTarget(null);
      reload();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'ذخیره متن جایگزین ناموفق بود.', 'error');
    } finally {
      setAltSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    setDeleteUsages([]);
    try {
      await api(`/media/${deleteTarget.id}`, { method: 'DELETE' });
      toast('تصویر از کتابخانه حذف شد.');
      setDeleteTarget(null);
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      if (err instanceof ApiError) {
        setDeleteError(err.message);
        const usages = (err.data as { usages?: string[] } | undefined)?.usages;
        if (Array.isArray(usages)) setDeleteUsages(usages);
      } else {
        setDeleteError('حذف تصویر ناموفق بود.');
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="کتابخانه تصاویر"
        description="تصاویر سایت را از دو روش مدیریت کنید: بارگذاری مستقیم تصویر بهینه‌شده در پایگاه داده D1 (حداکثر ۵۱۲ کیلوبایت) یا ثبت نشانی اینترنتی تصویر. تصاویر در نشانی /media/{شناسه} ارائه می‌شوند."
        actions={
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setAddOpen(true)}>
            افزودن تصویر
          </Button>
        }
      />

      <div className="a-card mb-4 p-3.5">
        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 right-3 my-auto size-4 text-muted2" />
          <input className="a-input pr-9" value={q} onChange={(event) => setQ(event.target.value)} placeholder="جستجو بر اساس متن جایگزین، نام فایل یا شناسه…" aria-label="جستجو در کتابخانه تصاویر" />
        </div>
      </div>

      {error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : loading && !data ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/3] w-full" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <div className="a-card">
          <EmptyState
            icon={<Images className="size-6" />}
            title="تصویری در کتابخانه نیست"
            text={debouncedQ ? 'با این عبارت تصویری پیدا نشد.' : 'نخستین تصویر را بارگذاری کنید یا نشانی اینترنتی یک تصویر HTTPS را ثبت کنید.'}
            action={
              <Button variant="primary" icon={<ImagePlus className="size-4" />} onClick={() => setAddOpen(true)}>
                افزودن تصویر
              </Button>
            }
          />
        </div>
      ) : data ? (
        <>
          <div className={`grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 ${loading ? 'opacity-60' : ''}`}>
            {data.items.map((item) => (
              <article key={item.id} className="a-card overflow-hidden">
                <div className="relative">
                  <MediaThumb id={item.id} alt={item.alt_text} className="aspect-[16/10] w-full" />
                  <span className={`a-badge absolute right-2.5 top-2.5 border-black/30 bg-black/65 ${item.source === 'upload' ? '' : 'a-badge-accent'}`}>
                    {item.source === 'upload' ? 'بارگذاری در D1' : 'نشانی خارجی'}
                  </span>
                </div>
                <div className="p-3.5">
                  <p className="line-clamp-2 min-h-[2.6em] text-sm font-semibold leading-7 text-ink">{item.alt_text || <span className="font-normal text-muted2">بدون متن جایگزین (ALT)</span>}</p>
                  <p className="mt-1 truncate font-mono text-[11px] text-muted2" dir="ltr">
                    {item.id}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                    {item.source === 'upload' ? (
                      <>
                        <span>{formatBytes(item.size_bytes)}</span>
                        <span>
                          {item.width.toLocaleString('fa-IR')} × {item.height.toLocaleString('fa-IR')}
                        </span>
                      </>
                    ) : (
                      <span className="truncate" dir="ltr" title={item.url ?? ''}>
                        {item.url}
                      </span>
                    )}
                    <span>{formatDateFa(item.created_at)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
                    <Button size="sm" variant="ghost" icon={<Pencil className="size-3.5" />} onClick={() => { setAltTarget(item); setAltValue(item.alt_text); }}>
                      ویرایش ALT
                    </Button>
                    <Button size="sm" variant="ghost" icon={<Copy className="size-3.5" />} onClick={() => copyLink(item)}>
                      کپی نشانی
                    </Button>
                    <a className="a-btn a-btn-ghost a-btn-sm" href={`/media/${item.id}`} target="_blank" rel="noopener noreferrer" title="مشاهده فایل تصویر">
                      <ExternalLink className="size-3.5" />
                      مشاهده
                    </a>
                    <Button size="sm" variant="danger" icon={<Trash2 className="size-3.5" />} onClick={() => { setDeleteError(''); setDeleteUsages([]); setDeleteTarget(item); }}>
                      حذف
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />
        </>
      ) : null}

      <MediaAddModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={() => {
          if (page !== 1) setPage(1);
          else reload();
        }}
      />

      {/* Edit ALT */}
      <Modal
        open={altTarget !== null}
        title="ویرایش متن جایگزین تصویر"
        onClose={() => !altSaving && setAltTarget(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setAltTarget(null)} disabled={altSaving}>
              انصراف
            </Button>
            <Button variant="primary" loading={altSaving} onClick={saveAlt}>
              ذخیره
            </Button>
          </>
        }
      >
        {altTarget ? (
          <div className="grid gap-4">
            <MediaThumb id={altTarget.id} alt={altValue} className="aspect-[16/9] w-full rounded-xl border border-line" imgClassName="object-contain" />
            <Field label="متن جایگزین (ALT)" htmlFor="media-alt-edit" hint="توضیح کوتاه و دقیق تصویر؛ در صورت خالی بودن، از عنوان محتوا استفاده می‌شود.">
              <input id="media-alt-edit" className="a-input" value={altValue} maxLength={300} onChange={(event) => setAltValue(event.target.value)} autoFocus />
            </Field>
            <p className="a-hint m-0">
              شناسه تصویر: <span className="font-mono" dir="ltr">{altTarget.id}</span>
            </p>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="حذف تصویر از کتابخانه"
        message={
          deleteTarget ? (
            <>
              آیا از حذف تصویر با شناسه «<strong className="font-mono text-ink" dir="ltr">{deleteTarget.id}</strong>» اطمینان دارید؟ این عملیات قابل بازگشت نیست.
              {deleteError ? <span className="mt-2 block rounded-lg border border-bad/35 bg-bad/[0.08] px-3 py-2 text-xs leading-6 text-[#fecdd3]">{deleteError}</span> : null}
              {deleteUsages.length > 0 ? (
                <ul className="mt-2 grid max-h-36 gap-1 overflow-y-auto rounded-lg border border-line bg-black/20 p-2.5 text-xs text-muted">
                  {deleteUsages.map((usage, idx) => (
                    <li key={idx}>• {usage}</li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : null
        }
        loading={deleting}
        confirmLabel="حذف تصویر"
        onConfirm={confirmDelete}
        onCancel={() => {
          if (deleting) return;
          setDeleteTarget(null);
          setDeleteError('');
          setDeleteUsages([]);
        }}
      />
    </div>
  );
}
