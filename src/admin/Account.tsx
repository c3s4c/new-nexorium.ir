import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Laptop, LogOut, Save, ShieldCheck, UserCog } from 'lucide-react';
import type { AdminProfile } from '../shared/types';
import { api, ApiError, formatDateFa } from './api';
import { Button, ErrorBox, Field, PageHeader, SectionCard, Skeleton, toast } from './ui';

interface SessionRow {
  created_at: string;
  last_seen_at: string;
  ip: string;
  user_agent: string;
  expires_at: string;
  current: boolean;
}

export function AccountPage({
  admin,
  onAdminUpdated,
  onPasswordChanged,
}: {
  admin: AdminProfile;
  onAdminUpdated: (admin: AdminProfile) => void;
  onPasswordChanged: () => void;
}) {
  const [username, setUsername] = useState(admin.username);
  const [displayName, setDisplayName] = useState(admin.display_name);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileFields, setProfileFields] = useState<Record<string, string>>({});

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwFields, setPwFields] = useState<Record<string, string>>({});

  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [sessionsError, setSessionsError] = useState('');
  const [sessionsBusy, setSessionsBusy] = useState(false);
  const [sessionsKey, setSessionsKey] = useState(0);

  useEffect(() => {
    setUsername(admin.username);
    setDisplayName(admin.display_name);
  }, [admin.username, admin.display_name]);

  const loadSessions = useCallback(() => {
    setSessionsError('');
    api<{ sessions: SessionRow[] }>('/account/sessions')
      .then((res) => setSessions(res.sessions))
      .catch((err) => setSessionsError(err instanceof ApiError ? err.message : 'دریافت نشست‌ها ناموفق بود.'));
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions, sessionsKey]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setProfileSaving(true);
    setProfileError('');
    setProfileFields({});
    try {
      const updated = await api<AdminProfile>('/account', { method: 'PUT', body: { username: username.trim(), display_name: displayName.trim() } });
      onAdminUpdated(updated);
      toast('اطلاعات حساب مدیر ذخیره شد.');
    } catch (err) {
      if (err instanceof ApiError) {
        setProfileError(err.message);
        setProfileFields(err.fields ?? {});
      } else setProfileError('ذخیره اطلاعات حساب ناموفق بود.');
    } finally {
      setProfileSaving(false);
    }
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    setPwError('');
    setPwFields({});
    if (!currentPassword || !newPassword) {
      setPwError('رمز عبور فعلی و رمز عبور جدید را وارد کنید.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('تکرار رمز عبور جدید با آن یکسان نیست.');
      return;
    }
    setPwSaving(true);
    try {
      await api('/account/password', { method: 'PUT', body: { current_password: currentPassword, new_password: newPassword } });
      toast('رمز عبور تغییر کرد و تمام نشست‌ها باطل شدند. لطفاً دوباره وارد شوید.', 'success');
      onPasswordChanged();
    } catch (err) {
      if (err instanceof ApiError) {
        setPwError(err.message);
        setPwFields(err.fields ?? {});
      } else setPwError('تغییر رمز عبور ناموفق بود.');
    } finally {
      setPwSaving(false);
    }
  }

  async function logoutOthers() {
    setSessionsBusy(true);
    try {
      await api('/account/logout-others', { method: 'POST' });
      toast('نشست‌های سایر دستگاه‌ها باطل شدند.');
      setSessionsKey((k) => k + 1);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'خروج از سایر دستگاه‌ها ناموفق بود.', 'error');
    } finally {
      setSessionsBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="مدیریت حساب کاربری" description="اطلاعات حساب مدیر، رمز عبور و نشست‌های فعال را مدیریت کنید." />

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <SectionCard title="اطلاعات حساب" description="نام کاربری برای ورود به پنل مدیریت استفاده می‌شود.">
          <form onSubmit={saveProfile} className="grid gap-4" noValidate>
            {profileError ? <p className="rounded-xl border border-bad/35 bg-bad/[0.08] px-3.5 py-2.5 text-sm leading-7 text-[#fecdd3]">{profileError}</p> : null}
            <Field label="نام کاربری" htmlFor="account-username" error={profileFields.username} required hint="۳ تا ۳۲ کاراکتر؛ حروف انگلیسی، اعداد، نقطه، خط تیره یا زیرخط.">
              <input id="account-username" className="a-input text-left" dir="ltr" value={username} maxLength={32} onChange={(event) => setUsername(event.target.value)} autoComplete="username" />
            </Field>
            <Field label="نام نمایشی" htmlFor="account-display" error={profileFields.display_name} hint="در داشبورد و گزارش فعالیت‌ها نمایش داده می‌شود.">
              <input id="account-display" className="a-input" value={displayName} maxLength={80} onChange={(event) => setDisplayName(event.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary" loading={profileSaving} icon={<Save className="size-4" />}>
                ذخیره اطلاعات حساب
              </Button>
            </div>
            <dl className="grid gap-2 border-t border-line pt-3 text-xs text-muted">
              <div className="flex justify-between gap-3">
                <dt>تاریخ ایجاد حساب</dt>
                <dd className="m-0 text-ink2">{formatDateFa(admin.created_at)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>آخرین ورود موفق</dt>
                <dd className="m-0 text-ink2">{admin.last_login_at ? formatDateFa(admin.last_login_at, true) : '—'}</dd>
              </div>
            </dl>
          </form>
        </SectionCard>

        <SectionCard title="تغییر رمز عبور" description="پس از تغییر رمز عبور، تمام نشست‌های فعال (از جمله نشست فعلی) باطل می‌شوند و باید دوباره وارد شوید.">
          <form onSubmit={changePassword} className="grid gap-4" noValidate>
            {pwError ? <p className="rounded-xl border border-bad/35 bg-bad/[0.08] px-3.5 py-2.5 text-sm leading-7 text-[#fecdd3]">{pwError}</p> : null}
            <Field label="رمز عبور فعلی" htmlFor="account-current" error={pwFields.current_password} required>
              <input id="account-current" type="password" className="a-input text-left" dir="ltr" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" maxLength={200} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="رمز عبور جدید" htmlFor="account-new" error={pwFields.new_password} required hint="حداقل ۱۲ کاراکتر شامل حروف و اعداد.">
                <input id="account-new" type="password" className="a-input text-left" dir="ltr" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" maxLength={200} />
              </Field>
              <Field label="تکرار رمز عبور جدید" htmlFor="account-confirm" error={pwFields.confirm} required>
                <input id="account-confirm" type="password" className="a-input text-left" dir="ltr" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" maxLength={200} />
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" variant="primary" loading={pwSaving} icon={<KeyRound className="size-4" />}>
                تغییر رمز عبور
              </Button>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-line bg-white/[0.02] px-3.5 py-2.5 text-xs leading-6 text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent" />
              <span>
                رمز عبور با الگوریتم PBKDF2-SHA256 (۱۰۰٬۰۰۰ تکرار) و نمک تصادفی هش می‌شود. نشست‌ها با کوکی HttpOnly، محافظت CSRF و انقضای ۱۲ ساعته
                محافظت می‌شوند و ورود ناموفق محدودسازی نرخ دارد.
              </span>
            </div>
          </form>
        </SectionCard>

        <SectionCard
          title="نشست‌های فعال"
          description="دستگاه‌هایی که در حال حاضر به پنل مدیریت وارد شده‌اند."
          className="xl:col-span-2"
          actions={
            <Button variant="ghost" size="sm" loading={sessionsBusy} icon={<LogOut className="size-3.5" />} onClick={logoutOthers}>
              خروج از سایر دستگاه‌ها
            </Button>
          }
        >
          {sessionsError ? (
            <ErrorBox message={sessionsError} onRetry={() => setSessionsKey((k) => k + 1)} />
          ) : !sessions ? (
            <div className="grid gap-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : (
            <ul className="grid gap-2.5">
              {sessions.map((session, idx) => (
                <li key={idx} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-white/[0.02] px-3.5 py-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-white/[0.03] text-ink2">
                      {session.current ? <UserCog className="size-4 text-accent" /> : <Laptop className="size-4" />}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                        {session.current ? 'نشست فعلی (این دستگاه)' : 'دستگاه دیگر'}
                        {session.current ? <span className="a-badge a-badge-accent">فعلی</span> : null}
                      </p>
                      <p className="mt-1 max-w-xl truncate text-[11px] text-muted2" title={session.user_agent} dir="ltr">
                        {session.user_agent || 'نامشخص'}
                      </p>
                      <p className="mt-1 text-[11px] text-muted">
                        شروع: {formatDateFa(session.created_at, true)} · آخرین فعالیت: {formatDateFa(session.last_seen_at, true)} · انقضا: {formatDateFa(session.expires_at, true)}
                      </p>
                    </div>
                  </div>
                  {session.ip ? (
                    <span className="rounded-lg border border-line px-2 py-1 font-mono text-[11px] text-muted" dir="ltr">
                      {session.ip}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
