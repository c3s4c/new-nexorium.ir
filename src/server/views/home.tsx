/** @jsxImportSource react */
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import type { BlogPost, Product, Project, SiteSettings } from '../../shared/types';
import { ABOUT_PARAGRAPHS, DIVISIONS, HERO_PARAGRAPHS, PRINCIPLES } from '../content';
import { HERO_SVG } from '../icons';
import { CtaSection, PostCard, ProductCard, ProjectCard, SectionHead } from './components';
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
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-content">
            <span className="eyebrow hero-eyebrow">
              <span className="pulse-dot" aria-hidden="true" />
              مجموعه فناوری نکسوریوم
            </span>
            <Heading level={1} className="hero-title">
              <span className="hero-title-en" dir="ltr" lang="en">
                Technology Beyond Limits.
              </span>
              <span className="hero-title-fa">توسعه فناوری، خلق راهکار، ساخت آینده.</span>
            </Heading>
            <Text as="p" type="large" className="hero-lead">
              {HERO_PARAGRAPHS[0]}
            </Text>
            <Text as="p" className="hero-text" color="secondary">
              {HERO_PARAGRAPHS[1]}
            </Text>
            <div className="hero-actions">
              <a className="btn btn-primary btn-lg" href="/services">
                مشاهده حوزه‌های فعالیت
                <Icon name="arrow-left" />
              </a>
              <a className="btn btn-ghost btn-lg" href="/contact">
                شروع همکاری
              </a>
            </div>
            <dl className="hero-facts">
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
          <div className="hero-visual" dangerouslySetInnerHTML={{ __html: HERO_SVG }} />
        </div>
      </section>

      {/* B — About Nexorium */}
      <section className="section section-about" id="about">
        <div className="container about-grid">
          <div className="about-head">
            <span className="eyebrow">درباره نکسوریوم</span>
            <Heading level={2} className="section-title">
              فناوری، در مسیر ایده تا اجرا
            </Heading>
            <a className="text-link about-more" href="/about">
              آشنایی بیشتر با نکسوریوم
              <Icon name="arrow-left" />
            </a>
          </div>
          <div className="about-text">
            {ABOUT_PARAGRAPHS.map((p) => (
              <Text as="p" key={p}>
                {p}
              </Text>
            ))}
          </div>
        </div>
      </section>

      {/* C — Main Divisions */}
      <section className="section section-divisions" id="divisions">
        <div className="container">
          <SectionHead
            eyebrow="خدمات و تخصص‌ها"
            title="حوزه‌های تخصصی نکسوریوم"
            description="هر حوزه تخصصی نکسوریوم بر بخشی از زنجیره فناوری تمرکز دارد و در کنار یکدیگر، راهکارهای یکپارچه‌ای برای افراد و کسب‌وکارها شکل می‌دهند."
            action={{ href: '/services', label: 'مشاهده همه خدمات' }}
          />
          <div className="divisions-grid">
            {DIVISIONS.map((division) => (
              <article key={division.slug} className={`division-card ${division.theme}`}>
                <div className="division-head">
                  <span className="division-ico">
                    <Icon name={division.icon} />
                  </span>
                  <div className="division-brand-wrap">
                    <span className="division-brand" dir="ltr">
                      {division.brand}
                    </span>
                    {division.slug === 'nexo-service' ? <span className="division-sub">زیرمجموعه تخصصی نکسوریوم</span> : null}
                  </div>
                </div>
                <Heading level={3} className="division-title">
                  {division.title}
                </Heading>
                <p className="division-desc">{division.description}</p>
                <ul className="division-services">
                  {division.services.map((service) => (
                    <li key={service}>
                      <Icon name="check" />
                      <span dir={/^[A-Za-z]/.test(service) ? 'ltr' : undefined}>{service}</span>
                    </li>
                  ))}
                </ul>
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

      {/* D — Products */}
      <section className="section section-products" id="products">
        <div className="container">
          <SectionHead
            eyebrow="محصولات"
            title="محصولات و تجهیزات نکسوریوم"
            description="محصولات و تجهیزات توسعه‌یافته در نکسوریوم با هدف ارائه راهکارهای کاربردی و مهندسی‌شده."
            action={{ href: '/products', label: 'مشاهده همه محصولات' }}
          />
          {products.length ? (
            <div className="cards-grid cards-grid-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <p className="section-empty">به‌زودی محصولات جدیدی در این بخش معرفی خواهد شد.</p>
          )}
        </div>
      </section>

      {/* E — Projects */}
      <section className="section section-projects" id="projects">
        <div className="container">
          <SectionHead
            eyebrow="پروژه‌ها"
            title="پروژه‌ها و محصولات دیجیتال"
            description="از ایده تا پیاده‌سازی؛ آشنایی با پروژه‌ها و سرویس‌های توسعه‌یافته در اکوسیستم نکسوریوم."
            action={{ href: '/projects', label: 'مشاهده همه پروژه‌ها' }}
          />
          {projects.length ? (
            <div className="cards-grid cards-grid-3">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <p className="section-empty">پروژه‌های نکسوریوم به‌زودی در این بخش معرفی می‌شوند.</p>
          )}
        </div>
      </section>

      {/* F — Blog */}
      <section className="section section-blog" id="blog">
        <div className="container">
          <SectionHead
            eyebrow="وبلاگ"
            title="وبلاگ نکسوریوم"
            description="مطالب، آموزش‌ها، تجربه‌ها و تازه‌ترین نوشته‌های حوزه فناوری، نرم‌افزار و مهندسی."
            action={{ href: '/blog', label: 'مشاهده همه مطالب' }}
          />
          {posts.length ? (
            <div className="cards-grid cards-grid-3">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <p className="section-empty">به‌زودی مطالب تازه‌ای در وبلاگ نکسوریوم منتشر خواهد شد.</p>
          )}
        </div>
      </section>

      {/* G — Why Nexorium */}
      <section className="section section-why" id="why">
        <div className="container">
          <SectionHead
            eyebrow="رویکرد ما"
            title="چرا نکسوریوم؟"
            description="اصولی که مسیر طراحی، توسعه و ارائه راهکارها را در نکسوریوم شکل می‌دهند."
          />
          <div className="why-grid">
            {PRINCIPLES.map((principle) => (
              <article key={principle.title} className="why-card">
                <span className="why-ico">
                  <Icon name={principle.icon} />
                </span>
                <Heading level={3}>{principle.title}</Heading>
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
