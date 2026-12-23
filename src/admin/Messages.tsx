import { useCallback, useEffect, useState } from 'react';
import { Archive, CheckCheck, Eye, Inbox, Mail, Phone, Search, Trash2 } from 'lucide-react';
import type { ContactMessage, MessageStatus, Paginated } from '../shared/types';
import { api, ApiError, formatDateFa } from './api';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBox,
  Modal,
  PageHeader,
  Pagination,
  Spinner,
  cx,
  toast,
  useDebounced,
} from './ui';

const STATUS_META: Record<MessageStatus, { label: string; cls: string }> = {
  new: { label: 'جدید', cls: 'a-badge-accent' },
  read: { label: 'خوانده‌شده', cls: '' },
  handled: { label: 'بررسی‌شده', cls: 'a-badge-ok' },
  archived: { label: 'بایگانی', cls: 'a-badge-muted' },
};

function StatusChip({ status }: { status: MessageStatus }) {
  return <span className={`a-badge ${STATUS_META[status].cls}`}>{STATUS_META[status].label}</span>;
}

export function MessagesPage({ navigate, openId }: { navigate: (to: string) => void; openId: number | null }) {
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q, 350);
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('created_desc');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<ContactMessage> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, status, sort]);

  const load = useCallback(() => {
    let alive = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), pageSize: '15', sort });
    if (debouncedQ.trim()) params.set('q', debouncedQ.trim());
    if (status) params.set('status', status);
    api<Paginated<ContactMessage>>(`/messages?${params.toString()}`)
      .then((res) => {
        if (!alive) return;
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setError(err instanceof ApiError ? err.message : 'دریافت پیام‌ها ناموفق بود.');
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [page, sort, status, debouncedQ]);

  useEffect(() => load(), [load, reloadKey]);

  // Open a specific message from the route (/admin/messages/:id)
  useEffect(() => {
    let alive = true;
    if (openId == null) {
      setSelected(null);
      setDetailError('');
      return;
    }
    setDetailLoading(true);
    setDetailError('');
    setSelected(null);
    api<ContactMessage>(`/messages/${openId}`)
      .then(async (msg) => {
        if (!alive) return;
        setSelected(msg);
        setDetailLoading(false);
        if (msg.status === 'new') {
          try {
            const updated = await api<ContactMessage>(`/messages/${msg.id}`, { method: 'PATCH', body: { status: 'read' } });
            if (!alive) return;
            setSelected(updated);
            setData((prev) => (prev ? { ...prev, items: prev.items.map((m) => (m.id === updated.id ? updated : m)) } : prev));
          } catch {
            /* non-critical */
          }
        }
      })
      .catch((err) => {
        if (!alive) return;
        setDetailError(err instanceof ApiError ? err.message : 'دریافت پیام ناموفق بود.');
        setDetailLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [openId]);

  async function changeStatus(message: ContactMessage, next: MessageStatus) {
    setUpdating(true);
    try {
      const updated = await api<ContactMessage>(`/messages/${message.id}`, { method: 'PATCH', body: { status: next } });
      setSelected((prev) => (prev && prev.id === updated.id ? updated : prev));
      setData((prev) => (prev ? { ...prev, items: prev.items.map((m) => (m.id === updated.id ? updated : m)) } : prev));
      toast(`وضعیت پیام به «${STATUS_META[next].label}» تغییر کرد.`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'تغییر وضعیت ناموفق بود.', 'error');
    } finally {
      setUpdating(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`/messages/${deleteTarget.id}`, { method: 'DELETE' });
      toast('پیام حذف شد.');
      setDeleteTarget(null);
      if (openId === deleteTarget.id) navigate('/admin/messages');
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'حذف پیام ناموفق بود.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  const items = data?.items ?? [];
  const modalOpen = openId !== null;

  return (
    <div>
      <PageHeader
        title="پیام‌های دریافتی"
        description="پیام‌های ارسال‌شده از فرم صفحه ارتباط با ما. این فرم برای پیشنهادات، انتقادات و درخواست‌های همکاری است؛ پس از بررسی، در صورت نیاز با فرستنده تماس گرفته می‌شود."
      />

      <div className="a-card mb-4 p-3.5">
        <div className="grid gap-2.5 md:grid-cols-[minmax(0,1fr)_170px_170px]">
          <div className="relative">
            <Search className="pointer-events-none absolute inset-y-0 right-3 my-auto size-4 text-muted2" />
            <input className="a-input pr-9" value={q} onChange={(event) => setQ(event.target.value)} placeholder="جستجو بر اساس نام، شماره تلفن یا موضوع…" aria-label="جستجو در پیام‌ها" />
          </div>
          <select className="a-input" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="فیلتر وضعیت">
            <option value="">همه وضعیت‌ها</option>
            <option value="new">جدید</option>
            <option value="read">خوانده‌شده</option>
            <option value="handled">بررسی‌شده</option>
            <option value="archived">بایگانی</option>
          </select>
          <select className="a-input" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="مرتب‌سازی">
            <option value="created_desc">جدیدترین اول</option>
            <option value="created_asc">قدیمی‌ترین اول</option>
          </select>
        </div>
      </div>

      {error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : loading && !data ? (
        <div className="a-card p-8 text-center text-sm text-muted">در حال بارگذاری پیام‌ها…</div>
      ) : items.length === 0 ? (
        <div className="a-card">
          <EmptyState icon={<Inbox className="size-6" />} title="پیامی یافت نشد" text={debouncedQ || status ? 'با فیلترهای فعلی پیامی پیدا نشد.' : 'هنوز پیامی از فرم ارتباط با ما دریافت نشده است.'} />
        </div>
      ) : (
        <div className={cx('a-card overflow-hidden transition-opacity', loading && 'opacity-60')}>
          <div className="hidden overflow-x-auto md:block">
            <table className="a-table">
              <thead>
                <tr>
                  <th>فرستنده</th>
                  <th>موضوع</th>
                  <th>وضعیت</th>
                  <th>تاریخ دریافت</th>
                  <th className="text-end">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {items.map((msg) => (
                  <tr key={msg.id} className="cursor-pointer" onClick={() => navigate(`/admin/messages/${msg.id}`)}>
                    <td>
                      <p className={cx('text-ink', msg.status === 'new' ? 'font-bold' : 'font-medium')}>{msg.name}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted2" dir="ltr">
                        {msg.phone}
                      </p>
                    </td>
                    <td className="max-w-[280px]">
                      <p className="truncate text-sm text-ink2">{msg.subject}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted2">{msg.message}</p>
                    </td>
                    <td>
                      <StatusChip status={msg.status} />
                    </td>
                    <td className="whitespace-nowrap text-xs text-muted">{formatDateFa(msg.created_at, true)}</td>
                    <td onClick={(event) => event.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" className="a-btn a-btn-subtle a-btn-icon" title="مشاهده پیام" onClick={() => navigate(`/admin/messages/${msg.id}`)}>
                          <Eye className="size-4" />
                        </button>
                        <button
                          type="button"
                          className="a-btn a-btn-subtle a-btn-icon text-bad hover:bg-bad/10 hover:text-bad"
                          title="حذف پیام"
                          onClick={() => setDeleteTarget(msg)}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-line md:hidden">
            {items.map((msg) => (
              <li key={msg.id} className="p-4">
                <button type="button" className="w-full text-start" onClick={() => navigate(`/admin/messages/${msg.id}`)}>
                  <div className="flex items-start justify-between gap-2">
                    <p className={cx('text-sm text-ink', msg.status === 'new' ? 'font-bold' : 'font-semibold')}>{msg.name}</p>
                    <StatusChip status={msg.status} />
                  </div>
                  <p className="mt-1 text-xs text-ink2">{msg.subject}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-6 text-muted2">{msg.message}</p>
                  <p className="mt-1.5 text-[11px] text-muted2">{formatDateFa(msg.created_at, true)}</p>
                </button>
                <div className="mt-2.5 flex gap-1.5">
                  <Button size="sm" variant="ghost" icon={<Eye className="size-3.5" />} onClick={() => navigate(`/admin/messages/${msg.id}`)}>
                    مشاهده
                  </Button>
                  <Button size="sm" variant="danger" icon={<Trash2 className="size-3.5" />} onClick={() => setDeleteTarget(msg)}>
                    حذف
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {data ? (
            <div className="border-t border-line px-4 pb-4">
              <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />
            </div>
          ) : null}
        </div>
      )}

      {/* Message detail modal */}
      <Modal
        open={modalOpen}
        title="جزئیات پیام"
        onClose={() => navigate('/admin/messages')}
        size="lg"
        footer={
          selected ? (
            <>
              <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setDeleteTarget(selected)} className="me-auto">
                حذف پیام
              </Button>
              <Button variant="ghost" loading={updating} icon={<Archive className="size-4" />} onClick={() => changeStatus(selected, 'archived')} disabled={selected.status === 'archived'}>
                بایگانی
              </Button>
              <Button variant="primary" loading={updating} icon={<CheckCheck className="size-4" />} onClick={() => changeStatus(selected, 'handled')} disabled={selected.status === 'handled'}>
                بررسی شد
              </Button>
            </>
          ) : null
        }
      >
        {detailLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
            <Spinner /> در حال دریافت پیام…
          </div>
        ) : detailError ? (
          <ErrorBox message={detailError} onRetry={() => navigate('/admin/messages')} />
        ) : selected ? (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-base font-bold text-ink">{selected.name}</p>
                <p className="mt-0.5 text-xs text-muted2">{formatDateFa(selected.created_at, true)}</p>
              </div>
              <StatusChip status={selected.status} />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <a className="flex items-center gap-2.5 rounded-xl border border-line bg-white/[0.02] px-3.5 py-2.5 text-sm text-ink2 hover:border-accent/40" href={`tel:${selected.phone}`} dir="ltr">
                <Phone className="size-4 shrink-0 text-accent" />
                <span>{selected.phone}</span>
              </a>
              {selected.email ? (
                <a className="flex items-center gap-2.5 rounded-xl border border-line bg-white/[0.02] px-3.5 py-2.5 text-sm text-ink2 hover:border-accent/40" href={`mailto:${selected.email}`} dir="ltr">
                  <Mail className="size-4 shrink-0 text-accent" />
                  <span className="truncate">{selected.email}</span>
                </a>
              ) : (
                <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-line px-3.5 py-2.5 text-xs text-muted2">ایمیل ثبت نشده است</div>
              )}
            </div>

            <div>
              <p className="a-label">موضوع</p>
              <p className="rounded-xl border border-line bg-white/[0.02] px-3.5 py-2.5 text-sm font-semibold text-ink">{selected.subject}</p>
            </div>

            <div>
              <p className="a-label">متن پیام</p>
              <div className="max-h-[320px] overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-[#080f1b] px-4 py-3.5 text-sm leading-8 text-ink2">
                {selected.message}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <span className="text-xs text-muted">تغییر وضعیت:</span>
              {(['new', 'read', 'handled', 'archived'] as MessageStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={updating}
                  onClick={() => changeStatus(selected, st)}
                  className={cx(
                    'rounded-full border px-3 py-1.5 text-xs transition disabled:opacity-50',
                    selected.status === st ? 'border-accent/55 bg-accent/15 font-semibold text-accent' : 'border-line bg-white/[0.02] text-muted hover:border-line2 hover:text-ink'
                  )}
                >
                  {STATUS_META[st].label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="حذف پیام دریافتی"
        message={
          deleteTarget ? (
            <>
              آیا از حذف پیام «<strong className="text-ink">{deleteTarget.subject}</strong>» ارسالی {deleteTarget.name} اطمینان دارید؟ این عملیات قابل بازگشت نیست.
            </>
          ) : null
        }
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
