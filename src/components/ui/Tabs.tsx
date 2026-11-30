import { ButtonHTMLAttributes, ReactNode } from 'react';

export function TabList({
  label,
  className = '',
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={`inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-subtle)] p-1 ${className}`}
    >
      {children}
    </div>
  );
}

export interface TabTriggerProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected: boolean;
}

export function TabTrigger({
  selected,
  className = '',
  type = 'button',
  ...props
}: TabTriggerProps) {
  return (
    <button
      type={type}
      role="tab"
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      className={`inline-flex min-h-[38px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] sm:text-sm ${
        selected
          ? 'bg-[#171717] text-white shadow-sm dark:bg-[#F8F7F4] dark:text-[#171717]'
          : 'text-[var(--ms-text-secondary)] hover:bg-[var(--ms-surface)] hover:text-[var(--ms-text)]'
      } ${className}`}
      {...props}
    />
  );
}
