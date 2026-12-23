import { SITE_URL } from '../shared/constants';
import type { SiteSettings } from '../shared/types';

export type MetaType = 'website' | 'article' | 'product' | 'profile';

export interface MetaInput {
  title: string;
  description: string;
  /** Canonical path (may include query string) or absolute URL. */
  path: string;
  /** Explicit canonical override from content settings (absolute or root-relative). */
  canonicalOverride?: string;
  ogImage?: string | null;
  ogImageAlt?: string;
  /** Optional Open Graph overrides; fall back to title/description. */
  ogTitle?: string;
  ogDescription?: string;
  type?: MetaType;
  robots?: string;
  siteName?: string;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  author?: string | null;
}

export interface MetaTags {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogImageAlt: string;
  ogType: MetaType;
  siteName: string;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  author?: string | null;
}

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  if (!pathOrUrl.startsWith('/')) return `${SITE_URL}/${pathOrUrl}`;
  return `${SITE_URL}${pathOrUrl}`;
}

export function mediaPublicUrl(id: string | null | undefined, fallback = '/og-default.png'): string {
  return absoluteUrl(id ? `/media/${id}` : fallback);
}

/** Resolves an explicit canonical override; falls back to the page's own path. */
export function resolveCanonical(canonicalOverride: string | undefined | null, path: string): string {
  if (canonicalOverride && canonicalOverride.trim()) {
    return absoluteUrl(canonicalOverride.trim());
  }
  return absoluteUrl(path);
}

export function buildMeta(input: MetaInput, settings?: SiteSettings): MetaTags {
  const siteName = input.siteName ?? settings?.site_name ?? 'نکسوریوم';
  const fallbackOg = mediaPublicUrl(settings?.default_og_media_id || null);
  const ogImage = input.ogImage ? absoluteUrl(input.ogImage) : fallbackOg;
  return {
    title: input.title,
    description: input.description,
    canonical: resolveCanonical(input.canonicalOverride, input.path),
    robots: input.robots ?? 'index,follow',
    ogTitle: input.ogTitle?.trim() || input.title,
    ogDescription: input.ogDescription?.trim() || input.description,
    ogImage,
    ogImageAlt: input.ogImageAlt ?? input.title,
    ogType: input.type ?? 'website',
    siteName,
    publishedTime: input.publishedTime ?? null,
    modifiedTime: input.modifiedTime ?? null,
    author: input.author ?? null,
  };
}

/** Formats a page title with the site suffix unless it already contains it. */
export function withSiteSuffix(title: string, settings: SiteSettings): string {
  const t = title.trim();
  if (!t) return settings.default_seo_title;
  if (t.includes(settings.site_name) || t.includes(settings.brand_name_en)) return t;
  return `${t} | ${settings.site_name}`;
}

// ---------------------------------------------------------------------------
// JSON-LD builders
// ---------------------------------------------------------------------------
export function organizationJsonLd(settings: SiteSettings): Record<string, unknown> {
  const sameAs = [settings.instagram, settings.telegram, settings.whatsapp, settings.bale].filter(Boolean);
  const org: Record<string, unknown> = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: settings.site_name,
    alternateName: [settings.brand_name_en, 'Nexorium'].filter((v, i, a) => v && a.indexOf(v) === i),
    url: `${SITE_URL}/`,
    slogan: settings.slogan_en || settings.tagline_fa,
    description: settings.default_seo_description,
    email: undefined,
  };
  if (settings.logo_media_id) org.logo = mediaPublicUrl(settings.logo_media_id);
  if (sameAs.length) org.sameAs = sameAs;
  if (settings.phone) org.contactPoint = [{ '@type': 'ContactPoint', telephone: `+98${settings.phone.replace(/^0/, '')}`, contactType: 'customer service', availableLanguage: ['fa'] }];
  return org;
}

export function websiteJsonLd(settings: SiteSettings): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: settings.site_name,
    alternateName: settings.brand_name_en,
    url: `${SITE_URL}/`,
    inLanguage: 'fa-IR',
    publisher: { '@id': `${SITE_URL}/#organization` },
  };
}

export function graphJsonLd(nodes: Array<Record<string, unknown>>, settings?: SiteSettings): Record<string, unknown> {
  const list = [...nodes];
  if (settings) {
    list.unshift(organizationJsonLd(settings));
  }
  return {
    '@context': 'https://schema.org',
    '@graph': list.map((n) => {
      // Remove undefined values so JSON-LD stays clean.
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(n)) if (v !== undefined && v !== null && v !== '') clean[k] = v;
      return clean;
    }),
  };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(items: Crumb[]): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function webPageJsonLd(input: {
  type?: string;
  name: string;
  description: string;
  path: string;
  inLanguage?: string;
  primaryImageOfPage?: string;
}): Record<string, unknown> {
  return {
    '@type': input.type ?? 'WebPage',
    '@id': `${absoluteUrl(input.path)}#webpage`,
    url: absoluteUrl(input.path),
    name: input.name,
    description: input.description,
    inLanguage: input.inLanguage ?? 'fa-IR',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    primaryImageOfPage: input.primaryImageOfPage ? { '@type': 'ImageObject', url: input.primaryImageOfPage } : undefined,
  };
}

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------
export function formatDateFa(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Asia/Tehran',
    }).format(date);
  } catch {
    try {
      return new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Tehran' }).format(date);
    } catch {
      return iso.slice(0, 10);
    }
  }
}

export function faYear(): string {
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', timeZone: 'Asia/Tehran' }).format(new Date());
  } catch {
    return '۱۴۰۵';
  }
}

export function toRfc822(iso: string | null | undefined): string {
  if (!iso) return new Date().toUTCString();
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}
