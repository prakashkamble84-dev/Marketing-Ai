import { ReactNode } from 'react';
import { AlertCircle, LucideIcon } from 'lucide-react';
import { Button } from './Button';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--ms-border-strong)] bg-[var(--ms-surface)] px-6 py-10 text-center ${className}`}
    >
      <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] text-[var(--ms-gold-text)]">
        <Icon size={20} aria-hidden="true" />
      </div>
      <h3 className="font-display text-sm font-semibold text-[var(--ms-text)] sm:text-base">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--ms-text-secondary)] sm:text-sm">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({
  rows = 3,
  label = 'Loading content...',
  className = '',
}: {
  rows?: number;
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`space-y-3 ${className}`}
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-14 animate-pulse rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-subtle)]"
        />
      ))}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
  retryLabel = 'Retry',
  action,
  className = '',
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ms-danger-border)] bg-[var(--ms-danger-surface)] px-4 py-3 text-sm text-[var(--ms-danger-text)] ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
        <span className="break-words">{message}</span>
      </div>
      {(onRetry || action) && (
        <div className="flex shrink-0 items-center gap-2">
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              {retryLabel}
            </Button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
