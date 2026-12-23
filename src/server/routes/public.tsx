/** @jsxImportSource hono/jsx */
import type { Context } from 'hono';
import { Hono } from 'hono';
import { SITE_URL } from '../../shared/constants';
import type { BlogPost, Category, PageItem, SiteSettings } from '../../shared/types';
import { submitContact } from '../contact';
import { DIVISIONS, getDivision } from '../content';
import {
  getLatestPosts,
  getMediaForDelivery,
  getPageBySlug,
  getPostBySlug,
  getProductBySlug,
  getProjectBySlug,
  getRelatedPosts,
  getSettings,
  getSitemapEntries,
  listCategories,
  listFeaturedProducts,
  listFeaturedProjects,
  listPages,
  listPosts,
  listProducts,
  listProjects,
  listTags,
  publishedPostCountsByCategory,
  settingInt,
} from '../db';
import type { AppEnv } from '../env';
import { renderMarkdown } from '../markdown';
import { toUint8Array } from '../media';
import {
  absoluteUrl,
  breadcrumbJsonLd,
  buildMeta,
  formatDateFa,
  graphJsonLd,
  mediaPublicUrl,
  organizationJsonLd,
  toRfc822,
  webPageJsonLd,
  websiteJsonLd,
  withSiteSuffix,
  type Crumb,
} from '../seo';
import { normalizeDigits, xmlEscape } from '../util';
import { cleanText, getClientIp } from '../validation';
import { BlogIndexPage, BlogPostPage } from '../views/blog';
import { CtaSection, ogFor } from '../views/components';
import { ContactPage } from '../views/contact';
import { HomePage } from '../views/home';
import { FooterPageLink, Layout, withDoctype } from '../views/layout';
import { AboutPage, CustomPage, NotFoundPage } from '../views/pages';
import { ProductDetailPage, ProductsIndexPage } from '../views/products';
import { ProjectDetailPage, ProjectsIndexPage } from '../views/projects';
import { ServiceDetailPage, ServicesIndexPage } from '../views/services';

interface LayoutData {
  settings: SiteSettings;
  footerPages: FooterPageLink[];
}

async function loadLayoutData(c: Context<AppEnv>): Promise<LayoutData> {
  const db = c.env.DB;
  const [settings, pages] = await Promise.all([getSettings(db), listPages(db, { publicOnly: true, pageSize: 20 })]);
  return { settings, footerPages: pages.items.map((p) => ({ title: p.title, slug: p.slug })) };
}

interface RenderOptions {
  meta: ReturnType<typeof buildMeta>;
  currentPath: string;
  jsonLd?: Array<Record<string, unknown>>;
  bodyClass?: string;
  status?: number;
}

function renderDoc(c: Context<AppEnv>, layout: LayoutData, opts: RenderOptions, children: any) {
  const doc = (
    <Layout
      settings={layout.settings}
      meta={opts.meta}
      currentPath={opts.currentPath}
      footerPages={layout.footerPages}
      jsonLd={opts.jsonLd}
      bodyClass={opts.bodyClass}
    >
      {children}
    </Layout>
  );
  const html = withDoctype(doc);
  return opts.status ? c.html(html, opts.status as never) : c.html(html);
}

function parsePageNumber(value: string | undefined): number {
  const n = Number.parseInt(normalizeDigits(value ?? '1'), 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 500) : 1;
}

function pageSuffix(page: number): string {
  return page > 1 ? ` — صفحه ${page.toLocaleString('fa-IR')}` : '';
}

export const publicRoutes = new Hono<AppEnv>();

// ---------------------------------------------------------------------------
// Homepage
// ---------------------------------------------------------------------------
publicRoutes.get('/', async (c) => {
  const db = c.env.DB;
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const productCount = settingInt(settings, 'home_featured_products', 4, 1, 12);
  const projectCount = settingInt(settings, 'home_featured_projects', 3, 1, 12);
  const blogCount = settingInt(settings, 'home_blog_count', 3, 1, 12);

  const [featuredProducts, featuredProjects, posts] = await Promise.all([
    listFeaturedProducts(db, productCount),
    listFeaturedProjects(db, projectCount),
    getLatestPosts(db, blogCount),
  ]);

  let products = featuredProducts;
  if (products.length < productCount) {
    products = (await listProducts(db, { publicOnly: true, pageSize: productCount })).items;
  }
  let projects = featuredProjects;
  if (projects.length < projectCount) {
    projects = (await listProjects(db, { publicOnly: true, pageSize: projectCount })).items;
  }

  const meta = buildMeta(
    {
      title: settings.default_seo_title,
      description: settings.default_seo_description,
      path: '/',
      ogImage: mediaPublicUrl(settings.default_og_media_id || null),
      ogImageAlt: `${settings.site_name} — ${settings.slogan_en}`,
    },
    settings
  );

  const jsonLd = [
    graphJsonLd(
      [
        websiteJsonLd(settings),
        webPageJsonLd({
          name: settings.default_seo_title,
          description: settings.default_seo_description,
          path: '/',
          primaryImageOfPage: mediaPublicUrl(settings.default_og_media_id || null),
        }),
      ],
      settings
    ),
  ];

  return renderDoc(c, layout, { meta, currentPath: '/', jsonLd }, <HomePage settings={settings} products={products} projects={projects} posts={posts} />);
});

// ---------------------------------------------------------------------------
// About
// ---------------------------------------------------------------------------
publicRoutes.get('/about', async (c) => {
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const description =
    'آشنایی با نکسوریوم؛ مجموعه‌ای فناوری با رویکردی چندرشته‌ای که در حوزه‌های نرم‌افزار، مهندسی الکترونیک، فناوری خودرو و خدمات نرم‌افزاری موبایل فعالیت می‌کند.';
  const meta = buildMeta(
    {
      title: withSiteSuffix('درباره ما', settings),
      description,
      path: '/about',
      ogImage: mediaPublicUrl(settings.default_og_media_id || null),
    },
    settings
  );
  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({ type: 'AboutPage', name: 'درباره ما', description, path: '/about' }),
        breadcrumbJsonLd([
          { name: 'صفحه اصلی', path: '/' },
          { name: 'درباره ما', path: '/about' },
        ]),
      ],
      settings
    ),
  ];
  return renderDoc(c, layout, { meta, currentPath: '/about', jsonLd }, <AboutPage settings={settings} />);
});

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------
publicRoutes.get('/services', async (c) => {
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const description =
    'خدمات و تخصص‌های نکسوریوم: توسعه نرم‌افزار و راهکارهای دیجیتال، مهندسی الکترونیک و سیستم‌های هوشمند، فناوری و مهندسی خودرو و خدمات تخصصی نرم‌افزار موبایل.';
  const meta = buildMeta(
    {
      title: withSiteSuffix('خدمات و تخصص‌ها', settings),
      description,
      path: '/services',
      ogImage: mediaPublicUrl(settings.default_og_media_id || null),
    },
    settings
  );
  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({ type: 'CollectionPage', name: 'خدمات و تخصص‌ها', description, path: '/services' }),
        {
          '@type': 'ItemList',
          name: 'حوزه‌های تخصصی نکسوریوم',
          itemListElement: DIVISIONS.map((d, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: d.title,
            url: absoluteUrl(d.path),
          })),
        },
        breadcrumbJsonLd([
          { name: 'صفحه اصلی', path: '/' },
          { name: 'خدمات و تخصص‌ها', path: '/services' },
        ]),
      ],
      settings
    ),
  ];
  return renderDoc(c, layout, { meta, currentPath: '/services', jsonLd }, <ServicesIndexPage settings={settings} />);
});

publicRoutes.get('/services/:slug', async (c, next) => {
  const division = getDivision(c.req.param('slug'));
  if (!division) return next();
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const meta = buildMeta(
    {
      title: division.metaTitle,
      description: division.metaDescription,
      path: division.path,
      ogImage: mediaPublicUrl(settings.default_og_media_id || null),
      ogImageAlt: `${division.brand} — ${division.title}`,
    },
    settings
  );
  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({
          type: 'WebPage',
          name: division.metaTitle,
          description: division.metaDescription,
          path: division.path,
        }),
        {
          '@type': 'Service',
          '@id': `${absoluteUrl(division.path)}#service`,
          name: division.title,
          serviceType: division.seoServiceType,
          description: division.description,
          url: absoluteUrl(division.path),
          provider: { '@id': `${SITE_URL}/#organization`, '@type': 'Organization', name: settings.site_name },
          brand: { '@type': 'Brand', name: division.brand },
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: division.title,
            itemListElement: division.services.map((s) => ({
              '@type': 'Offer',
              itemOffered: { '@type': 'Service', name: s },
            })),
          },
        },
        breadcrumbJsonLd([
          { name: 'صفحه اصلی', path: '/' },
          { name: 'خدمات و تخصص‌ها', path: '/services' },
          { name: division.title, path: division.path },
        ]),
      ],
      settings
    ),
  ];
  return renderDoc(
    c,
    layout,
    { meta, currentPath: division.path, jsonLd, bodyClass: division.slug === 'nexo-service' ? 'is-nexo-service' : '' },
    <ServiceDetailPage division={division} settings={settings} />
  );
});

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
publicRoutes.get('/products', async (c) => {
  const db = c.env.DB;
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const page = parsePageNumber(c.req.query('page'));
  const q = cleanText(c.req.query('q'), 100);
  const categoryParam = cleanText(c.req.query('category'), 80);
  const categories = await listCategories(db, 'product');
  const activeCategory = categories.find((cat) => cat.slug === categoryParam);
  const pageSize = settingInt(settings, 'products_page_size', 9, 1, 24);

  const data = await listProducts(db, {
    publicOnly: true,
    page,
    pageSize,
    q: q || undefined,
    categorySlug: activeCategory?.slug,
  });

  const canonicalParams = new URLSearchParams();
  if (activeCategory) canonicalParams.set('category', activeCategory.slug);
  if (page > 1) canonicalParams.set('page', String(page));
  const canonicalQuery = canonicalParams.toString();
  const canonicalPath = canonicalQuery ? `/products?${canonicalQuery}` : '/products';

  const baseTitle = activeCategory ? `محصولات — ${activeCategory.name}` : 'محصولات و تجهیزات نکسوریوم';
  const title = q
    ? `جستجو برای «${q}» در محصولات | ${settings.site_name}`
    : withSiteSuffix(`${baseTitle}${pageSuffix(page)}`, settings);
  const description = q
    ? `نتایج جستجو برای «${q}» در محصولات نکسوریوم.`
    : activeCategory?.description ||
      'محصولات و تجهیزات توسعه‌یافته در نکسوریوم با هدف ارائه راهکارهای کاربردی و مهندسی‌شده؛ کیت فلاشر خودرو، دیاگ خودرو و دیگر محصولات.';
  const meta = buildMeta(
    {
      title,
      description,
      path: canonicalPath,
      robots: q ? 'noindex,follow' : 'index,follow',
      ogImage: mediaPublicUrl(settings.default_og_media_id || null),
    },
    settings
  );

  const crumbs: Crumb[] = [
    { name: 'صفحه اصلی', path: '/' },
    { name: 'محصولات', path: '/products' },
  ];
  if (activeCategory) crumbs.push({ name: activeCategory.name, path: `/products?category=${activeCategory.slug}` });
  if (page > 1) crumbs.push({ name: `صفحه ${page}`, path: canonicalPath });

  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({ type: 'CollectionPage', name: title, description, path: canonicalPath }),
        {
          '@type': 'ItemList',
          name: baseTitle,
          numberOfItems: data.total,
          itemListElement: data.items.map((p, idx) => ({
            '@type': 'ListItem',
            position: (page - 1) * pageSize + idx + 1,
            name: p.title,
            url: absoluteUrl(`/products/${p.slug}`),
          })),
        },
        breadcrumbJsonLd(crumbs),
      ],
      settings
    ),
  ];

  return renderDoc(
    c,
    layout,
    { meta, currentPath: '/products', jsonLd },
    <ProductsIndexPage data={data} categories={categories} activeCategory={activeCategory?.slug} q={q || undefined} settings={settings} />
  );
});

publicRoutes.get('/products/:slug', async (c) => {
  const db = c.env.DB;
  const slug = c.req.param('slug');
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const product = await getProductBySlug(db, slug, true);
  if (!product) return renderNotFound(c, layout);

  const markdown = renderMarkdown(product.content_md);
  const relatedPage = await listProducts(db, { publicOnly: true, pageSize: 4, categorySlug: product.category_slug ?? undefined });
  let related = relatedPage.items.filter((p) => p.id !== product.id).slice(0, 3);
  if (related.length === 0) {
    related = (await listProducts(db, { publicOnly: true, pageSize: 4 })).items.filter((p) => p.id !== product.id).slice(0, 3);
  }

  const path = `/products/${product.slug}`;
  const description = product.seo_description || product.short_description || `معرفی محصول ${product.title} در نکسوریوم.`;
  const meta = buildMeta(
    {
      title: product.seo_title || withSiteSuffix(product.title, settings),
      description,
      path,
      canonicalOverride: product.canonical_url || undefined,
      ogTitle: product.og_title || undefined,
      ogDescription: product.og_description || undefined,
      ogImage: ogFor(product.og_image_id || product.featured_image_id, settings),
      ogImageAlt: product.featured_image_alt || product.title,
      type: 'product',
      robots: product.robots,
    },
    settings
  );
  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({ type: 'ItemPage', name: product.title, description, path }),
        {
          '@type': 'Product',
          '@id': `${absoluteUrl(path)}#product`,
          name: product.title,
          description: product.short_description || description,
          url: absoluteUrl(path),
          ...(product.featured_image_id ? { image: [mediaPublicUrl(product.featured_image_id)] } : {}),
          ...(product.category_name ? { category: product.category_name } : {}),
          brand: { '@type': 'Brand', name: settings.site_name },
          manufacturer: { '@id': `${SITE_URL}/#organization` },
          ...(product.features.length ? { additionalProperty: product.features.map((f) => ({ '@type': 'PropertyValue', name: 'ویژگی', value: f })) } : {}),
        },
        breadcrumbJsonLd([
          { name: 'صفحه اصلی', path: '/' },
          { name: 'محصولات', path: '/products' },
          { name: product.title, path },
        ]),
      ],
      settings
    ),
  ];

  return renderDoc(
    c,
    layout,
    { meta, currentPath: '/products', jsonLd },
    <ProductDetailPage product={product} markdown={markdown} related={related} settings={settings} />
  );
});

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------
publicRoutes.get('/projects', async (c) => {
  const db = c.env.DB;
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const page = parsePageNumber(c.req.query('page'));
  const categoryParam = cleanText(c.req.query('category'), 80);
  const categories = await listCategories(db, 'project');
  const activeCategory = categories.find((cat) => cat.slug === categoryParam);

  const data = await listProjects(db, {
    publicOnly: true,
    page,
    pageSize: 9,
    categorySlug: activeCategory?.slug,
  });

  const canonicalParams = new URLSearchParams();
  if (activeCategory) canonicalParams.set('category', activeCategory.slug);
  if (page > 1) canonicalParams.set('page', String(page));
  const canonicalQuery = canonicalParams.toString();
  const canonicalPath = canonicalQuery ? `/projects?${canonicalQuery}` : '/projects';

  const baseTitle = activeCategory ? `پروژه‌ها — ${activeCategory.name}` : 'پروژه‌ها و محصولات دیجیتال';
  const title = withSiteSuffix(`${baseTitle}${pageSuffix(page)}`, settings);
  const description =
    activeCategory?.description ||
    'پروژه‌ها و محصولات دیجیتال توسعه‌یافته در اکوسیستم نکسوریوم؛ از ایده تا پیاده‌سازی. آشنایی با NexoPaste، پرپر و دیگر پروژه‌های نکسوریوم.';
  const meta = buildMeta(
    {
      title,
      description,
      path: canonicalPath,
      ogImage: mediaPublicUrl(settings.default_og_media_id || null),
    },
    settings
  );

  const crumbs: Crumb[] = [
    { name: 'صفحه اصلی', path: '/' },
    { name: 'پروژه‌ها', path: '/projects' },
  ];
  if (activeCategory) crumbs.push({ name: activeCategory.name, path: `/projects?category=${activeCategory.slug}` });
  if (page > 1) crumbs.push({ name: `صفحه ${page}`, path: canonicalPath });

  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({ type: 'CollectionPage', name: title, description, path: canonicalPath }),
        {
          '@type': 'ItemList',
          name: baseTitle,
          numberOfItems: data.total,
          itemListElement: data.items.map((p, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: p.title,
            url: absoluteUrl(`/projects/${p.slug}`),
          })),
        },
        breadcrumbJsonLd(crumbs),
      ],
      settings
    ),
  ];

  return renderDoc(
    c,
    layout,
    { meta, currentPath: '/projects', jsonLd },
    <ProjectsIndexPage data={data} categories={categories} activeCategory={activeCategory?.slug} settings={settings} />
  );
});

publicRoutes.get('/projects/:slug', async (c) => {
  const db = c.env.DB;
  const slug = c.req.param('slug');
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const project = await getProjectBySlug(db, slug, true);
  if (!project) return renderNotFound(c, layout);

  const markdown = renderMarkdown(project.content_md);
  const relatedPage = await listProjects(db, { publicOnly: true, pageSize: 4, categorySlug: project.category_slug ?? undefined });
  let related = relatedPage.items.filter((p) => p.id !== project.id).slice(0, 3);
  if (related.length === 0) {
    related = (await listProjects(db, { publicOnly: true, pageSize: 4 })).items.filter((p) => p.id !== project.id).slice(0, 3);
  }

  const path = `/projects/${project.slug}`;
  const description = project.seo_description || project.summary || `معرفی پروژه ${project.title} در نکسوریوم.`;
  const meta = buildMeta(
    {
      title: project.seo_title || withSiteSuffix(project.title, settings),
      description,
      path,
      canonicalOverride: project.canonical_url || undefined,
      ogTitle: project.og_title || undefined,
      ogDescription: project.og_description || undefined,
      ogImage: ogFor(project.og_image_id || project.image_id, settings),
      ogImageAlt: project.image_alt || project.title,
      robots: project.robots,
    },
    settings
  );
  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({ type: 'ItemPage', name: project.title, description, path }),
        {
          '@type': 'SoftwareApplication',
          '@id': `${absoluteUrl(path)}#project`,
          name: project.title,
          description: project.summary || description,
          url: project.project_url || absoluteUrl(path),
          ...(project.category_name ? { applicationCategory: project.category_name } : {}),
          operatingSystem: 'Web',
          ...(project.image_id ? { image: [mediaPublicUrl(project.image_id)] } : {}),
          creator: { '@id': `${SITE_URL}/#organization` },
          ...(project.project_status ? { creativeWorkStatus: project.project_status } : {}),
          mainEntityOfPage: absoluteUrl(path),
        },
        breadcrumbJsonLd([
          { name: 'صفحه اصلی', path: '/' },
          { name: 'پروژه‌ها', path: '/projects' },
          { name: project.title, path },
        ]),
      ],
      settings
    ),
  ];

  return renderDoc(
    c,
    layout,
    { meta, currentPath: '/projects', jsonLd },
    <ProjectDetailPage project={project} markdown={markdown} related={related} settings={settings} />
  );
});

// ---------------------------------------------------------------------------
// Blog
// ---------------------------------------------------------------------------
async function blogSidebarData(db: AppEnv['Bindings']['DB']): Promise<{
  categories: Category[];
  categoryCounts: Map<number, number>;
  tags: Awaited<ReturnType<typeof listTags>>;
}> {
  const [categories, categoryCounts, allTags] = await Promise.all([
    listCategories(db, 'post'),
    publishedPostCountsByCategory(db),
    listTags(db),
  ]);
  const tags = allTags.filter((t) => (t.usage_count ?? 0) > 0);
  return { categories, categoryCounts, tags };
}

const BLOG_DESCRIPTION =
  'مطالب، آموزش‌ها، تجربه‌ها و تازه‌ترین نوشته‌های حوزه فناوری، نرم‌افزار و مهندسی در وبلاگ نکسوریوم.';

publicRoutes.get('/blog', async (c) => {
  const db = c.env.DB;
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const page = parsePageNumber(c.req.query('page'));
  const q = cleanText(c.req.query('q'), 100);
  const pageSize = settingInt(settings, 'blog_page_size', 6, 1, 24);

  const [data, sidebar] = await Promise.all([
    listPosts(db, { publicOnly: true, page, pageSize, q: q || undefined }),
    blogSidebarData(db),
  ]);

  const canonicalPath = q ? '/blog' : page > 1 ? `/blog?page=${page}` : '/blog';
  const title = q
    ? `جستجو برای «${q}» در وبلاگ | ${settings.site_name}`
    : withSiteSuffix(`وبلاگ نکسوریوم${pageSuffix(page)}`, settings);
  const description = q ? `نتایج جستجو برای «${q}» در وبلاگ نکسوریوم.` : BLOG_DESCRIPTION;
  const meta = buildMeta(
    {
      title,
      description,
      path: canonicalPath,
      robots: q ? 'noindex,follow' : 'index,follow',
      ogImage: mediaPublicUrl(settings.default_og_media_id || null),
    },
    settings
  );
  const crumbs: Crumb[] = [
    { name: 'صفحه اصلی', path: '/' },
    { name: 'وبلاگ', path: '/blog' },
  ];
  if (page > 1 && !q) crumbs.push({ name: `صفحه ${page}`, path: canonicalPath });

  const jsonLd = [
    graphJsonLd(
      [
        {
          '@type': 'Blog',
          '@id': `${absoluteUrl('/blog')}#blog`,
          name: `وبلاگ ${settings.site_name}`,
          description,
          url: absoluteUrl('/blog'),
          inLanguage: 'fa-IR',
          publisher: { '@id': `${SITE_URL}/#organization` },
          blogPost: data.items.slice(0, 5).map((p) => ({
            '@type': 'BlogPosting',
            headline: p.title,
            url: absoluteUrl(`/blog/${p.slug}`),
            datePublished: p.published_at,
          })),
        },
        breadcrumbJsonLd(crumbs),
      ],
      settings
    ),
  ];

  return renderDoc(
    c,
    layout,
    { meta, currentPath: '/blog', jsonLd },
    <BlogIndexPage
      data={data}
      settings={settings}
      q={q || undefined}
      categories={sidebar.categories}
      categoryCounts={sidebar.categoryCounts}
      tags={sidebar.tags}
      heading={q ? `نتایج جستجو برای «${q}»` : 'وبلاگ نکسوریوم'}
      description={q ? 'نتایج جستجو در مطالب وبلاگ نکسوریوم را در ادامه مشاهده می‌کنید.' : BLOG_DESCRIPTION}
      crumbs={crumbs}
      basePath="/blog"
      isSearch={Boolean(q)}
    />
  );
});

publicRoutes.get('/blog/category/:slug', async (c) => {
  const db = c.env.DB;
  const slug = c.req.param('slug');
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const sidebar = await blogSidebarData(db);
  const category = sidebar.categories.find((cat) => cat.slug === slug);
  if (!category) return renderNotFound(c, layout);
  const page = parsePageNumber(c.req.query('page'));
  const pageSize = settingInt(settings, 'blog_page_size', 6, 1, 24);
  const data = await listPosts(db, { publicOnly: true, categorySlug: slug, page, pageSize });
  const basePath = `/blog/category/${category.slug}`;
  const canonicalPath = page > 1 ? `${basePath}?page=${page}` : basePath;
  const title = withSiteSuffix(`دسته‌بندی ${category.name}${pageSuffix(page)}`, settings);
  const description = category.description || `مطالب دسته‌بندی «${category.name}» در وبلاگ ${settings.site_name}.`;
  const meta = buildMeta(
    {
      title,
      description,
      path: canonicalPath,
      robots: data.total === 0 ? 'noindex,follow' : 'index,follow',
      ogImage: mediaPublicUrl(settings.default_og_media_id || null),
    },
    settings
  );
  const crumbs: Crumb[] = [
    { name: 'صفحه اصلی', path: '/' },
    { name: 'وبلاگ', path: '/blog' },
    { name: category.name, path: basePath },
  ];
  if (page > 1) crumbs.push({ name: `صفحه ${page}`, path: canonicalPath });
  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({ type: 'CollectionPage', name: title, description, path: canonicalPath }),
        breadcrumbJsonLd(crumbs),
      ],
      settings
    ),
  ];
  return renderDoc(
    c,
    layout,
    { meta, currentPath: '/blog', jsonLd },
    <BlogIndexPage
      data={data}
      settings={settings}
      activeCategory={{ name: category.name, slug: category.slug }}
      categories={sidebar.categories}
      categoryCounts={sidebar.categoryCounts}
      tags={sidebar.tags}
      heading={`دسته‌بندی: ${category.name}`}
      description={description}
      eyebrow="دسته‌بندی مطالب"
      crumbs={crumbs}
      basePath={basePath}
    />
  );
});

publicRoutes.get('/blog/tag/:slug', async (c) => {
  const db = c.env.DB;
  const slug = c.req.param('slug');
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const sidebar = await blogSidebarData(db);
  const tag = sidebar.tags.find((t) => t.slug === slug);
  if (!tag) return renderNotFound(c, layout);
  const page = parsePageNumber(c.req.query('page'));
  const pageSize = settingInt(settings, 'blog_page_size', 6, 1, 24);
  const data = await listPosts(db, { publicOnly: true, tagSlug: slug, page, pageSize });
  const basePath = `/blog/tag/${tag.slug}`;
  const canonicalPath = page > 1 ? `${basePath}?page=${page}` : basePath;
  const title = withSiteSuffix(`برچسب ${tag.name}${pageSuffix(page)}`, settings);
  const description = `مطالب وبلاگ ${settings.site_name} با برچسب «${tag.name}».`;
  const meta = buildMeta(
    {
      title,
      description,
      path: canonicalPath,
      robots: data.total === 0 ? 'noindex,follow' : 'index,follow',
      ogImage: mediaPublicUrl(settings.default_og_media_id || null),
    },
    settings
  );
  const crumbs: Crumb[] = [
    { name: 'صفحه اصلی', path: '/' },
    { name: 'وبلاگ', path: '/blog' },
    { name: `برچسب ${tag.name}`, path: basePath },
  ];
  if (page > 1) crumbs.push({ name: `صفحه ${page}`, path: canonicalPath });
  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({ type: 'CollectionPage', name: title, description, path: canonicalPath }),
        breadcrumbJsonLd(crumbs),
      ],
      settings
    ),
  ];
  return renderDoc(
    c,
    layout,
    { meta, currentPath: '/blog', jsonLd },
    <BlogIndexPage
      data={data}
      settings={settings}
      activeTag={{ name: tag.name, slug: tag.slug }}
      categories={sidebar.categories}
      categoryCounts={sidebar.categoryCounts}
      tags={sidebar.tags}
      heading={`برچسب: ${tag.name}`}
      description={description}
      eyebrow="برچسب مطالب"
      crumbs={crumbs}
      basePath={basePath}
    />
  );
});

publicRoutes.get('/blog/:slug', async (c) => {
  const db = c.env.DB;
  const slug = c.req.param('slug');
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const post = await getPostBySlug(db, slug, true);
  if (!post) return renderNotFound(c, layout);
  const [markdown, related] = await Promise.all([Promise.resolve(renderMarkdown(post.content_md)), getRelatedPosts(db, post, 3)]);
  const path = `/blog/${post.slug}`;
  const description = post.seo_description || post.excerpt || `مطلبی از وبلاگ ${settings.site_name}.`;
  const meta = buildMeta(
    {
      title: post.seo_title || withSiteSuffix(post.title, settings),
      description,
      path,
      canonicalOverride: post.canonical_url || undefined,
      ogTitle: post.og_title || undefined,
      ogDescription: post.og_description || undefined,
      ogImage: ogFor(post.og_image_id || post.featured_image_id, settings),
      ogImageAlt: post.featured_image_alt || post.title,
      type: 'article',
      robots: post.robots,
      publishedTime: post.published_at,
      modifiedTime: post.updated_at,
      author: post.author_name || settings.default_author,
    },
    settings
  );
  const image = post.og_image_id
    ? mediaPublicUrl(post.og_image_id)
    : post.featured_image_id
      ? mediaPublicUrl(post.featured_image_id)
      : mediaPublicUrl(settings.default_og_media_id || null);
  const jsonLd = [
    graphJsonLd(
      [
        {
          '@type': 'BlogPosting',
          '@id': `${absoluteUrl(path)}#article`,
          headline: post.title,
          description,
          image: [image],
          datePublished: post.published_at,
          dateModified: post.updated_at,
          inLanguage: 'fa-IR',
          author: { '@type': 'Person', name: post.author_name || settings.default_author },
          publisher: { '@id': `${SITE_URL}/#organization` },
          mainEntityOfPage: { '@type': 'WebPage', '@id': absoluteUrl(path) },
          ...(post.category_name ? { articleSection: post.category_name } : {}),
          ...(post.tags && post.tags.length ? { keywords: post.tags.map((t) => t.name).join(', ') } : {}),
          wordCount: markdown.wordCount,
        },
        breadcrumbJsonLd([
          { name: 'صفحه اصلی', path: '/' },
          { name: 'وبلاگ', path: '/blog' },
          ...(post.category_name && post.category_slug ? [{ name: post.category_name, path: `/blog/category/${post.category_slug}` }] : []),
          { name: post.title, path },
        ]),
      ],
      settings
    ),
  ];
  return renderDoc(
    c,
    layout,
    { meta, currentPath: '/blog', jsonLd, bodyClass: 'is-article' },
    <BlogPostPage post={post} markdown={markdown} related={related} settings={settings} />
  );
});

// ---------------------------------------------------------------------------
// Contact
// ---------------------------------------------------------------------------
publicRoutes.get('/contact', async (c) => {
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  const sent = c.req.query('sent') === '1';
  const description =
    'ارتباط با نکسوریوم از طریق تلفن، واتس‌اپ، اینستاگرام، تلگرام، بله یا فرم ارتباط با ما برای ارسال پیشنهادات، انتقادات و درخواست‌های همکاری.';
  const meta = buildMeta(
    {
      title: withSiteSuffix('ارتباط با ما', settings),
      description,
      path: '/contact',
      ogImage: mediaPublicUrl(settings.default_og_media_id || null),
    },
    settings
  );
  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({ type: 'ContactPage', name: 'ارتباط با ما', description, path: '/contact' }),
        breadcrumbJsonLd([
          { name: 'صفحه اصلی', path: '/' },
          { name: 'ارتباط با ما', path: '/contact' },
        ]),
      ],
      settings
    ),
  ];
  return renderDoc(c, layout, { meta, currentPath: '/contact', jsonLd }, <ContactPage settings={settings} sent={sent} />);
});

publicRoutes.post('/contact', async (c) => {
  const db = c.env.DB;
  const layout = await loadLayoutData(c);
  const { settings } = layout;
  let raw: Record<string, unknown> = {};
  try {
    const body = await c.req.parseBody();
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === 'string') raw[key] = value;
    }
  } catch {
    raw = {};
  }
  const result = await submitContact(db, raw, getClientIp(c.req.raw.headers));
  if (result.ok) {
    return c.redirect('/contact?sent=1#contact-form', 303);
  }
  const description = 'ارتباط با نکسوریوم از طریق فرم ارتباط با ما.';
  const meta = buildMeta(
    {
      title: withSiteSuffix('ارتباط با ما', settings),
      description,
      path: '/contact',
      robots: result.status === 429 ? 'noindex,follow' : 'index,follow',
    },
    settings
  );
  return c.html(
    withDoctype(
      <Layout settings={settings} meta={meta} currentPath="/contact" footerPages={layout.footerPages}>
        <ContactPage
          settings={settings}
          values={{
            name: typeof raw.name === 'string' ? raw.name : '',
            phone: typeof raw.phone === 'string' ? raw.phone : '',
            email: typeof raw.email === 'string' ? raw.email : '',
            subject: typeof raw.subject === 'string' ? raw.subject : '',
            message: typeof raw.message === 'string' ? raw.message : '',
          }}
          errors={result.fields ?? {}}
          formError={result.error}
        />
      </Layout>
    ),
    result.status as 400 | 409 | 422 | 429
  );
});

// ---------------------------------------------------------------------------
// Custom pages (root-level clean URLs, registered after all system routes)
// ---------------------------------------------------------------------------
publicRoutes.get('/:slug', async (c, next) => {
  const slug = c.req.param('slug');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return next();
  const db = c.env.DB;
  const layout = await loadLayoutData(c);
  const page = await getPageBySlug(db, slug, true);
  if (!page) return next();
  const markdown = renderMarkdown(page.content_md);
  return renderCustomPage(c, layout, page, markdown);
});

function renderCustomPage(
  c: Context<AppEnv>,
  layout: LayoutData,
  page: PageItem,
  markdown: ReturnType<typeof renderMarkdown>
) {
  const { settings } = layout;
  const path = `/${page.slug}`;
  const description = page.seo_description || page.excerpt || `${page.title} — ${settings.site_name}`;
  const meta = buildMeta(
    {
      title: page.seo_title || withSiteSuffix(page.title, settings),
      description,
      path,
      canonicalOverride: page.canonical_url || undefined,
      ogTitle: page.og_title || undefined,
      ogDescription: page.og_description || undefined,
      ogImage: ogFor(page.og_image_id || page.featured_image_id, settings),
      ogImageAlt: page.featured_image_alt || page.title,
      robots: page.robots,
      modifiedTime: page.updated_at,
    },
    settings
  );
  const jsonLd = [
    graphJsonLd(
      [
        webPageJsonLd({ name: page.title, description, path }),
        breadcrumbJsonLd([
          { name: 'صفحه اصلی', path: '/' },
          { name: page.title, path },
        ]),
      ],
      settings
    ),
  ];
  return renderDoc(c, layout, { meta, currentPath: path, jsonLd }, <CustomPage page={page} markdown={markdown} settings={settings} />);
}

async function renderNotFound(c: Context<AppEnv>, existingLayout?: LayoutData) {
  const layout = existingLayout ?? (await loadLayoutData(c));
  const meta = buildMeta(
    {
      title: `صفحه پیدا نشد | ${layout.settings.site_name}`,
      description: 'صفحه مورد نظر یافت نشد.',
      path: '/404',
      robots: 'noindex,follow',
    },
    layout.settings
  );
  return c.html(
    withDoctype(
      <Layout settings={layout.settings} meta={meta} currentPath="" footerPages={layout.footerPages}>
        <NotFoundPage settings={layout.settings} />
        <CtaSection settings={layout.settings} />
      </Layout>
    ),
    404
  );
}

export { renderNotFound, loadLayoutData };

// ---------------------------------------------------------------------------
// Media delivery (BLOB from D1 or redirect for external URL media)
// ---------------------------------------------------------------------------
export const mediaRoutes = new Hono<AppEnv>();

mediaRoutes.get('/media/:id', async (c) => {
  const id = c.req.param('id');
  if (!/^[a-zA-Z0-9_-]{6,40}$/.test(id)) return c.text('تصویر یافت نشد.', 404);
  const media = await getMediaForDelivery(c.env.DB, id);
  if (!media) return c.text('تصویر یافت نشد.', 404);

  if (media.source === 'url') {
    if (!media.url) return c.text('تصویر یافت نشد.', 404);
    return new Response(null, {
      status: 302,
      headers: {
        Location: media.url,
        'Cache-Control': 'public, max-age=300',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  const bytes = toUint8Array(media.data);
  if (!bytes || bytes.length === 0) return c.text('تصویر یافت نشد.', 404);

  const etag = `"${media.id}-${(media.content_hash || 'img').slice(0, 16)}"`;
  const ifNoneMatch = c.req.header('if-none-match') ?? '';
  const baseHeaders: Record<string, string> = {
    ETag: etag,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'cross-origin',
  };
  if (ifNoneMatch && (ifNoneMatch === etag || ifNoneMatch.includes(etag))) {
    return new Response(null, { status: 304, headers: baseHeaders });
  }

  const contentType = ['image/jpeg', 'image/png', 'image/webp'].includes(media.mime_type) ? media.mime_type : 'application/octet-stream';
  return new Response(bytes as unknown as BodyInit, {
    status: 200,
    headers: {
      ...baseHeaders,
      'Content-Type': contentType,
      'Content-Length': String(bytes.length),
      'Content-Disposition': 'inline',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
});

// ---------------------------------------------------------------------------
// sitemap.xml, robots.txt, RSS
// ---------------------------------------------------------------------------
export const seoRoutes = new Hono<AppEnv>();

seoRoutes.get('/sitemap.xml', async (c) => {
  const db = c.env.DB;
  const [entries, categories] = await Promise.all([getSitemapEntries(db), listCategories(db, 'post')]);
  const urls: string[] = [];
  for (const entry of entries) {
    const loc = absoluteUrl(entry.path);
    const lastmod = entry.lastmod ? new Date(entry.lastmod).toISOString() : '';
    urls.push(`  <url><loc>${xmlEscape(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`);
  }
  for (const cat of categories) {
    urls.push(`  <url><loc>${xmlEscape(absoluteUrl(`/blog/category/${cat.slug}`))}</loc></url>`);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  });
});

seoRoutes.get('/robots.txt', () => {
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /contact?',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
});

async function rssResponse(c: Context<AppEnv>) {
  const db = c.env.DB;
  const [settings, posts] = await Promise.all([getSettings(db), getLatestPosts(db, 30)]);
  const items = posts
    .map((post: BlogPost) => {
      const link = absoluteUrl(`/blog/${post.slug}`);
      return [
        '    <item>',
        `      <title>${xmlEscape(post.title)}</title>`,
        `      <link>${xmlEscape(link)}</link>`,
        `      <guid isPermaLink="true">${xmlEscape(link)}</guid>`,
        `      <pubDate>${toRfc822(post.published_at)}</pubDate>`,
        `      <dc:creator>${xmlEscape(post.author_name || settings.default_author)}</dc:creator>`,
        ...(post.category_name ? [`      <category>${xmlEscape(post.category_name)}</category>`] : []),
        `      <description>${xmlEscape(post.excerpt || post.title)}</description>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>وبلاگ ${xmlEscape(settings.site_name)}</title>
    <link>${absoluteUrl('/blog')}</link>
    <atom:link href="${absoluteUrl('/rss.xml')}" rel="self" type="application/rss+xml" />
    <description>${xmlEscape(BLOG_DESCRIPTION)}</description>
    <language>fa-IR</language>
    <lastBuildDate>${toRfc822(posts[0]?.published_at ?? new Date().toISOString())}</lastBuildDate>
${items}
  </channel>
</rss>
`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600, s-maxage=600',
    },
  });
}

seoRoutes.get('/rss.xml', rssResponse);
seoRoutes.get('/feed', rssResponse);

export { formatDateFa, organizationJsonLd };
