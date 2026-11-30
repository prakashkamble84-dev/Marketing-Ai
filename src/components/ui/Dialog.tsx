import { ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Button';

export interface DialogProps {
  open?: boolean;
  onClose: () => void;
  titleId: string;
  busy?: boolean;
  maxWidthClass?: string;
  children: ReactNode;
}

export function Dialog({
  open = true,
  onClose,
  titleId,
  busy = false,
  maxWidthClass = 'max-w-lg',
  children,
}: DialogProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={() => !busy && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className={`max-h-[90vh] w-full ${maxWidthClass} overflow-y-auto rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 text-[var(--ms-text)] shadow-[var(--ms-shadow-dialog)] sm:p-6`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function DialogHeader({
  titleId,
  title,
  description,
  onClose,
  closeLabel = 'Close dialog',
  busy = false,
  badge,
}: {
  titleId: string;
  title: ReactNode;
  description?: ReactNode;
  onClose: () => void;
  closeLabel?: string;
  busy?: boolean;
  badge?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2
            id={titleId}
            className="font-display text-lg font-bold text-[var(--ms-text)] sm:text-xl"
          >
            {title}
          </h2>
          {badge}
        </div>
        {description && (
          <p className="mt-1 text-xs leading-relaxed text-[var(--ms-text-muted)]">
            {description}
          </p>
        )}
      </div>
      <IconButton
        onClick={onClose}
        disabled={busy}
        aria-label={closeLabel}
        size="sm"
      >
        <X size={18} />
      </IconButton>
    </div>
  );
}

export function DialogFooter({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[var(--ms-border)] pt-4 ${className}`}
    >
      {children}
    </div>
  );
}
