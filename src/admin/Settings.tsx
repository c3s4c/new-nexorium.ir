import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Save } from 'lucide-react';
import type { MediaItem, SettingsKey, SiteSettings } from '../shared/types';
import { api, ApiError } from './api';
import { MediaPicker } from './MediaPicker';
import { Button, ErrorBox, Field, LoadingBlock, MediaThumb, PageHeader, SectionCard, toast } from './ui';

function MediaSettingField({
  label,
  hint,
  value,
  onChange,
  aspect = 'aspect-[16/10]',
  thumbClass = 'w-36',
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  aspect?: string;
  thumbClass?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className="a-label">{label}</p>
      <div className="flex flex-wrap items-start gap-3">
        <MediaThumb id={value || null} className={`${thumbClass} shrink-0 rounded-xl border border-line ${aspect}`} imgClassName="object-contain" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
              {value ? 'تغییر تصویر' : 'انتخاب از کتابخانه'}
            </Button>
            {value ? (
              <Button variant="subtle" size="sm" onClick={() => onChange('')}>
                حذف / بازگشت به پیش‌فرض
              </Button>
            ) : null}
          </div>
          {hint ? <p className="a-hint m-0">{hint}</p> : null}
        </div>
      </div>
      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        onSelect={(items: MediaItem[]) => {
          if (items[0]) onChange(items[0].id);
        }}
      />
    </div>
  );
}

export function SettingsPage() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api<SiteSettings>('/settings')
      .then((res) => setSettings(res))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'دریافت تنظیمات ناموفق بود.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  function set<K extends SettingsKey>(key: K, value: SiteSettings[K]) {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (!settings) return;
    setSaving(true);
    setErrors({});
    setFormError('');
    try {
      const saved = await api<SiteSettings>('/settings', { method: 'PUT', body: settings });
      setSettings(saved);
      toast('تنظیمات سایت ذخیره شد و در وب‌سایت اعمال می‌شود.');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields ?? {});
        setFormError(err.message);
      } else {
        setFormError('ذخیره تنظیمات ناموفق بود. لطفاً دوباره تلاش کنید.');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  }

  if (loading && !settings) {
    return (
      <div>
        <PageHeader title="تنظیمات سایت" />
        <div className="a-card p-5">
          <LoadingBlock rows={8} />
        </div>
      </div>
    );
  }
  if (error || !settings) {
    return (
      <div>
        <PageHeader title="تنظیمات سایت" />
        <ErrorBox message={error || 'تنظیمات در دسترس نیست.'} onRetry={() => setReloadKey((k) => k + 1)} />
      </div>
    );
  }

  const numberField = (key: SettingsKey, label: string, hint: string, min: number, max: number) => (
    <Field label={label} htmlFor={`setting-${key}`} error={errors[key]} hint={hint}>
      <input
        id={`setting-${key}`}
        type="number"
        min={min}
        max={max}
        className="a-input text-left"
        dir="ltr"
        value={settings[key]}
        onChange={(event) => set(key, event.target.value)}
      />
    </Field>
  );

  return (
    <div>
      <PageHeader
        title="تنظیمات سایت"
        description="اطلاعات برند، راه‌های ارتباطی، سئوی پیش‌فرض و تنظیمات نمایش محتوا در صفحه اصلی را مدیریت کنید. تغییرات در پایگاه داده D1 ذخیره و بلافاصله در وب‌سایت اعمال می‌شوند."
        actions={
          <Button variant="primary" loading={saving} icon={<Save className="size-4" />} onClick={() => save()}>
            ذخیره تنظیمات
          </Button>
        }
      />

      {formError ? (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-bad/35 bg-bad/[0.08] px-3.5 py-3 text-sm leading-7 text-[#fecdd3]" role="alert">
          <AlertTriangle className="mt-1 size-4 shrink-0" />
          <p className="m-0">{formError}</p>
        </div>
      ) : null}

      <form onSubmit={save} className="grid gap-4" noValidate>
        <SectionCard title="برند و هویت" description="نام سایت، شعارها، لوگو و اطلاعات پیش‌فرض سئو.">
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="نام سایت (فارسی)" htmlFor="setting-site_name" error={errors.site_name} required>
                <input id="setting-site_name" className="a-input" value={settings.site_name} maxLength={80} onChange={(event) => set('site_name', event.target.value)} />
              </Field>
              <Field label="نام برند (انگلیسی)" htmlFor="setting-brand_name_en" error={errors.brand_name_en} required>
                <input id="setting-brand_name_en" className="a-input text-left" dir="ltr" value={settings.brand_name_en} maxLength={80} onChange={(event) => set('brand_name_en', event.target.value)} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="شعار انگلیسی" htmlFor="setting-slogan_en" error={errors.slogan_en} hint="در بخش قهرمان صفحه اصلی و فوتر نمایش داده می‌شود.">
                <input id="setting-slogan_en" className="a-input text-left" dir="ltr" value={settings.slogan_en} maxLength={160} onChange={(event) => set('slogan_en', event.target.value)} />
              </Field>
              <Field label="شعار فارسی" htmlFor="setting-tagline_fa" error={errors.tagline_fa}>
                <input id="setting-tagline_fa" className="a-input" value={settings.tagline_fa} maxLength={200} onChange={(event) => set('tagline_fa', event.target.value)} />
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <MediaSettingField
                label="لوگوی سایت (اختیاری)"
                hint="اگر لوگویی انتخاب نشود، نشان تایپوگرافیک «Nexorium» در هدر نمایش داده می‌شود. پیشنهاد: تصویر با پس‌زمینه شفاف."
                value={settings.logo_media_id}
                aspect="aspect-[3/1]"
                onChange={(v) => set('logo_media_id', v)}
              />
              <MediaSettingField
                label="فاوآیکون (اختیاری)"
                hint="اگر انتخاب نشود، فاوآیکون پیش‌فرض سایت استفاده می‌شود. پیشنهاد: تصویر مربعی."
                value={settings.favicon_media_id}
                aspect="aspect-square"
                thumbClass="w-20"
                onChange={(v) => set('favicon_media_id', v)}
              />
            </div>
            <hr className="a-divider" />
            <Field label="عنوان سئوی پیش‌فرض" htmlFor="setting-default_seo_title" error={errors.default_seo_title} hint="در صفحه اصلی و به‌عنوان پیش‌فرض سایت استفاده می‌شود.">
              <input id="setting-default_seo_title" className="a-input" value={settings.default_seo_title} maxLength={200} onChange={(event) => set('default_seo_title', event.target.value)} />
            </Field>
            <Field label="توضیحات متای پیش‌فرض" htmlFor="setting-default_seo_description" error={errors.default_seo_description}>
              <textarea id="setting-default_seo_description" className="a-input" rows={3} value={settings.default_seo_description} maxLength={400} onChange={(event) => set('default_seo_description', event.target.value)} />
            </Field>
            <MediaSettingField
              label="تصویر Open Graph پیش‌فرض (اختیاری)"
              hint="هنگام اشتراک‌گذاری صفحاتی که تصویر اختصاصی ندارند استفاده می‌شود. در صورت خالی بودن، تصویر پیش‌فرض /og-default.png نمایش داده می‌شود."
              value={settings.default_og_media_id}
              aspect="aspect-[1200/630]"
              thumbClass="w-44"
              onChange={(v) => set('default_og_media_id', v)}
            />
          </div>
        </SectionCard>

        <SectionCard title="اطلاعات ارتباطی" description="این اطلاعات در صفحه ارتباط با ما، فوتر و داده‌های ساخت‌یافته سایت استفاده می‌شوند. برای عدم نمایش هر مورد، آن را خالی بگذارید.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="شماره تلفن" htmlFor="setting-phone" error={errors.phone} hint="مثال: 09993019669 (لینک تماس tel: به‌صورت خودکار ساخته می‌شود)">
              <input id="setting-phone" className="a-input text-left" dir="ltr" value={settings.phone} maxLength={20} onChange={(event) => set('phone', event.target.value)} />
            </Field>
            <Field label="نشانی واتس‌اپ" htmlFor="setting-whatsapp" error={errors.whatsapp}>
              <input id="setting-whatsapp" className="a-input text-left" dir="ltr" value={settings.whatsapp} maxLength={500} placeholder="https://wa.me/989993019669" onChange={(event) => set('whatsapp', event.target.value)} />
            </Field>
            <Field label="نشانی اینستاگرام" htmlFor="setting-instagram" error={errors.instagram}>
              <input id="setting-instagram" className="a-input text-left" dir="ltr" value={settings.instagram} maxLength={500} placeholder="https://instagram.com/nexorium.ir" onChange={(event) => set('instagram', event.target.value)} />
            </Field>
            <Field label="نشانی تلگرام" htmlFor="setting-telegram" error={errors.telegram}>
              <input id="setting-telegram" className="a-input text-left" dir="ltr" value={settings.telegram} maxLength={500} placeholder="https://t.me/Nexorium_IR" onChange={(event) => set('telegram', event.target.value)} />
            </Field>
            <Field label="نشانی بله" htmlFor="setting-bale" error={errors.bale}>
              <input id="setting-bale" className="a-input text-left" dir="ltr" value={settings.bale} maxLength={500} placeholder="https://ble.ir/Nexorium_IR" onChange={(event) => set('bale', event.target.value)} />
            </Field>
          </div>
        </SectionCard>

        <SectionCard title="عمومی و نمایش محتوا" description="متن فوتر، حقوق نشر، نویسنده پیش‌فرض و تعداد موارد نمایش‌داده‌شده در صفحات.">
          <div className="grid gap-4">
            <Field label="توضیحات فوتر" htmlFor="setting-footer_description" error={errors.footer_description}>
              <textarea id="setting-footer_description" className="a-input" rows={3} value={settings.footer_description} maxLength={600} onChange={(event) => set('footer_description', event.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="متن حق نشر" htmlFor="setting-copyright_text" error={errors.copyright_text} hint="سال شمسی به‌صورت خودکار پیش از این متن در فوتر نمایش داده می‌شود.">
                <input id="setting-copyright_text" className="a-input" value={settings.copyright_text} maxLength={200} onChange={(event) => set('copyright_text', event.target.value)} />
              </Field>
              <Field label="نام نویسنده پیش‌فرض" htmlFor="setting-default_author" error={errors.default_author} hint="برای نوشته‌هایی که نام نویسنده ندارند استفاده می‌شود.">
                <input id="setting-default_author" className="a-input" value={settings.default_author} maxLength={120} onChange={(event) => set('default_author', event.target.value)} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {numberField('blog_page_size', 'تعداد مطالب در هر صفحه وبلاگ', 'بین ۱ تا ۲۴', 1, 24)}
              {numberField('products_page_size', 'تعداد محصولات در هر صفحه', 'بین ۱ تا ۲۴', 1, 24)}
              {numberField('home_featured_products', 'تعداد محصولات صفحه اصلی', 'بین ۱ تا ۱۲ (در صورت نبود محصول شاخص، جدیدترین‌ها نمایش داده می‌شوند)', 1, 12)}
              {numberField('home_featured_projects', 'تعداد پروژه‌های صفحه اصلی', 'بین ۱ تا ۱۲', 1, 12)}
              {numberField('home_blog_count', 'تعداد مطالب وبلاگ در صفحه اصلی', 'بین ۱ تا 12', 1, 12)}
            </div>
          </div>
        </SectionCard>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-panel/80 px-4 py-3">
          <p className="a-hint m-0">پس از ذخیره، تغییرات بلافاصله در وب‌سایت اعمال می‌شود.</p>
          <Button type="submit" variant="primary" loading={saving} icon={<Save className="size-4" />}>
            ذخیره تنظیمات
          </Button>
        </div>
      </form>
    </div>
  );
}
