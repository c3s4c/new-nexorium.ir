/** @jsxImportSource react */
import type { PageItem, SiteSettings } from '../../shared/types';
import type { MarkdownResult } from '../markdown';
import { ABOUT_PARAGRAPHS, DIVISIONS, PRINCIPLES } from '../content';
import { CtaSection, PageHero, Cover } from './components';
import { Icon } from './layout';

export function AboutPage({ settings }: { settings: SiteSettings }) {
  return (
    <>
      <PageHero
        eyebrow="درباره نکسوریوم"
        title="فناوری، در مسیر ایده تا اجرا"
        description="نکسوریوم یک مجموعه فناوری با رویکردی چندرشته‌ای است که فعالیت خود را در حوزه‌های مختلف تکنولوژی و مهندسی دنبال می‌کند."
        crumbs={[
          { name: 'صفحه اصلی', path: '/' },
          { name: 'درباره ما', path: '/about' },
        ]}
      />

      <section className="section">
        <div className="container about-page-grid">
          <div className="about-page-main">
            <span className="eyebrow">معرفی نکسوریوم</span>
            <h2 className="section-title">یک برند فناوری با چند تخصص</h2>
            {ABOUT_PARAGRAPHS.map((p) => (
              <p className="about-para">{p}</p>
            ))}
            <blockquote className="brand-quote">
              نکسوریوم صرفاً یک فروشگاه الکترونیک، آژانس طراحی وب‌سایت یا تعمیرگاه خودرو نیست؛ یک برند فناوری با بخش‌های تخصصی
              مستقل است که در کنار یکدیگر راهکارهای کامل‌تری خلق می‌کنند.
            </blockquote>
          </div>
          <aside className="side-panel about-page-aside">
            <span className="eyebrow">نکسوریوم در یک نگاه</span>
            <dl className="facts-list">
              <div>
                <dt>حوزه فعالیت</dt>
                <dd>نرم‌افزار، الکترونیک، فناوری خودرو و خدمات نرم‌افزاری موبایل</dd>
              </div>
              <div>
                <dt>مخاطبان</dt>
                <dd>افراد، کسب‌وکارها و سازمان‌ها</dd>
              </div>
              <div>
                <dt>رویکرد</dt>
                <dd>توسعه اختصاصی با نگاه چندرشته‌ای و تفکر مهندسی</dd>
              </div>
              <div>
                <dt>شعار</dt>
                <dd dir="ltr" lang="en">
                  {settings.slogan_en}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      <section className="section section-divisions">
        <div className="container">
          <div className="section-head">
            <div className="section-head-text">
              <span className="eyebrow">بخش‌های تخصصی</span>
              <h2 className="section-title">چهار حوزه، یک اکوسیستم</h2>
              <p className="section-desc">هر بخش نکسوریوم تخصص خود را دارد و در کنار سایر بخش‌ها، زنجیره‌ای از خدمات فناورانه را تشکیل می‌دهد.</p>
            </div>
          </div>
          <div className="divisions-grid divisions-grid-compact">
            {DIVISIONS.map((division) => (
              <article className={`division-card ${division.theme}`}>
                <div className="division-head">
                  <span className="division-ico">
                    <Icon name={division.icon} />
                  </span>
                  <span className="division-brand" dir="ltr">
                    {division.brand}
                  </span>
                </div>
                <h3 className="division-title">{division.title}</h3>
                <p className="division-desc">{division.description}</p>
                <div className="division-foot">
                  <a className="text-link" href={division.path}>
                    مشاهده جزئیات
                    <Icon name="arrow-left" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-why">
        <div className="container">
          <div className="section-head">
            <div className="section-head-text">
              <span className="eyebrow">اصول کاری</span>
              <h2 className="section-title">چرا نکسوریوم؟</h2>
              <p className="section-desc">پنج اصلی که در طراحی، توسعه و همکاری‌های ما نقش راهنما را دارند.</p>
            </div>
          </div>
          <div className="why-grid">
            {PRINCIPLES.map((principle) => (
              <article className="why-card">
                <span className="why-ico">
                  <Icon name={principle.icon} />
                </span>
                <h3>{principle.title}</h3>
                <p>{principle.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaSection settings={settings} />
    </>
  );
}

export function CustomPage({
  page,
  markdown,
  settings,
}: {
  page: PageItem;
  markdown: MarkdownResult;
  settings: SiteSettings;
}) {
  return (
    <>
      <PageHero
        eyebrow="نکسوریوم"
        title={page.title}
        description={page.excerpt || undefined}
        crumbs={[
          { name: 'صفحه اصلی', path: '/' },
          { name: page.title, path: `/${page.slug}` },
        ]}
      />
      <section className="section custom-page-section">
        <div className="container custom-page-layout">
          <article className="custom-page-content">
            {page.featured_image_id ? (
              <div className="custom-page-cover">
                <Cover imageId={page.featured_image_id} alt={page.featured_image_alt || page.title} label={page.title} icon="file-text" eager />
              </div>
            ) : null}
            {markdown.html ? (
              <div className="prose" dangerouslySetInnerHTML={{ __html: markdown.html }} />
            ) : (
              <p className="detail-lead">{page.excerpt}</p>
            )}
          </article>
        </div>
      </section>
      <CtaSection settings={settings} />
    </>
  );
}

export function NotFoundPage({ settings }: { settings: SiteSettings }) {
  return (
    <section className="error-page">
      <div className="container error-page-inner">
        <span className="error-code" dir="ltr">
          404
        </span>
        <span className="eyebrow">صفحه پیدا نشد</span>
        <h1 className="error-title">صفحه‌ای که به دنبال آن هستید وجود ندارد</h1>
        <p className="error-text">
          ممکن است نشانی صفحه تغییر کرده باشد یا صفحه حذف شده باشد. از طریق پیوندهای زیر می‌توانید مسیر خود را ادامه دهید.
        </p>
        <div className="hero-actions error-actions">
          <a className="btn btn-primary btn-lg" href="/">
            <Icon name="home" />
            صفحه اصلی
          </a>
          <a className="btn btn-ghost btn-lg" href="/products">
            محصولات
          </a>
          <a className="btn btn-ghost btn-lg" href="/blog">
            وبلاگ
          </a>
          <a className="btn btn-ghost btn-lg" href="/contact">
            ارتباط با ما
          </a>
        </div>
      </div>
      {settings ? <span className="sr-only">{settings.site_name}</span> : null}
    </section>
  );
}

export function ErrorPage({ settings }: { settings: SiteSettings }) {
  return (
    <section className="error-page">
      <div className="container error-page-inner">
        <span className="error-code" dir="ltr">
          500
        </span>
        <span className="eyebrow">خطای غیرمنتظره</span>
        <h1 className="error-title">در پردازش درخواست مشکلی پیش آمد</h1>
        <p className="error-text">لطفاً چند لحظه دیگر دوباره تلاش کنید. اگر مشکل ادامه داشت، از طریق صفحه ارتباط با ما به ما اطلاع دهید.</p>
        <div className="hero-actions error-actions">
          <a className="btn btn-primary btn-lg" href="/">
            <Icon name="home" />
            بازگشت به صفحه اصلی
          </a>
          <a className="btn btn-ghost btn-lg" href="/contact">
            ارتباط با ما
          </a>
        </div>
        {settings ? <span className="sr-only">{settings.site_name}</span> : null}
      </div>
    </section>
  );
}
