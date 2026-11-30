import { ReactNode, useEffect, useRef } from 'react';
import { Check } from 'lucide-react';

export interface DropdownProps {
  open: boolean;
  onClose: () => void;
  trigger: ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
  widthClass?: string;
  className?: string;
}

export function Dropdown({
  open,
  onClose,
  trigger,
  children,
  align = 'left',
  widthClass = 'w-full',
  className = '',
}: DropdownProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, onClose]);

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {trigger}
      {open && (
        <div
          className={`absolute top-full z-30 mt-1.5 ${widthClass} ${
            align === 'right' ? 'right-0' : 'left-0'
          } overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] py-1 shadow-[var(--ms-shadow-popover)]`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function DropdownItem({
  selected = false,
  onClick,
  children,
}: {
  selected?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ms-focus-ring)] ${
        selected
          ? 'bg-[var(--ms-lavender-soft)] font-medium text-[var(--ms-purple-text)]'
          : 'text-[var(--ms-text)] hover:bg-[var(--ms-surface-subtle)]'
      }`}
    >
      <span className="truncate">{children}</span>
      {selected && (
        <Check
          className="size-4 shrink-0 text-[var(--ms-purple-text)]"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
