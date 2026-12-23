/** @jsxImportSource hono/jsx */
import type { SiteSettings } from '../../shared/types';
import type { Division } from '../content';
import { DIVISIONS } from '../content';
import { Breadcrumbs, CtaSection, PageHero } from './components';
import { Icon } from './layout';

const PROCESS_STEPS = [
  { title: 'گفت‌وگو و بررسی نیاز', text: 'نیاز، هدف و محدودیت‌های پروژه را بررسی می‌کنیم تا تصویری روشن از مسئله شکل بگیرد.' },
  { title: 'طراحی راهکار و پیشنهاد', text: 'راهکار فنی متناسب با نیاز پروژه طراحی و مراحل اجرا، زمان‌بندی و جزئیات همکاری مشخص می‌شود.' },
  { title: 'توسعه و پیاده‌سازی', text: 'اجرای پروژه به‌صورت گام‌به‌گام انجام می‌شود و در جریان پیشرفت آن قرار می‌گیرید.' },
  { title: 'آزمایش، تحویل و پشتیبانی', text: 'نتیجه نهایی آزمایش می‌شود و در صورت نیاز، پشتیبانی و بهبودهای بعدی ادامه پیدا می‌کند.' },
];

export function ServicesIndexPage({ settings }: { settings: SiteSettings }) {
  return (
    <>
      <PageHero
        eyebrow="خدمات و تخصص‌ها"
        title="راهکارهای فناورانه، از نرم‌افزار تا سخت‌افزار"
        description="نکسوریوم با چهار حوزه تخصصی، در کنار افراد و کسب‌وکارها می‌ایستد تا ایده‌ها را به محصولات و راهکارهای قابل استفاده تبدیل کند. حوزه مناسب خود را انتخاب کنید یا برای دریافت مشاوره با ما در ارتباط باشید."
        crumbs={[
          { name: 'صفحه اصلی', path: '/' },
          { name: 'خدمات و تخصص‌ها', path: '/services' },
        ]}
      >
        <div class="hero-actions page-hero-actions">
          <a class="btn btn-primary" href="/contact">
            شروع همکاری
            <Icon name="arrow-left" />
          </a>
          <a class="btn btn-ghost" href="#divisions-list">
            مشاهده حوزه‌ها
          </a>
        </div>
      </PageHero>

      <section class="section" id="divisions-list">
        <div class="container">
          <div class="service-list">
            {DIVISIONS.map((division, index) => (
              <article class={`service-row ${division.theme}`} id={division.slug}>
                <div class="service-row-info">
                  <div class="service-row-head">
                    <span class="division-ico">
                      <Icon name={division.icon} />
                    </span>
                    <div>
                      <span class="division-brand" dir="ltr">
                        {division.brand}
                      </span>
                      {division.slug === 'nexo-service' ? <span class="division-sub">زیرمجموعه تخصصی نکسوریوم</span> : null}
                    </div>
                  </div>
                  <h2 class="service-row-title">{division.title}</h2>
                  <p class="service-row-desc">{division.description}</p>
                  <p class="service-row-intro">{division.intro}</p>
                  <div class="service-row-actions">
                    <a class="btn btn-primary" href={division.path}>
                      مشاهده جزئیات خدمات
                      <Icon name="arrow-left" />
                    </a>
                  </div>
                </div>
                <div class="service-row-services">
                  <h3 class="mini-title">خدمات این حوزه</h3>
                  <ul class="check-list">
                    {division.services.map((service) => (
                      <li>
                        <Icon name="check" />
                        <span dir={/^[A-Za-z]/.test(service) ? 'ltr' : undefined}>{service}</span>
                      </li>
                    ))}
                  </ul>
                  <span class="service-row-index" aria-hidden="true" dir="ltr">
                    0{index + 1}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section class="section section-process">
        <div class="container">
          <div class="section-head">
            <div class="section-head-text">
              <span class="eyebrow">مسیر همکاری</span>
              <h2 class="section-title">از اولین گفت‌وگو تا تحویل راهکار</h2>
              <p class="section-desc">هر پروژه در نکسوریوم با شناخت نیاز آغاز می‌شود و با آزمایش، تحویل و پشتیبانی ادامه پیدا می‌کند.</p>
            </div>
          </div>
          <ol class="process-grid">
            {PROCESS_STEPS.map((step, idx) => (
              <li class="process-card">
                <span class="process-num">{['۱', '۲', '۳', '۴'][idx]}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <CtaSection settings={settings} />
    </>
  );
}

export function ServiceDetailPage({ division, settings }: { division: Division; settings: SiteSettings }) {
  const others = DIVISIONS.filter((d) => d.slug !== division.slug);
  return (
    <div class={`service-page ${division.theme}`}>
      <section class="service-hero">
        <div class="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'خدمات و تخصص‌ها', path: '/services' },
              { name: division.brand, path: division.path },
            ]}
          />
          <div class="service-hero-grid">
            <div class="service-hero-content">
              <span class="eyebrow">
                <span class="division-ico division-ico-sm">
                  <Icon name={division.icon} />
                </span>
                {division.slug === 'nexo-service' ? 'زیرمجموعه تخصصی نکسوریوم' : 'حوزه تخصصی نکسوریوم'}
              </span>
              <span class="service-hero-brand" dir="ltr">
                {division.brand}
              </span>
              <h1 class="page-hero-title">{division.title}</h1>
              <p class="page-hero-desc">{division.description}</p>
              <p class="service-hero-intro">{division.intro}</p>
              <div class="hero-actions">
                <a class="btn btn-primary btn-lg" href="/contact">
                  شروع همکاری
                  <Icon name="arrow-left" />
                </a>
                {settings.phone ? (
                  <a class="btn btn-ghost btn-lg" href={`tel:${settings.phone}`} dir="ltr">
                    <Icon name="phone" />
                    {settings.phone}
                  </a>
                ) : null}
              </div>
            </div>
            <div class="service-hero-visual" aria-hidden="true">
              <span class="service-visual-ico">
                <Icon name={division.icon} />
              </span>
              <span class="service-visual-ring service-visual-ring-1" />
              <span class="service-visual-ring service-visual-ring-2" />
              <span class="service-visual-brand" dir="ltr">
                {division.brand}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container service-detail-grid">
          <div>
            <span class="eyebrow">خدمات</span>
            <h2 class="section-title">خدمات این حوزه</h2>
            <p class="section-desc">خدماتی که در این بخش از نکسوریوم ارائه می‌شود:</p>
            <ul class="service-cards">
              {division.services.map((service, idx) => (
                <li class="service-item">
                  <span class="service-item-num">{String(idx + 1).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])}</span>
                  <span class="service-item-name" dir={/^[A-Za-z]/.test(service) ? 'ltr' : undefined}>
                    {service}
                  </span>
                  <Icon name="check" />
                </li>
              ))}
            </ul>
          </div>
          <aside class="side-panel">
            <span class="eyebrow">رویکرد اجرا</span>
            <h2 class="side-panel-title">رویکرد ما در این حوزه</h2>
            <ol class="approach-list">
              {division.approach.map((step) => (
                <li>
                  <span class="approach-dot" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <div class="side-panel-cta">
              <p>درباره نیاز پروژه خود گفت‌وگو کنیم.</p>
              <a class="btn btn-primary btn-block" href="/contact">
                ارتباط با نکسوریوم
                <Icon name="arrow-left" />
              </a>
            </div>
          </aside>
        </div>
      </section>

      <section class="section section-other-services">
        <div class="container">
          <div class="section-head">
            <div class="section-head-text">
              <span class="eyebrow">سایر حوزه‌ها</span>
              <h2 class="section-title">حوزه‌های تخصصی دیگر نکسوریوم</h2>
            </div>
          </div>
          <div class="cards-grid cards-grid-3">
            {others.map((d) => (
              <a class={`other-service-card ${d.theme}`} href={d.path}>
                <span class="division-ico">
                  <Icon name={d.icon} />
                </span>
                <span class="division-brand" dir="ltr">
                  {d.brand}
                </span>
                <h3>{d.title}</h3>
                <p>{d.description}</p>
                <span class="text-link">
                  مشاهده جزئیات
                  <Icon name="arrow-left" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <CtaSection settings={settings} />
    </div>
  );
}
