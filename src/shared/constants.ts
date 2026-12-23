import type { RobotsSetting, SiteSettings } from './types';

export const SITE_URL = 'https://nexorium.ir';
export const SITE_NAME_FA = 'نکسوریوم';
export const SITE_NAME_EN = 'Nexorium';
export const MEDIA_MAX_BYTES = 512 * 1024; // 512 KB application-level limit
export const MEDIA_ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const ADMIN_SESSION_HOURS = 12;
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_IMAGE_DIMENSION = 6000;

export const CONTACT_NOTICE =
  'توجه: فرم ارتباط با ما صرفاً برای ارسال پیشنهادات، انتقادات و درخواست‌های همکاری در نظر گرفته شده است. پس از بررسی پیام، در صورت نیاز از طریق شماره تلفن ثبت‌شده با شما تماس خواهیم گرفت.';

export const CONTACT_SUCCESS_MESSAGE =
  'پیام شما با موفقیت ثبت شد. پس از بررسی، در صورت نیاز با شما تماس خواهیم گرفت.';

/** Slugs that cannot be used for custom pages because they collide with system routes. */
export const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'about',
  'services',
  'products',
  'projects',
  'blog',
  'contact',
  'media',
  'sitemap.xml',
  'robots.txt',
  'rss.xml',
  'feed',
  'favicon.ico',
  'favicon.svg',
  'favicon-32.png',
  'apple-touch-icon.png',
  'og-default.png',
  'site.webmanifest',
  'css',
  'js',
  'fonts',
  'images',
  'assets',
  'index.html',
  '_routes.json',
  '_headers',
  'search',
  'login',
  'setup',
  'dashboard',
  'tag',
  'category',
  'page',
  'static',
  'well-known',
]);

export const DEFAULT_SETTINGS: SiteSettings = {
  site_name: 'نکسوریوم',
  brand_name_en: 'Nexorium',
  slogan_en: 'Technology Beyond Limits.',
  tagline_fa: 'توسعه فناوری، خلق راهکار، ساخت آینده.',
  logo_media_id: '',
  favicon_media_id: '',
  default_seo_title: 'Nexorium | مجموعه فناوری، نرم‌افزار و مهندسی',
  default_seo_description:
    'نکسوریوم؛ توسعه راهکارهای نرم‌افزاری، طراحی و تولید تجهیزات الکترونیکی، سیستم‌های هوشمند و ارائه خدمات تخصصی فناوری خودرو.',
  default_og_media_id: '',
  phone: '09993019669',
  whatsapp: 'https://wa.me/989993019669',
  instagram: 'https://instagram.com/nexorium.ir',
  telegram: 'https://t.me/Nexorium_IR',
  bale: 'https://ble.ir/Nexorium_IR',
  footer_description:
    'نکسوریوم مجموعه‌ای فناورانه با تمرکز بر توسعه نرم‌افزار، مهندسی الکترونیک و فناوری خودرو است که فناوری را به راهکارهایی کاربردی برای افراد و کسب‌وکارها تبدیل می‌کند.',
  copyright_text: 'تمامی حقوق مادی و معنوی برای نکسوریوم محفوظ است.',
  default_author: 'تیم نکسوریوم',
  blog_page_size: '6',
  products_page_size: '9',
  home_featured_products: '4',
  home_featured_projects: '3',
  home_blog_count: '3',
};

export const ROBOTS_OPTIONS: Array<{ value: RobotsSetting; label: string }> = [
  { value: 'index,follow', label: 'ایندکس شود / لینک‌ها دنبال شوند (پیش‌فرض)' },
  { value: 'index,nofollow', label: 'ایندکس شود / لینک‌ها دنبال نشوند' },
  { value: 'noindex,follow', label: 'ایندکس نشود / لینک‌ها دنبال شوند' },
  { value: 'noindex,nofollow', label: 'ایندکس نشود / لینک‌ها دنبال نشوند' },
];

export const SERVICE_DIVISIONS = [
  {
    slug: 'digital',
    path: '/services/digital',
    brand: 'Nexorium Digital',
    title: 'فناوری و راهکارهای نرم‌افزاری',
    short: 'توسعه وب، اپلیکیشن و پلتفرم‌های اختصاصی',
    icon: 'code',
  },
  {
    slug: 'electronics',
    path: '/services/electronics',
    brand: 'Nexorium Electronics',
    title: 'مهندسی الکترونیک و سیستم‌های هوشمند',
    short: 'طراحی مدار، سیستم‌های Embedded و تجهیزات الکترونیکی',
    icon: 'cpu',
  },
  {
    slug: 'automotive',
    path: '/services/automotive',
    brand: 'Nexorium Automotive',
    title: 'فناوری و مهندسی خودرو',
    short: 'الکترونیک خودرو، ECU، ABS و عیب‌یابی تخصصی',
    icon: 'car',
  },
  {
    slug: 'nexo-service',
    path: '/services/nexo-service',
    brand: 'Nexo Service',
    title: 'خدمات تخصصی نرم‌افزار موبایل',
    short: 'زیرمجموعه تخصصی خدمات نرم‌افزاری تلفن‌های هوشمند',
    icon: 'smartphone',
  },
] as const;
