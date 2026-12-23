// Shared domain types used by both the server (Pages Functions) and the admin SPA.

export type ContentStatus = 'draft' | 'published';
export type CategoryKind = 'product' | 'project' | 'post' | 'page';
export type RobotsSetting = 'index,follow' | 'index,nofollow' | 'noindex,follow' | 'noindex,nofollow';
export type MessageStatus = 'new' | 'read' | 'handled' | 'archived';

export interface Category {
  id: number;
  name: string;
  slug: string;
  kind: CategoryKind;
  description: string;
  created_at: string;
  updated_at: string;
  usage_count?: number;
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
  created_at?: string;
  updated_at?: string;
  usage_count?: number;
}

export interface MediaItem {
  id: string;
  source: 'upload' | 'url';
  original_filename: string;
  mime_type: string;
  size_bytes: number;
  width: number;
  height: number;
  alt_text: string;
  url: string | null;
  content_hash: string;
  created_at: string;
  updated_at: string;
  /** 1 when binary data is stored in D1 (never returned to clients). */
  has_data: number;
  usage_count?: number;
}

export interface SeoFields {
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_id: string | null;
  robots: RobotsSetting;
}

export interface ContentBase extends SeoFields {
  id: number;
  title: string;
  slug: string;
  content_md: string;
  status: ContentStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product extends ContentBase {
  short_description: string;
  featured_image_id: string | null;
  featured_image_alt: string | null;
  gallery: string[];
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  features: string[];
  store_url: string;
  is_featured: number;
}

export interface Project extends ContentBase {
  summary: string;
  project_url: string;
  image_id: string | null;
  image_alt: string | null;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  project_status: string;
  is_featured: number;
}

export interface BlogPost extends ContentBase {
  excerpt: string;
  featured_image_id: string | null;
  featured_image_alt: string | null;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  author_name: string;
  is_featured: number;
  tags?: Tag[];
}

export interface PageItem extends ContentBase {
  excerpt: string;
  featured_image_id: string | null;
  featured_image_alt: string | null;
}

export interface ProductInput {
  title: string;
  slug: string;
  short_description: string;
  content_md: string;
  featured_image_id: string | null;
  gallery: string[];
  category_id: number | null;
  features: string[];
  store_url: string;
  status: ContentStatus;
  is_featured: boolean;
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_id: string | null;
  robots: RobotsSetting;
  published_at: string | null;
}

export interface ProjectInput {
  title: string;
  slug: string;
  summary: string;
  content_md: string;
  project_url: string;
  image_id: string | null;
  category_id: number | null;
  project_status: string;
  status: ContentStatus;
  is_featured: boolean;
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_id: string | null;
  robots: RobotsSetting;
  published_at: string | null;
}

export interface PostInput {
  title: string;
  slug: string;
  excerpt: string;
  content_md: string;
  featured_image_id: string | null;
  category_id: number | null;
  author_name: string;
  tag_ids: number[];
  status: ContentStatus;
  is_featured: boolean;
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_id: string | null;
  robots: RobotsSetting;
  published_at: string | null;
}

export interface PageInput {
  title: string;
  slug: string;
  excerpt: string;
  content_md: string;
  featured_image_id: string | null;
  status: ContentStatus;
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_id: string | null;
  robots: RobotsSetting;
  published_at: string | null;
}

export interface ContactMessage {
  id: number;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: MessageStatus;
  created_at: string;
  updated_at: string;
}

export interface AdminProfile {
  id: number;
  username: string;
  display_name: string;
  last_login_at: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: number;
  admin_id: number | null;
  admin_name?: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  created_at: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardData {
  stats: {
    publishedProducts: number;
    draftProducts: number;
    projects: number;
    publishedPosts: number;
    draftPosts: number;
    pages: number;
    newMessages: number;
    mediaCount: number;
  };
  recentMessages: ContactMessage[];
  recentContent: Array<{
    type: 'product' | 'project' | 'post' | 'page';
    id: number;
    title: string;
    slug: string;
    status: ContentStatus;
    updated_at: string;
  }>;
  recentActivity: ActivityLog[];
}

export type SettingsKey =
  | 'site_name'
  | 'brand_name_en'
  | 'slogan_en'
  | 'tagline_fa'
  | 'logo_media_id'
  | 'favicon_media_id'
  | 'default_seo_title'
  | 'default_seo_description'
  | 'default_og_media_id'
  | 'phone'
  | 'whatsapp'
  | 'instagram'
  | 'telegram'
  | 'bale'
  | 'footer_description'
  | 'copyright_text'
  | 'default_author'
  | 'blog_page_size'
  | 'products_page_size'
  | 'home_featured_products'
  | 'home_featured_projects'
  | 'home_blog_count';

export type SiteSettings = Record<SettingsKey, string>;

export interface SetupStatus {
  needsSetup: boolean;
  setupEnabled: boolean;
}

export interface MeResponse {
  admin: AdminProfile;
  csrfToken: string;
}
