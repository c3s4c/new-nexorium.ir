import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  ExternalLink,
  FileText,
  FolderKanban,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Tags,
  UserCog,
  X,
} from 'lucide-react';
import type { AdminProfile, MeResponse, SetupStatus } from '../shared/types';
import { api, setCsrfToken, setUnauthorizedHandler } from './api';
import { AccountPage } from './Account';
import { PageEditor, PostEditor, ProductEditor, ProjectEditor } from './ContentEditors';
import { DashboardPage } from './Dashboard';
import { ContentListPage } from './ListPages';
import { LoginScreen, SetupScreen, AuthLoading } from './Login';
import { MediaPage } from './MediaPage';
import { MessagesPage } from './Messages';
import { SettingsPage } from './Settings';
import { TaxonomyPage } from './Taxonomy';
import { Button, Toaster, cx } from './ui';

type AuthState =
  | { status: 'loading' }
  | { status: 'setup' }
  | { status: 'login'; notice?: string }
  | { status: 'ready'; admin: AdminProfile };

function normalizePath(): string {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '' ? '/' : path;
}

function useAdminRouter() {
  const [path, setPath] = useState(normalizePath);
  useEffect(() => {
    const onChange = () => setPath(normalizePath());
    window.addEventListener('popstate', onChange);
    return () => window.removeEventListener('popstate', onChange);
  }, []);
  const navigate = useCallback((to: string, options: { replace?: boolean } = {}) => {
    const target = to.split('?')[0].replace(/\/+$/, '') || '/';
    if (normalizePath() === target) return;
    if (options.replace) window.history.replaceState(null, '', to);
    else window.history.pushState(null, '', to);
    setPath(target);
    window.scrollTo({ top: 0 });
  }, []);
  return { path, navigate };
}

// ---------------------------------------------------------------------------
// Sidebar & shell
// ---------------------------------------------------------------------------
const NAV_ITEMS: Array<{
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  isActive: (path: string) => boolean;
}> = [
  { label: 'داشبورد', to: '/admin', icon: LayoutDashboard, isActive: (p) => p === '/admin' },
  { label: 'محصولات', to: '/admin/products', icon: Package, isActive: (p) => p === '/admin/products' || p.startsWith('/admin/products/') },
  { label: 'پروژه‌ها', to: '/admin/projects', icon: FolderKanban, isActive: (p) => p === '/admin/projects' || p.startsWith('/admin/projects/') },
  { label: 'وبلاگ', to: '/admin/blog', icon: FileText, isActive: (p) => p === '/admin/blog' || p.startsWith('/admin/blog/') },
  { label: 'صفحات و محتوا', to: '/admin/pages', icon: FileText, isActive: (p) => p === '/admin/pages' || p.startsWith('/admin/pages/') },
  { label: 'دسته‌بندی‌ها و برچسب‌ها', to: '/admin/taxonomy', icon: Tags, isActive: (p) => p === '/admin/taxonomy' },
  { label: 'کتابخانه تصاویر', to: '/admin/media', icon: Images, isActive: (p) => p === '/admin/media' },
  { label: 'پیام‌های دریافتی', to: '/admin/messages', icon: Inbox, isActive: (p) => p === '/admin/messages' || p.startsWith('/admin/messages/') },
  { label: 'تنظیمات سایت', to: '/admin/settings', icon: Settings, isActive: (p) => p === '/admin/settings' },
  { label: 'مدیریت حساب کاربری', to: '/admin/account', icon: UserCog, isActive: (p) => p === '/admin/account' },
];

function BrandMark() {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-2xl border border-accent/35 bg-accent/10 text-accent">
      <svg viewBox="0 0 64 64" className="size-6" aria-hidden="true">
        <path d="M21 46V18l22 28V18" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function SidebarContent({
  path,
  navigate,
  admin,
  onLogout,
  loggingOut,
}: {
  path: string;
  navigate: (to: string) => void;
  admin: AdminProfile;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-line px-5 py-5">
        <BrandMark />
        <div className="min-w-0">
          <p className="text-base font-extrabold tracking-[0.16em] text-ink" dir="ltr">
            NEXORIUM
          </p>
          <p className="text-[11px] text-muted">پنل مدیریت محتوا</p>
        </div>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label="ناوبری پنل مدیریت">
        <ul className="grid gap-1">
          {NAV_ITEMS.map((item) => {
            const active = item.isActive(path);
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <a
                  href={item.to}
                  className={cx('a-sidebar-link', active && 'is-active')}
                  aria-current={active ? 'page' : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    navigate(item.to);
                  }}
                >
                  <Icon className="size-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-line px-3 py-3.5">
        <a className="a-sidebar-link" href="/" target="_blank" rel="noopener noreferrer">
          <ExternalLink className="size-[18px]" />
          <span>مشاهده وب‌سایت</span>
        </a>
        <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-line bg-white/[0.02] px-3 py-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-panel2 text-xs font-bold text-accent">
            {(admin.display_name || admin.username).trim().slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">{admin.display_name || admin.username}</p>
            <p className="truncate text-[10px] text-muted2" dir="ltr">
              @{admin.username}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-bad transition hover:bg-bad/10 disabled:opacity-50"
            title="خروج از حساب"
            aria-label="خروج از حساب"
          >
            <LogOut className="size-4" />
          </button>
        </div>
        <button type="button" className="a-sidebar-link is-danger mt-1" onClick={onLogout} disabled={loggingOut}>
          <LogOut className="size-[18px]" />
          <span>{loggingOut ? 'در حال خروج…' : 'خروج'}</span>
        </button>
      </div>
    </div>
  );
}

function AdminShell({
  admin,
  path,
  navigate,
  onLogout,
  loggingOut,
  children,
}: {
  admin: AdminProfile;
  path: string;
  navigate: (to: string) => void;
  onLogout: () => void;
  loggingOut: boolean;
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [path]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[268px_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen border-l border-line bg-[#080f1b] lg:block">
        <SidebarContent path={path} navigate={navigate} admin={admin} onLogout={onLogout} loggingOut={loggingOut} />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="منوی پنل مدیریت">
          <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-[min(86vw,300px)] flex-col border-l border-line bg-[#080f1b] shadow-2xl">
            <button
              type="button"
              className="absolute left-3 top-4 z-10 grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-ink"
              onClick={() => setDrawerOpen(false)}
              aria-label="بستن منو"
            >
              <X className="size-4" />
            </button>
            <SidebarContent path={path} navigate={navigate} admin={admin} onLogout={onLogout} loggingOut={loggingOut} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-40 flex min-h-16 items-center gap-3 border-b border-line bg-canvas/85 px-4 py-2.5 backdrop-blur-md sm:px-6 lg:px-8">
          <button
            type="button"
            className="a-btn a-btn-ghost a-btn-icon lg:hidden"
            onClick={() => setDrawerOpen(true)}
            aria-label="باز کردن منو"
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink">پنل مدیریت نکسوریوم</p>
            <p className="hidden truncate text-[11px] text-muted2 sm:block">مدیریت محتوا، رسانه‌ها و ارتباطات وب‌سایت</p>
          </div>
          <a className="a-btn a-btn-ghost a-btn-sm hidden sm:inline-flex" href="/" target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-3.5" />
            مشاهده سایت
          </a>
          <span className="hidden max-w-[160px] truncate rounded-full border border-line bg-white/[0.03] px-3 py-1.5 text-xs text-ink2 md:inline-block">
            {admin.display_name || admin.username}
          </span>
        </header>
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</main>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
function AdminNotFound({ navigate }: { navigate: (to: string) => void }) {
  return (
    <div className="a-card mx-auto mt-10 flex max-w-lg flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="font-mono text-5xl font-extrabold text-accent/60" dir="ltr">
        404
      </span>
      <h1 className="text-lg font-bold text-ink">صفحه مورد نظر در پنل مدیریت پیدا نشد</h1>
      <p className="text-sm leading-8 text-muted">ممکن است نشانی را اشتباه وارد کرده باشید یا این بخش حذف شده باشد.</p>
      <Button variant="primary" onClick={() => navigate('/admin')} className="mt-2">
        بازگشت به داشبورد
      </Button>
    </div>
  );
}

function AdminRoutes({ path, navigate, admin, onAdminUpdated, onPasswordChanged }: {
  path: string;
  navigate: (to: string, options?: { replace?: boolean }) => void;
  admin: AdminProfile;
  onAdminUpdated: (admin: AdminProfile) => void;
  onPasswordChanged: () => void;
}) {
  if (path === '/admin' || path === '/admin/index.html') return <DashboardPage navigate={navigate} admin={admin} />;

  if (path === '/admin/products') return <ContentListPage kind="products" navigate={navigate} />;
  if (path === '/admin/products/new') return <ProductEditor id={null} navigate={navigate} />;
  let match = path.match(/^\/admin\/products\/(\d+)$/);
  if (match) return <ProductEditor id={Number(match[1])} navigate={navigate} />;

  if (path === '/admin/projects') return <ContentListPage kind="projects" navigate={navigate} />;
  if (path === '/admin/projects/new') return <ProjectEditor id={null} navigate={navigate} />;
  match = path.match(/^\/admin\/projects\/(\d+)$/);
  if (match) return <ProjectEditor id={Number(match[1])} navigate={navigate} />;

  if (path === '/admin/blog') return <ContentListPage kind="posts" navigate={navigate} />;
  if (path === '/admin/blog/new') return <PostEditor id={null} navigate={navigate} />;
  match = path.match(/^\/admin\/blog\/(\d+)$/);
  if (match) return <PostEditor id={Number(match[1])} navigate={navigate} />;

  if (path === '/admin/pages') return <ContentListPage kind="pages" navigate={navigate} />;
  if (path === '/admin/pages/new') return <PageEditor id={null} navigate={navigate} />;
  match = path.match(/^\/admin\/pages\/(\d+)$/);
  if (match) return <PageEditor id={Number(match[1])} navigate={navigate} />;

  if (path === '/admin/taxonomy') return <TaxonomyPage />;
  if (path === '/admin/media') return <MediaPage />;
  if (path === '/admin/messages') return <MessagesPage navigate={navigate} openId={null} />;
  match = path.match(/^\/admin\/messages\/(\d+)$/);
  if (match) return <MessagesPage navigate={navigate} openId={Number(match[1])} />;
  if (path === '/admin/settings') return <SettingsPage />;
  if (path === '/admin/account') return <AccountPage admin={admin} onAdminUpdated={onAdminUpdated} onPasswordChanged={onPasswordChanged} />;

  // Legacy/alternate paths map to the dashboard.
  if (path === '/admin/login' || path === '/admin/setup' || path === '/admin/dashboard') {
    return <DashboardPage navigate={navigate} admin={admin} />;
  }
  return <AdminNotFound navigate={navigate} />;
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
export function App() {
  const { path, navigate } = useAdminRouter();
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' });
  const [loggingOut, setLoggingOut] = useState(false);

  const bootstrap = useCallback(async () => {
    setAuth({ status: 'loading' });
    try {
      const me = await api<MeResponse>('/me');
      setCsrfToken(me.csrfToken);
      setAuth({ status: 'ready', admin: me.admin });
    } catch {
      try {
        const status = await api<SetupStatus>('/setup/status');
        if (status.needsSetup && status.setupEnabled) {
          setAuth({ status: 'setup' });
        } else if (status.needsSetup && !status.setupEnabled) {
          setAuth({
            status: 'login',
            notice: 'هنوز حساب مدیری ایجاد نشده است. برای راه‌اندازی اولیه، متغیر محرمانه SETUP_TOKEN را برای پروژه تنظیم کرده و صفحه را بازخوانی کنید.',
          });
        } else {
          setAuth({ status: 'login' });
        }
      } catch {
        setAuth({ status: 'login', notice: 'ارتباط با سرور برقرار نشد. لطفاً اتصال خود را بررسی کرده و صفحه را بازخوانی کنید.' });
      }
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setCsrfToken('');
      setAuth({ status: 'login', notice: 'نشست شما منقضی یا باطل شده است. لطفاً دوباره وارد شوید.' });
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  function handleAuthed(me: MeResponse, message?: string) {
    setCsrfToken(me.csrfToken);
    setAuth({ status: 'ready', admin: me.admin });
    navigate('/admin', { replace: true });
    if (message) window.setTimeout(() => window.dispatchEvent(new CustomEvent('nex-toast', { detail: { message, kind: 'success' } })), 50);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await api('/logout', { method: 'POST' });
    } catch {
      /* Session may already be gone — still return to the login screen. */
    } finally {
      setCsrfToken('');
      setLoggingOut(false);
      setAuth({ status: 'login', notice: 'با موفقیت از پنل مدیریت خارج شدید.' });
      navigate('/admin', { replace: true });
    }
  }

  function handlePasswordChanged() {
    setCsrfToken('');
    setAuth({ status: 'login', notice: 'رمز عبور با موفقیت تغییر کرد. لطفاً با رمز عبور جدید وارد شوید.' });
    navigate('/admin', { replace: true });
  }

  if (auth.status === 'loading') return <AuthLoading />;
  if (auth.status === 'setup') return <SetupScreen onSuccess={(me) => handleAuthed(me)} />;
  if (auth.status === 'login') return <LoginScreen onSuccess={(me) => handleAuthed(me)} notice={auth.notice} />;

  return (
    <>
      <AdminShell admin={auth.admin} path={path} navigate={navigate} onLogout={handleLogout} loggingOut={loggingOut}>
        <AdminRoutes
          path={path}
          navigate={navigate}
          admin={auth.admin}
          onAdminUpdated={(updated) => setAuth({ status: 'ready', admin: updated })}
          onPasswordChanged={handlePasswordChanged}
        />
      </AdminShell>
      <Toaster />
    </>
  );
}
