/** @jsxImportSource react */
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
        <div className="hero-actions page-hero-actions">
          <a className="btn btn-primary" href="/contact">
            شروع همکاری
            <Icon name="arrow-left" />
          </a>
          <a className="btn btn-ghost" href="#divisions-list">
            مشاهده حوزه‌ها
          </a>
        </div>
      </PageHero>

      <section className="section" id="divisions-list">
        <div className="container">
          <div className="service-list">
            {DIVISIONS.map((division, index) => (
              <article className={`service-row ${division.theme}`} id={division.slug}>
                <div className="service-row-info">
                  <div className="service-row-head">
                    <span className="division-ico">
                      <Icon name={division.icon} />
                    </span>
                    <div>
                      <span className="division-brand" dir="ltr">
                        {division.brand}
                      </span>
                      {division.slug === 'nexo-service' ? <span className="division-sub">زیرمجموعه تخصصی نکسوریوم</span> : null}
                    </div>
                  </div>
                  <h2 className="service-row-title">{division.title}</h2>
                  <p className="service-row-desc">{division.description}</p>
                  <p className="service-row-intro">{division.intro}</p>
                  <div className="service-row-actions">
                    <a className="btn btn-primary" href={division.path}>
                      مشاهده جزئیات خدمات
                      <Icon name="arrow-left" />
                    </a>
                  </div>
                </div>
                <div className="service-row-services">
                  <h3 className="mini-title">خدمات این حوزه</h3>
                  <ul className="check-list">
                    {division.services.map((service) => (
                      <li>
                        <Icon name="check" />
                        <span dir={/^[A-Za-z]/.test(service) ? 'ltr' : undefined}>{service}</span>
                      </li>
                    ))}
                  </ul>
                  <span className="service-row-index" aria-hidden="true" dir="ltr">
                    0{index + 1}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-process">
        <div className="container">
          <div className="section-head">
            <div className="section-head-text">
              <span className="eyebrow">مسیر همکاری</span>
              <h2 className="section-title">از اولین گفت‌وگو تا تحویل راهکار</h2>
              <p className="section-desc">هر پروژه در نکسوریوم با شناخت نیاز آغاز می‌شود و با آزمایش، تحویل و پشتیبانی ادامه پیدا می‌کند.</p>
            </div>
          </div>
          <ol className="process-grid">
            {PROCESS_STEPS.map((step, idx) => (
              <li className="process-card">
                <span className="process-num">{['۱', '۲', '۳', '۴'][idx]}</span>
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
    <div className={`service-page ${division.theme}`}>
      <section className="service-hero">
        <div className="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'خدمات و تخصص‌ها', path: '/services' },
              { name: division.brand, path: division.path },
            ]}
          />
          <div className="service-hero-grid">
            <div className="service-hero-content">
              <span className="eyebrow">
                <span className="division-ico division-ico-sm">
                  <Icon name={division.icon} />
                </span>
                {division.slug === 'nexo-service' ? 'زیرمجموعه تخصصی نکسوریوم' : 'حوزه تخصصی نکسوریوم'}
              </span>
              <span className="service-hero-brand" dir="ltr">
                {division.brand}
              </span>
              <h1 className="page-hero-title">{division.title}</h1>
              <p className="page-hero-desc">{division.description}</p>
              <p className="service-hero-intro">{division.intro}</p>
              <div className="hero-actions">
                <a className="btn btn-primary btn-lg" href="/contact">
                  شروع همکاری
                  <Icon name="arrow-left" />
                </a>
                {settings.phone ? (
                  <a className="btn btn-ghost btn-lg" href={`tel:${settings.phone}`} dir="ltr">
                    <Icon name="phone" />
                    {settings.phone}
                  </a>
                ) : null}
              </div>
            </div>
            <div className="service-hero-visual" aria-hidden="true">
              <span className="service-visual-ico">
                <Icon name={division.icon} />
              </span>
              <span className="service-visual-ring service-visual-ring-1" />
              <span className="service-visual-ring service-visual-ring-2" />
              <span className="service-visual-brand" dir="ltr">
                {division.brand}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container service-detail-grid">
          <div>
            <span className="eyebrow">خدمات</span>
            <h2 className="section-title">خدمات این حوزه</h2>
            <p className="section-desc">خدماتی که در این بخش از نکسوریوم ارائه می‌شود:</p>
            <ul className="service-cards">
              {division.services.map((service, idx) => (
                <li className="service-item">
                  <span className="service-item-num">{String(idx + 1).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])}</span>
                  <span className="service-item-name" dir={/^[A-Za-z]/.test(service) ? 'ltr' : undefined}>
                    {service}
                  </span>
                  <Icon name="check" />
                </li>
              ))}
            </ul>
          </div>
          <aside className="side-panel">
            <span className="eyebrow">رویکرد اجرا</span>
            <h2 className="side-panel-title">رویکرد ما در این حوزه</h2>
            <ol className="approach-list">
              {division.approach.map((step) => (
                <li>
                  <span className="approach-dot" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <div className="side-panel-cta">
              <p>درباره نیاز پروژه خود گفت‌وگو کنیم.</p>
              <a className="btn btn-primary btn-block" href="/contact">
                ارتباط با نکسوریوم
                <Icon name="arrow-left" />
              </a>
            </div>
          </aside>
        </div>
      </section>

      <section className="section section-other-services">
        <div className="container">
          <div className="section-head">
            <div className="section-head-text">
              <span className="eyebrow">سایر حوزه‌ها</span>
              <h2 className="section-title">حوزه‌های تخصصی دیگر نکسوریوم</h2>
            </div>
          </div>
          <div className="cards-grid cards-grid-3">
            {others.map((d) => (
              <a className={`other-service-card ${d.theme}`} href={d.path}>
                <span className="division-ico">
                  <Icon name={d.icon} />
                </span>
                <span className="division-brand" dir="ltr">
                  {d.brand}
                </span>
                <h3>{d.title}</h3>
                <p>{d.description}</p>
                <span className="text-link">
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
