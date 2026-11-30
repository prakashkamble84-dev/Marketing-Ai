import { HTMLAttributes, ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Clock, Info } from 'lucide-react';

export type BadgeVariant =
  | 'neutral'
  | 'purple'
  | 'gold'
  | 'success'
  | 'warning'
  | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    'border-[var(--ms-border)] bg-[var(--ms-surface-subtle)] text-[var(--ms-text-secondary)]',
  purple:
    'border-[#7655C9]/25 bg-[var(--ms-lavender-soft)] text-[var(--ms-purple-text)]',
  gold:
    'border-[#C7A15A]/45 bg-[#C7A15A]/10 text-[var(--ms-gold-text)]',
  success:
    'border-[var(--ms-success-border)] bg-[var(--ms-success-surface)] text-[var(--ms-success-text)]',
  warning:
    'border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] text-[var(--ms-warning-text)]',
  danger:
    'border-[var(--ms-danger-border)] bg-[var(--ms-danger-surface)] text-[var(--ms-danger-text)]',
};

export function Badge({
  variant = 'neutral',
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

export type StatusKind = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

export function StatusIndicator({
  status,
  label,
  className = '',
}: {
  status: StatusKind;
  label: ReactNode;
  className?: string;
}) {
  const icon = (() => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="size-4 shrink-0 text-[var(--ms-success-text)]" aria-hidden="true" />;
      case 'warning':
        return <Clock className="size-4 shrink-0 text-[var(--ms-gold-text)]" aria-hidden="true" />;
      case 'danger':
        return <AlertCircle className="size-4 shrink-0 text-[var(--ms-danger-text)]" aria-hidden="true" />;
      case 'info':
        return <Info className="size-4 shrink-0 text-[var(--ms-purple-text)]" aria-hidden="true" />;
      default:
        return <AlertCircle className="size-4 shrink-0 text-[var(--ms-text-muted)]" aria-hidden="true" />;
    }
  })();

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ms-text-secondary)] ${className}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}
