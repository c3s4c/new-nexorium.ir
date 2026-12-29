/** @jsxImportSource react */
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { CONTACT_NOTICE, CONTACT_SUCCESS_MESSAGE } from '../../shared/constants';
import { SvgIcon } from '../../shared/iconmcp';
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

const noopChange = () => undefined;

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
      <section className="page-hero page-hero-compact">
        <div className="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'ارتباط با ما', path: '/contact' },
            ]}
          />
          <div className="page-hero-inner">
            <span className="eyebrow">ارتباط با نکسوریوم</span>
            <h1 className="page-hero-title">ارتباط با ما</h1>
            <p className="page-hero-desc">
              برای گفت‌وگو درباره پروژه‌ها، همکاری‌های تخصصی یا دریافت اطلاعات بیشتر درباره محصولات و خدمات نکسوریوم، از راه‌های زیر با
              ما در ارتباط باشید.
            </p>
          </div>
        </div>
      </section>

      <section className="section contact-section">
        <div className="container contact-layout">
          <div className="contact-info">
            <span className="eyebrow">راه‌های ارتباطی</span>
            <h2 className="section-title">از هر مسیری که راحت‌ترید</h2>
            <p className="section-desc">کانال‌های رسمی ارتباط با نکسوریوم؛ روی هر کارت بزنید تا مستقیم باز شود.</p>
            <div className="contact-cards">
              {CONTACT_CARDS.map((card) => {
                const href = card.key === 'phone' ? (settings.phone ? `tel:${settings.phone}` : '') : settings[card.valueKey];
                if (!href) return null;
                return (
                  <a
                    key={card.key}
                    className={`contact-card contact-card-${card.key}`}
                    href={href}
                    {...(card.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    <span className="contact-card-ico">
                      <Icon name={card.icon} />
                    </span>
                    <span className="contact-card-body">
                      <span className="contact-card-title">{card.title}</span>
                      <span className="contact-card-value" dir={card.ltr ? 'ltr' : undefined}>
                        {displayValue(href, card.key)}
                      </span>
                      <span className="contact-card-desc">{card.description}</span>
                    </span>
                    <Icon name={card.external ? 'arrow-up-left' : 'arrow-left'} cls="contact-card-arrow" />
                  </a>
                );
              })}
            </div>
            {links.size === 0 ? <p className="section-empty">راه‌های ارتباطی به‌زودی از طریق تنظیمات سایت اعلام خواهد شد.</p> : null}
          </div>

          <div className="contact-form-wrap" id="contact-form">
            <div className="form-card">
              <span className="eyebrow">فرم ارتباط</span>
              <h2 className="form-title">پیام خود را برای ما بنویسید</h2>
              <div className="site-banner">
                <Banner status="info" title={CONTACT_NOTICE} />
              </div>

              {sent ? (
                <div className="site-banner alert-success" role="status">
                  <Banner status="success" title={CONTACT_SUCCESS_MESSAGE} />
                </div>
              ) : null}
              {formError ? (
                <div className="site-banner alert-error" role="alert">
                  <Banner status="error" title={formError} />
                </div>
              ) : null}

              <form className="contact-form" id="contact-form-el" method="post" action="/contact" noValidate data-contact-form>
                <div className="form-row">
                  <TextInput
                    id="contact-name"
                    label="نام و نام خانوادگی"
                    isRequired
                    value={values.name ?? ''}
                    onChange={noopChange}
                    htmlName="name"
                    autoComplete="name"
                    status={errors.name ? { type: 'error', message: errors.name } : undefined}
                  />
                  <TextInput
                    id="contact-phone"
                    label="شماره تلفن"
                    isRequired
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="09123456789"
                    value={values.phone ?? ''}
                    onChange={noopChange}
                    htmlName="phone"
                    status={errors.phone ? { type: 'error', message: errors.phone } : undefined}
                  />
                </div>

                <div className="form-row">
                  <TextInput
                    id="contact-subject"
                    label="موضوع پیام"
                    isRequired
                    value={values.subject ?? ''}
                    onChange={noopChange}
                    htmlName="subject"
                    status={errors.subject ? { type: 'error', message: errors.subject } : undefined}
                  />
                  <TextInput
                    id="contact-email"
                    label="نشانی ایمیل"
                    type="email"
                    autoComplete="email"
                    isOptional
                    value={values.email ?? ''}
                    onChange={noopChange}
                    htmlName="email"
                    status={errors.email ? { type: 'error', message: errors.email } : undefined}
                  />
                </div>

                <TextArea
                  id="contact-message"
                  label="متن پیام"
                  isRequired
                  rows={6}
                  maxLength={4000}
                  value={values.message ?? ''}
                  onChange={noopChange}
                  htmlName="message"
                  status={errors.message ? { type: 'error', message: errors.message } : undefined}
                />

                {/* Honeypot field — hidden from real users, filled by bots. */}
                <div className="hp-field" aria-hidden="true">
                  <label htmlFor="contact-website">وب‌سایت</label>
                  <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>

                <div className="form-status" id="contact-form-status" role="status" aria-live="polite" />

                <div className="form-actions">
                  <Button type="submit" label="ارسال پیام" variant="primary" size="lg" icon={<SvgIcon name="send" size={18} />} />
                  <p className="form-hint">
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
