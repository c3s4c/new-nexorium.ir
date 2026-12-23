-- Nexorium — idempotent seed data
-- Safe to re-run: existing rows (matched by unique slug/key) are never overwritten,
-- so administrator edits are preserved. No credentials or secrets are stored here.

-- ---------------------------------------------------------------------------
-- Site settings
-- ---------------------------------------------------------------------------
INSERT OR IGNORE INTO site_settings (key, value) VALUES
  ('site_name', 'نکسوریوم'),
  ('brand_name_en', 'Nexorium'),
  ('slogan_en', 'Technology Beyond Limits.'),
  ('tagline_fa', 'توسعه فناوری، خلق راهکار، ساخت آینده.'),
  ('logo_media_id', ''),
  ('favicon_media_id', ''),
  ('default_seo_title', 'Nexorium | مجموعه فناوری، نرم‌افزار و مهندسی'),
  ('default_seo_description', 'نکسوریوم؛ توسعه راهکارهای نرم‌افزاری، طراحی و تولید تجهیزات الکترونیکی، سیستم‌های هوشمند و ارائه خدمات تخصصی فناوری خودرو.'),
  ('default_og_media_id', ''),
  ('phone', '09993019669'),
  ('whatsapp', 'https://wa.me/989993019669'),
  ('instagram', 'https://instagram.com/nexorium.ir'),
  ('telegram', 'https://t.me/Nexorium_IR'),
  ('bale', 'https://ble.ir/Nexorium_IR'),
  ('footer_description', 'نکسوریوم مجموعه‌ای فناورانه با تمرکز بر توسعه نرم‌افزار، مهندسی الکترونیک و فناوری خودرو است که فناوری را به راهکارهایی کاربردی برای افراد و کسب‌وکارها تبدیل می‌کند.'),
  ('copyright_text', 'تمامی حقوق مادی و معنوی برای نکسوریوم محفوظ است.'),
  ('default_author', 'تیم نکسوریوم'),
  ('blog_page_size', '6'),
  ('products_page_size', '9'),
  ('home_featured_products', '4'),
  ('home_featured_projects', '3'),
  ('home_blog_count', '3');

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
INSERT OR IGNORE INTO categories (name, slug, kind, description) VALUES
  ('الکترونیک خودرو', 'car-electronics', 'product', 'محصولات و تجهیزات الکترونیکی حوزه خودرو'),
  ('محصولات دیجیتال', 'digital-products', 'project', 'پروژه‌ها و سرویس‌های دیجیتال توسعه‌یافته در نکسوریوم'),
  ('پلتفرم ارتباطی', 'communication-platform', 'project', 'پروژه‌های حوزه ارتباطات و پیام‌رسانی'),
  ('الکترونیک', 'electronics', 'post', 'مقالات حوزه مهندسی الکترونیک و سیستم‌های Embedded'),
  ('توسعه محصول', 'product-development', 'post', 'مقالات حوزه طراحی و توسعه محصولات دیجیتال');

-- ---------------------------------------------------------------------------
-- Tags
-- ---------------------------------------------------------------------------
INSERT OR IGNORE INTO tags (name, slug) VALUES
  ('الکترونیک', 'electronics'),
  ('طراحی محصول', 'product-design'),
  ('توسعه نرم‌افزار', 'software-development'),
  ('تجربه کاربری', 'user-experience');

-- ---------------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------------
INSERT OR IGNORE INTO products
  (title, slug, short_description, content_md, category_id, features, store_url, status, is_featured, seo_title, seo_description, published_at)
SELECT
  'کیت فلاشر خودرو',
  'car-flasher-kit',
  'کیت الکترونیکی فلاشر خودرو، توسعه‌یافته برای ایجاد و شخصی‌سازی جلوه‌های نوری خودرو.',
  'کیت فلاشر خودرو یک کیت الکترونیکی توسعه‌یافته در نکسوریوم برای ایجاد و شخصی‌سازی جلوه‌های نوری خودرو است.

این کیت با رویکرد مهندسی و با تمرکز بر کاربرد واقعی در خودرو طراحی شده است. هدف از توسعه این محصول، فراهم کردن بستری برای شخصی‌سازی جلوه‌های نوری و استفاده از آن در پروژه‌های الکترونیکی خودرو است.

برای دریافت اطلاعات بیشتر درباره این محصول و شرایط تهیه آن، با تیم نکسوریوم در ارتباط باشید.',
  (SELECT id FROM categories WHERE slug = 'car-electronics'),
  '["توسعه‌یافته در نکسوریوم","برای ایجاد و شخصی‌سازی جلوه‌های نوری خودرو","قابل سفارشی‌سازی متناسب با نیاز پروژه"]',
  '',
  'published',
  1,
  'کیت فلاشر خودرو | نکسوریوم',
  'کیت الکترونیکی فلاشر خودرو، توسعه‌یافته در نکسوریوم برای ایجاد و شخصی‌سازی جلوه‌های نوری خودرو.',
  strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'car-flasher-kit');

INSERT OR IGNORE INTO products
  (title, slug, short_description, content_md, category_id, features, store_url, status, is_featured, seo_title, seo_description, published_at)
SELECT
  'دیاگ خودرو',
  'automotive-diagnostic-tool',
  'تجهیزات و راهکارهای عیب‌یابی الکترونیکی خودرو برای بررسی و تحلیل وضعیت سیستم‌های کنترلی.',
  'دیاگ خودرو مجموعه‌ای از تجهیزات و راهکارهای عیب‌یابی الکترونیکی خودرو در نکسوریوم است که برای بررسی و تحلیل وضعیت سیستم‌های کنترلی خودرو به کار می‌رود.

این محصول با هدف کمک به تشخیص بهتر وضعیت سیستم‌های الکترونیکی و کنترلی خودرو توسعه یافته است. اطلاعات تخصصی‌تر درباره این محصول و شرایط تهیه آن از طریق کانال‌های ارتباطی نکسوریوم در دسترس است.

برای دریافت اطلاعات بیشتر درباره این محصول و شرایط تهیه آن، با تیم نکسوریوم در ارتباط باشید.',
  (SELECT id FROM categories WHERE slug = 'car-electronics'),
  '["توسعه‌یافته در نکسوریوم","برای بررسی و تحلیل وضعیت سیستم‌های کنترلی","راهکار عیب‌یابی الکترونیکی خودرو"]',
  '',
  'published',
  1,
  'دیاگ خودرو | نکسوریوم',
  'تجهیزات و راهکارهای عیب‌یابی الکترونیکی خودرو برای بررسی و تحلیل وضعیت سیستم‌های کنترلی.',
  strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'automotive-diagnostic-tool');

-- ---------------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------------
INSERT OR IGNORE INTO projects
  (title, slug, summary, content_md, project_url, category_id, project_status, status, is_featured, seo_title, seo_description, published_at)
SELECT
  'NexoPaste',
  'nexopaste',
  'نکسو پیست یک سرویس دیجیتال برای ذخیره و اشتراک‌گذاری آسان متن و کد است که با هدف ساده‌تر کردن تبادل اطلاعات و اشتراک محتوای متنی توسعه یافته است.',
  'نکسو پیست یک سرویس دیجیتال برای ذخیره و اشتراک‌گذاری آسان متن و کد است که با هدف ساده‌تر کردن تبادل اطلاعات و اشتراک محتوای متنی توسعه یافته است.

این پروژه نمونه‌ای از رویکرد نکسوریوم در توسعه محصولات دیجیتال است؛ از طراحی تجربه کاربری تا پیاده‌سازی نرم‌افزار و ارائه سرویس آنلاین.

برای مشاهده و استفاده از این سرویس می‌توانید از طریق نشانی پروژه اقدام کنید.',
  'https://nexopaste.nexorium.ir/',
  (SELECT id FROM categories WHERE slug = 'digital-products'),
  'فعال',
  'published',
  1,
  'NexoPaste | پروژه‌های نکسوریوم',
  'نکسو پیست یک سرویس دیجیتال برای ذخیره و اشتراک‌گذاری آسان متن و کد است که در نکسوریوم توسعه یافته است.',
  strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE slug = 'nexopaste');

INSERT OR IGNORE INTO projects
  (title, slug, summary, content_md, project_url, category_id, project_status, status, is_featured, seo_title, seo_description, published_at)
SELECT
  'پرپر | Parpar',
  'parpar',
  'پرپر یک پروژه پیام‌رسانی با رویکردی متفاوت و تجربه‌ای الهام‌گرفته از ساختار ایمیل است؛ با تمرکز بر سازمان‌دهی ارتباطات و ایجاد بستری برای تبادل پیام‌ها.',
  'پرپر یک پروژه پیام‌رسانی با رویکردی متفاوت و تجربه‌ای الهام‌گرفته از ساختار ایمیل است؛ با تمرکز بر سازمان‌دهی ارتباطات و ایجاد بستری برای تبادل پیام‌ها.

این پروژه در حال حاضر در مرحله توسعه قرار دارد و جزئیات بیشتر درباره قابلیت‌ها و زمان عرضه آن پس از تکمیل مراحل توسعه اعلام خواهد شد.',
  '',
  (SELECT id FROM categories WHERE slug = 'communication-platform'),
  'در حال توسعه',
  'published',
  1,
  'پرپر | Parpar — پروژه‌های نکسوریوم',
  'پرپر یک پروژه پیام‌رسانی با رویکردی متفاوت و تجربه‌ای الهام‌گرفته از ساختار ایمیل است که در نکسوریوم در حال توسعه است.',
  strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE slug = 'parpar');

-- ---------------------------------------------------------------------------
-- Blog posts
-- ---------------------------------------------------------------------------
INSERT OR IGNORE INTO blog_posts
  (title, slug, excerpt, content_md, category_id, author_name, status, is_featured, seo_title, seo_description, published_at)
SELECT
  'چرا مهندسی الکترونیک در توسعه محصولات هوشمند اهمیت دارد؟',
  'electronics-engineering-in-smart-products',
  'نگاهی به نقش طراحی اصولی مدار، انتخاب قطعات و رویکرد مهندسی در ساخت محصولات الکترونیکی قابل اعتماد.',
  'طراحی یک محصول الکترونیکی تنها به انتخاب چند قطعه و اتصال آن‌ها به یکدیگر محدود نمی‌شود. یک محصول قابل اعتماد به طراحی اصولی مدار، انتخاب صحیح قطعات، توجه به شرایط کاری و آزمایش عملکرد نیاز دارد.

در نکسوریوم، طراحی و توسعه تجهیزات الکترونیکی با رویکردی مهندسی دنبال می‌شود؛ از ایده‌پردازی و طراحی اولیه تا ساخت نمونه و بررسی عملکرد محصول.

ترکیب دانش الکترونیک، نرم‌افزار و سیستم‌های Embedded می‌تواند زمینه‌ساز توسعه راهکارهایی کاربردی و متناسب با نیازهای واقعی باشد.',
  (SELECT id FROM categories WHERE slug = 'electronics'),
  'تیم نکسوریوم',
  'published',
  1,
  'چرا مهندسی الکترونیک در توسعه محصولات هوشمند اهمیت دارد؟ | وبلاگ نکسوریوم',
  'نگاهی به نقش طراحی اصولی مدار، انتخاب قطعات و رویکرد مهندسی در ساخت محصولات الکترونیکی قابل اعتماد.',
  strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM blog_posts WHERE slug = 'electronics-engineering-in-smart-products');

INSERT OR IGNORE INTO blog_posts
  (title, slug, excerpt, content_md, category_id, author_name, status, is_featured, seo_title, seo_description, published_at)
SELECT
  'از ایده تا محصول؛ مسیر توسعه یک سرویس دیجیتال',
  'from-idea-to-digital-product',
  'مروری بر مسیر ساخت یک سرویس دیجیتال؛ از شناخت نیاز کاربران و طراحی تجربه کاربری تا انتشار، دریافت بازخورد و بهبود مستمر.',
  'توسعه یک سرویس دیجیتال با شناخت نیاز کاربران آغاز می‌شود. پس از مشخص شدن مسئله، نوبت به طراحی تجربه کاربری، انتخاب معماری مناسب و توسعه بخش‌های مختلف نرم‌افزار می‌رسد.

اما توسعه یک محصول با انتشار نسخه اولیه پایان نمی‌یابد. بررسی بازخورد کاربران، رفع مشکلات، بهبود عملکرد و افزودن قابلیت‌های جدید بخش مهمی از چرخه توسعه هستند.

در نکسوریوم، هدف از توسعه محصولات دیجیتال، ساخت ابزارهایی کاربردی است که بتوانند مسائل واقعی کاربران را حل کنند.',
  (SELECT id FROM categories WHERE slug = 'product-development'),
  'تیم نکسوریوم',
  'published',
  0,
  'از ایده تا محصول؛ مسیر توسعه یک سرویس دیجیتال | وبلاگ نکسوریوم',
  'مروری بر مسیر ساخت یک سرویس دیجیتال؛ از شناخت نیاز کاربران و طراحی تجربه کاربری تا انتشار، دریافت بازخورد و بهبود مستمر.',
  strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM blog_posts WHERE slug = 'from-idea-to-digital-product');

-- ---------------------------------------------------------------------------
-- Post ↔ tag relations
-- ---------------------------------------------------------------------------
INSERT OR IGNORE INTO post_tags (post_id, tag_id)
SELECT p.id, t.id FROM blog_posts p JOIN tags t ON t.slug IN ('electronics', 'product-design')
WHERE p.slug = 'electronics-engineering-in-smart-products';

INSERT OR IGNORE INTO post_tags (post_id, tag_id)
SELECT p.id, t.id FROM blog_posts p JOIN tags t ON t.slug IN ('software-development', 'user-experience')
WHERE p.slug = 'from-idea-to-digital-product';
