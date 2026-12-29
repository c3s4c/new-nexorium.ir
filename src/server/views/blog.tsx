/** @jsxImportSource react */
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { SvgIcon } from '../../shared/iconmcp';
import type { BlogPost, Category, Paginated, SiteSettings, Tag } from '../../shared/types';
import type { MarkdownResult } from '../markdown';
import type { Crumb } from '../seo';
import { formatDateFa } from '../seo';
import {
  Breadcrumbs,
  Cover,
  CtaSection,
  EmptyState,
  MetaRow,
  Pagination,
  PostCard,
  SectionHead,
  toneFor,
} from './components';
import { Icon } from './layout';

function fa(n: number): string {
  return n.toLocaleString('fa-IR');
}

function blogHref(params: { base?: string; q?: string; page?: number }): string {
  const base = params.base ?? '/blog';
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.page && params.page > 1) sp.set('page', String(params.page));
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}

function BlogSidebar({
  categories,
  categoryCounts,
  tags,
  activeCategorySlug,
  activeTagSlug,
  basePath,
  q,
}: {
  categories: Category[];
  categoryCounts: Map<number, number>;
  tags: Tag[];
  activeCategorySlug?: string;
  activeTagSlug?: string;
  basePath: string;
  q?: string;
}) {
  return (
    <aside className="blog-sidebar">
      <div className="side-panel">
        <h2 className="side-panel-title">
          <Icon name="search" />
          جستجو در وبلاگ
        </h2>
        <form className="search-form search-form-stack" method="get" action="/blog" role="search">
          <TextInput
            id="blog-search"
            type="search"
            label="جستجو در مطالب"
            isLabelHidden
            value={q ?? ''}
            onChange={() => undefined}
            placeholder="عبارت مورد نظر..."
            htmlName="q"
            startIcon={<SvgIcon name="search" size={18} />}
            width="100%"
          />
          <Button type="submit" label="جستجو" variant="primary" width="100%" />
        </form>
      </div>

      {categories.length ? (
        <div className="side-panel">
          <h2 className="side-panel-title">
            <Icon name="folder" />
            دسته‌بندی‌ها
          </h2>
          <ul className="side-list">
            <li>
              <a className={basePath === '/blog' && !q ? 'is-active' : ''} href="/blog">
                <span>همه مطالب</span>
              </a>
            </li>
            {categories.map((cat) => (
              <li>
                <a className={activeCategorySlug === cat.slug ? 'is-active' : ''} href={`/blog/category/${cat.slug}`}>
                  <span>{cat.name}</span>
                  <span className="side-count">{fa(categoryCounts.get(cat.id) ?? 0)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tags.length ? (
        <div className="side-panel">
          <h2 className="side-panel-title">
            <Icon name="tag" />
            برچسب‌ها
          </h2>
          <div className="tag-cloud">
            {tags.map((tag) => (
              <a className={`chip chip-filter ${activeTagSlug === tag.slug ? 'is-active' : ''}`} href={`/blog/tag/${tag.slug}`}>
                {tag.name}
              </a>
            ))}
          </div>
        </div>
      ) : null}

      <div className="side-panel side-panel-cta">
        <p>ایده‌ای برای همکاری یا گفت‌وگو درباره فناوری دارید؟</p>
        <a className="btn btn-primary btn-block" href="/contact">
          ارتباط با نکسوریوم
          <Icon name="arrow-left" />
        </a>
      </div>
    </aside>
  );
}

export interface BlogIndexProps {
  data: Paginated<BlogPost>;
  settings: SiteSettings;
  q?: string;
  activeCategory?: { name: string; slug: string };
  activeTag?: { name: string; slug: string };
  categories: Category[];
  categoryCounts: Map<number, number>;
  tags: Tag[];
  heading: string;
  description: string;
  eyebrow?: string;
  crumbs: Crumb[];
  basePath: string;
  isSearch?: boolean;
}

export function BlogIndexPage({
  data,
  settings,
  q,
  activeCategory,
  activeTag,
  categories,
  categoryCounts,
  tags,
  heading,
  description,
  eyebrow,
  crumbs,
  basePath,
  isSearch = false,
}: BlogIndexProps) {
  const showFeatured = !q && !activeCategory && !activeTag && data.page === 1 && data.items.length > 0 && data.items[0].is_featured === 1;
  return (
    <>
      <section className="page-hero page-hero-compact">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          <div className="page-hero-inner">
            <span className="eyebrow">{eyebrow ?? 'وبلاگ نکسوریوم'}</span>
            <h1 className="page-hero-title">{heading}</h1>
            <p className="page-hero-desc">{description}</p>
          </div>
        </div>
      </section>

      <section className="section section-list blog-section">
        <div className="container blog-layout">
          <div className="blog-main">
            <div className="list-summary">
              <p>
                {fa(data.total)} مطلب
                {activeCategory ? ` در دسته «${activeCategory.name}»` : ''}
                {activeTag ? ` با برچسب «${activeTag.name}»` : ''}
                {q ? ` برای جستجوی «${q}»` : ''}
              </p>
              {q || activeCategory || activeTag ? (
                <a className="text-link" href="/blog">
                  مشاهده همه مطالب
                  <Icon name="x" />
                </a>
              ) : null}
            </div>

            {data.items.length ? (
              <div className="cards-grid cards-grid-2 blog-grid">
                {data.items.map((post, idx) => (
                  <PostCard post={post} eager={idx < 2} featured={showFeatured && idx === 0} />
                ))}
              </div>
            ) : (
              <EmptyState icon="file-text" title="مطلبی یافت نشد" text="با این عبارت یا فیلتر مطلبی پیدا نشد. عبارت دیگری را امتحان کنید یا همه مطالب را مشاهده کنید.">
                <a className="btn btn-ghost" href="/blog">
                  مشاهده همه مطالب
                </a>
              </EmptyState>
            )}

            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              buildUrl={(p) => (isSearch ? blogHref({ base: basePath, q, page: p }) : blogHref({ base: basePath, page: p }))}
            />
          </div>

          <BlogSidebar
            categories={categories}
            categoryCounts={categoryCounts}
            tags={tags}
            activeCategorySlug={activeCategory?.slug}
            activeTagSlug={activeTag?.slug}
            basePath={basePath}
            q={q}
          />
        </div>
      </section>

      <CtaSection settings={settings} />
    </>
  );
}

export function BlogPostPage({
  post,
  markdown,
  related,
  settings,
}: {
  post: BlogPost;
  markdown: MarkdownResult;
  related: BlogPost[];
  settings: SiteSettings;
}) {
  const tone = toneFor(post.slug);
  const crumbs: Crumb[] = [
    { name: 'صفحه اصلی', path: '/' },
    { name: 'وبلاگ', path: '/blog' },
  ];
  if (post.category_name && post.category_slug) {
    crumbs.push({ name: post.category_name, path: `/blog/category/${post.category_slug}` });
  }
  crumbs.push({ name: post.title, path: `/blog/${post.slug}` });

  return (
    <article className="blog-article">
      <header className="article-head">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          <div className="article-head-inner">
            <div className="card-meta">
              {post.category_name && post.category_slug ? (
                <a className="chip chip-link" href={`/blog/category/${post.category_slug}`}>
                  {post.category_name}
                </a>
              ) : null}
              {post.is_featured ? <span className="chip chip-accent">مطلب شاخص</span> : null}
            </div>
            <h1 className="article-title">{post.title}</h1>
            {post.excerpt ? <p className="article-excerpt">{post.excerpt}</p> : null}
            <MetaRow date={post.published_at} author={post.author_name} readingMinutes={markdown.readingMinutes} />
          </div>
        </div>
      </header>

      <div className="container">
        <div className="article-cover">
          <Cover
            imageId={post.featured_image_id}
            alt={post.featured_image_alt || post.title}
            label={post.category_name ?? 'وبلاگ نکسوریوم'}
            icon="file-text"
            tone={tone}
            eager
          />
        </div>
      </div>

      <div className="section article-body">
        <div className="container article-layout">
          <div className="article-content">
            <div className="prose" dangerouslySetInnerHTML={{ __html: markdown.html }} />

            {post.tags && post.tags.length ? (
              <div className="article-tags">
                <span className="article-tags-label">
                  <Icon name="tag" />
                  برچسب‌ها:
                </span>
                <div className="tag-cloud">
                  {post.tags.map((tag) => (
                    <a className="chip chip-filter" href={`/blog/tag/${tag.slug}`}>
                      {tag.name}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="article-share">
              <span>این مطلب را به اشتراک بگذارید:</span>
              <a
                className="share-btn"
                href={`https://t.me/share/url?url=${encodeURIComponent(`https://nexorium.ir/blog/${post.slug}`)}&text=${encodeURIComponent(post.title)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="send" />
                تلگرام
              </a>
              <a
                className="share-btn"
                href={`https://wa.me/?text=${encodeURIComponent(`${post.title}\nhttps://nexorium.ir/blog/${post.slug}`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="whatsapp" />
                واتس‌اپ
              </a>
            </div>
          </div>

          <aside className="article-aside">
            <div className="side-panel">
              <h2 className="side-panel-title">
                <Icon name="user" />
                درباره نویسنده
              </h2>
              <p className="author-name">{post.author_name || settings.default_author}</p>
              <p className="author-bio">مطالب وبلاگ نکسوریوم درباره فناوری، نرم‌افزار، الکترونیک و توسعه محصولات دیجیتال است.</p>
              <dl className="facts-list facts-compact">
                <div>
                  <dt>تاریخ انتشار</dt>
                  <dd>{formatDateFa(post.published_at)}</dd>
                </div>
                <div>
                  <dt>زمان مطالعه</dt>
                  <dd>حدود {fa(markdown.readingMinutes)} دقیقه</dd>
                </div>
              </dl>
            </div>
            <div className="side-panel side-panel-cta">
              <p>پروژه یا ایده‌ای برای توسعه دارید؟</p>
              <a className="btn btn-primary btn-block" href="/contact">
                شروع همکاری
                <Icon name="arrow-left" />
              </a>
            </div>
          </aside>
        </div>
      </div>

      {related.length ? (
        <section className="section section-related">
          <div className="container">
            <SectionHead eyebrow="مطالب مرتبط" title="شاید این مطالب را هم دوست داشته باشید" action={{ href: '/blog', label: 'مشاهده همه مطالب' }} />
            <div className="cards-grid cards-grid-3">
              {related.map((item) => (
                <PostCard post={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <CtaSection settings={settings} />
    </article>
  );
}
