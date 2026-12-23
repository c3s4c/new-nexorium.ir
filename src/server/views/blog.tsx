/** @jsxImportSource hono/jsx */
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
    <aside class="blog-sidebar">
      <div class="side-panel">
        <h2 class="side-panel-title">
          <Icon name="search" />
          جستجو در وبلاگ
        </h2>
        <form class="search-form search-form-stack" method="get" action="/blog" role="search">
          <label class="sr-only" for="blog-search">
            جستجو در مطالب
          </label>
          <span class="search-field">
            <Icon name="search" />
            <input id="blog-search" type="search" name="q" value={q ?? ''} placeholder="عبارت مورد نظر..." maxlength={100} />
          </span>
          <button class="btn btn-primary btn-block" type="submit">
            جستجو
          </button>
        </form>
      </div>

      {categories.length ? (
        <div class="side-panel">
          <h2 class="side-panel-title">
            <Icon name="folder" />
            دسته‌بندی‌ها
          </h2>
          <ul class="side-list">
            <li>
              <a class={basePath === '/blog' && !q ? 'is-active' : ''} href="/blog">
                <span>همه مطالب</span>
              </a>
            </li>
            {categories.map((cat) => (
              <li>
                <a class={activeCategorySlug === cat.slug ? 'is-active' : ''} href={`/blog/category/${cat.slug}`}>
                  <span>{cat.name}</span>
                  <span class="side-count">{fa(categoryCounts.get(cat.id) ?? 0)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tags.length ? (
        <div class="side-panel">
          <h2 class="side-panel-title">
            <Icon name="tag" />
            برچسب‌ها
          </h2>
          <div class="tag-cloud">
            {tags.map((tag) => (
              <a class={`chip chip-filter ${activeTagSlug === tag.slug ? 'is-active' : ''}`} href={`/blog/tag/${tag.slug}`}>
                {tag.name}
              </a>
            ))}
          </div>
        </div>
      ) : null}

      <div class="side-panel side-panel-cta">
        <p>ایده‌ای برای همکاری یا گفت‌وگو درباره فناوری دارید؟</p>
        <a class="btn btn-primary btn-block" href="/contact">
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
      <section class="page-hero page-hero-compact">
        <div class="container">
          <Breadcrumbs items={crumbs} />
          <div class="page-hero-inner">
            <span class="eyebrow">{eyebrow ?? 'وبلاگ نکسوریوم'}</span>
            <h1 class="page-hero-title">{heading}</h1>
            <p class="page-hero-desc">{description}</p>
          </div>
        </div>
      </section>

      <section class="section section-list blog-section">
        <div class="container blog-layout">
          <div class="blog-main">
            <div class="list-summary">
              <p>
                {fa(data.total)} مطلب
                {activeCategory ? ` در دسته «${activeCategory.name}»` : ''}
                {activeTag ? ` با برچسب «${activeTag.name}»` : ''}
                {q ? ` برای جستجوی «${q}»` : ''}
              </p>
              {q || activeCategory || activeTag ? (
                <a class="text-link" href="/blog">
                  مشاهده همه مطالب
                  <Icon name="x" />
                </a>
              ) : null}
            </div>

            {data.items.length ? (
              <div class="cards-grid cards-grid-2 blog-grid">
                {data.items.map((post, idx) => (
                  <PostCard post={post} eager={idx < 2} featured={showFeatured && idx === 0} />
                ))}
              </div>
            ) : (
              <EmptyState icon="file-text" title="مطلبی یافت نشد" text="با این عبارت یا فیلتر مطلبی پیدا نشد. عبارت دیگری را امتحان کنید یا همه مطالب را مشاهده کنید.">
                <a class="btn btn-ghost" href="/blog">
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
    <article class="blog-article">
      <header class="article-head">
        <div class="container">
          <Breadcrumbs items={crumbs} />
          <div class="article-head-inner">
            <div class="card-meta">
              {post.category_name && post.category_slug ? (
                <a class="chip chip-link" href={`/blog/category/${post.category_slug}`}>
                  {post.category_name}
                </a>
              ) : null}
              {post.is_featured ? <span class="chip chip-accent">مطلب شاخص</span> : null}
            </div>
            <h1 class="article-title">{post.title}</h1>
            {post.excerpt ? <p class="article-excerpt">{post.excerpt}</p> : null}
            <MetaRow date={post.published_at} author={post.author_name} readingMinutes={markdown.readingMinutes} />
          </div>
        </div>
      </header>

      <div class="container">
        <div class="article-cover">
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

      <div class="section article-body">
        <div class="container article-layout">
          <div class="article-content">
            <div class="prose" dangerouslySetInnerHTML={{ __html: markdown.html }} />

            {post.tags && post.tags.length ? (
              <div class="article-tags">
                <span class="article-tags-label">
                  <Icon name="tag" />
                  برچسب‌ها:
                </span>
                <div class="tag-cloud">
                  {post.tags.map((tag) => (
                    <a class="chip chip-filter" href={`/blog/tag/${tag.slug}`}>
                      {tag.name}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            <div class="article-share">
              <span>این مطلب را به اشتراک بگذارید:</span>
              <a
                class="share-btn"
                href={`https://t.me/share/url?url=${encodeURIComponent(`https://nexorium.ir/blog/${post.slug}`)}&text=${encodeURIComponent(post.title)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="send" />
                تلگرام
              </a>
              <a
                class="share-btn"
                href={`https://wa.me/?text=${encodeURIComponent(`${post.title}\nhttps://nexorium.ir/blog/${post.slug}`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="whatsapp" />
                واتس‌اپ
              </a>
            </div>
          </div>

          <aside class="article-aside">
            <div class="side-panel">
              <h2 class="side-panel-title">
                <Icon name="user" />
                درباره نویسنده
              </h2>
              <p class="author-name">{post.author_name || settings.default_author}</p>
              <p class="author-bio">مطالب وبلاگ نکسوریوم درباره فناوری، نرم‌افزار، الکترونیک و توسعه محصولات دیجیتال است.</p>
              <dl class="facts-list facts-compact">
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
            <div class="side-panel side-panel-cta">
              <p>پروژه یا ایده‌ای برای توسعه دارید؟</p>
              <a class="btn btn-primary btn-block" href="/contact">
                شروع همکاری
                <Icon name="arrow-left" />
              </a>
            </div>
          </aside>
        </div>
      </div>

      {related.length ? (
        <section class="section section-related">
          <div class="container">
            <SectionHead eyebrow="مطالب مرتبط" title="شاید این مطالب را هم دوست داشته باشید" action={{ href: '/blog', label: 'مشاهده همه مطالب' }} />
            <div class="cards-grid cards-grid-3">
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
