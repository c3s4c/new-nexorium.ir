import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, ImagePlus, Link2, Search, Upload } from 'lucide-react';
import { MEDIA_MAX_BYTES } from '../shared/constants';
import type { MediaItem, Paginated } from '../shared/types';
import { api, ApiError, formatBytes } from './api';
import { prepareImage, type PreparedImage } from './imageTools';
import { Button, cx, EmptyState, ErrorBox, Field, MediaThumb, Modal, Pagination, Skeleton, Spinner, toast, useDebounced } from './ui';

// ---------------------------------------------------------------------------
// Library panel
// ---------------------------------------------------------------------------
export function MediaLibraryPanel({
  onPick,
  selectedIds = [],
  multiple = false,
}: {
  onPick: (item: MediaItem) => void;
  selectedIds?: string[];
  multiple?: boolean;
}) {
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<MediaItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ]);

  useEffect(() => {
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
  }, [page, debouncedQ, reloadKey]);

  return (
    <div>
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute inset-y-0 right-3 my-auto size-4 text-muted2" />
        <input
          className="a-input pr-9"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="جستجو بر اساس متن جایگزین، نام فایل یا شناسه…"
          aria-label="جستجو در کتابخانه تصاویر"
        />
      </div>

      {error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : loading && !data ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/3] w-full" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon={<ImagePlus className="size-6" />}
          title="تصویری یافت نشد"
          text={debouncedQ ? 'با این عبارت تصویری پیدا نشد. عبارت دیگری جستجو کنید.' : 'هنوز تصویری به کتابخانه اضافه نشده است. از تب «بارگذاری تصویر» یا «نشانی اینترنتی» استفاده کنید.'}
        />
      ) : data ? (
        <>
          <div className={cx('grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4', loading && 'opacity-60')}>
            {data.items.map((item) => {
              const selected = selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onPick(item)}
                  className={cx(
                    'group overflow-hidden rounded-xl border bg-panel2 text-start transition',
                    selected ? 'border-accent ring-2 ring-accent/30' : 'border-line hover:border-line2'
                  )}
                  aria-pressed={multiple ? selected : undefined}
                >
                  <div className="relative">
                    <MediaThumb id={item.id} alt={item.alt_text} className="aspect-[4/3] w-full" />
                    {selected ? (
                      <span className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-accent text-[#04121d]">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                    ) : null}
                    <span className="absolute bottom-2 right-2 rounded-full border border-line bg-black/65 px-2 py-0.5 text-[10px] text-ink2">
                      {item.source === 'upload' ? 'بارگذاری‌شده' : 'نشانی خارجی'}
                    </span>
                  </div>
                  <div className="px-2.5 py-2">
                    <p className="truncate text-[11px] text-ink2" title={item.alt_text || item.original_filename}>
                      {item.alt_text || item.original_filename || 'بدون عنوان'}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-muted2" dir="ltr">
                      {item.id}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />
        </>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Upload panel (browser-side resize/compress + 512 KB enforcement)
// ---------------------------------------------------------------------------
export function MediaUploadPanel({ onCreated }: { onCreated: (item: MediaItem) => void }) {
  const [prepared, setPrepared] = useState<PreparedImage | null>(null);
  const [processing, setProcessing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [alt, setAlt] = useState('');
  const [sourceName, setSourceName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (!prepared) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(prepared.file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [prepared]);

  async function handleFile(file: File | undefined | null) {
    setError('');
    setPrepared(null);
    if (!file) return;
    setSourceName(file.name);
    setProcessing(true);
    try {
      const result = await prepareImage(file);
      setPrepared(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'پردازش تصویر ناموفق بود.');
    } finally {
      setProcessing(false);
    }
  }

  async function upload() {
    if (!prepared) return;
    setUploading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', prepared.file, prepared.file.name);
      form.append('alt_text', alt.trim());
      const created = await api<MediaItem>('/media/upload', { method: 'POST', formData: form });
      toast('تصویر با موفقیت در کتابخانه ذخیره شد.');
      onCreated(created);
      setPrepared(null);
      setAlt('');
      setSourceName('');
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'بارگذاری تصویر ناموفق بود.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="rounded-2xl border border-dashed border-line2 bg-white/[0.02] p-5 text-center">
        <input
          ref={inputRef}
          id="media-upload-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
        <label htmlFor="media-upload-input" className="inline-flex cursor-pointer flex-col items-center gap-2">
          <span className="grid size-12 place-items-center rounded-2xl border border-accent/30 bg-accent/10 text-accent">
            {processing ? <Spinner /> : <Upload className="size-5" />}
          </span>
          <span className="text-sm font-semibold text-ink">{processing ? 'در حال بهینه‌سازی تصویر…' : 'انتخاب تصویر از دستگاه'}</span>
          <span className="a-hint">فرمت‌های JPEG، PNG و WebP · حداکثر حجم نهایی ۵۱۲ کیلوبایت</span>
        </label>
      </div>

      {sourceName && !prepared && !processing && !error ? (
        <p className="a-hint">فایل انتخاب‌شده: {sourceName}</p>
      ) : null}

      {error ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-bad/35 bg-bad/[0.07] px-3.5 py-3 text-sm leading-7 text-[#fecdd3]">
          <AlertTriangle className="mt-1 size-4 shrink-0" />
          <p className="m-0">{error}</p>
        </div>
      ) : null}

      {prepared ? (
        <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-xl border border-line bg-panel2">
            {previewUrl ? <img src={previewUrl} alt="پیش‌نمایش تصویر انتخاب‌شده" className="aspect-[4/3] w-full object-contain" /> : null}
          </div>
          <div className="grid content-start gap-3">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="a-badge a-badge-ok">
                <Check className="size-3" />
                حجم نهایی: {formatBytes(prepared.size)}
              </span>
              <span className="a-badge">
                ابعاد: {prepared.width.toLocaleString('fa-IR')} × {prepared.height.toLocaleString('fa-IR')}
              </span>
              <span className="a-badge a-badge-muted">فرمت: {prepared.mime === 'image/webp' ? 'WebP' : prepared.mime === 'image/png' ? 'PNG' : 'JPEG'}</span>
            </div>
            <p className="a-hint">
              حجم فایل اولیه: {formatBytes(prepared.originalSize)} · ابعاد اولیه: {prepared.originalWidth.toLocaleString('fa-IR')} ×{' '}
              {prepared.originalHeight.toLocaleString('fa-IR')} · حد مجاز: {formatBytes(MEDIA_MAX_BYTES)}
            </p>
            <Field label="متن جایگزین (ALT)" htmlFor="media-upload-alt" hint="برای دسترس‌پذیری و سئو، تصویر را کوتاه و دقیق توصیف کنید.">
              <input
                id="media-upload-alt"
                className="a-input"
                value={alt}
                onChange={(event) => setAlt(event.target.value)}
                maxLength={300}
                placeholder="مثلاً کیت فلاشر خودرو"
              />
            </Field>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" loading={uploading} icon={<Upload className="size-4" />} onClick={upload}>
                بارگذاری و ذخیره در کتابخانه
              </Button>
              <Button
                variant="ghost"
                disabled={uploading}
                onClick={() => {
                  setPrepared(null);
                  setError('');
                  if (inputRef.current) inputRef.current.value = '';
                }}
              >
                انتخاب فایل دیگر
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// External image URL panel (stored as URL in D1, never downloaded server-side)
// ---------------------------------------------------------------------------
export function MediaUrlPanel({ onCreated }: { onCreated: (item: MediaItem) => void }) {
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [previewError, setPreviewError] = useState(false);
  const previewUrl = useMemo(() => {
    const trimmed = url.trim();
    if (!trimmed) return '';
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' || !parsed.hostname) return '';
      return parsed.toString();
    } catch {
      return '';
    }
  }, [url]);

  useEffect(() => {
    setPreviewError(false);
  }, [previewUrl]);

  async function save() {
    setSaving(true);
    setError('');
    try {
      const created = await api<MediaItem>('/media/url', { method: 'POST', body: { url: url.trim(), alt_text: alt.trim() } });
      toast('نشانی تصویر در کتابخانه ثبت شد.');
      setUrl('');
      setAlt('');
      onCreated(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'ثبت تصویر ناموفق بود.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-4">
      <Field
        label="نشانی مستقیم تصویر (HTTPS)"
        htmlFor="media-url-input"
        hint="نشانی باید با https:// شروع شود و به یک فایل تصویری معتبر اشاره کند. تصویر مستقیماً از مبدأ خودش بارگذاری می‌شود."
      >
        <input
          id="media-url-input"
          className="a-input text-left"
          dir="ltr"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://example.com/image.webp"
          maxLength={1000}
        />
      </Field>
      <Field label="متن جایگزین (ALT)" htmlFor="media-url-alt" hint="توضیح کوتاه تصویر برای موتورهای جستجو و صفحه‌خوان‌ها.">
        <input
          id="media-url-alt"
          className="a-input"
          value={alt}
          onChange={(event) => setAlt(event.target.value)}
          maxLength={300}
          placeholder="مثلاً نمای داشبورد پروژه"
        />
      </Field>

      {previewUrl ? (
        <div className="overflow-hidden rounded-xl border border-line bg-panel2">
          {previewError ? (
            <div className="flex items-center gap-2 px-4 py-6 text-sm text-warn">
              <AlertTriangle className="size-4" />
              پیش‌نمایش تصویر بارگذاری نشد. ممکن است نشانی اشتباه باشد یا سرور مبدأ اجازه نمایش ندهد.
            </div>
          ) : (
            <img
              src={previewUrl}
              alt={alt || 'پیش‌نمایش تصویر خارجی'}
              className="max-h-64 w-full object-contain"
              onError={() => setPreviewError(true)}
            />
          )}
        </div>
      ) : url.trim() ? (
        <p className="a-hint">برای نمایش پیش‌نمایش، نشانی معتبر HTTPS وارد کنید.</p>
      ) : null}

      {error ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-bad/35 bg-bad/[0.07] px-3.5 py-3 text-sm leading-7 text-[#fecdd3]">
          <AlertTriangle className="mt-1 size-4 shrink-0" />
          <p className="m-0">{error}</p>
        </div>
      ) : null}

      <div>
        <Button variant="primary" loading={saving} icon={<Link2 className="size-4" />} onClick={save} disabled={!url.trim()}>
          افزودن به کتابخانه
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tabs wrapper used by Media Page modal
// ---------------------------------------------------------------------------
export function MediaAddModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (item: MediaItem) => void;
}) {
  const [tab, setTab] = useState<'upload' | 'url'>('upload');
  return (
    <Modal open={open} title="افزودن تصویر به کتابخانه" onClose={onClose} size="lg">
      <div className="mb-4 flex gap-1 rounded-xl border border-line bg-panel2 p-1">
        <button
          type="button"
          className={cx('flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition', tab === 'upload' ? 'bg-accent/15 text-accent' : 'text-muted hover:text-ink')}
          onClick={() => setTab('upload')}
        >
          <Upload className="me-1.5 inline size-4" />
          بارگذاری تصویر
        </button>
        <button
          type="button"
          className={cx('flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition', tab === 'url' ? 'bg-accent/15 text-accent' : 'text-muted hover:text-ink')}
          onClick={() => setTab('url')}
        >
          <Link2 className="me-1.5 inline size-4" />
          نشانی اینترنتی
        </button>
      </div>
      {tab === 'upload' ? (
        <MediaUploadPanel
          onCreated={(item) => {
            onCreated(item);
            onClose();
          }}
        />
      ) : (
        <MediaUrlPanel
          onCreated={(item) => {
            onCreated(item);
            onClose();
          }}
        />
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Media picker modal (single or multiple selection)
// ---------------------------------------------------------------------------
export function MediaPicker({
  open,
  title = 'انتخاب تصویر از کتابخانه',
  onClose,
  onSelect,
  multiple = false,
  initialSelected = [],
}: {
  open: boolean;
  title?: string;
  onClose: () => void;
  onSelect: (items: MediaItem[]) => void;
  multiple?: boolean;
  initialSelected?: string[];
}) {
  const [tab, setTab] = useState<'library' | 'upload' | 'url'>('library');
  const [selected, setSelected] = useState<Record<string, MediaItem>>({});

  useEffect(() => {
    if (open) {
      setTab('library');
      setSelected({});
    }
  }, [open]);

  // Preload previously selected ids for gallery editing (metadata is fetched lazily when shown).
  const initialRef = useRef(initialSelected);
  initialRef.current = initialSelected;

  function pickFromLibrary(item: MediaItem) {
    if (!multiple) {
      onSelect([item]);
      onClose();
      return;
    }
    // Items already attached to the current content are managed from the form itself.
    if (initialRef.current.includes(item.id) && !selected[item.id]) return;
    setSelected((prev) => {
      const next = { ...prev };
      if (next[item.id]) delete next[item.id];
      else next[item.id] = item;
      return next;
    });
  }

  function handleCreated(item: MediaItem) {
    if (!multiple) {
      onSelect([item]);
      onClose();
      return;
    }
    setSelected((prev) => ({ ...prev, [item.id]: item }));
    setTab('library');
  }

  const selectedItems = Object.values(selected);
  const existingSelected = multiple ? Array.from(new Set([...Object.keys(selected), ...initialRef.current])) : Object.keys(selected);

  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size="xl"
      footer={
        multiple ? (
          <>
            <span className="me-auto text-xs text-muted">
              {Object.keys(selected).length > 0 ? `${Object.keys(selected).length.toLocaleString('fa-IR')} تصویر جدید انتخاب شد` : 'تصاویر مورد نظر را از کتابخانه انتخاب کنید'}
            </span>
            <Button variant="ghost" onClick={onClose}>
              انصراف
            </Button>
            <Button
              variant="primary"
              icon={<Check className="size-4" />}
              disabled={selectedItems.length === 0}
              onClick={() => {
                onSelect(selectedItems);
                onClose();
              }}
            >
              افزودن انتخاب‌شده‌ها
            </Button>
          </>
        ) : undefined
      }
    >
      <div className="mb-4 flex gap-1 rounded-xl border border-line bg-panel2 p-1">
        {(
          [
            ['library', 'کتابخانه', <ImagePlus key="i" className="me-1.5 inline size-4" />],
            ['upload', 'بارگذاری تصویر', <Upload key="u" className="me-1.5 inline size-4" />],
            ['url', 'نشانی اینترنتی', <Link2 key="l" className="me-1.5 inline size-4" />],
          ] as const
        ).map(([key, label, icon]) => (
          <button
            key={key}
            type="button"
            className={cx('flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition', tab === key ? 'bg-accent/15 text-accent' : 'text-muted hover:text-ink')}
            onClick={() => setTab(key)}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      {tab === 'library' ? (
        <>
          {existingSelected.length > 0 && multiple ? (
            <p className="mb-3 text-xs text-muted">تصاویر فعلی: {existingSelected.length.toLocaleString('fa-IR')} مورد — با کلیک روی تصاویر جدید، آن‌ها را به انتخاب اضافه کنید.</p>
          ) : null}
          <MediaLibraryPanel onPick={pickFromLibrary} selectedIds={existingSelected} multiple={multiple} />
        </>
      ) : tab === 'upload' ? (
        <MediaUploadPanel onCreated={handleCreated} />
      ) : (
        <MediaUrlPanel onCreated={handleCreated} />
      )}
    </Modal>
  );
}
