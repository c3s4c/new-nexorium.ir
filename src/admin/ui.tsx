import { useCallback, useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button as AstryxButton } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { EmptyState as AstryxEmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { Pagination as AstryxPagination } from '@astryxdesign/core/Pagination';
import { Skeleton as AstryxSkeleton } from '@astryxdesign/core/Skeleton';
import { Spinner as AstryxSpinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { useToast } from '@astryxdesign/core/Toast';
import { AlertTriangle, ImageOff, Info, RefreshCw } from './icons';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

// ---------------------------------------------------------------------------
// Toasts (global event bus backed by the Astryx Toast system)
// ---------------------------------------------------------------------------
type ToastKind = 'success' | 'error' | 'info';
const TOAST_EVENT = 'nex-toast';

export function toast(message: string, kind: ToastKind = 'success'): void {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message, kind } }));
}

export function Toaster() {
  const showToast = useToast();
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ message: string; kind: ToastKind }>).detail;
      if (!detail?.message) return;
      showToast({
        body: detail.message,
        type: detail.kind === 'error' ? 'error' : 'info',
        isAutoHide: detail.kind !== 'error',
        autoHideDuration: detail.kind === 'error' ? 6000 : 3800,
      });
    };
    window.addEventListener(TOAST_EVENT, handler);
    return () => window.removeEventListener(TOAST_EVENT, handler);
  }, [showToast]);
  return null;
}

// ---------------------------------------------------------------------------
// Buttons (Astryx Button)
// ---------------------------------------------------------------------------
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'subtle' | 'danger' | 'danger-solid';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({ variant = 'ghost', size = 'md', loading = false, icon, children, className, disabled, type = 'button', ...rest }: ButtonProps) {
  const text = typeof children === 'string' ? children : typeof children === 'number' ? String(children) : '';
  const isIconOnly = size === 'icon';
  const astryxVariant = variant === 'primary' ? 'primary' : variant === 'danger' || variant === 'danger-solid' ? 'destructive' : variant === 'ghost' || variant === 'subtle' ? 'ghost' : 'secondary';
  const astryxSize = size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : 'md';
  const ariaLabel = typeof (rest as Record<string, unknown>)['aria-label'] === 'string' ? String((rest as Record<string, unknown>)['aria-label']) : '';
  return (
    <AstryxButton
      type={type}
      label={isIconOnly ? ariaLabel || 'button' : text || ariaLabel || 'button'}
      variant={astryxVariant}
      size={astryxSize}
      isIconOnly={isIconOnly}
      isLoading={loading}
      isDisabled={disabled || loading}
      icon={icon}
      className={cx('a-btn-astryx', className)}
      {...rest}
    >
      {isIconOnly ? undefined : children}
    </AstryxButton>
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
            {title ? (
              <Heading level={2} className="a-card-title">
                {title}
              </Heading>
            ) : null}
            {description ? (
              <Text as="p" className="a-hint mt-1">
                {description}
              </Text>
            ) : null}
          </div>
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Modal & confirm dialog (Astryx Dialog + Layout)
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
  const width = size === 'xl' ? 1080 : size === 'lg' ? 920 : 560;
  return (
    <Dialog
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      width={width}
      maxHeight="86dvh"
      purpose="form"
      className={cx('a-modal', size === 'lg' && 'a-modal-lg', size === 'xl' && 'a-modal-xl')}
    >
      <Layout
        height="auto"
        header={
          <DialogHeader
            title={title}
            hasDivider
            onOpenChange={(isOpen) => {
              if (!isOpen) onClose();
            }}
          />
        }
        content={<LayoutContent>{children}</LayoutContent>}
        footer={
          footer ? (
            <LayoutFooter hasDivider>
              <div className="a-modal-footer">{footer}</div>
            </LayoutFooter>
          ) : undefined
        }
      />
    </Dialog>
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
  if (status !== 'published') return <Badge variant="neutral" label="پیش‌نویس" />;
  if (publishedAt && new Date(publishedAt).getTime() > Date.now()) {
    return <Badge variant="warning" label="زمان‌بندی‌شده" />;
  }
  return <Badge variant="success" label="منتشرشده" />;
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
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-muted2">{total != null ? `مجموع: ${total.toLocaleString('fa-IR')} مورد` : null}</p>
      <AstryxPagination page={page} totalPages={totalPages} onChange={onChange} label="صفحه‌بندی" size="sm" />
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return <AstryxEmptyState title={title} description={text} icon={icon ?? <Info className="size-6" />} actions={action} />;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-bad/35 bg-bad/[0.07] p-3">
      <Banner
        status="error"
        title={message}
        endContent={
          onRetry ? (
            <Button variant="ghost" size="sm" icon={<RefreshCw className="size-3.5" />} onClick={onRetry}>
              تلاش دوباره
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <span className={cx('block', className)} aria-hidden="true">
      <AstryxSkeleton width="100%" height="100%" radius={3} />
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center justify-center text-accent', className)}>
      <AstryxSpinner size="md" aria-label="در حال بارگذاری" />
    </span>
  );
}

export function LoadingBlock({ rows = 4 }: { rows?: number }) {
  return (
    <div className="grid gap-3" aria-label="در حال بارگذاری">
      {Array.from({ length: rows }).map((_, i) => (
        <AstryxSkeleton key={i} width="100%" height={44} radius={3} index={i} />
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
        <Heading level={1} className="text-xl font-extrabold text-ink sm:text-2xl">
          {title}
        </Heading>
        {description ? (
          <Text as="p" className="mt-1.5 max-w-2xl text-sm leading-8 text-muted">
            {description}
          </Text>
        ) : null}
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
