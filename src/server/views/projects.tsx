/** @jsxImportSource hono/jsx */
import type { Category, Paginated, Project, SiteSettings } from '../../shared/types';
import type { MarkdownResult } from '../markdown';
import { formatDateFa } from '../seo';
import {
  Breadcrumbs,
  Cover,
  CtaSection,
  EmptyState,
  Pagination,
  ProjectCard,
  SectionHead,
  toneFor,
} from './components';
import { Icon } from './layout';

function fa(n: number): string {
  return n.toLocaleString('fa-IR');
}

function projectsHref(params: { category?: string | null; page?: number }): string {
  const sp = new URLSearchParams();
  if (params.category) sp.set('category', params.category);
  if (params.page && params.page > 1) sp.set('page', String(params.page));
  const qs = sp.toString();
  return qs ? `/projects?${qs}` : '/projects';
}

function isInProgress(status: string): boolean {
  return /توسعه|progress|soon|beta/i.test(status);
}

export function ProjectsIndexPage({
  data,
  categories,
  activeCategory,
  settings,
}: {
  data: Paginated<Project>;
  categories: Category[];
  activeCategory?: string;
  settings: SiteSettings;
}) {
  return (
    <>
      <section class="page-hero">
        <div class="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'پروژه‌ها', path: '/projects' },
            ]}
          />
          <div class="page-hero-inner">
            <span class="eyebrow">پروژه‌های نکسوریوم</span>
            <h1 class="page-hero-title">پروژه‌ها و محصولات دیجیتال</h1>
            <p class="page-hero-desc">
              از ایده تا پیاده‌سازی؛ آشنایی با پروژه‌ها و سرویس‌های توسعه‌یافته در اکوسیستم نکسوریوم. هر پروژه وضعیت مشخص خود را دارد و
              در صورت فعال بودن نشانی آن، از طریق صفحه همان پروژه در دسترس است.
            </p>
          </div>
        </div>
      </section>

      <section class="section section-list">
        <div class="container">
          {categories.length ? (
            <div class="filter-bar filter-bar-simple">
              <div class="filter-chips" aria-label="فیلتر بر اساس دسته‌بندی">
                <a class={`chip chip-filter ${!activeCategory ? 'is-active' : ''}`} href={projectsHref({})}>
                  همه پروژه‌ها
                </a>
                {categories.map((cat) => (
                  <a class={`chip chip-filter ${activeCategory === cat.slug ? 'is-active' : ''}`} href={projectsHref({ category: cat.slug })}>
                    {cat.name}
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          <div class="list-summary">
            <p>
              {fa(data.total)} پروژه
              {activeCategory ? ` در دسته «${categories.find((c) => c.slug === activeCategory)?.name ?? activeCategory}»` : ''}
            </p>
            {activeCategory ? (
              <a class="text-link" href="/projects">
                حذف فیلتر
                <Icon name="x" />
              </a>
            ) : null}
          </div>

          {data.items.length ? (
            <div class="cards-grid cards-grid-3">
              {data.items.map((project, idx) => (
                <ProjectCard project={project} eager={idx < 3} />
              ))}
            </div>
          ) : (
            <EmptyState icon="folder" title="پروژه‌ای یافت نشد" text="در این دسته‌بندی فعلاً پروژه‌ای منتشر نشده است.">
              <a class="btn btn-ghost" href="/projects">
                مشاهده همه پروژه‌ها
              </a>
            </EmptyState>
          )}

          <Pagination page={data.page} totalPages={data.totalPages} buildUrl={(p) => projectsHref({ category: activeCategory, page: p })} />
        </div>
      </section>

      <CtaSection settings={settings} />
    </>
  );
}

export function ProjectDetailPage({
  project,
  markdown,
  related,
  settings,
}: {
  project: Project;
  markdown: MarkdownResult;
  related: Project[];
  settings: SiteSettings;
}) {
  const tone = toneFor(project.slug);
  const inProgress = isInProgress(project.project_status);
  return (
    <>
      <section class="detail-hero">
        <div class="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'پروژه‌ها', path: '/projects' },
              { name: project.title, path: `/projects/${project.slug}` },
            ]}
          />
          <div class="detail-grid">
            <div class="detail-media">
              <Cover
                imageId={project.image_id}
                alt={project.image_alt || project.title}
                label={project.category_name ?? 'Nexorium Project'}
                icon="rocket"
                tone={tone}
                eager
              />
            </div>
            <div class="detail-info">
              <div class="card-meta">
                {project.category_name && project.category_slug ? (
                  <a class="chip chip-link" href={projectsHref({ category: project.category_slug })}>
                    {project.category_name}
                  </a>
                ) : null}
                <span class={`chip ${inProgress ? 'chip-warn' : 'chip-ok'}`}>{project.project_status}</span>
              </div>
              <h1 class="detail-title">{project.title}</h1>
              <p class="detail-lead">{project.summary}</p>

              {inProgress ? (
                <div class="notice notice-warn">
                  <Icon name="info" />
                  <p>این پروژه در حال حاضر در مرحله توسعه قرار دارد و به‌عنوان سرویس فعال معرفی نمی‌شود.</p>
                </div>
              ) : null}

              <div class="store-box">
                {project.project_url ? (
                  <>
                    <a class="btn btn-primary btn-lg" href={project.project_url} target="_blank" rel="noopener noreferrer">
                      مشاهده پروژه
                      <Icon name="arrow-up-left" />
                    </a>
                    <p class="store-note">
                      <Icon name="info" />
                      نشانی پروژه در صفحه جدید باز خواهد شد.
                    </p>
                  </>
                ) : (
                  <>
                    <button type="button" class="btn btn-disabled btn-lg" disabled aria-disabled="true">
                      مشاهده پروژه
                    </button>
                    <p class="store-note">
                      <Icon name="info" />
                      {inProgress ? 'نشانی پروژه پس از تکمیل مراحل توسعه اعلام خواهد شد.' : 'نشانی این پروژه هنوز ثبت نشده است.'}
                    </p>
                  </>
                )}
                <a class="btn btn-ghost btn-lg" href="/contact">
                  گفت‌وگو درباره این پروژه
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
            <span class="eyebrow">درباره پروژه</span>
            {markdown.html ? (
              <div class="prose" dangerouslySetInnerHTML={{ __html: markdown.html }} />
            ) : (
              <p class="detail-lead">{project.summary}</p>
            )}
          </article>

          <aside class="side-panel product-facts">
            <h2 class="side-panel-title">اطلاعات پروژه</h2>
            <dl class="facts-list">
              {project.category_name ? (
                <div>
                  <dt>دسته‌بندی</dt>
                  <dd>{project.category_name}</dd>
                </div>
              ) : null}
              <div>
                <dt>وضعیت پروژه</dt>
                <dd>{project.project_status}</dd>
              </div>
              {project.published_at ? (
                <div>
                  <dt>تاریخ معرفی</dt>
                  <dd>{formatDateFa(project.published_at)}</dd>
                </div>
              ) : null}
              <div>
                <dt>نشانی پروژه</dt>
                <dd>
                  {project.project_url ? (
                    <a class="text-link" href={project.project_url} target="_blank" rel="noopener noreferrer" dir="ltr">
                      {new URL(project.project_url).hostname}
                    </a>
                  ) : (
                    'در دسترس نیست'
                  )}
                </dd>
              </div>
            </dl>
            <div class="side-panel-cta">
              <p>ایده یا پروژه‌ای مشابه در ذهن دارید؟ با تیم نکسوریوم در ارتباط باشید.</p>
              <a class="btn btn-primary btn-block" href="/contact">
                شروع همکاری
                <Icon name="arrow-left" />
              </a>
            </div>
          </aside>
        </div>
      </section>

      {related.length ? (
        <section class="section section-related">
          <div class="container">
            <SectionHead eyebrow="پروژه‌های بیشتر" title="سایر پروژه‌های نکسوریوم" action={{ href: '/projects', label: 'مشاهده همه پروژه‌ها' }} />
            <div class="cards-grid cards-grid-3">
              {related.map((item) => (
                <ProjectCard project={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <CtaSection settings={settings} />
    </>
  );
}
