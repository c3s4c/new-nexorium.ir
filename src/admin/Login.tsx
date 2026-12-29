import { useState, type FormEvent, type ReactNode } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { TextInput } from '@astryxdesign/core/TextInput';
import type { MeResponse } from '../shared/types';
import { api, ApiError } from './api';
import { Eye, EyeOff, KeyRound, LogIn, ShieldCheck, User } from './icons';
import { Button, Spinner } from './ui';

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
    <div className="mb-4" role="alert">
      <Banner status="error" title={message} />
    </div>
  );
}

function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="a-eye-toggle"
      onClick={onToggle}
      aria-label={shown ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
      title={shown ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
    >
      {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
    </button>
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
            <div className="mb-4" role="status">
              <Banner status="info" title={notice} />
            </div>
          ) : null}
          {error ? <ErrorAlert message={error} /> : null}
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <TextInput
              id="login-username"
              label="نام کاربری"
              value={username}
              onChange={(value) => setUsername(value)}
              startIcon={<User className="size-4" />}
              autoComplete="username"
              status={fields.username ? { type: 'error', message: fields.username } : undefined}
              hasAutoFocus
            />
            <TextInput
              id="login-password"
              label="رمز عبور"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(value) => setPassword(value)}
              startIcon={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
              autoComplete="current-password"
              status={fields.password ? { type: 'error', message: fields.password } : undefined}
            />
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
            <TextInput
              id="setup-token"
              label="توکن راه‌اندازی"
              type="password"
              value={token}
              onChange={(value) => setToken(value)}
              startIcon={<KeyRound className="size-4" />}
              description="همان مقدار متغیر محرمانه SETUP_TOKEN پروژه."
              autoComplete="off"
              isRequired
              status={fields.token ? { type: 'error', message: fields.token } : undefined}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                id="setup-username"
                label="نام کاربری"
                value={username}
                onChange={(value) => setUsername(value)}
                autoComplete="username"
                isRequired
                status={fields.username ? { type: 'error', message: fields.username } : undefined}
              />
              <TextInput
                id="setup-display"
                label="نام نمایشی"
                value={displayName}
                onChange={(value) => setDisplayName(value)}
                placeholder="مثلاً مدیر نکسوریوم"
                status={fields.display_name ? { type: 'error', message: fields.display_name } : undefined}
              />
            </div>
            <TextInput
              id="setup-password"
              label="رمز عبور"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(value) => setPassword(value)}
              startIcon={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
              description="حداقل ۱۲ کاراکتر، شامل حروف انگلیسی و اعداد."
              autoComplete="new-password"
              isRequired
              status={fields.password ? { type: 'error', message: fields.password } : undefined}
            />
            <TextInput
              id="setup-confirm"
              label="تکرار رمز عبور"
              type={showPassword ? 'text' : 'password'}
              value={confirm}
              onChange={(value) => setConfirm(value)}
              autoComplete="new-password"
              isRequired
              status={fields.confirm ? { type: 'error', message: fields.confirm } : undefined}
            />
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
