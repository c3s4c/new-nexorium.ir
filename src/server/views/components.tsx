/** @jsxImportSource react */
import type { ReactNode } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { BreadcrumbItem, Breadcrumbs as AstryxBreadcrumbs } from '@astryxdesign/core/Breadcrumbs';
import { EmptyState as AstryxEmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { Pagination as AstryxPagination } from '@astryxdesign/core/Pagination';
import { Text } from '@astryxdesign/core/Text';
import { SvgIcon } from '../../shared/iconmcp';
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
    <AstryxBreadcrumbs label="مسیر صفحه" separator={<SvgIcon name="chevron-left" size={14} />} className="breadcrumbs">
      {items.map((item, idx) => {
        const last = idx === items.length - 1;
        return last ? (
          <BreadcrumbItem key={item.path} isCurrent>
            {item.name}
          </BreadcrumbItem>
        ) : (
          <BreadcrumbItem key={item.path} href={item.path}>
            {item.name}
          </BreadcrumbItem>
        );
      })}
    </AstryxBreadcrumbs>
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
    <div className="section-head">
      <div className="section-head-text">
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <Heading level={2} className="section-title">
          {title}
        </Heading>
        {description ? (
          <Text as="p" className="section-desc" color="secondary">
            {description}
          </Text>
        ) : null}
      </div>
      {action ? (
        <a className="btn btn-ghost section-action" href={action.href}>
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
      <div className="cover cover-img">
        <img
          src={`/media/${imageId}`}
          alt={alt || label || ''}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          data-fallback="/images/fallback.svg"
        />
        {label ? <span className="cover-badge">{label}</span> : null}
      </div>
    );
  }
  return (
    <div className={`cover cover-gen tone-${tone}`} aria-hidden="true">
      <span className="cover-grid" />
      <span className="cover-ring" />
      <span className="cover-icon">
        <Icon name={icon} />
      </span>
      {label ? (
        <span className="cover-label" dir="ltr">
          {label}
        </span>
      ) : null}
    </div>
  );
}

export function ProductCard({ product, eager = false }: { product: Product; eager?: boolean }) {
  const tone = toneFor(product.slug);
  return (
    <article className="card content-card product-card">
      <a className="card-cover-link" href={`/products/${product.slug}`} tabIndex={-1} aria-hidden="true">
        <Cover
          imageId={product.featured_image_id}
          alt={product.featured_image_alt}
          label={product.category_name ?? 'Nexorium Product'}
          icon="cpu"
          tone={tone}
          eager={eager}
        />
      </a>
      <div className="card-body">
        <div className="card-meta">
          {product.category_name ? <Badge variant="neutral" label={product.category_name} /> : null}
          {product.is_featured ? <Badge variant="info" label="محصول شاخص" /> : null}
        </div>
        <Heading level={3} className="card-title">
          <a href={`/products/${product.slug}`}>{product.title}</a>
        </Heading>
        <p className="card-text">{product.short_description}</p>
        <div className="card-foot">
          <a className="text-link" href={`/products/${product.slug}`}>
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
    <article className="card content-card project-card">
      <a className="card-cover-link" href={`/projects/${project.slug}`} tabIndex={-1} aria-hidden="true">
        <Cover
          imageId={project.image_id}
          alt={project.image_alt}
          label={project.category_name ?? 'Nexorium Project'}
          icon="rocket"
          tone={tone}
          eager={eager}
        />
      </a>
      <div className="card-body">
        <div className="card-meta">
          {project.category_name ? <Badge variant="neutral" label={project.category_name} /> : null}
          <Badge variant={inProgress ? 'warning' : 'success'} label={project.project_status} />
        </div>
        <Heading level={3} className="card-title">
          <a href={`/projects/${project.slug}`}>{project.title}</a>
        </Heading>
        <p className="card-text">{project.summary}</p>
        <div className="card-foot">
          <a className="text-link" href={`/projects/${project.slug}`}>
            مشاهده پروژه
            <Icon name="arrow-left" />
          </a>
          {project.project_url ? (
            <a className="text-link text-link-muted" href={project.project_url} target="_blank" rel="noopener noreferrer">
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
    <article className={`card content-card post-card ${featured ? 'post-card-featured' : ''}`}>
      <a className="card-cover-link" href={`/blog/${post.slug}`} tabIndex={-1} aria-hidden="true">
        <Cover
          imageId={post.featured_image_id}
          alt={post.featured_image_alt}
          label={post.category_name ?? 'وبلاگ نکسوریوم'}
          icon="file-text"
          tone={tone}
          eager={eager}
        />
      </a>
      <div className="card-body">
        <div className="card-meta">
          {post.category_name && post.category_slug ? (
            <a className="chip chip-link" href={`/blog/category/${post.category_slug}`}>
              {post.category_name}
            </a>
          ) : post.category_name ? (
            <Badge variant="neutral" label={post.category_name} />
          ) : null}
          <span className="meta-item">
            <Icon name="calendar" />
            <time dateTime={post.published_at ?? undefined}>{date}</time>
          </span>
        </div>
        <Heading level={3} className="card-title">
          <a href={`/blog/${post.slug}`}>{post.title}</a>
        </Heading>
        <p className="card-text">{post.excerpt}</p>
        <div className="card-foot">
          <a className="text-link" href={`/blog/${post.slug}`}>
            ادامه مطلب
            <Icon name="arrow-left" />
          </a>
          {post.author_name ? (
            <span className="meta-item meta-muted">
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
  return (
    <AstryxPagination
      page={page}
      totalPages={totalPages}
      getPageHref={(p) => buildUrl(p)}
      onChange={() => undefined}
      label="صفحه‌بندی"
      className="site-pagination"
    />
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
  children?: ReactNode;
}) {
  return (
    <AstryxEmptyState
      title={title}
      description={text}
      icon={<SvgIcon name={icon} size={28} />}
      actions={children}
    />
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
  children?: ReactNode;
}) {
  return (
    <section className="page-hero">
      <div className="container">
        <Breadcrumbs items={crumbs} />
        <div className="page-hero-inner">
          {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
          {titleEn ? (
            <span className="page-hero-en" dir="ltr" lang="en">
              {titleEn}
            </span>
          ) : null}
          <h1 className="page-hero-title">{title}</h1>
          {description ? <p className="page-hero-desc">{description}</p> : null}
          {children}
        </div>
      </div>
    </section>
  );
}

export function CtaSection({ settings, title, text }: { settings: SiteSettings; title?: string; text?: string }) {
  return (
    <section className="section cta-section">
      <div className="container">
        <div className="cta-panel">
          <div className="cta-content">
            <span className="eyebrow">همکاری با نکسوریوم</span>
            <h2 className="cta-title">{title ?? 'ایده‌ای برای توسعه دارید؟'}</h2>
            <p className="cta-text">
              {text ??
                'چه به دنبال توسعه یک محصول نرم‌افزاری باشید، چه طراحی یک سیستم الکترونیکی یا دریافت خدمات تخصصی خودرو، می‌توانید با نکسوریوم در ارتباط باشید.'}
            </p>
            <p className="cta-text">ما آماده بررسی نیازها، پیشنهاد راهکار و همکاری در پروژه‌های مختلف هستیم.</p>
            <div className="cta-actions">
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
          <div className="cta-visual" aria-hidden="true">
            <span className="cta-orbit cta-orbit-1" />
            <span className="cta-orbit cta-orbit-2" />
            <span className="cta-orbit cta-orbit-3" />
            <span className="cta-core" dir="ltr">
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
    <div className="article-meta">
      {date ? (
        <span className="meta-item">
          <Icon name="calendar" />
          <time dateTime={date}>{formatDateFa(date)}</time>
        </span>
      ) : null}
      {author ? (
        <span className="meta-item">
          <Icon name="user" />
          {author}
        </span>
      ) : null}
      {readingMinutes ? (
        <span className="meta-item">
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
