/** @jsxImportSource hono/jsx */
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

      <section class="section">
        <div class="container about-page-grid">
          <div class="about-page-main">
            <span class="eyebrow">معرفی نکسوریوم</span>
            <h2 class="section-title">یک برند فناوری با چند تخصص</h2>
            {ABOUT_PARAGRAPHS.map((p) => (
              <p class="about-para">{p}</p>
            ))}
            <blockquote class="brand-quote">
              نکسوریوم صرفاً یک فروشگاه الکترونیک، آژانس طراحی وب‌سایت یا تعمیرگاه خودرو نیست؛ یک برند فناوری با بخش‌های تخصصی
              مستقل است که در کنار یکدیگر راهکارهای کامل‌تری خلق می‌کنند.
            </blockquote>
          </div>
          <aside class="side-panel about-page-aside">
            <span class="eyebrow">نکسوریوم در یک نگاه</span>
            <dl class="facts-list">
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

      <section class="section section-divisions">
        <div class="container">
          <div class="section-head">
            <div class="section-head-text">
              <span class="eyebrow">بخش‌های تخصصی</span>
              <h2 class="section-title">چهار حوزه، یک اکوسیستم</h2>
              <p class="section-desc">هر بخش نکسوریوم تخصص خود را دارد و در کنار سایر بخش‌ها، زنجیره‌ای از خدمات فناورانه را تشکیل می‌دهد.</p>
            </div>
          </div>
          <div class="divisions-grid divisions-grid-compact">
            {DIVISIONS.map((division) => (
              <article class={`division-card ${division.theme}`}>
                <div class="division-head">
                  <span class="division-ico">
                    <Icon name={division.icon} />
                  </span>
                  <span class="division-brand" dir="ltr">
                    {division.brand}
                  </span>
                </div>
                <h3 class="division-title">{division.title}</h3>
                <p class="division-desc">{division.description}</p>
                <div class="division-foot">
                  <a class="text-link" href={division.path}>
                    مشاهده جزئیات
                    <Icon name="arrow-left" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section class="section section-why">
        <div class="container">
          <div class="section-head">
            <div class="section-head-text">
              <span class="eyebrow">اصول کاری</span>
              <h2 class="section-title">چرا نکسوریوم؟</h2>
              <p class="section-desc">پنج اصلی که در طراحی، توسعه و همکاری‌های ما نقش راهنما را دارند.</p>
            </div>
          </div>
          <div class="why-grid">
            {PRINCIPLES.map((principle) => (
              <article class="why-card">
                <span class="why-ico">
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
      <section class="section custom-page-section">
        <div class="container custom-page-layout">
          <article class="custom-page-content">
            {page.featured_image_id ? (
              <div class="custom-page-cover">
                <Cover imageId={page.featured_image_id} alt={page.featured_image_alt || page.title} label={page.title} icon="file-text" eager />
              </div>
            ) : null}
            {markdown.html ? (
              <div class="prose" dangerouslySetInnerHTML={{ __html: markdown.html }} />
            ) : (
              <p class="detail-lead">{page.excerpt}</p>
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
    <section class="error-page">
      <div class="container error-page-inner">
        <span class="error-code" dir="ltr">
          404
        </span>
        <span class="eyebrow">صفحه پیدا نشد</span>
        <h1 class="error-title">صفحه‌ای که به دنبال آن هستید وجود ندارد</h1>
        <p class="error-text">
          ممکن است نشانی صفحه تغییر کرده باشد یا صفحه حذف شده باشد. از طریق پیوندهای زیر می‌توانید مسیر خود را ادامه دهید.
        </p>
        <div class="hero-actions error-actions">
          <a class="btn btn-primary btn-lg" href="/">
            <Icon name="home" />
            صفحه اصلی
          </a>
          <a class="btn btn-ghost btn-lg" href="/products">
            محصولات
          </a>
          <a class="btn btn-ghost btn-lg" href="/blog">
            وبلاگ
          </a>
          <a class="btn btn-ghost btn-lg" href="/contact">
            ارتباط با ما
          </a>
        </div>
      </div>
      {settings ? <span class="sr-only">{settings.site_name}</span> : null}
    </section>
  );
}

export function ErrorPage({ settings }: { settings: SiteSettings }) {
  return (
    <section class="error-page">
      <div class="container error-page-inner">
        <span class="error-code" dir="ltr">
          500
        </span>
        <span class="eyebrow">خطای غیرمنتظره</span>
        <h1 class="error-title">در پردازش درخواست مشکلی پیش آمد</h1>
        <p class="error-text">لطفاً چند لحظه دیگر دوباره تلاش کنید. اگر مشکل ادامه داشت، از طریق صفحه ارتباط با ما به ما اطلاع دهید.</p>
        <div class="hero-actions error-actions">
          <a class="btn btn-primary btn-lg" href="/">
            <Icon name="home" />
            بازگشت به صفحه اصلی
          </a>
          <a class="btn btn-ghost btn-lg" href="/contact">
            ارتباط با ما
          </a>
        </div>
        {settings ? <span class="sr-only">{settings.site_name}</span> : null}
      </div>
    </section>
  );
}
