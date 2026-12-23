import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ImagePlus,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ROBOTS_OPTIONS } from '../shared/constants';
import type {
  BlogPost,
  Category,
  PageInput,
  PageItem,
  PostInput,
  Product,
  ProductInput,
  Project,
  ProjectInput,
  RobotsSetting,
  Tag,
} from '../shared/types';
import { api, ApiError, fallbackSlug, fromDateTimeLocal, slugify, toDateTimeLocal } from './api';
import { MarkdownEditor } from './MarkdownEditor';
import { MediaPicker } from './MediaPicker';
import {
  Button,
  ErrorBox,
  Field,
  LoadingBlock,
  MediaThumb,
  PageHeader,
  SectionCard,
  StatusBadge,
  toast,
} from './ui';

// ---------------------------------------------------------------------------
// Shared field components
// ---------------------------------------------------------------------------
function SlugField({
  value,
  onChange,
  title,
  prefix,
  error,
  editing,
}: {
  value: string;
  onChange: (value: string) => void;
  title: string;
  prefix: string;
  error?: string;
  editing: boolean;
}) {
  return (
    <Field
      label="نامک (Slug)"
      htmlFor="field-slug"
      error={error}
      required
      hint="فقط حروف کوچک انگلیسی، اعداد و خط تیره. این نامک در نشانی صفحه استفاده می‌شود و باید یکتا باشد."
    >
      <div className="flex flex-wrap gap-2">
        <input
          id="field-slug"
          className={`a-input min-w-0 flex-1 text-left ${error ? 'has-error' : ''}`}
          dir="ltr"
          value={value}
          onChange={(event) => onChange(event.target.value.toLowerCase().replace(/\s+/g, '-'))}
          maxLength={80}
          placeholder="my-content-slug"
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            const suggested = slugify(title) || fallbackSlug(prefix);
            onChange(suggested);
            if (!slugify(title)) toast('برای عنوان فارسی نامک تصادفی تولید شد؛ می‌توانید آن را ویرایش کنید.', 'info');
          }}
        >
          تولید خودکار
        </Button>
      </div>
      {editing && value ? (
        <p className="a-hint">
          نشانی فعلی: <span dir="ltr">/{prefix ? `${prefix}/` : ''}{value}</span> — با تغییر نامک، نشانی صفحه نیز تغییر می‌کند.
        </p>
      ) : null}
    </Field>
  );
}

function ImageField({
  label,
  hint,
  mediaId,
  onChange,
  aspect = 'aspect-[16/10]',
}: {
  label: string;
  hint?: string;
  mediaId: string | null;
  onChange: (id: string | null) => void;
  aspect?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className="a-label">{label}</p>
      <div className="flex flex-wrap items-start gap-3">
        <MediaThumb id={mediaId} alt="" className={`w-40 shrink-0 rounded-xl border border-line ${aspect}`} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" icon={<ImagePlus className="size-3.5" />} onClick={() => setOpen(true)}>
              {mediaId ? 'تغییر تصویر' : 'انتخاب تصویر'}
            </Button>
            {mediaId ? (
              <Button variant="subtle" size="sm" icon={<X className="size-3.5" />} onClick={() => onChange(null)}>
                حذف تصویر
              </Button>
            ) : null}
          </div>
          {hint ? <p className="a-hint">{hint}</p> : null}
        </div>
      </div>
      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        onSelect={(items) => {
          if (items[0]) onChange(items[0].id);
        }}
      />
    </div>
  );
}

function GalleryField({ ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className="a-label">گالری تصاویر (اختیاری)</p>
      {ids.length ? (
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ids.map((id, idx) => (
            <div key={id} className="group relative overflow-hidden rounded-xl border border-line">
              <MediaThumb id={id} alt={`تصویر گالری ${idx + 1}`} className="aspect-[4/3] w-full" />
              <button
                type="button"
                className="absolute left-1.5 top-1.5 grid size-7 place-items-center rounded-lg border border-bad/40 bg-black/70 text-bad hover:bg-bad hover:text-[#26060c]"
                onClick={() => onChange(ids.filter((x) => x !== id))}
                aria-label="حذف تصویر از گالری"
                title="حذف از گالری"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
      <Button variant="ghost" size="sm" icon={<ImagePlus className="size-3.5" />} onClick={() => setOpen(true)}>
        افزودن تصویر به گالری
      </Button>
      <p className="a-hint mt-2">تصاویر گالری در صفحه محصول نمایش داده می‌شوند. حذف تصویر از گالری، فایل آن را از کتابخانه حذف نمی‌کند.</p>
      <MediaPicker
        open={open}
        title="افزودن تصاویر به گالری"
        multiple
        initialSelected={ids}
        onClose={() => setOpen(false)}
        onSelect={(items) => {
          const newIds = items.map((item) => item.id).filter((id) => !ids.includes(id));
          if (newIds.length) onChange([...ids, ...newIds]);
        }}
      />
    </div>
  );
}

function FeaturesEditor({ values, onChange }: { values: string[]; onChange: (values: string[]) => void }) {
  return (
    <div>
      <p className="a-label">ویژگی‌ها</p>
      {values.length === 0 ? <p className="a-hint mb-2">هنوز ویژگی‌ای اضافه نشده است. ویژگی‌ها به‌صورت فهرست در صفحه محصول نمایش داده می‌شوند.</p> : null}
      <div className="grid gap-2">
        {values.map((value, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-white/[0.03] text-xs text-muted">{idx + 1}</span>
            <input
              className="a-input"
              value={value}
              maxLength={300}
              placeholder="مثلاً برای ایجاد و شخصی‌سازی جلوه‌های نوری خودرو"
              onChange={(event) => {
                const next = [...values];
                next[idx] = event.target.value;
                onChange(next);
              }}
            />
            <Button
              variant="subtle"
              size="icon"
              onClick={() => onChange(values.filter((_, i) => i !== idx))}
              aria-label="حذف ویژگی"
              title="حذف ویژگی"
              icon={<X className="size-4" />}
            />
          </div>
        ))}
      </div>
      <Button className="mt-2.5" variant="ghost" size="sm" icon={<Plus className="size-3.5" />} onClick={() => onChange([...values, ''])} disabled={values.length >= 20}>
        افزودن ویژگی
      </Button>
    </div>
  );
}

interface SeoFormSlice {
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_id: string | null;
  robots: RobotsSetting;
}

function SeoSection<T extends SeoFormSlice>({
  form,
  set,
  errors,
}: {
  form: T;
  set: (patch: Partial<T>) => void;
  errors: Record<string, string>;
}) {
  return (
    <SectionCard title="تنظیمات سئو و اشتراک‌گذاری" description="در صورت خالی بودن، عنوان و توضیحات به‌صورت خودکار از محتوای اصلی ساخته می‌شوند.">
      <div className="grid gap-4">
        <Field label="عنوان سئو (SEO Title)" htmlFor="seo-title" error={errors.seo_title} hint="پیشنهاد: حداکثر ۶۰ کاراکتر. در صورت خالی بودن از عنوان اصلی استفاده می‌شود.">
          <input id="seo-title" className="a-input" value={form.seo_title} maxLength={200} onChange={(event) => set({ seo_title: event.target.value } as Partial<T>)} />
        </Field>
        <Field label="توضیحات متا (Meta Description)" htmlFor="seo-desc" error={errors.seo_description} hint="پیشنهاد: حدود ۱۲۰ تا ۱۶۰ کاراکتر.">
          <textarea id="seo-desc" className="a-input" rows={3} value={form.seo_description} maxLength={400} onChange={(event) => set({ seo_description: event.target.value } as Partial<T>)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نشانی کارنیکال (اختیاری)" htmlFor="seo-canonical" error={errors.canonical_url} hint="اگر خالی بماند، نشانی خود صفحه به‌عنوان کارنیکال تنظیم می‌شود.">
            <input id="seo-canonical" className="a-input text-left" dir="ltr" value={form.canonical_url} maxLength={600} placeholder="https://nexorium.ir/..." onChange={(event) => set({ canonical_url: event.target.value } as Partial<T>)} />
          </Field>
          <Field label="وضعیت ایندکس (Robots)" htmlFor="seo-robots" error={errors.robots}>
            <select id="seo-robots" className="a-input" value={form.robots} onChange={(event) => set({ robots: event.target.value as RobotsSetting } as Partial<T>)}>
              {ROBOTS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="عنوان Open Graph (اختیاری)" htmlFor="seo-og-title" error={errors.og_title} hint="عنوان نمایش داده‌شده هنگام اشتراک‌گذاری در شبکه‌های اجتماعی.">
            <input id="seo-og-title" className="a-input" value={form.og_title} maxLength={200} onChange={(event) => set({ og_title: event.target.value } as Partial<T>)} />
          </Field>
          <Field label="توضیحات Open Graph (اختیاری)" htmlFor="seo-og-desc" error={errors.og_description}>
            <input id="seo-og-desc" className="a-input" value={form.og_description} maxLength={400} onChange={(event) => set({ og_description: event.target.value } as Partial<T>)} />
          </Field>
        </div>
        <ImageField
          label="تصویر Open Graph (اختیاری)"
          hint="در صورت خالی بودن، از تصویر شاخص و سپس تصویر پیش‌فرض سایت استفاده می‌شود. ابعاد پیشنهادی: ۱۲۰۰×۶۳۰ پیکسل."
          mediaId={form.og_image_id}
          aspect="aspect-[1200/630]"
          onChange={(id) => set({ og_image_id: id } as Partial<T>)}
        />
      </div>
    </SectionCard>
  );
}

function PublishCard({
  status,
  onStatusChange,
  publishedLocal,
  onPublishedChange,
  isFeatured,
  onFeaturedChange,
  showFeatured = true,
  saving,
  onSave,
  onBack,
  isNew,
  singular,
  publicHref,
  updatedAt,
}: {
  status: 'draft' | 'published';
  onStatusChange: (status: 'draft' | 'published') => void;
  publishedLocal: string;
  onPublishedChange: (value: string) => void;
  isFeatured?: boolean;
  onFeaturedChange?: (value: boolean) => void;
  showFeatured?: boolean;
  saving: boolean;
  onSave: () => void;
  onBack: () => void;
  isNew: boolean;
  singular: string;
  publicHref?: string | null;
  updatedAt?: string | null;
}) {
  return (
    <div className="grid gap-4 xl:sticky xl:top-4">
      <SectionCard title="وضعیت انتشار" description="پیش‌نویس‌ها در سایت نمایش داده نمی‌شوند و در نقشه سایت قرار نمی‌گیرند.">
        <div className="grid gap-3.5">
          <Field label="وضعیت" htmlFor="publish-status">
            <select id="publish-status" className="a-input" value={status} onChange={(event) => onStatusChange(event.target.value as 'draft' | 'published')}>
              <option value="draft">پیش‌نویس</option>
              <option value="published">منتشرشده</option>
            </select>
          </Field>
          <Field
            label="تاریخ و ساعت انتشار"
            htmlFor="publish-date"
            hint={status === 'published' ? 'اگر خالی بماند، زمان ذخیره به‌عنوان تاریخ انتشار ثبت می‌شود. تاریخ آینده باعث زمان‌بندی انتشار می‌شود.' : 'در حالت پیش‌نویس، این تاریخ هنگام انتشار استفاده خواهد شد.'}
          >
            <input id="publish-date" type="datetime-local" className="a-input text-left" dir="ltr" value={publishedLocal} onChange={(event) => onPublishedChange(event.target.value)} />
          </Field>
          {showFeatured && onFeaturedChange ? (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-white/[0.02] px-3 py-2.5">
              <input type="checkbox" className="mt-1.5 size-4 accent-[#38bdf8]" checked={Boolean(isFeatured)} onChange={(event) => onFeaturedChange(event.target.checked)} />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Star className="size-3.5 text-warn" />
                  {singular} شاخص
                </span>
                <span className="a-hint mt-0.5 block">نمایش در بخش‌های شاخص صفحه اصلی و اولویت بالاتر در فهرست‌ها.</span>
              </span>
            </label>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" loading={saving} icon={<Save className="size-4" />} onClick={onSave} className="flex-1">
              {isNew ? `ایجاد ${singular}` : 'ذخیره تغییرات'}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={onBack} icon={<ArrowRight className="size-4" />} className="flex-1">
              بازگشت به فهرست
            </Button>
            {publicHref && status === 'published' ? (
              <a className="a-btn a-btn-ghost flex-1" href={publicHref} target="_blank" rel="noopener noreferrer">
                مشاهده در سایت
              </a>
            ) : null}
          </div>
          {updatedAt ? <p className="a-hint m-0">آخرین ویرایش: {new Date(updatedAt).toLocaleString('fa-IR')}</p> : null}
        </div>
      </SectionCard>
    </div>
  );
}

function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-bad/35 bg-bad/[0.08] px-3.5 py-3 text-sm leading-7 text-[#fecdd3]" role="alert">
      <AlertTriangle className="mt-1 size-4 shrink-0" />
      <p className="m-0">{message}</p>
    </div>
  );
}

function CategorySelect({ categories, value, onChange, error, kindLabel }: { categories: Category[]; value: number | null; onChange: (id: number | null) => void; error?: string; kindLabel: string }) {
  return (
    <Field label="دسته‌بندی" htmlFor="field-category" error={error} hint={`دسته‌بندی‌های ${kindLabel} در بخش «دسته‌بندی‌ها و برچسب‌ها» قابل مدیریت هستند.`}>
      <select id="field-category" className="a-input" value={value ?? ''} onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}>
        <option value="">بدون دسته‌بندی</option>
        {categories.map((cat) => (
          <option key={cat.id} value={cat.id}>
            {cat.name}
          </option>
        ))}
      </select>
    </Field>
  );
}

function useCategories(): Category[] {
  const [categories, setCategories] = useState<Category[]>([]);
  useEffect(() => {
    api<Category[]>('/categories')
      .then((cats) => setCategories(cats))
      .catch(() => setCategories([]));
  }, []);
  return categories;
}

// ---------------------------------------------------------------------------
// Product editor
// ---------------------------------------------------------------------------
function emptyProduct(): ProductInput {
  return {
    title: '',
    slug: '',
    short_description: '',
    content_md: '',
    featured_image_id: null,
    gallery: [],
    category_id: null,
    features: [],
    store_url: '',
    status: 'draft',
    is_featured: false,
    seo_title: '',
    seo_description: '',
    canonical_url: '',
    og_title: '',
    og_description: '',
    og_image_id: null,
    robots: 'index,follow',
    published_at: null,
  };
}

function productToForm(p: Product): ProductInput {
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
    status: p.status,
    is_featured: Boolean(p.is_featured),
    seo_title: p.seo_title,
    seo_description: p.seo_description,
    canonical_url: p.canonical_url,
    og_title: p.og_title,
    og_description: p.og_description,
    og_image_id: p.og_image_id,
    robots: p.robots,
    published_at: p.published_at,
  };
}

export function ProductEditor({ id, navigate }: { id: number | null; navigate: (to: string, opts?: { replace?: boolean }) => void }) {
  const [form, setForm] = useState<ProductInput>(emptyProduct);
  const [publishedLocal, setPublishedLocal] = useState('');
  const [slugTouched, setSlugTouched] = useState(id !== null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [statusSaved, setStatusSaved] = useState<'draft' | 'published'>('draft');
  const [reloadKey, setReloadKey] = useState(0);
  const allCategories = useCategories();
  const categories = useMemo(() => allCategories.filter((c) => c.kind === 'product'), [allCategories]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setLoadError('');
    if (id === null) {
      setForm(emptyProduct());
      setPublishedLocal('');
      setSlugTouched(false);
      setUpdatedAt(null);
      setSavedSlug(null);
      setErrors({});
      setFormError('');
      setLoading(false);
      return;
    }
    api<Product>(`/products/${id}`)
      .then((p) => {
        if (!alive) return;
        setForm(productToForm(p));
        setPublishedLocal(toDateTimeLocal(p.published_at));
        setSlugTouched(true);
        setUpdatedAt(p.updated_at);
        setSavedSlug(p.status === 'published' ? p.slug : null);
        setStatusSaved(p.status);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setLoadError(err instanceof ApiError ? err.message : 'دریافت محصول ناموفق بود.');
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id, reloadKey]);

  function set(patch: Partial<ProductInput>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  async function save() {
    setSaving(true);
    setErrors({});
    setFormError('');
    const payload: ProductInput = {
      ...form,
      features: form.features.map((f) => f.trim()).filter(Boolean),
      gallery: form.gallery.filter(Boolean),
      published_at: fromDateTimeLocal(publishedLocal),
    };
    try {
      const wasNew = id === null;
      const saved = await api<Product>(wasNew ? '/products' : `/products/${id}`, { method: wasNew ? 'POST' : 'PUT', body: payload });
      toast(wasNew ? 'محصول با موفقیت ایجاد شد.' : 'تغییرات محصول ذخیره شد.');
      setForm(productToForm(saved));
      setPublishedLocal(toDateTimeLocal(saved.published_at));
      setUpdatedAt(saved.updated_at);
      setSavedSlug(saved.slug);
      setStatusSaved(saved.status);
      setSlugTouched(true);
      if (wasNew) navigate(`/admin/products/${saved.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields ?? {});
        setFormError(err.message);
      } else {
        setFormError('ذخیره محصول ناموفق بود. لطفاً دوباره تلاش کنید.');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="ویرایش محصول" />
        <div className="a-card p-5">
          <LoadingBlock rows={7} />
        </div>
      </div>
    );
  }
  if (loadError) return <ErrorBox message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <div>
      <PageHeader
        title={id === null ? 'افزودن محصول جدید' : 'ویرایش محصول'}
        description={id === null ? 'اطلاعات محصول را وارد کنید. می‌توانید آن را به‌صورت پیش‌نویس ذخیره کرده و بعداً منتشر کنید.' : form.title}
        breadcrumb={
          <span>
            <a className="hover:text-accent" href="/admin/products" onClick={(e) => { e.preventDefault(); navigate('/admin/products'); }}>
              محصولات
            </a>{' '}
            / {id === null ? 'محصول جدید' : 'ویرایش'}
          </span>
        }
        actions={<StatusBadge status={statusSaved} publishedAt={publishedLocal ? fromDateTimeLocal(publishedLocal) : null} />}
      />
      <FormError message={formError} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="grid min-w-0 gap-4">
          <SectionCard title="اطلاعات اصلی محصول">
            <div className="grid gap-4">
              <Field label="عنوان محصول" htmlFor="field-title" error={errors.title} required>
                <input
                  id="field-title"
                  className={`a-input ${errors.title ? 'has-error' : ''}`}
                  value={form.title}
                  maxLength={200}
                  onChange={(event) => {
                    const title = event.target.value;
                    set({ title });
                    if (!slugTouched) {
                      const suggested = slugify(title);
                      if (suggested) set({ title, slug: suggested });
                    }
                  }}
                />
              </Field>
              <SlugField value={form.slug} onChange={(slug) => { setSlugTouched(true); set({ slug }); }} title={form.title} prefix="products" error={errors.slug} editing={id !== null} />
              <Field label="توضیح کوتاه" htmlFor="field-short" error={errors.short_description} hint="در کارت محصول و بالای صفحه محصول نمایش داده می‌شود." required>
                <textarea id="field-short" className="a-input" rows={3} value={form.short_description} maxLength={600} onChange={(event) => set({ short_description: event.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <CategorySelect categories={categories} value={form.category_id} onChange={(category_id) => set({ category_id })} error={errors.category_id} kindLabel="محصولات" />
                <Field
                  label="نشانی فروشگاه بیرونی (اختیاری)"
                  htmlFor="field-store"
                  error={errors.store_url}
                  hint="در صورت خالی بودن، دکمه خرید غیرفعال است و پیام «لینک فروشگاه به‌زودی اضافه می‌شود» نمایش داده می‌شود."
                >
                  <input
                    id="field-store"
                    className="a-input text-left"
                    dir="ltr"
                    value={form.store_url}
                    maxLength={600}
                    placeholder="https://store.example.com/product"
                    onChange={(event) => set({ store_url: event.target.value })}
                  />
                </Field>
              </div>
              <FeaturesEditor values={form.features} onChange={(features) => set({ features })} />
            </div>
          </SectionCard>

          <SectionCard title="توضیحات کامل محصول" description="با Markdown بنویسید؛ پیش‌نمایش با همان موتور امن سایت ساخته می‌شود.">
            <MarkdownEditor value={form.content_md} onChange={(content_md) => set({ content_md })} placeholder="توضیحات کامل محصول را اینجا بنویسید…" />
          </SectionCard>

          <SectionCard title="تصاویر محصول">
            <div className="grid gap-5">
              <ImageField
                label="تصویر شاخص"
                hint="در کارت محصول، بالای صفحه محصول و به‌عنوان تصویر پیش‌فرض Open Graph استفاده می‌شود. اگر تصویری انتخاب نشود، یک کاور گرافیکی خودکار نمایش داده می‌شود."
                mediaId={form.featured_image_id}
                onChange={(featured_image_id) => set({ featured_image_id })}
              />
              <hr className="a-divider" />
              <GalleryField ids={form.gallery} onChange={(gallery) => set({ gallery })} />
            </div>
          </SectionCard>

          <SeoSection form={form} set={set} errors={errors} />
        </div>

        <PublishCard
          status={form.status}
          onStatusChange={(status) => set({ status })}
          publishedLocal={publishedLocal}
          onPublishedChange={setPublishedLocal}
          isFeatured={form.is_featured}
          onFeaturedChange={(is_featured) => set({ is_featured })}
          saving={saving}
          onSave={save}
          onBack={() => navigate('/admin/products')}
          isNew={id === null}
          singular="محصول"
          publicHref={savedSlug ? `/products/${savedSlug}` : null}
          updatedAt={updatedAt}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Project editor
// ---------------------------------------------------------------------------
function emptyProject(): ProjectInput {
  return {
    title: '',
    slug: '',
    summary: '',
    content_md: '',
    project_url: '',
    image_id: null,
    category_id: null,
    project_status: 'در حال توسعه',
    status: 'draft',
    is_featured: false,
    seo_title: '',
    seo_description: '',
    canonical_url: '',
    og_title: '',
    og_description: '',
    og_image_id: null,
    robots: 'index,follow',
    published_at: null,
  };
}

function projectToForm(p: Project): ProjectInput {
  return {
    title: p.title,
    slug: p.slug,
    summary: p.summary,
    content_md: p.content_md,
    project_url: p.project_url,
    image_id: p.image_id,
    category_id: p.category_id,
    project_status: p.project_status,
    status: p.status,
    is_featured: Boolean(p.is_featured),
    seo_title: p.seo_title,
    seo_description: p.seo_description,
    canonical_url: p.canonical_url,
    og_title: p.og_title,
    og_description: p.og_description,
    og_image_id: p.og_image_id,
    robots: p.robots,
    published_at: p.published_at,
  };
}

export function ProjectEditor({ id, navigate }: { id: number | null; navigate: (to: string, opts?: { replace?: boolean }) => void }) {
  const [form, setForm] = useState<ProjectInput>(emptyProject);
  const [publishedLocal, setPublishedLocal] = useState('');
  const [slugTouched, setSlugTouched] = useState(id !== null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [statusSaved, setStatusSaved] = useState<'draft' | 'published'>('draft');
  const [reloadKey, setReloadKey] = useState(0);
  const allCategories = useCategories();
  const categories = useMemo(() => allCategories.filter((c) => c.kind === 'project'), [allCategories]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setLoadError('');
    if (id === null) {
      setForm(emptyProject());
      setPublishedLocal('');
      setSlugTouched(false);
      setUpdatedAt(null);
      setSavedSlug(null);
      setErrors({});
      setFormError('');
      setLoading(false);
      return;
    }
    api<Project>(`/projects/${id}`)
      .then((p) => {
        if (!alive) return;
        setForm(projectToForm(p));
        setPublishedLocal(toDateTimeLocal(p.published_at));
        setSlugTouched(true);
        setUpdatedAt(p.updated_at);
        setSavedSlug(p.status === 'published' ? p.slug : null);
        setStatusSaved(p.status);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setLoadError(err instanceof ApiError ? err.message : 'دریافت پروژه ناموفق بود.');
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id, reloadKey]);

  function set(patch: Partial<ProjectInput>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  async function save() {
    setSaving(true);
    setErrors({});
    setFormError('');
    const payload: ProjectInput = { ...form, published_at: fromDateTimeLocal(publishedLocal) };
    try {
      const wasNew = id === null;
      const saved = await api<Project>(wasNew ? '/projects' : `/projects/${id}`, { method: wasNew ? 'POST' : 'PUT', body: payload });
      toast(wasNew ? 'پروژه با موفقیت ایجاد شد.' : 'تغییرات پروژه ذخیره شد.');
      setForm(projectToForm(saved));
      setPublishedLocal(toDateTimeLocal(saved.published_at));
      setUpdatedAt(saved.updated_at);
      setSavedSlug(saved.slug);
      setStatusSaved(saved.status);
      setSlugTouched(true);
      if (wasNew) navigate(`/admin/projects/${saved.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields ?? {});
        setFormError(err.message);
      } else {
        setFormError('ذخیره پروژه ناموفق بود. لطفاً دوباره تلاش کنید.');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="ویرایش پروژه" />
        <div className="a-card p-5">
          <LoadingBlock rows={7} />
        </div>
      </div>
    );
  }
  if (loadError) return <ErrorBox message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <div>
      <PageHeader
        title={id === null ? 'افزودن پروژه جدید' : 'ویرایش پروژه'}
        description={id === null ? 'مشخصات پروژه یا محصول دیجیتال را وارد کنید.' : form.title}
        breadcrumb={
          <span>
            <a className="hover:text-accent" href="/admin/projects" onClick={(e) => { e.preventDefault(); navigate('/admin/projects'); }}>
              پروژه‌ها
            </a>{' '}
            / {id === null ? 'پروژه جدید' : 'ویرایش'}
          </span>
        }
        actions={<StatusBadge status={statusSaved} publishedAt={publishedLocal ? fromDateTimeLocal(publishedLocal) : null} />}
      />
      <FormError message={formError} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="grid min-w-0 gap-4">
          <SectionCard title="اطلاعات اصلی پروژه">
            <div className="grid gap-4">
              <Field label="نام پروژه" htmlFor="field-title" error={errors.title} required>
                <input
                  id="field-title"
                  className={`a-input ${errors.title ? 'has-error' : ''}`}
                  value={form.title}
                  maxLength={200}
                  onChange={(event) => {
                    const title = event.target.value;
                    set({ title });
                    if (!slugTouched) {
                      const suggested = slugify(title);
                      if (suggested) set({ title, slug: suggested });
                    }
                  }}
                />
              </Field>
              <SlugField value={form.slug} onChange={(slug) => { setSlugTouched(true); set({ slug }); }} title={form.title} prefix="projects" error={errors.slug} editing={id !== null} />
              <Field label="توضیح کوتاه" htmlFor="field-summary" error={errors.summary} hint="در کارت پروژه و بالای صفحه پروژه نمایش داده می‌شود." required>
                <textarea id="field-summary" className="a-input" rows={3} value={form.summary} maxLength={800} onChange={(event) => set({ summary: event.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="نشانی پروژه (اختیاری)" htmlFor="field-project-url" error={errors.project_url} hint="برای پروژه‌های در حال توسعه می‌توانید خالی بگذارید.">
                  <input
                    id="field-project-url"
                    className="a-input text-left"
                    dir="ltr"
                    value={form.project_url}
                    maxLength={600}
                    placeholder="https://project.example.com/"
                    onChange={(event) => set({ project_url: event.target.value })}
                  />
                </Field>
                <Field label="وضعیت پروژه" htmlFor="field-project-status" error={errors.project_status} hint="مثلاً: فعال، در حال توسعه، منتشر شده">
                  <input
                    id="field-project-status"
                    className="a-input"
                    list="project-status-suggestions"
                    value={form.project_status}
                    maxLength={60}
                    onChange={(event) => set({ project_status: event.target.value })}
                  />
                  <datalist id="project-status-suggestions">
                    <option value="فعال" />
                    <option value="در حال توسعه" />
                    <option value="منتشر شده" />
                    <option value="آزمایشی" />
                  </datalist>
                </Field>
              </div>
              <CategorySelect categories={categories} value={form.category_id} onChange={(category_id) => set({ category_id })} error={errors.category_id} kindLabel="پروژه‌ها" />
            </div>
          </SectionCard>

          <SectionCard title="توضیحات کامل پروژه" description="با Markdown بنویسید؛ از عنوان، فهرست، پیوند، کد و جدول پشتیبانی می‌شود.">
            <MarkdownEditor value={form.content_md} onChange={(content_md) => set({ content_md })} placeholder="درباره پروژه بنویسید…" />
          </SectionCard>

          <SectionCard title="تصویر پروژه">
            <ImageField
              label="تصویر شاخص پروژه"
              hint="در کارت پروژه و بالای صفحه آن نمایش داده می‌شود. اگر تصویری انتخاب نشود، کاور گرافیکی خودکار نمایش داده می‌شود."
              mediaId={form.image_id}
              onChange={(image_id) => set({ image_id })}
            />
          </SectionCard>

          <SeoSection form={form} set={set} errors={errors} />
        </div>

        <PublishCard
          status={form.status}
          onStatusChange={(status) => set({ status })}
          publishedLocal={publishedLocal}
          onPublishedChange={setPublishedLocal}
          isFeatured={form.is_featured}
          onFeaturedChange={(is_featured) => set({ is_featured })}
          saving={saving}
          onSave={save}
          onBack={() => navigate('/admin/projects')}
          isNew={id === null}
          singular="پروژه"
          publicHref={savedSlug ? `/projects/${savedSlug}` : null}
          updatedAt={updatedAt}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Blog post editor
// ---------------------------------------------------------------------------
function emptyPost(): PostInput {
  return {
    title: '',
    slug: '',
    excerpt: '',
    content_md: '',
    featured_image_id: null,
    category_id: null,
    author_name: '',
    tag_ids: [],
    status: 'draft',
    is_featured: false,
    seo_title: '',
    seo_description: '',
    canonical_url: '',
    og_title: '',
    og_description: '',
    og_image_id: null,
    robots: 'index,follow',
    published_at: null,
  };
}

function postToForm(p: BlogPost): PostInput {
  return {
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    content_md: p.content_md,
    featured_image_id: p.featured_image_id,
    category_id: p.category_id,
    author_name: p.author_name,
    tag_ids: (p.tags ?? []).map((t) => t.id),
    status: p.status,
    is_featured: Boolean(p.is_featured),
    seo_title: p.seo_title,
    seo_description: p.seo_description,
    canonical_url: p.canonical_url,
    og_title: p.og_title,
    og_description: p.og_description,
    og_image_id: p.og_image_id,
    robots: p.robots,
    published_at: p.published_at,
  };
}

export function PostEditor({ id, navigate }: { id: number | null; navigate: (to: string, opts?: { replace?: boolean }) => void }) {
  const [form, setForm] = useState<PostInput>(emptyPost);
  const [publishedLocal, setPublishedLocal] = useState('');
  const [slugTouched, setSlugTouched] = useState(id !== null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [statusSaved, setStatusSaved] = useState<'draft' | 'published'>('draft');
  const [reloadKey, setReloadKey] = useState(0);
  const [tags, setTags] = useState<Tag[]>([]);
  const [defaultAuthor, setDefaultAuthor] = useState('');
  const allCategories = useCategories();
  const categories = useMemo(() => allCategories.filter((c) => c.kind === 'post'), [allCategories]);

  useEffect(() => {
    api<Tag[]>('/tags')
      .then((res) => setTags(res))
      .catch(() => setTags([]));
    api<Record<string, string>>('/settings')
      .then((res) => setDefaultAuthor(res.default_author || ''))
      .catch(() => setDefaultAuthor(''));
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setLoadError('');
    if (id === null) {
      setForm(emptyPost());
      setPublishedLocal('');
      setSlugTouched(false);
      setUpdatedAt(null);
      setSavedSlug(null);
      setErrors({});
      setFormError('');
      setLoading(false);
      return;
    }
    api<BlogPost>(`/posts/${id}`)
      .then((p) => {
        if (!alive) return;
        setForm(postToForm(p));
        setPublishedLocal(toDateTimeLocal(p.published_at));
        setSlugTouched(true);
        setUpdatedAt(p.updated_at);
        setSavedSlug(p.status === 'published' ? p.slug : null);
        setStatusSaved(p.status);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setLoadError(err instanceof ApiError ? err.message : 'دریافت نوشته ناموفق بود.');
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id, reloadKey]);

  function set(patch: Partial<PostInput>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  function toggleTag(tagId: number) {
    set({ tag_ids: form.tag_ids.includes(tagId) ? form.tag_ids.filter((t) => t !== tagId) : [...form.tag_ids, tagId] });
  }

  async function save() {
    setSaving(true);
    setErrors({});
    setFormError('');
    const payload: PostInput = { ...form, published_at: fromDateTimeLocal(publishedLocal) };
    try {
      const wasNew = id === null;
      const saved = await api<BlogPost>(wasNew ? '/posts' : `/posts/${id}`, { method: wasNew ? 'POST' : 'PUT', body: payload });
      toast(wasNew ? 'نوشته با موفقیت ایجاد شد.' : 'تغییرات نوشته ذخیره شد.');
      setForm(postToForm(saved));
      setPublishedLocal(toDateTimeLocal(saved.published_at));
      setUpdatedAt(saved.updated_at);
      setSavedSlug(saved.slug);
      setStatusSaved(saved.status);
      setSlugTouched(true);
      if (wasNew) navigate(`/admin/blog/${saved.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields ?? {});
        setFormError(err.message);
      } else {
        setFormError('ذخیره نوشته ناموفق بود. لطفاً دوباره تلاش کنید.');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="ویرایش نوشته" />
        <div className="a-card p-5">
          <LoadingBlock rows={7} />
        </div>
      </div>
    );
  }
  if (loadError) return <ErrorBox message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <div>
      <PageHeader
        title={id === null ? 'نوشته جدید وبلاگ' : 'ویرایش نوشته وبلاگ'}
        description={id === null ? 'مقاله خود را بنویسید؛ می‌توانید آن را به‌صورت پیش‌نویس ذخیره کنید.' : form.title}
        breadcrumb={
          <span>
            <a className="hover:text-accent" href="/admin/blog" onClick={(e) => { e.preventDefault(); navigate('/admin/blog'); }}>
              وبلاگ
            </a>{' '}
            / {id === null ? 'نوشته جدید' : 'ویرایش'}
          </span>
        }
        actions={<StatusBadge status={statusSaved} publishedAt={publishedLocal ? fromDateTimeLocal(publishedLocal) : null} />}
      />
      <FormError message={formError} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="grid min-w-0 gap-4">
          <SectionCard title="اطلاعات اصلی نوشته">
            <div className="grid gap-4">
              <Field label="عنوان نوشته" htmlFor="field-title" error={errors.title} required>
                <input
                  id="field-title"
                  className={`a-input ${errors.title ? 'has-error' : ''}`}
                  value={form.title}
                  maxLength={200}
                  onChange={(event) => {
                    const title = event.target.value;
                    set({ title });
                    if (!slugTouched) {
                      const suggested = slugify(title);
                      if (suggested) set({ title, slug: suggested });
                    }
                  }}
                />
              </Field>
              <SlugField value={form.slug} onChange={(slug) => { setSlugTouched(true); set({ slug }); }} title={form.title} prefix="blog" error={errors.slug} editing={id !== null} />
              <Field label="خلاصه نوشته" htmlFor="field-excerpt" error={errors.excerpt} hint="در کارت مطلب، توضیحات متا و خوراک RSS استفاده می‌شود. اگر خالی بماند، از ابتدای متن ساخته می‌شود.">
                <textarea id="field-excerpt" className="a-input" rows={3} value={form.excerpt} maxLength={600} onChange={(event) => set({ excerpt: event.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <CategorySelect categories={categories} value={form.category_id} onChange={(category_id) => set({ category_id })} error={errors.category_id} kindLabel="وبلاگ" />
                <Field label="نام نویسنده" htmlFor="field-author" error={errors.author_name} hint={defaultAuthor ? `در صورت خالی بودن، «${defaultAuthor}» ثبت می‌شود.` : 'در صورت خالی بودن، نویسنده پیش‌فرض تنظیمات ثبت می‌شود.'}>
                  <input id="field-author" className="a-input" value={form.author_name} maxLength={120} placeholder={defaultAuthor || 'تیم نکسوریوم'} onChange={(event) => set({ author_name: event.target.value })} />
                </Field>
              </div>
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="a-label m-0">برچسب‌ها</p>
                  <button type="button" className="text-xs font-semibold text-accent hover:text-white" onClick={() => navigate('/admin/taxonomy')}>
                    مدیریت برچسب‌ها
                  </button>
                </div>
                {tags.length === 0 ? (
                  <p className="a-hint">هنوز برچسبی تعریف نشده است. از بخش «دسته‌بندی‌ها و برچسب‌ها» برچسب جدید بسازید.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => {
                      const active = form.tag_ids.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleTag(tag.id)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                            active ? 'border-accent/55 bg-accent/15 font-semibold text-accent' : 'border-line bg-white/[0.02] text-muted hover:border-line2 hover:text-ink'
                          }`}
                          aria-pressed={active}
                        >
                          {active ? <Check className="size-3" /> : null}
                          {tag.name}
                          <span className="text-[10px] opacity-60">({(tag.usage_count ?? 0).toLocaleString('fa-IR')})</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </SectionCard>

          <SectionCard title="متن نوشته" description="با Markdown بنویسید؛ پیش‌نمایش با همان موتور امن سایت ساخته می‌شود.">
            <MarkdownEditor value={form.content_md} onChange={(content_md) => set({ content_md })} placeholder="متن نوشته را اینجا بنویسید…" />
          </SectionCard>

          <SectionCard title="تصویر شاخص">
            <ImageField
              label="تصویر شاخص نوشته"
              hint="در کارت مطلب، بالای مقاله و به‌عنوان تصویر پیش‌فرض Open Graph استفاده می‌شود."
              mediaId={form.featured_image_id}
              onChange={(featured_image_id) => set({ featured_image_id })}
            />
          </SectionCard>

          <SeoSection form={form} set={set} errors={errors} />
        </div>

        <PublishCard
          status={form.status}
          onStatusChange={(status) => set({ status })}
          publishedLocal={publishedLocal}
          onPublishedChange={setPublishedLocal}
          isFeatured={form.is_featured}
          onFeaturedChange={(is_featured) => set({ is_featured })}
          saving={saving}
          onSave={save}
          onBack={() => navigate('/admin/blog')}
          isNew={id === null}
          singular="نوشته"
          publicHref={savedSlug ? `/blog/${savedSlug}` : null}
          updatedAt={updatedAt}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Custom page editor
// ---------------------------------------------------------------------------
function emptyPage(): PageInput {
  return {
    title: '',
    slug: '',
    excerpt: '',
    content_md: '',
    featured_image_id: null,
    status: 'draft',
    seo_title: '',
    seo_description: '',
    canonical_url: '',
    og_title: '',
    og_description: '',
    og_image_id: null,
    robots: 'index,follow',
    published_at: null,
  };
}

function pageToForm(p: PageItem): PageInput {
  return {
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    content_md: p.content_md,
    featured_image_id: p.featured_image_id,
    status: p.status,
    seo_title: p.seo_title,
    seo_description: p.seo_description,
    canonical_url: p.canonical_url,
    og_title: p.og_title,
    og_description: p.og_description,
    og_image_id: p.og_image_id,
    robots: p.robots,
    published_at: p.published_at,
  };
}

export function PageEditor({ id, navigate }: { id: number | null; navigate: (to: string, opts?: { replace?: boolean }) => void }) {
  const [form, setForm] = useState<PageInput>(emptyPage);
  const [publishedLocal, setPublishedLocal] = useState('');
  const [slugTouched, setSlugTouched] = useState(id !== null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [statusSaved, setStatusSaved] = useState<'draft' | 'published'>('draft');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setLoadError('');
    if (id === null) {
      setForm(emptyPage());
      setPublishedLocal('');
      setSlugTouched(false);
      setUpdatedAt(null);
      setSavedSlug(null);
      setErrors({});
      setFormError('');
      setLoading(false);
      return;
    }
    api<PageItem>(`/pages/${id}`)
      .then((p) => {
        if (!alive) return;
        setForm(pageToForm(p));
        setPublishedLocal(toDateTimeLocal(p.published_at));
        setSlugTouched(true);
        setUpdatedAt(p.updated_at);
        setSavedSlug(p.status === 'published' ? p.slug : null);
        setStatusSaved(p.status);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setLoadError(err instanceof ApiError ? err.message : 'دریافت برگه ناموفق بود.');
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id, reloadKey]);

  function set(patch: Partial<PageInput>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  async function save() {
    setSaving(true);
    setErrors({});
    setFormError('');
    const payload: PageInput = { ...form, published_at: fromDateTimeLocal(publishedLocal) };
    try {
      const wasNew = id === null;
      const saved = await api<PageItem>(wasNew ? '/pages' : `/pages/${id}`, { method: wasNew ? 'POST' : 'PUT', body: payload });
      toast(wasNew ? 'برگه با موفقیت ایجاد شد.' : 'تغییرات برگه ذخیره شد.');
      setForm(pageToForm(saved));
      setPublishedLocal(toDateTimeLocal(saved.published_at));
      setUpdatedAt(saved.updated_at);
      setSavedSlug(saved.slug);
      setStatusSaved(saved.status);
      setSlugTouched(true);
      if (wasNew) navigate(`/admin/pages/${saved.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields ?? {});
        setFormError(err.message);
      } else {
        setFormError('ذخیره برگه ناموفق بود. لطفاً دوباره تلاش کنید.');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="ویرایش برگه" />
        <div className="a-card p-5">
          <LoadingBlock rows={6} />
        </div>
      </div>
    );
  }
  if (loadError) return <ErrorBox message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <div>
      <PageHeader
        title={id === null ? 'ایجاد برگه سفارشی' : 'ویرایش برگه'}
        description={id === null ? 'برگه‌های سفارشی با Markdown ساخته می‌شوند و در نشانی nexorium.ir/نامک قرار می‌گیرند.' : form.title}
        breadcrumb={
          <span>
            <a className="hover:text-accent" href="/admin/pages" onClick={(e) => { e.preventDefault(); navigate('/admin/pages'); }}>
              صفحات و محتوا
            </a>{' '}
            / {id === null ? 'برگه جدید' : 'ویرایش'}
          </span>
        }
        actions={<StatusBadge status={statusSaved} publishedAt={publishedLocal ? fromDateTimeLocal(publishedLocal) : null} />}
      />
      <FormError message={formError} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="grid min-w-0 gap-4">
          <SectionCard title="اطلاعات برگه">
            <div className="grid gap-4">
              <Field label="عنوان برگه" htmlFor="field-title" error={errors.title} required>
                <input
                  id="field-title"
                  className={`a-input ${errors.title ? 'has-error' : ''}`}
                  value={form.title}
                  maxLength={200}
                  onChange={(event) => {
                    const title = event.target.value;
                    set({ title });
                    if (!slugTouched) {
                      const suggested = slugify(title);
                      if (suggested) set({ title, slug: suggested });
                    }
                  }}
                />
              </Field>
              <SlugField value={form.slug} onChange={(slug) => { setSlugTouched(true); set({ slug }); }} title={form.title} prefix="page" error={errors.slug} editing={id !== null} />
              <p className="a-hint -mt-2">نامک‌هایی مانند about، services، products، blog، contact، admin و مسیرهای سیستمی قابل استفاده نیستند.</p>
              <Field label="توضیح کوتاه (اختیاری)" htmlFor="field-excerpt" error={errors.excerpt} hint="در بالای برگه و به‌عنوان توضیحات متا (در صورت خالی بودن توضیحات سئو) نمایش داده می‌شود.">
                <textarea id="field-excerpt" className="a-input" rows={2} value={form.excerpt} maxLength={600} onChange={(event) => set({ excerpt: event.target.value })} />
              </Field>
            </div>
          </SectionCard>

          <SectionCard title="محتوای برگه" description="محتوا را با Markdown بنویسید. ساختار صفحه (هدر، فوتر و استایل) به‌صورت خودکار اعمال می‌شود.">
            <MarkdownEditor value={form.content_md} onChange={(content_md) => set({ content_md })} placeholder="محتوای برگه را اینجا بنویسید…" />
          </SectionCard>

          <SectionCard title="تصویر برگه (اختیاری)">
            <ImageField label="تصویر شاخص" hint="در بالای محتوای برگه نمایش داده می‌شود." mediaId={form.featured_image_id} onChange={(featured_image_id) => set({ featured_image_id })} />
          </SectionCard>

          <SeoSection form={form} set={set} errors={errors} />
        </div>

        <PublishCard
          status={form.status}
          onStatusChange={(status) => set({ status })}
          publishedLocal={publishedLocal}
          onPublishedChange={setPublishedLocal}
          showFeatured={false}
          saving={saving}
          onSave={save}
          onBack={() => navigate('/admin/pages')}
          isNew={id === null}
          singular="برگه"
          publicHref={savedSlug ? `/${savedSlug}` : null}
          updatedAt={updatedAt}
        />
      </div>
    </div>
  );
}
