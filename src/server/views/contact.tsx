/** @jsxImportSource hono/jsx */
import { CONTACT_NOTICE, CONTACT_SUCCESS_MESSAGE } from '../../shared/constants';
import type { SiteSettings } from '../../shared/types';
import { Breadcrumbs } from './components';
import { getSocialLinks, Icon } from './layout';

export interface ContactFormValues {
  name?: string;
  phone?: string;
  email?: string;
  subject?: string;
  message?: string;
}

const CONTACT_CARDS = [
  {
    key: 'phone',
    title: 'تلفن',
    icon: 'phone',
    description: 'تماس مستقیم با نکسوریوم در ساعات کاری',
    valueKey: 'phone' as const,
    external: false,
    ltr: true,
  },
  {
    key: 'whatsapp',
    title: 'واتس‌اپ',
    icon: 'whatsapp',
    description: 'گفت‌وگو و ارسال پیام از طریق واتس‌اپ',
    valueKey: 'whatsapp' as const,
    external: true,
    ltr: true,
  },
  {
    key: 'instagram',
    title: 'اینستاگرام',
    icon: 'instagram',
    description: 'پیگیری تازه‌ترین محصولات و پروژه‌ها',
    valueKey: 'instagram' as const,
    external: true,
    ltr: true,
  },
  {
    key: 'telegram',
    title: 'تلگرام',
    icon: 'send',
    description: 'ارتباط مستقیم و دریافت اطلاع‌رسانی‌ها',
    valueKey: 'telegram' as const,
    external: true,
    ltr: true,
  },
  {
    key: 'bale',
    title: 'بله',
    icon: 'chat',
    description: 'ارتباط از طریق پیام‌رسان بله',
    valueKey: 'bale' as const,
    external: true,
    ltr: true,
  },
];

function displayValue(href: string, key: string): string {
  if (key === 'phone') return href.replace(/^tel:/, '');
  try {
    const url = new URL(href);
    return (url.hostname + url.pathname).replace(/\/$/, '');
  } catch {
    return href;
  }
}

export function ContactPage({
  settings,
  values = {},
  errors = {},
  formError,
  sent = false,
}: {
  settings: SiteSettings;
  values?: ContactFormValues;
  errors?: Record<string, string>;
  formError?: string;
  sent?: boolean;
}) {
  const links = new Map(getSocialLinks(settings).map((s) => [s.key, s]));
  return (
    <>
      <section class="page-hero page-hero-compact">
        <div class="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'ارتباط با ما', path: '/contact' },
            ]}
          />
          <div class="page-hero-inner">
            <span class="eyebrow">ارتباط با نکسوریوم</span>
            <h1 class="page-hero-title">ارتباط با ما</h1>
            <p class="page-hero-desc">
              برای گفت‌وگو درباره پروژه‌ها، همکاری‌های تخصصی یا دریافت اطلاعات بیشتر درباره محصولات و خدمات نکسوریوم، از راه‌های زیر با
              ما در ارتباط باشید.
            </p>
          </div>
        </div>
      </section>

      <section class="section contact-section">
        <div class="container contact-layout">
          <div class="contact-info">
            <span class="eyebrow">راه‌های ارتباطی</span>
            <h2 class="section-title">از هر مسیری که راحت‌ترید</h2>
            <p class="section-desc">کانال‌های رسمی ارتباط با نکسوریوم؛ روی هر کارت بزنید تا مستقیم باز شود.</p>
            <div class="contact-cards">
              {CONTACT_CARDS.map((card) => {
                const href = card.key === 'phone' ? (settings.phone ? `tel:${settings.phone}` : '') : settings[card.valueKey];
                if (!href) return null;
                return (
                  <a
                    class={`contact-card contact-card-${card.key}`}
                    href={href}
                    {...(card.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    <span class="contact-card-ico">
                      <Icon name={card.icon} />
                    </span>
                    <span class="contact-card-body">
                      <span class="contact-card-title">{card.title}</span>
                      <span class="contact-card-value" dir={card.ltr ? 'ltr' : undefined}>
                        {displayValue(href, card.key)}
                      </span>
                      <span class="contact-card-desc">{card.description}</span>
                    </span>
                    <Icon name={card.external ? 'arrow-up-left' : 'arrow-left'} cls="contact-card-arrow" />
                  </a>
                );
              })}
            </div>
            {links.size === 0 ? <p class="section-empty">راه‌های ارتباطی به‌زودی از طریق تنظیمات سایت اعلام خواهد شد.</p> : null}
          </div>

          <div class="contact-form-wrap" id="contact-form">
            <div class="form-card">
              <span class="eyebrow">فرم ارتباط</span>
              <h2 class="form-title">پیام خود را برای ما بنویسید</h2>
              <div class="notice notice-info">
                <Icon name="info" />
                <p>{CONTACT_NOTICE}</p>
              </div>

              {sent ? (
                <div class="alert alert-success" role="status">
                  <Icon name="check-circle" />
                  <p>{CONTACT_SUCCESS_MESSAGE}</p>
                </div>
              ) : null}
              {formError ? (
                <div class="alert alert-error" role="alert">
                  <Icon name="alert" />
                  <p>{formError}</p>
                </div>
              ) : null}

              <form
                class="contact-form"
                id="contact-form-el"
                method="post"
                action="/contact"
                novalidate
                data-contact-form
              >
                <div class="form-row">
                  <div class={`field ${errors.name ? 'has-error' : ''}`}>
                    <label for="contact-name">
                      نام و نام خانوادگی <span class="req">*</span>
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autocomplete="name"
                      required
                      maxlength={120}
                      value={values.name ?? ''}
                      aria-invalid={errors.name ? 'true' : undefined}
                      aria-describedby={errors.name ? 'err-name' : undefined}
                    />
                    {errors.name ? (
                      <p class="field-error" id="err-name">
                        {errors.name}
                      </p>
                    ) : null}
                  </div>
                  <div class={`field ${errors.phone ? 'has-error' : ''}`}>
                    <label for="contact-phone">
                      شماره تلفن <span class="req">*</span>
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      inputmode="tel"
                      autocomplete="tel"
                      required
                      maxlength={20}
                      dir="ltr"
                      placeholder="09123456789"
                      value={values.phone ?? ''}
                      aria-invalid={errors.phone ? 'true' : undefined}
                      aria-describedby={errors.phone ? 'err-phone' : undefined}
                    />
                    {errors.phone ? (
                      <p class="field-error" id="err-phone">
                        {errors.phone}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div class="form-row">
                  <div class={`field ${errors.subject ? 'has-error' : ''}`}>
                    <label for="contact-subject">
                      موضوع پیام <span class="req">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      required
                      maxlength={200}
                      value={values.subject ?? ''}
                      aria-invalid={errors.subject ? 'true' : undefined}
                      aria-describedby={errors.subject ? 'err-subject' : undefined}
                    />
                    {errors.subject ? (
                      <p class="field-error" id="err-subject">
                        {errors.subject}
                      </p>
                    ) : null}
                  </div>
                  <div class={`field ${errors.email ? 'has-error' : ''}`}>
                    <label for="contact-email">
                      نشانی ایمیل <span class="optional">(اختیاری)</span>
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autocomplete="email"
                      maxlength={200}
                      dir="ltr"
                      value={values.email ?? ''}
                      aria-invalid={errors.email ? 'true' : undefined}
                      aria-describedby={errors.email ? 'err-email' : undefined}
                    />
                    {errors.email ? (
                      <p class="field-error" id="err-email">
                        {errors.email}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div class={`field ${errors.message ? 'has-error' : ''}`}>
                  <label for="contact-message">
                    متن پیام <span class="req">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={6}
                    required
                    maxlength={4000}
                    value={values.message ?? ''}
                    aria-invalid={errors.message ? 'true' : undefined}
                    aria-describedby={errors.message ? 'err-message' : undefined}
                  />
                  {errors.message ? (
                    <p class="field-error" id="err-message">
                      {errors.message}
                    </p>
                  ) : null}
                </div>

                {/* Honeypot field — hidden from real users, filled by bots. */}
                <div class="hp-field" aria-hidden="true">
                  <label for="contact-website">وب‌سایت</label>
                  <input id="contact-website" name="website" type="text" tabindex={-1} autocomplete="off" />
                </div>

                <div class="form-status" id="contact-form-status" role="status" aria-live="polite" />

                <div class="form-actions">
                  <button class="btn btn-primary btn-lg" type="submit" data-submit-btn>
                    ارسال پیام
                    <Icon name="send" />
                  </button>
                  <p class="form-hint">
                    <Icon name="shield" />
                    اطلاعات شما فقط برای بررسی و پاسخ‌دهی به همین پیام استفاده می‌شود.
                  </p>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
