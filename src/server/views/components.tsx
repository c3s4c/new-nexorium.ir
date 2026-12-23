/** @jsxImportSource hono/jsx */
import type { Child } from 'hono/jsx';
import type { BlogPost, Product, Project, SiteSettings } from '../../shared/types';
import type { Crumb } from '../seo';
import { formatDateFa, mediaPublicUrl } from '../seo';
import { Icon } from './layout';

export function toneFor(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return (hash % 6) + 1;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav class="breadcrumbs" aria-label="مسیر صفحه">
      <ol>
        {items.map((item, idx) => {
          const last = idx === items.length - 1;
          return (
            <li>
              {last ? (
                <span aria-current="page">{item.name}</span>
              ) : (
                <a href={item.path}>{item.name}</a>
              )}
              {!last ? <Icon name="chevron-left" cls="crumb-sep" /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function SectionHead({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div class="section-head">
      <div class="section-head-text">
        {eyebrow ? <span class="eyebrow">{eyebrow}</span> : null}
        <h2 class="section-title">{title}</h2>
        {description ? <p class="section-desc">{description}</p> : null}
      </div>
      {action ? (
        <a class="btn btn-ghost section-action" href={action.href}>
          {action.label}
          <Icon name="arrow-left" />
        </a>
      ) : null}
    </div>
  );
}

export function Cover({
  imageId,
  alt,
  label,
  icon = 'layers',
  tone = 1,
  eager = false,
}: {
  imageId?: string | null;
  alt?: string | null;
  label?: string;
  icon?: string;
  tone?: number;
  eager?: boolean;
}) {
  if (imageId) {
    return (
      <div class="cover cover-img">
        <img
          src={`/media/${imageId}`}
          alt={alt || label || ''}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          data-fallback="/images/fallback.svg"
        />
        {label ? <span class="cover-badge">{label}</span> : null}
      </div>
    );
  }
  return (
    <div class={`cover cover-gen tone-${tone}`} aria-hidden="true">
      <span class="cover-grid" />
      <span class="cover-ring" />
      <span class="cover-icon">
        <Icon name={icon} />
      </span>
      {label ? (
        <span class="cover-label" dir="ltr">
          {label}
        </span>
      ) : null}
    </div>
  );
}

export function ProductCard({ product, eager = false }: { product: Product; eager?: boolean }) {
  const tone = toneFor(product.slug);
  return (
    <article class="card content-card product-card">
      <a class="card-cover-link" href={`/products/${product.slug}`} tabindex={-1} aria-hidden="true">
        <Cover
          imageId={product.featured_image_id}
          alt={product.featured_image_alt}
          label={product.category_name ?? 'Nexorium Product'}
          icon="cpu"
          tone={tone}
          eager={eager}
        />
      </a>
      <div class="card-body">
        <div class="card-meta">
          {product.category_name ? <span class="chip">{product.category_name}</span> : null}
          {product.is_featured ? <span class="chip chip-accent">محصول شاخص</span> : null}
        </div>
        <h3 class="card-title">
          <a href={`/products/${product.slug}`}>{product.title}</a>
        </h3>
        <p class="card-text">{product.short_description}</p>
        <div class="card-foot">
          <a class="text-link" href={`/products/${product.slug}`}>
            مشاهده جزئیات
            <Icon name="arrow-left" />
          </a>
        </div>
      </div>
    </article>
  );
}

export function ProjectCard({ project, eager = false }: { project: Project; eager?: boolean }) {
  const tone = toneFor(project.slug);
  const inProgress = /توسعه|progress|soon|beta/i.test(project.project_status);
  return (
    <article class="card content-card project-card">
      <a class="card-cover-link" href={`/projects/${project.slug}`} tabindex={-1} aria-hidden="true">
        <Cover
          imageId={project.image_id}
          alt={project.image_alt}
          label={project.category_name ?? 'Nexorium Project'}
          icon="rocket"
          tone={tone}
          eager={eager}
        />
      </a>
      <div class="card-body">
        <div class="card-meta">
          {project.category_name ? <span class="chip">{project.category_name}</span> : null}
          <span class={`chip ${inProgress ? 'chip-warn' : 'chip-ok'}`}>{project.project_status}</span>
        </div>
        <h3 class="card-title">
          <a href={`/projects/${project.slug}`}>{project.title}</a>
        </h3>
        <p class="card-text">{project.summary}</p>
        <div class="card-foot">
          <a class="text-link" href={`/projects/${project.slug}`}>
            مشاهده پروژه
            <Icon name="arrow-left" />
          </a>
          {project.project_url ? (
            <a class="text-link text-link-muted" href={project.project_url} target="_blank" rel="noopener noreferrer">
              مشاهده آنلاین
              <Icon name="arrow-up-left" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function PostCard({ post, eager = false, featured = false }: { post: BlogPost; eager?: boolean; featured?: boolean }) {
  const tone = toneFor(post.slug);
  const date = formatDateFa(post.published_at);
  return (
    <article class={`card content-card post-card ${featured ? 'post-card-featured' : ''}`}>
      <a class="card-cover-link" href={`/blog/${post.slug}`} tabindex={-1} aria-hidden="true">
        <Cover
          imageId={post.featured_image_id}
          alt={post.featured_image_alt}
          label={post.category_name ?? 'وبلاگ نکسوریوم'}
          icon="file-text"
          tone={tone}
          eager={eager}
        />
      </a>
      <div class="card-body">
        <div class="card-meta">
          {post.category_name ? (
            <a class="chip chip-link" href={`/blog/category/${post.category_slug}`}>
              {post.category_name}
            </a>
          ) : null}
          <span class="meta-item">
            <Icon name="calendar" />
            <time datetime={post.published_at ?? undefined}>{date}</time>
          </span>
        </div>
        <h3 class="card-title">
          <a href={`/blog/${post.slug}`}>{post.title}</a>
        </h3>
        <p class="card-text">{post.excerpt}</p>
        <div class="card-foot">
          <a class="text-link" href={`/blog/${post.slug}`}>
            ادامه مطلب
            <Icon name="arrow-left" />
          </a>
          {post.author_name ? (
            <span class="meta-item meta-muted">
              <Icon name="user" />
              <span>{post.author_name}</span>
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function Pagination({
  page,
  totalPages,
  buildUrl,
}: {
  page: number;
  totalPages: number;
  buildUrl: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const pages: Array<number | 'ellipsis'> = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    const window = new Set<number>([1, totalPages, page - 1, page, page + 1]);
    const sorted = [...window].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
    let prev = 0;
    for (const p of sorted) {
      if (p - prev > 1) pages.push('ellipsis');
      pages.push(p);
      prev = p;
    }
  }
  return (
    <nav class="pagination" aria-label="صفحه‌بندی">
      {page > 1 ? (
        <a class="page-btn page-nav" href={buildUrl(page - 1)} rel="prev">
          <Icon name="chevron-right" />
          قبلی
        </a>
      ) : (
        <span class="page-btn page-nav is-disabled" aria-disabled="true">
          <Icon name="chevron-right" />
          قبلی
        </span>
      )}
      <ul class="page-list">
        {pages.map((p) =>
          p === 'ellipsis' ? (
            <li class="page-ellipsis" aria-hidden="true">
              …
            </li>
          ) : (
            <li>
              <a class={`page-btn ${p === page ? 'is-current' : ''}`} href={buildUrl(p)} aria-current={p === page ? 'page' : undefined} aria-label={`صفحه ${p}`}>
                {p.toLocaleString('fa-IR')}
              </a>
            </li>
          )
        )}
      </ul>
      {page < totalPages ? (
        <a class="page-btn page-nav" href={buildUrl(page + 1)} rel="next">
          بعدی
          <Icon name="chevron-left" />
        </a>
      ) : (
        <span class="page-btn page-nav is-disabled" aria-disabled="true">
          بعدی
          <Icon name="chevron-left" />
        </span>
      )}
    </nav>
  );
}

export function EmptyState({
  icon = 'inbox',
  title,
  text,
  children,
}: {
  icon?: string;
  title: string;
  text?: string;
  children?: Child;
}) {
  return (
    <div class="empty-state">
      <span class="empty-ico">
        <Icon name={icon} />
      </span>
      <h3>{title}</h3>
      {text ? <p>{text}</p> : null}
      {children}
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  titleEn,
  description,
  crumbs,
  children,
}: {
  eyebrow?: string;
  title: string;
  titleEn?: string;
  description?: string;
  crumbs: Crumb[];
  children?: Child;
}) {
  return (
    <section class="page-hero">
      <div class="container">
        <Breadcrumbs items={crumbs} />
        <div class="page-hero-inner">
          {eyebrow ? <span class="eyebrow">{eyebrow}</span> : null}
          {titleEn ? (
            <span class="page-hero-en" dir="ltr" lang="en">
              {titleEn}
            </span>
          ) : null}
          <h1 class="page-hero-title">{title}</h1>
          {description ? <p class="page-hero-desc">{description}</p> : null}
          {children}
        </div>
      </div>
    </section>
  );
}

export function CtaSection({ settings, title, text }: { settings: SiteSettings; title?: string; text?: string }) {
  return (
    <section class="section cta-section">
      <div class="container">
        <div class="cta-panel">
          <div class="cta-content">
            <span class="eyebrow">همکاری با نکسوریوم</span>
            <h2 class="cta-title">{title ?? 'ایده‌ای برای توسعه دارید؟'}</h2>
            <p class="cta-text">
              {text ??
                'چه به دنبال توسعه یک محصول نرم‌افزاری باشید، چه طراحی یک سیستم الکترونیکی یا دریافت خدمات تخصصی خودرو، می‌توانید با نکسوریوم در ارتباط باشید.'}
            </p>
            <p class="cta-text">
              ما آماده بررسی نیازها، پیشنهاد راهکار و همکاری در پروژه‌های مختلف هستیم.
            </p>
            <div class="cta-actions">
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
          <div class="cta-visual" aria-hidden="true">
            <span class="cta-orbit cta-orbit-1" />
            <span class="cta-orbit cta-orbit-2" />
            <span class="cta-orbit cta-orbit-3" />
            <span class="cta-core" dir="ltr">
              N
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function MetaRow({
  date,
  author,
  readingMinutes,
}: {
  date?: string | null;
  author?: string | null;
  readingMinutes?: number;
}) {
  return (
    <div class="article-meta">
      {date ? (
        <span class="meta-item">
          <Icon name="calendar" />
          <time datetime={date}>{formatDateFa(date)}</time>
        </span>
      ) : null}
      {author ? (
        <span class="meta-item">
          <Icon name="user" />
          {author}
        </span>
      ) : null}
      {readingMinutes ? (
        <span class="meta-item">
          <Icon name="clock" />
          حدود {readingMinutes.toLocaleString('fa-IR')} دقیقه مطالعه
        </span>
      ) : null}
    </div>
  );
}

export function ogFor(imageId: string | null | undefined, settings: SiteSettings): string {
  return imageId ? mediaPublicUrl(imageId) : mediaPublicUrl(settings.default_og_media_id || null);
}
