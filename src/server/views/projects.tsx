/** @jsxImportSource react */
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
      <section className="page-hero">
        <div className="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'پروژه‌ها', path: '/projects' },
            ]}
          />
          <div className="page-hero-inner">
            <span className="eyebrow">پروژه‌های نکسوریوم</span>
            <h1 className="page-hero-title">پروژه‌ها و محصولات دیجیتال</h1>
            <p className="page-hero-desc">
              از ایده تا پیاده‌سازی؛ آشنایی با پروژه‌ها و سرویس‌های توسعه‌یافته در اکوسیستم نکسوریوم. هر پروژه وضعیت مشخص خود را دارد و
              در صورت فعال بودن نشانی آن، از طریق صفحه همان پروژه در دسترس است.
            </p>
          </div>
        </div>
      </section>

      <section className="section section-list">
        <div className="container">
          {categories.length ? (
            <div className="filter-bar filter-bar-simple">
              <div className="filter-chips" aria-label="فیلتر بر اساس دسته‌بندی">
                <a className={`chip chip-filter ${!activeCategory ? 'is-active' : ''}`} href={projectsHref({})}>
                  همه پروژه‌ها
                </a>
                {categories.map((cat) => (
                  <a className={`chip chip-filter ${activeCategory === cat.slug ? 'is-active' : ''}`} href={projectsHref({ category: cat.slug })}>
                    {cat.name}
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          <div className="list-summary">
            <p>
              {fa(data.total)} پروژه
              {activeCategory ? ` در دسته «${categories.find((c) => c.slug === activeCategory)?.name ?? activeCategory}»` : ''}
            </p>
            {activeCategory ? (
              <a className="text-link" href="/projects">
                حذف فیلتر
                <Icon name="x" />
              </a>
            ) : null}
          </div>

          {data.items.length ? (
            <div className="cards-grid cards-grid-3">
              {data.items.map((project, idx) => (
                <ProjectCard project={project} eager={idx < 3} />
              ))}
            </div>
          ) : (
            <EmptyState icon="folder" title="پروژه‌ای یافت نشد" text="در این دسته‌بندی فعلاً پروژه‌ای منتشر نشده است.">
              <a className="btn btn-ghost" href="/projects">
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
      <section className="detail-hero">
        <div className="container">
          <Breadcrumbs
            items={[
              { name: 'صفحه اصلی', path: '/' },
              { name: 'پروژه‌ها', path: '/projects' },
              { name: project.title, path: `/projects/${project.slug}` },
            ]}
          />
          <div className="detail-grid">
            <div className="detail-media">
              <Cover
                imageId={project.image_id}
                alt={project.image_alt || project.title}
                label={project.category_name ?? 'Nexorium Project'}
                icon="rocket"
                tone={tone}
                eager
              />
            </div>
            <div className="detail-info">
              <div className="card-meta">
                {project.category_name && project.category_slug ? (
                  <a className="chip chip-link" href={projectsHref({ category: project.category_slug })}>
                    {project.category_name}
                  </a>
                ) : null}
                <span className={`chip ${inProgress ? 'chip-warn' : 'chip-ok'}`}>{project.project_status}</span>
              </div>
              <h1 className="detail-title">{project.title}</h1>
              <p className="detail-lead">{project.summary}</p>

              {inProgress ? (
                <div className="notice notice-warn">
                  <Icon name="info" />
                  <p>این پروژه در حال حاضر در مرحله توسعه قرار دارد و به‌عنوان سرویس فعال معرفی نمی‌شود.</p>
                </div>
              ) : null}

              <div className="store-box">
                {project.project_url ? (
                  <>
                    <a className="btn btn-primary btn-lg" href={project.project_url} target="_blank" rel="noopener noreferrer">
                      مشاهده پروژه
                      <Icon name="arrow-up-left" />
                    </a>
                    <p className="store-note">
                      <Icon name="info" />
                      نشانی پروژه در صفحه جدید باز خواهد شد.
                    </p>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-disabled btn-lg" disabled aria-disabled="true">
                      مشاهده پروژه
                    </button>
                    <p className="store-note">
                      <Icon name="info" />
                      {inProgress ? 'نشانی پروژه پس از تکمیل مراحل توسعه اعلام خواهد شد.' : 'نشانی این پروژه هنوز ثبت نشده است.'}
                    </p>
                  </>
                )}
                <a className="btn btn-ghost btn-lg" href="/contact">
                  گفت‌وگو درباره این پروژه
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
            <span className="eyebrow">درباره پروژه</span>
            {markdown.html ? (
              <div className="prose" dangerouslySetInnerHTML={{ __html: markdown.html }} />
            ) : (
              <p className="detail-lead">{project.summary}</p>
            )}
          </article>

          <aside className="side-panel product-facts">
            <h2 className="side-panel-title">اطلاعات پروژه</h2>
            <dl className="facts-list">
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
                    <a className="text-link" href={project.project_url} target="_blank" rel="noopener noreferrer" dir="ltr">
                      {new URL(project.project_url).hostname}
                    </a>
                  ) : (
                    'در دسترس نیست'
                  )}
                </dd>
              </div>
            </dl>
            <div className="side-panel-cta">
              <p>ایده یا پروژه‌ای مشابه در ذهن دارید؟ با تیم نکسوریوم در ارتباط باشید.</p>
              <a className="btn btn-primary btn-block" href="/contact">
                شروع همکاری
                <Icon name="arrow-left" />
              </a>
            </div>
          </aside>
        </div>
      </section>

      {related.length ? (
        <section className="section section-related">
          <div className="container">
            <SectionHead eyebrow="پروژه‌های بیشتر" title="سایر پروژه‌های نکسوریوم" action={{ href: '/projects', label: 'مشاهده همه پروژه‌ها' }} />
            <div className="cards-grid cards-grid-3">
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
