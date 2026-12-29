/** @jsxImportSource react */
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { SvgIcon } from '../../shared/iconmcp';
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
      <section className="page-hero">
        <div className="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'محصولات', path: '/products' },
            ]}
          />
          <div className="page-hero-inner">
            <span className="eyebrow">محصولات نکسوریوم</span>
            <h1 className="page-hero-title">محصولات و تجهیزات نکسوریوم</h1>
            <p className="page-hero-desc">
              محصولات و تجهیزات توسعه‌یافته در نکسوریوم با هدف ارائه راهکارهای کاربردی و مهندسی‌شده. این بخش برای معرفی محصولات است؛
              تهیه هر محصول در صورت فعال بودن، از طریق فروشگاه بیرونی مربوط به همان محصول انجام می‌شود.
            </p>
          </div>
        </div>
      </section>

      <section className="section section-list">
        <div className="container">
          <div className="filter-bar">
            <form className="search-form" method="get" action="/products" role="search">
              {activeCategory ? <input type="hidden" name="category" value={activeCategory} /> : null}
              <div className="search-astryx-field">
                <TextInput
                  id="product-search"
                  type="search"
                  label="جستجو در محصولات"
                  isLabelHidden
                  value={q ?? ''}
                  onChange={() => undefined}
                  placeholder="جستجو در نام محصولات..."
                  htmlName="q"
                  startIcon={<SvgIcon name="search" size={18} />}
                  width="100%"
                />
              </div>
              <Button type="submit" label="جستجو" variant="secondary" />
            </form>
            {categories.length ? (
              <div className="filter-chips" aria-label="فیلتر بر اساس دسته‌بندی">
                <a className={`chip chip-filter ${!activeCategory ? 'is-active' : ''}`} href={productsHref({ q })}>
                  همه محصولات
                </a>
                {categories.map((cat) => (
                  <a
                    className={`chip chip-filter ${activeCategory === cat.slug ? 'is-active' : ''}`}
                    href={productsHref({ category: cat.slug, q })}
                  >
                    {cat.name}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <div className="list-summary">
            <p>
              {fa(data.total)} محصول
              {activeCategory ? ` در دسته «${categories.find((c) => c.slug === activeCategory)?.name ?? activeCategory}»` : ''}
              {q ? ` برای جستجوی «${q}»` : ''}
            </p>
            {hasFilter ? (
              <a className="text-link" href="/products">
                حذف فیلترها
                <Icon name="x" />
              </a>
            ) : null}
          </div>

          {data.items.length ? (
            <div className="cards-grid cards-grid-3">
              {data.items.map((product, idx) => (
                <ProductCard product={product} eager={idx < 3} />
              ))}
            </div>
          ) : (
            <EmptyState icon="search" title="محصولی یافت نشد" text="با این مشخصات محصولی پیدا نشد. فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید.">
              <a className="btn btn-ghost" href="/products">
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
      <section className="detail-hero">
        <div className="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'محصولات', path: '/products' },
              { name: product.title, path: `/products/${product.slug}` },
            ]}
          />
          <div className="detail-grid">
            <div className="detail-media">
              <Cover
                imageId={product.featured_image_id}
                alt={product.featured_image_alt || product.title}
                label={product.category_name ?? 'Nexorium Product'}
                icon="cpu"
                tone={tone}
                eager
              />
            </div>
            <div className="detail-info">
              <div className="card-meta">
                {product.category_name && product.category_slug ? (
                  <a className="chip chip-link" href={productsHref({ category: product.category_slug })}>
                    {product.category_name}
                  </a>
                ) : null}
                {product.is_featured ? <span className="chip chip-accent">محصول شاخص</span> : null}
              </div>
              <h1 className="detail-title">{product.title}</h1>
              <p className="detail-lead">{product.short_description}</p>

              {product.features.length ? (
                <ul className="check-list feature-list">
                  {product.features.map((feature) => (
                    <li>
                      <Icon name="check" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="store-box">
                {product.store_url ? (
                  <>
                    <a className="btn btn-primary btn-lg" href={product.store_url} target="_blank" rel="noopener noreferrer">
                      مشاهده و خرید محصول
                      <Icon name="arrow-up-left" />
                    </a>
                    <p className="store-note">
                      <Icon name="info" />
                      تهیه این محصول از طریق فروشگاه بیرونی انجام می‌شود و در صفحه جدید باز خواهد شد.
                    </p>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-disabled btn-lg" disabled aria-disabled="true">
                      مشاهده و خرید محصول
                    </button>
                    <p className="store-note store-note-pending">
                      <Icon name="info" />
                      لینک فروشگاه به‌زودی اضافه می‌شود
                    </p>
                  </>
                )}
                <a className="btn btn-ghost btn-lg" href="/contact">
                  درخواست اطلاعات بیشتر
                  <Icon name="arrow-left" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section detail-body">
        <div className="container detail-body-grid">
          <article className="detail-content">
            <span className="eyebrow">درباره محصول</span>
            {markdown.html ? (
              <div className="prose" dangerouslySetInnerHTML={{ __html: markdown.html }} />
            ) : (
              <p className="detail-lead">{product.short_description}</p>
            )}

            {gallery.length ? (
              <div className="gallery-block">
                <h2 className="mini-title">تصاویر محصول</h2>
                <div className="gallery-grid">
                  {gallery.map((id, idx) => (
                    <a className="gallery-item" href={`/media/${id}`} target="_blank" rel="noopener noreferrer">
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

          <aside className="side-panel product-facts">
            <h2 className="side-panel-title">مشخصات کلی</h2>
            <dl className="facts-list">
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
            <div className="side-panel-cta">
              <p>برای دریافت اطلاعات فنی بیشتر یا مشاوره درباره این محصول تماس بگیرید.</p>
              <a className="btn btn-primary btn-block" href="/contact">
                ارتباط با نکسوریوم
                <Icon name="arrow-left" />
              </a>
            </div>
          </aside>
        </div>
      </section>

      {related.length ? (
        <section className="section section-related">
          <div className="container">
            <SectionHead eyebrow="محصولات مرتبط" title="سایر محصولات نکسوریوم" action={{ href: '/products', label: 'مشاهده همه محصولات' }} />
            <div className="cards-grid cards-grid-3">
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
