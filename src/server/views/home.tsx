/** @jsxImportSource hono/jsx */
import type { BlogPost, Product, Project, SiteSettings } from '../../shared/types';
import { ABOUT_PARAGRAPHS, DIVISIONS, HERO_PARAGRAPHS, PRINCIPLES } from '../content';
import { HERO_SVG } from '../icons';
import {
  CtaSection,
  PostCard,
  ProductCard,
  ProjectCard,
  SectionHead,
} from './components';
import { Icon } from './layout';

export interface HomeData {
  settings: SiteSettings;
  products: Product[];
  projects: Project[];
  posts: BlogPost[];
}

export function HomePage({ settings, products, projects, posts }: HomeData) {
  return (
    <>
      {/* A — Hero */}
      <section class="hero">
        <div class="container hero-grid">
          <div class="hero-content">
            <span class="eyebrow hero-eyebrow">
              <span class="pulse-dot" aria-hidden="true" />
              مجموعه فناوری نکسوریوم
            </span>
            <h1 class="hero-title">
              <span class="hero-title-en" dir="ltr" lang="en">
                Technology Beyond Limits.
              </span>
              <span class="hero-title-fa">توسعه فناوری، خلق راهکار، ساخت آینده.</span>
            </h1>
            <p class="hero-lead">{HERO_PARAGRAPHS[0]}</p>
            <p class="hero-text">{HERO_PARAGRAPHS[1]}</p>
            <div class="hero-actions">
              <a class="btn btn-primary btn-lg" href="/services">
                مشاهده حوزه‌های فعالیت
                <Icon name="arrow-left" />
              </a>
              <a class="btn btn-ghost btn-lg" href="/contact">
                شروع همکاری
              </a>
            </div>
            <dl class="hero-facts">
              <div>
                <dt>۴ حوزه تخصصی</dt>
                <dd>نرم‌افزار، الکترونیک، خودرو و موبایل</dd>
              </div>
              <div>
                <dt>نرم‌افزار + سخت‌افزار</dt>
                <dd>ترکیب تخصص‌ها در یک اکوسیستم</dd>
              </div>
              <div>
                <dt>راهکار اختصاصی</dt>
                <dd>متناسب با نیاز واقعی هر پروژه</dd>
              </div>
            </dl>
          </div>
          <div class="hero-visual" dangerouslySetInnerHTML={{ __html: HERO_SVG }} />
        </div>
      </section>

      {/* B — About Nexorium */}
      <section class="section section-about" id="about">
        <div class="container about-grid">
          <div class="about-head">
            <span class="eyebrow">درباره نکسوریوم</span>
            <h2 class="section-title">فناوری، در مسیر ایده تا اجرا</h2>
            <a class="text-link about-more" href="/about">
              آشنایی بیشتر با نکسوریوم
              <Icon name="arrow-left" />
            </a>
          </div>
          <div class="about-text">
            {ABOUT_PARAGRAPHS.map((p) => (
              <p>{p}</p>
            ))}
          </div>
        </div>
      </section>

      {/* C — Main Divisions */}
      <section class="section section-divisions" id="divisions">
        <div class="container">
          <SectionHead
            eyebrow="خدمات و تخصص‌ها"
            title="حوزه‌های تخصصی نکسوریوم"
            description="هر حوزه تخصصی نکسوریوم بر بخشی از زنجیره فناوری تمرکز دارد و در کنار یکدیگر، راهکارهای یکپارچه‌ای برای افراد و کسب‌وکارها شکل می‌دهند."
            action={{ href: '/services', label: 'مشاهده همه خدمات' }}
          />
          <div class="divisions-grid">
            {DIVISIONS.map((division) => (
              <article class={`division-card ${division.theme}`}>
                <div class="division-head">
                  <span class="division-ico">
                    <Icon name={division.icon} />
                  </span>
                  <div class="division-brand-wrap">
                    <span class="division-brand" dir="ltr">
                      {division.brand}
                    </span>
                    {division.slug === 'nexo-service' ? <span class="division-sub">زیرمجموعه تخصصی نکسوریوم</span> : null}
                  </div>
                </div>
                <h3 class="division-title">{division.title}</h3>
                <p class="division-desc">{division.description}</p>
                <ul class="division-services">
                  {division.services.map((service) => (
                    <li>
                      <Icon name="check" />
                      <span dir={/^[A-Za-z]/.test(service) ? 'ltr' : undefined}>{service}</span>
                    </li>
                  ))}
                </ul>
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

      {/* D — Products */}
      <section class="section section-products" id="products">
        <div class="container">
          <SectionHead
            eyebrow="محصولات"
            title="محصولات و تجهیزات نکسوریوم"
            description="محصولات و تجهیزات توسعه‌یافته در نکسوریوم با هدف ارائه راهکارهای کاربردی و مهندسی‌شده."
            action={{ href: '/products', label: 'مشاهده همه محصولات' }}
          />
          {products.length ? (
            <div class="cards-grid cards-grid-3">
              {products.map((product) => (
                <ProductCard product={product} />
              ))}
            </div>
          ) : (
            <p class="section-empty">به‌زودی محصولات جدیدی در این بخش معرفی خواهد شد.</p>
          )}
        </div>
      </section>

      {/* E — Projects */}
      <section class="section section-projects" id="projects">
        <div class="container">
          <SectionHead
            eyebrow="پروژه‌ها"
            title="پروژه‌ها و محصولات دیجیتال"
            description="از ایده تا پیاده‌سازی؛ آشنایی با پروژه‌ها و سرویس‌های توسعه‌یافته در اکوسیستم نکسوریوم."
            action={{ href: '/projects', label: 'مشاهده همه پروژه‌ها' }}
          />
          {projects.length ? (
            <div class="cards-grid cards-grid-3">
              {projects.map((project) => (
                <ProjectCard project={project} />
              ))}
            </div>
          ) : (
            <p class="section-empty">پروژه‌های نکسوریوم به‌زودی در این بخش معرفی می‌شوند.</p>
          )}
        </div>
      </section>

      {/* F — Blog */}
      <section class="section section-blog" id="blog">
        <div class="container">
          <SectionHead
            eyebrow="وبلاگ"
            title="وبلاگ نکسوریوم"
            description="مطالب، آموزش‌ها، تجربه‌ها و تازه‌ترین نوشته‌های حوزه فناوری، نرم‌افزار و مهندسی."
            action={{ href: '/blog', label: 'مشاهده همه مطالب' }}
          />
          {posts.length ? (
            <div class="cards-grid cards-grid-3">
              {posts.map((post) => (
                <PostCard post={post} />
              ))}
            </div>
          ) : (
            <p class="section-empty">به‌زودی مطالب تازه‌ای در وبلاگ نکسوریوم منتشر خواهد شد.</p>
          )}
        </div>
      </section>

      {/* G — Why Nexorium */}
      <section class="section section-why" id="why">
        <div class="container">
          <SectionHead
            eyebrow="رویکرد ما"
            title="چرا نکسوریوم؟"
            description="اصولی که مسیر طراحی، توسعه و ارائه راهکارها را در نکسوریوم شکل می‌دهند."
          />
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

      {/* H — Collaboration CTA */}
      <CtaSection settings={settings} />
    </>
  );
}
