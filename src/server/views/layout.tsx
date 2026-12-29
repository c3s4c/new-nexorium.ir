/** @jsxImportSource react */
import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SiteSettings } from '../../shared/types';
import { SvgIcon } from '../../shared/iconmcp';
import { DIVISIONS } from '../content';
import { N_MARK_SVG } from '../icons';
import type { MetaTags } from '../seo';
import { faYear } from '../seo';
import { serializeJsonLd } from '../util';

export function Icon({ name, cls = '' }: { name: string; cls?: string }) {
  return (
    <span className={`ico ${cls}`.trim()}>
      <SvgIcon name={name} size="1em" />
    </span>
  );
}

export interface FooterPageLink {
  title: string;
  slug: string;
}

export interface SocialLink {
  key: string;
  label: string;
  href: string;
  icon: string;
  external: boolean;
  handle?: string;
}

export function getSocialLinks(settings: SiteSettings): SocialLink[] {
  const links: SocialLink[] = [];
  if (settings.phone) {
    links.push({ key: 'phone', label: 'تلفن', href: `tel:${settings.phone}`, icon: 'phone', external: false });
  }
  if (settings.whatsapp) {
    links.push({ key: 'whatsapp', label: 'واتس‌اپ', href: settings.whatsapp, icon: 'whatsapp', external: true });
  }
  if (settings.instagram) {
    links.push({ key: 'instagram', label: 'اینستاگرام', href: settings.instagram, icon: 'instagram', external: true });
  }
  if (settings.telegram) {
    links.push({ key: 'telegram', label: 'تلگرام', href: settings.telegram, icon: 'send', external: true });
  }
  if (settings.bale) {
    links.push({ key: 'bale', label: 'بله', href: settings.bale, icon: 'chat', external: true });
  }
  return links;
}

const NAV_ITEMS: Array<{ href: string; label: string; children?: boolean }> = [
  { href: '/', label: 'صفحه اصلی' },
  { href: '/services', label: 'خدمات و تخصص‌ها', children: true },
  { href: '/products', label: 'محصولات' },
  { href: '/projects', label: 'پروژه‌ها' },
  { href: '/blog', label: 'وبلاگ' },
  { href: '/about', label: 'درباره ما' },
  { href: '/contact', label: 'ارتباط با ما' },
];

function isActive(currentPath: string, href: string): boolean {
  if (href === '/') return currentPath === '/' || currentPath === '';
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

function Header({ settings, currentPath }: { settings: SiteSettings; currentPath: string }) {
  return (
    <header className="site-header" id="site-header">
      <div className="container header-inner">
        <a className="brand" href="/">
          {settings.logo_media_id ? (
            <img className="brand-logo" src={`/media/${settings.logo_media_id}`} alt={settings.site_name} width={160} height={44} />
          ) : (
            <>
              <span className="brand-mark" dangerouslySetInnerHTML={{ __html: N_MARK_SVG }} />
              <span className="brand-text">
                <span className="brand-en" dir="ltr">
                  {settings.brand_name_en}
                </span>
                <span className="brand-fa">{settings.site_name}</span>
              </span>
            </>
          )}
        </a>

        <nav className="main-nav" aria-label="ناوبری اصلی">
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => (
              <li key={item.href} className={item.children ? 'has-sub' : ''}>
                <a
                  href={item.href}
                  className={isActive(currentPath, item.href) ? 'active' : ''}
                  aria-current={isActive(currentPath, item.href) ? 'page' : undefined}
                >
                  {item.label}
                  {item.children ? <Icon name="chevron-down" cls="nav-caret" /> : null}
                </a>
                {item.children ? (
                  <ul className="submenu">
                    {DIVISIONS.map((d) => (
                      <li key={d.slug}>
                        <a href={d.path} className={currentPath === d.path ? 'active' : ''}>
                          <span className={`submenu-ico ${d.theme.includes('nexo') ? 'is-nexo' : ''}`}>
                            <Icon name={d.icon} />
                          </span>
                          <span className="submenu-text">
                            <span className="submenu-brand" dir="ltr">
                              {d.brand}
                            </span>
                            <span className="submenu-title">{d.title}</span>
                          </span>
                        </a>
                      </li>
                    ))}
                    <li className="submenu-all">
                      <a href="/services">
                        مشاهده همه حوزه‌ها <Icon name="arrow-left" />
                      </a>
                    </li>
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          <a className="btn btn-primary btn-sm" href="/contact">
            شروع همکاری
          </a>
        </div>

        <details className="mobile-nav" id="mobile-nav">
          <summary aria-label="باز کردن منوی ناوبری">
            <Icon name="menu" cls="menu-open" />
            <Icon name="x" cls="menu-close" />
            <span>منو</span>
          </summary>
          <div className="mobile-nav-panel">
            <ul className="mobile-nav-list">
              {NAV_ITEMS.filter((i) => !i.children).map((item) => (
                <li key={item.href}>
                  <a href={item.href} className={isActive(currentPath, item.href) ? 'active' : ''}>
                    {item.label}
                    <Icon name="chevron-left" />
                  </a>
                </li>
              ))}
            </ul>
            <div className="mobile-nav-group">
              <a className="mobile-group-title" href="/services">
                خدمات و تخصص‌ها
              </a>
              <ul>
                {DIVISIONS.map((d) => (
                  <li key={d.slug}>
                    <a href={d.path} className={currentPath === d.path ? 'active' : ''}>
                      <span className="submenu-ico">
                        <Icon name={d.icon} />
                      </span>
                      <span>{d.brand}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <a className="btn btn-primary btn-block" href="/contact">
              شروع همکاری
            </a>
          </div>
        </details>
      </div>
    </header>
  );
}

function Footer({ settings, footerPages }: { settings: SiteSettings; footerPages: FooterPageLink[] }) {
  const socials = getSocialLinks(settings);
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <a className="brand" href="/">
              <span className="brand-mark" dangerouslySetInnerHTML={{ __html: N_MARK_SVG }} />
              <span className="brand-text">
                <span className="brand-en" dir="ltr">
                  {settings.brand_name_en}
                </span>
                <span className="brand-fa">{settings.site_name}</span>
              </span>
            </a>
            <p className="footer-desc">{settings.footer_description}</p>
            <p className="footer-slogan" dir="ltr" lang="en">
              {settings.slogan_en}
            </p>
            <ul className="social-list" aria-label="شبکه‌های اجتماعی و راه‌های ارتباطی">
              {socials.map((s) => (
                <li key={s.key}>
                  <a
                    href={s.href}
                    aria-label={s.label}
                    title={s.label}
                    {...(s.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    <Icon name={s.icon} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h2 className="footer-title">دسترسی سریع</h2>
            <ul className="footer-links">
              <li>
                <a href="/">صفحه اصلی</a>
              </li>
              <li>
                <a href="/about">درباره ما</a>
              </li>
              <li>
                <a href="/products">محصولات</a>
              </li>
              <li>
                <a href="/projects">پروژه‌ها</a>
              </li>
              <li>
                <a href="/blog">وبلاگ</a>
              </li>
              <li>
                <a href="/contact">ارتباط با ما</a>
              </li>
              {footerPages.map((p) => (
                <li key={p.slug}>
                  <a href={`/${p.slug}`}>{p.title}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h2 className="footer-title">حوزه‌های تخصصی</h2>
            <ul className="footer-links">
              {DIVISIONS.map((d) => (
                <li key={d.slug}>
                  <a href={d.path}>{d.title}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h2 className="footer-title">ارتباط با نکسوریوم</h2>
            <ul className="footer-links footer-contact">
              {settings.phone ? (
                <li>
                  <a href={`tel:${settings.phone}`} dir="ltr">
                    <Icon name="phone" />
                    <span>{settings.phone}</span>
                  </a>
                </li>
              ) : null}
              {socials
                .filter((s) => s.key !== 'phone')
                .map((s) => (
                  <li key={s.key}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer">
                      <Icon name={s.icon} />
                      <span>{s.label}</span>
                    </a>
                  </li>
                ))}
            </ul>
            <p className="footer-tagline">{settings.tagline_fa}</p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {faYear()} {settings.site_name} — {settings.copyright_text}
          </p>
          <p className="footer-built">
            <span dir="ltr">{settings.brand_name_en}</span> · <span dir="ltr">{settings.slogan_en}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

export interface LayoutProps {
  settings: SiteSettings;
  meta: MetaTags;
  currentPath: string;
  footerPages: FooterPageLink[];
  jsonLd?: Array<Record<string, unknown>>;
  bodyClass?: string;
  children: ReactNode;
}

/** React renders the element tree to static HTML; the doctype is prefixed explicitly. */
export function withDoctype(doc: ReactElement): string {
  return `<!DOCTYPE html>${renderToStaticMarkup(doc)}`;
}

export function Layout({ settings, meta, currentPath, footerPages, jsonLd = [], bodyClass = '', children }: LayoutProps) {
  const faviconHref = settings.favicon_media_id ? `/media/${settings.favicon_media_id}` : '/favicon.svg';
  const appleIconHref = settings.favicon_media_id ? faviconHref : '/apple-touch-icon.png';
  return (
    <html lang="fa" dir="rtl" data-theme="light" data-astryx-theme="nexorium" data-astryx-theme-colors="">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{meta.title}</title>
        <meta name="description" content={meta.description} />
        <meta name="robots" content={meta.robots} />
        <link rel="canonical" href={meta.canonical} />
        <meta name="theme-color" content="#f7f8fa" />
        <meta name="color-scheme" content="light" />

        <meta property="og:locale" content="fa_IR" />
        <meta property="og:type" content={meta.ogType} />
        <meta property="og:site_name" content={meta.siteName} />
        <meta property="og:title" content={meta.ogTitle} />
        <meta property="og:description" content={meta.ogDescription} />
        <meta property="og:url" content={meta.canonical} />
        <meta property="og:image" content={meta.ogImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={meta.ogImageAlt} />
        {meta.ogType === 'article' ? (
          <>
            <meta property="article:published_time" content={meta.publishedTime ?? ''} />
            <meta property="article:modified_time" content={meta.modifiedTime ?? ''} />
            {meta.author ? <meta property="article:author" content={meta.author} /> : null}
          </>
        ) : null}

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={meta.ogTitle} />
        <meta name="twitter:description" content={meta.ogDescription} />
        <meta name="twitter:image" content={meta.ogImage} />
        <meta name="twitter:image:alt" content={meta.ogImageAlt} />

        <link rel="icon" href={faviconHref} type={settings.favicon_media_id ? undefined : 'image/svg+xml'} />
        <link rel="alternate icon" href="/favicon-32.png" type="image/png" />
        <link rel="apple-touch-icon" href={appleIconHref} />
        <link rel="manifest" href="/site.webmanifest" />

        <link rel="preload" href="/fonts/vazirmatn-arabic-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/vazirmatn-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="stylesheet" href="/css/astryx-reset.css?v=2" />
        <link rel="stylesheet" href="/css/astryx.css?v=2" />
        <link rel="stylesheet" href="/css/nexorium.css?v=2" />
        <link rel="stylesheet" href="/css/site.css?v=2" />
        <link rel="alternate" type="application/rss+xml" title={`وبلاگ ${settings.site_name}`} href="/rss.xml" />

        {jsonLd.map((obj, idx) => (
          <script key={idx} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(obj) }} />
        ))}
      </head>
      <body className={bodyClass}>
        <a className="skip-link" href="#main">
          پرش به محتوای اصلی
        </a>
        <Header settings={settings} currentPath={currentPath} />
        <main id="main">{children}</main>
        <Footer settings={settings} footerPages={footerPages} />
        <script src="/js/site.js" defer></script>
      </body>
    </html>
  );
}
