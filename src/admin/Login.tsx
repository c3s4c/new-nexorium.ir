import { useState, type FormEvent, type ReactNode } from 'react';
import { AlertTriangle, Eye, EyeOff, KeyRound, LogIn, ShieldCheck, User } from 'lucide-react';
import type { MeResponse } from '../shared/types';
import { api, ApiError } from './api';
import { Button, Field, Spinner } from './ui';

function BrandPanel() {
  return (
    <div className="relative hidden overflow-hidden border-s border-line bg-[#081120] p-10 lg:flex lg:flex-col lg:justify-between">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.07) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(70% 70% at 50% 35%, #000 20%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(70% 70% at 50% 35%, #000 20%, transparent 80%)',
        }}
      />
      <div className="relative flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl border border-accent/35 bg-accent/10 text-accent">
          <svg viewBox="0 0 64 64" className="size-7" aria-hidden="true">
            <path d="M21 46V18l22 28V18" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div>
          <p className="text-lg font-extrabold tracking-[0.16em] text-ink" dir="ltr">
            NEXORIUM
          </p>
          <p className="text-xs text-muted">پنل مدیریت محتوا</p>
        </div>
      </div>

      <div className="relative max-w-md">
        <span className="text-xs font-bold text-accent">Technology Beyond Limits.</span>
        <h2 className="mt-3 text-3xl font-extrabold leading-[1.6] text-ink">مدیریت یکپارچه محتوای وب‌سایت نکسوریوم</h2>
        <p className="mt-4 text-sm leading-8 text-muted">
          محصولات، پروژه‌ها، نوشته‌های وبلاگ، برگه‌ها، کتابخانه تصاویر، پیام‌های دریافتی و تنظیمات سایت را از یک داشبورد امن مدیریت کنید.
        </p>
        <ul className="mt-6 grid gap-2.5 text-sm text-ink2">
          {['محتوای سایت مستقیماً از پایگاه داده D1 خوانده می‌شود', 'احراز هویت امن با نشست قابل ابطال و محافظت CSRF', 'کتابخانه رسانه با ذخیره‌سازی تصاویر در D1'].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <ShieldCheck className="mt-1 size-4 shrink-0 text-accent" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative flex flex-wrap gap-2 text-[11px] text-muted">
        {['Nexorium Digital', 'Nexorium Electronics', 'Nexorium Automotive', 'Nexo Service'].map((name) => (
          <span key={name} className="rounded-full border border-line px-3 py-1" dir="ltr">
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}

function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <div className="order-2">
        <BrandPanel />
      </div>
      <div className="order-1 flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-11 place-items-center rounded-2xl border border-accent/35 bg-accent/10 text-accent">
              <svg viewBox="0 0 64 64" className="size-7" aria-hidden="true">
                <path d="M21 46V18l22 28V18" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div>
              <p className="text-base font-extrabold tracking-[0.16em] text-ink" dir="ltr">
                NEXORIUM
              </p>
              <p className="text-xs text-muted">پنل مدیریت محتوا</p>
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function ErrorAlert({ message }: { message: string }) {
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-bad/35 bg-bad/[0.08] px-3.5 py-3 text-sm leading-7 text-[#fecdd3]" role="alert">
      <AlertTriangle className="mt-1 size-4 shrink-0" />
      <p className="m-0">{message}</p>
    </div>
  );
}

export function LoginScreen({ onSuccess, notice }: { onSuccess: (me: MeResponse) => void; notice?: string }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setFields({});
    if (!username.trim() || !password) {
      setError('نام کاربری و رمز عبور را وارد کنید.');
      return;
    }
    setBusy(true);
    try {
      const me = await api<MeResponse>('/login', { method: 'POST', body: { username: username.trim(), password } });
      onSuccess(me);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else {
        setError('ورود ناموفق بود. لطفاً دوباره تلاش کنید.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="a-card p-6 sm:p-8">
        <span className="text-xs font-bold text-accent">ورود مدیر</span>
        <h1 className="mt-2 text-2xl font-extrabold text-ink">ورود به پنل مدیریت</h1>
        <p className="mt-2 text-sm leading-8 text-muted">برای مدیریت محتوای سایت، نام کاربری و رمز عبور حساب مدیر را وارد کنید.</p>

        <div className="mt-6">
          {notice ? (
            <div className="mb-4 rounded-xl border border-accent/30 bg-accent/[0.07] px-3.5 py-3 text-sm leading-7 text-ink2" role="status">
              {notice}
            </div>
          ) : null}
          {error ? <ErrorAlert message={error} /> : null}
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <Field label="نام کاربری" htmlFor="login-username" error={fields.username}>
              <div className="relative">
                <User className="pointer-events-none absolute inset-y-0 right-3 my-auto size-4 text-muted2" />
                <input
                  id="login-username"
                  className="a-input pr-9 text-left"
                  dir="ltr"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  maxLength={64}
                  autoFocus
                />
              </div>
            </Field>
            <Field label="رمز عبور" htmlFor="login-password" error={fields.password}>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute inset-y-0 right-3 my-auto size-4 text-muted2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="a-input px-10 text-left"
                  dir="ltr"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  maxLength={200}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 left-2 my-auto grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-ink"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>
            <Button type="submit" variant="primary" size="lg" loading={busy} icon={<LogIn className="size-4" />} className="mt-1 w-full">
              ورود به پنل مدیریت
            </Button>
          </form>
          <p className="mt-5 text-center text-xs leading-7 text-muted2">
            ایجاد حساب مدیر تنها از طریق روش راه‌اندازی اولیه (SETUP_TOKEN) امکان‌پذیر است و ثبت‌نام عمومی وجود ندارد.
          </p>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-muted2">
        <a href="/" className="text-muted hover:text-accent">
          بازگشت به وب‌سایت نکسوریوم
        </a>
      </p>
    </AuthLayout>
  );
}

export function SetupScreen({ onSuccess }: { onSuccess: (me: MeResponse) => void }) {
  const [token, setToken] = useState('');
  const [username, setUsername] = useState('admin');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setFields({});
    if (password !== confirm) {
      setError('تکرار رمز عبور با رمز عبور یکسان نیست.');
      return;
    }
    setBusy(true);
    try {
      const me = await api<MeResponse>('/setup', {
        method: 'POST',
        body: { token: token.trim(), username: username.trim(), display_name: displayName.trim(), password },
      });
      onSuccess(me);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else {
        setError('راه‌اندازی اولیه ناموفق بود.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="a-card p-6 sm:p-8">
        <span className="text-xs font-bold text-accent">راه‌اندازی اولیه</span>
        <h1 className="mt-2 text-2xl font-extrabold text-ink">ایجاد نخستین حساب مدیر</h1>
        <p className="mt-2 text-sm leading-8 text-muted">
          هنوز هیچ حساب مدیری وجود ندارد. برای ایجاد حساب مدیر، توکن راه‌اندازی (<span dir="ltr">SETUP_TOKEN</span>) را که به‌صورت محرمانه برای پروژه
          تنظیم شده است وارد کنید. پس از ایجاد نخستین مدیر، این مسیر به‌صورت خودکار غیرفعال می‌شود.
        </p>

        <div className="mt-6">
          {error ? <ErrorAlert message={error} /> : null}
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <Field label="توکن راه‌اندازی" htmlFor="setup-token" error={fields.token} hint="همان مقدار متغیر محرمانه SETUP_TOKEN پروژه.">
              <input
                id="setup-token"
                type="password"
                className="a-input text-left"
                dir="ltr"
                autoComplete="off"
                value={token}
                onChange={(event) => setToken(event.target.value)}
                required
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="نام کاربری" htmlFor="setup-username" error={fields.username} required>
                <input
                  id="setup-username"
                  className="a-input text-left"
                  dir="ltr"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  maxLength={32}
                  required
                />
              </Field>
              <Field label="نام نمایشی" htmlFor="setup-display" error={fields.display_name}>
                <input
                  id="setup-display"
                  className="a-input"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  maxLength={80}
                  placeholder="مثلاً مدیر نکسوریوم"
                />
              </Field>
            </div>
            <Field label="رمز عبور" htmlFor="setup-password" error={fields.password} hint="حداقل ۱۲ کاراکتر، شامل حروف انگلیسی و اعداد." required>
              <div className="relative">
                <input
                  id="setup-password"
                  type={showPassword ? 'text' : 'password'}
                  className="a-input pl-10 text-left"
                  dir="ltr"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  maxLength={200}
                  required
                />
                <button
                  type="button"
                  className="absolute inset-y-0 left-2 my-auto grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-ink"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>
            <Field label="تکرار رمز عبور" htmlFor="setup-confirm" error={fields.confirm} required>
              <input
                id="setup-confirm"
                type={showPassword ? 'text' : 'password'}
                className="a-input text-left"
                dir="ltr"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                maxLength={200}
                required
              />
            </Field>
            <Button type="submit" variant="primary" size="lg" loading={busy} icon={busy ? undefined : <ShieldCheck className="size-4" />} className="mt-1 w-full">
              ایجاد حساب مدیر و ورود
            </Button>
          </form>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-muted2">
        <a href="/" className="text-muted hover:text-accent">
          بازگشت به وب‌سایت نکسوریوم
        </a>
      </p>
    </AuthLayout>
  );
}

export function AuthLoading() {
  return (
    <div className="grid min-h-screen place-items-center">
      <div className="flex flex-col items-center gap-3 text-sm text-muted">
        <Spinner className="size-6" />
        در حال بررسی نشست…
      </div>
    </div>
  );
}
