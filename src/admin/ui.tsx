import { useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Info,
  Loader2,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

// ---------------------------------------------------------------------------
// Toasts (global event bus, no provider needed)
// ---------------------------------------------------------------------------
type ToastKind = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}
const TOAST_EVENT = 'nex-toast';

export function toast(message: string, kind: ToastKind = 'success'): void {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message, kind } }));
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ message: string; kind: ToastKind }>).detail;
      const id = ++counter.current;
      setItems((prev) => [...prev.slice(-3), { id, kind: detail.kind, message: detail.message }]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== id));
      }, detail.kind === 'error' ? 6000 : 3800);
    };
    window.addEventListener(TOAST_EVENT, handler);
    return () => window.removeEventListener(TOAST_EVENT, handler);
  }, []);

  return (
    <div className="fixed bottom-4 left-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
      {items.map((item) => (
        <div
          key={item.id}
          className={cx(
            'a-card flex items-start gap-2.5 px-4 py-3 text-sm leading-7 shadow-2xl',
            item.kind === 'success' && 'border-ok/40',
            item.kind === 'error' && 'border-bad/45',
            item.kind === 'info' && 'border-line2'
          )}
          role="status"
        >
          {item.kind === 'success' ? (
            <CheckCircle2 className="mt-1 size-4 shrink-0 text-ok" />
          ) : item.kind === 'error' ? (
            <XCircle className="mt-1 size-4 shrink-0 text-bad" />
          ) : (
            <Info className="mt-1 size-4 shrink-0 text-accent" />
          )}
          <span className="min-w-0 flex-1 break-words text-ink2">{item.message}</span>
          <button
            type="button"
            className="shrink-0 rounded-md p-1 text-muted2 hover:bg-white/5 hover:text-ink"
            onClick={() => setItems((prev) => prev.filter((t) => t.id !== item.id))}
            aria-label="بستن"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'subtle' | 'danger' | 'danger-solid';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({ variant = 'ghost', size = 'md', loading = false, icon, children, className, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'a-btn',
        variant === 'primary' && 'a-btn-primary',
        variant === 'ghost' && 'a-btn-ghost',
        variant === 'subtle' && 'a-btn-subtle',
        variant === 'danger' && 'a-btn-danger',
        variant === 'danger-solid' && 'a-btn-danger-solid',
        size === 'sm' && 'a-btn-sm',
        size === 'lg' && 'a-btn-lg',
        size === 'icon' && 'a-btn-icon',
        className
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Form helpers
// ---------------------------------------------------------------------------
export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label ? (
        <label className="a-label" htmlFor={htmlFor}>
          {label}
          {required ? <span className="text-bad"> *</span> : null}
        </label>
      ) : null}
      {children}
      {error ? <p className="a-error">{error}</p> : hint ? <p className="a-hint">{hint}</p> : null}
    </div>
  );
}

export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
  id,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section className={cx('a-card p-4 sm:p-5', className)} id={id}>
      {title || actions ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title ? <h2 className="a-card-title">{title}</h2> : null}
            {description ? <p className="a-hint mt-1">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Modal & confirm dialog
// ---------------------------------------------------------------------------
export function Modal({
  open,
  title,
  onClose,
  children,
  size = 'md',
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  size?: 'md' | 'lg' | 'xl';
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="a-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={cx('a-modal', size === 'lg' && 'a-modal-lg', size === 'xl' && 'a-modal-xl')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-base font-bold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-ink"
            aria-label="بستن"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer ? <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div> : null}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'تأیید و حذف',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={loading}>
            انصراف
          </Button>
          <Button variant="danger-solid" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-bad/30 bg-bad/10 text-bad">
          <AlertTriangle className="size-5" />
        </span>
        <div className="text-sm leading-8 text-ink2">{message}</div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Status, pagination, empty/error/skeleton states
// ---------------------------------------------------------------------------
export function StatusBadge({ status, publishedAt }: { status: string; publishedAt?: string | null }) {
  if (status !== 'published') return <span className="a-badge a-badge-muted">پیش‌نویس</span>;
  if (publishedAt && new Date(publishedAt).getTime() > Date.now()) {
    return <span className="a-badge a-badge-warn">زمان‌بندی‌شده</span>;
  }
  return (
    <span className="a-badge a-badge-ok">
      <span className="size-1.5 rounded-full bg-ok" />
      منتشرشده
    </span>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total?: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  const pages: Array<number | '…'> = [];
  if (totalPages <= 6) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    const set = new Set<number>([1, totalPages, page - 1, page, page + 1]);
    const sorted = [...set].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
    let prev = 0;
    for (const p of sorted) {
      if (p - prev > 1) pages.push('…');
      pages.push(p);
      prev = p;
    }
  }
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-muted2">
        {total != null ? `مجموع: ${total.toLocaleString('fa-IR')} مورد` : null}
      </p>
      <nav className="flex flex-wrap items-center gap-1.5" aria-label="صفحه‌بندی">
        <button
          type="button"
          className="a-btn a-btn-ghost a-btn-sm"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          aria-label="صفحه قبلی"
        >
          <ChevronRight className="size-4" />
          قبلی
        </button>
        {pages.map((p, idx) =>
          p === '…' ? (
            <span key={`e${idx}`} className="px-1 text-muted2">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-current={p === page ? 'page' : undefined}
              className={cx(
                'a-btn a-btn-sm min-w-8 px-2',
                p === page ? 'border-accent/50 bg-accent/15 text-accent' : 'a-btn-ghost'
              )}
            >
              {p.toLocaleString('fa-IR')}
            </button>
          )
        )}
        <button
          type="button"
          className="a-btn a-btn-ghost a-btn-sm"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          aria-label="صفحه بعدی"
        >
          بعدی
          <ChevronLeft className="size-4" />
        </button>
      </nav>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-14 text-center">
      <span className="mb-1 grid size-14 place-items-center rounded-2xl border border-line2 bg-white/[0.03] text-muted">
        {icon ?? <Info className="size-6" />}
      </span>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {text ? <p className="max-w-md text-sm leading-8 text-muted">{text}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-bad/35 bg-bad/[0.07] px-4 py-8 text-center">
      <AlertTriangle className="size-6 text-bad" />
      <p className="max-w-lg text-sm leading-8 text-ink2">{message}</p>
      {onRetry ? (
        <Button variant="ghost" size="sm" icon={<RefreshCw className="size-3.5" />} onClick={onRetry}>
          تلاش دوباره
        </Button>
      ) : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('a-skeleton', className)} />;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cx('animate-spin text-accent', className ?? 'size-5')} />;
}

export function LoadingBlock({ rows = 4 }: { rows?: number }) {
  return (
    <div className="grid gap-3" aria-label="در حال بارگذاری">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  breadcrumb,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  breadcrumb?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {breadcrumb ? <div className="mb-2 text-xs text-muted2">{breadcrumb}</div> : null}
        <h1 className="text-xl font-extrabold text-ink sm:text-2xl">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm leading-8 text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Media thumbnail with graceful fallback for broken external images
// ---------------------------------------------------------------------------
export function MediaThumb({
  id,
  alt = '',
  className,
  imgClassName,
}: {
  id: string | null | undefined;
  alt?: string;
  className?: string;
  imgClassName?: string;
}) {
  const [broken, setBroken] = useState(false);
  const onError = useCallback(() => setBroken(true), []);
  useEffect(() => {
    setBroken(false);
  }, [id]);
  if (!id) {
    return (
      <div className={cx('grid place-items-center bg-panel2 text-muted2', className)}>
        <ImageOff className="size-6" />
      </div>
    );
  }
  if (broken) {
    return (
      <div className={cx('grid place-items-center bg-panel2 text-muted2', className)} title="تصویر در دسترس نیست">
        <ImageOff className="size-6" />
      </div>
    );
  }
  return (
    <div className={cx('overflow-hidden bg-panel2', className)}>
      <img
        src={`/media/${id}`}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={onError}
        className={cx('size-full object-cover', imgClassName)}
      />
    </div>
  );
}

export function useDebounced<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
