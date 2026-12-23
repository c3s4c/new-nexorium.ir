/** @jsxImportSource hono/jsx */
import type { Category, Paginated, Product, SiteSettings } from '../../shared/types';
import type { MarkdownResult } from '../markdown';
import { formatDateFa } from '../seo';
import {
  Breadcrumbs,
  Cover,
  CtaSection,
  EmptyState,
  Pagination,
  ProductCard,
  SectionHead,
  toneFor,
} from './components';
import { Icon } from './layout';

function fa(n: number): string {
  return n.toLocaleString('fa-IR');
}

function productsHref(params: { category?: string | null; q?: string; page?: number }): string {
  const sp = new URLSearchParams();
  if (params.category) sp.set('category', params.category);
  if (params.q) sp.set('q', params.q);
  if (params.page && params.page > 1) sp.set('page', String(params.page));
  const qs = sp.toString();
  return qs ? `/products?${qs}` : '/products';
}

export function ProductsIndexPage({
  data,
  categories,
  activeCategory,
  q,
  settings,
}: {
  data: Paginated<Product>;
  categories: Category[];
  activeCategory?: string;
  q?: string;
  settings: SiteSettings;
}) {
  const hasFilter = Boolean(activeCategory || q);
  return (
    <>
      <section class="page-hero">
        <div class="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'محصولات', path: '/products' },
            ]}
          />
          <div class="page-hero-inner">
            <span class="eyebrow">محصولات نکسوریوم</span>
            <h1 class="page-hero-title">محصولات و تجهیزات نکسوریوم</h1>
            <p class="page-hero-desc">
              محصولات و تجهیزات توسعه‌یافته در نکسوریوم با هدف ارائه راهکارهای کاربردی و مهندسی‌شده. این بخش برای معرفی محصولات است؛
              تهیه هر محصول در صورت فعال بودن، از طریق فروشگاه بیرونی مربوط به همان محصول انجام می‌شود.
            </p>
          </div>
        </div>
      </section>

      <section class="section section-list">
        <div class="container">
          <div class="filter-bar">
            <form class="search-form" method="get" action="/products" role="search">
              {activeCategory ? <input type="hidden" name="category" value={activeCategory} /> : null}
              <label class="sr-only" for="product-search">
                جستجو در محصولات
              </label>
              <span class="search-field">
                <Icon name="search" />
                <input id="product-search" type="search" name="q" value={q ?? ''} placeholder="جستجو در نام محصولات..." maxlength={100} />
              </span>
              <button class="btn btn-ghost" type="submit">
                جستجو
              </button>
            </form>
            {categories.length ? (
              <div class="filter-chips" aria-label="فیلتر بر اساس دسته‌بندی">
                <a class={`chip chip-filter ${!activeCategory ? 'is-active' : ''}`} href={productsHref({ q })}>
                  همه محصولات
                </a>
                {categories.map((cat) => (
                  <a
                    class={`chip chip-filter ${activeCategory === cat.slug ? 'is-active' : ''}`}
                    href={productsHref({ category: cat.slug, q })}
                  >
                    {cat.name}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <div class="list-summary">
            <p>
              {fa(data.total)} محصول
              {activeCategory ? ` در دسته «${categories.find((c) => c.slug === activeCategory)?.name ?? activeCategory}»` : ''}
              {q ? ` برای جستجوی «${q}»` : ''}
            </p>
            {hasFilter ? (
              <a class="text-link" href="/products">
                حذف فیلترها
                <Icon name="x" />
              </a>
            ) : null}
          </div>

          {data.items.length ? (
            <div class="cards-grid cards-grid-3">
              {data.items.map((product, idx) => (
                <ProductCard product={product} eager={idx < 3} />
              ))}
            </div>
          ) : (
            <EmptyState icon="search" title="محصولی یافت نشد" text="با این مشخصات محصولی پیدا نشد. فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید.">
              <a class="btn btn-ghost" href="/products">
                مشاهده همه محصولات
              </a>
            </EmptyState>
          )}

          <Pagination page={data.page} totalPages={data.totalPages} buildUrl={(p) => productsHref({ category: activeCategory, q, page: p })} />
        </div>
      </section>

      <CtaSection settings={settings} />
    </>
  );
}

export function ProductDetailPage({
  product,
  markdown,
  related,
  settings,
}: {
  product: Product;
  markdown: MarkdownResult;
  related: Product[];
  settings: SiteSettings;
}) {
  const tone = toneFor(product.slug);
  const gallery = product.gallery.filter(Boolean);
  return (
    <>
      <section class="detail-hero">
        <div class="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'محصولات', path: '/products' },
              { name: product.title, path: `/products/${product.slug}` },
            ]}
          />
          <div class="detail-grid">
            <div class="detail-media">
              <Cover
                imageId={product.featured_image_id}
                alt={product.featured_image_alt || product.title}
                label={product.category_name ?? 'Nexorium Product'}
                icon="cpu"
                tone={tone}
                eager
              />
            </div>
            <div class="detail-info">
              <div class="card-meta">
                {product.category_name && product.category_slug ? (
                  <a class="chip chip-link" href={productsHref({ category: product.category_slug })}>
                    {product.category_name}
                  </a>
                ) : null}
                {product.is_featured ? <span class="chip chip-accent">محصول شاخص</span> : null}
              </div>
              <h1 class="detail-title">{product.title}</h1>
              <p class="detail-lead">{product.short_description}</p>

              {product.features.length ? (
                <ul class="check-list feature-list">
                  {product.features.map((feature) => (
                    <li>
                      <Icon name="check" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <div class="store-box">
                {product.store_url ? (
                  <>
                    <a class="btn btn-primary btn-lg" href={product.store_url} target="_blank" rel="noopener noreferrer">
                      مشاهده و خرید محصول
                      <Icon name="arrow-up-left" />
                    </a>
                    <p class="store-note">
                      <Icon name="info" />
                      تهیه این محصول از طریق فروشگاه بیرونی انجام می‌شود و در صفحه جدید باز خواهد شد.
                    </p>
                  </>
                ) : (
                  <>
                    <button type="button" class="btn btn-disabled btn-lg" disabled aria-disabled="true">
                      مشاهده و خرید محصول
                    </button>
                    <p class="store-note store-note-pending">
                      <Icon name="info" />
                      لینک فروشگاه به‌زودی اضافه می‌شود
                    </p>
                  </>
                )}
                <a class="btn btn-ghost btn-lg" href="/contact">
                  درخواست اطلاعات بیشتر
                  <Icon name="arrow-left" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section detail-body">
        <div class="container detail-body-grid">
          <article class="detail-content">
            <span class="eyebrow">درباره محصول</span>
            {markdown.html ? (
              <div class="prose" dangerouslySetInnerHTML={{ __html: markdown.html }} />
            ) : (
              <p class="detail-lead">{product.short_description}</p>
            )}

            {gallery.length ? (
              <div class="gallery-block">
                <h2 class="mini-title">تصاویر محصول</h2>
                <div class="gallery-grid">
                  {gallery.map((id, idx) => (
                    <a class="gallery-item" href={`/media/${id}`} target="_blank" rel="noopener noreferrer">
                      <img
                        src={`/media/${id}`}
                        alt={`${product.title} — تصویر ${fa(idx + 1)}`}
                        loading="lazy"
                        decoding="async"
                        data-fallback="/images/fallback.svg"
                      />
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </article>

          <aside class="side-panel product-facts">
            <h2 class="side-panel-title">مشخصات کلی</h2>
            <dl class="facts-list">
              {product.category_name ? (
                <div>
                  <dt>دسته‌بندی</dt>
                  <dd>{product.category_name}</dd>
                </div>
              ) : null}
              <div>
                <dt>وضعیت معرفی</dt>
                <dd>محصول نکسوریوم</dd>
              </div>
              {product.updated_at ? (
                <div>
                  <dt>آخرین به‌روزرسانی</dt>
                  <dd>{formatDateFa(product.updated_at)}</dd>
                </div>
              ) : null}
              <div>
                <dt>شیوه تهیه</dt>
                <dd>{product.store_url ? 'از طریق فروشگاه بیرونی' : 'اطلاعات بیشتر از طریق تماس'}</dd>
              </div>
            </dl>
            <div class="side-panel-cta">
              <p>برای دریافت اطلاعات فنی بیشتر یا مشاوره درباره این محصول تماس بگیرید.</p>
              <a class="btn btn-primary btn-block" href="/contact">
                ارتباط با نکسوریوم
                <Icon name="arrow-left" />
              </a>
            </div>
          </aside>
        </div>
      </section>

      {related.length ? (
        <section class="section section-related">
          <div class="container">
            <SectionHead eyebrow="محصولات مرتبط" title="سایر محصولات نکسوریوم" action={{ href: '/products', label: 'مشاهده همه محصولات' }} />
            <div class="cards-grid cards-grid-3">
              {related.map((item) => (
                <ProductCard product={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <CtaSection settings={settings} />
    </>
  );
}
