import { ButtonHTMLAttributes, forwardRef } from 'react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'ghost'
  | 'danger';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border border-transparent bg-[#171717] text-white hover:bg-[#2A2A2A] active:bg-black dark:bg-[#F8F7F4] dark:text-[#171717] dark:hover:bg-[#E7E5E4]',
  secondary:
    'border border-[var(--ms-border-strong)] bg-[var(--ms-surface)] text-[var(--ms-text)] hover:border-[var(--ms-text)]/35 hover:bg-[var(--ms-surface-subtle)]',
  accent:
    'border border-transparent bg-[#7655C9] text-white hover:bg-[#6242B6] active:bg-[#5538A3]',
  ghost:
    'border border-transparent bg-transparent text-[var(--ms-text-secondary)] hover:bg-[var(--ms-surface-subtle)] hover:text-[var(--ms-text)]',
  danger:
    'border border-[var(--ms-danger-border)] bg-[var(--ms-danger-surface)] text-[var(--ms-danger-text)] hover:bg-rose-100 dark:hover:bg-rose-950/60',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs gap-1.5 rounded-lg',
  md: 'min-h-[40px] px-4 py-2 text-sm gap-2 rounded-lg',
  lg: 'min-h-[44px] px-5 py-2.5 text-sm gap-2 rounded-xl',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    className = '',
    type = 'button',
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    />
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  variant?: 'ghost' | 'secondary' | 'danger';
  size?: 'sm' | 'md';
}

const ICON_VARIANT_CLASSES: Record<
  NonNullable<IconButtonProps['variant']>,
  string
> = {
  ghost:
    'border border-transparent bg-transparent text-[var(--ms-text-secondary)] hover:bg-[var(--ms-surface-subtle)] hover:text-[var(--ms-text)]',
  secondary:
    'border border-[var(--ms-border)] bg-[var(--ms-surface)] text-[var(--ms-text)] hover:border-[var(--ms-border-strong)] hover:bg-[var(--ms-surface-subtle)]',
  danger:
    'border border-transparent bg-transparent text-[var(--ms-text-muted)] hover:bg-[var(--ms-danger-surface)] hover:text-[var(--ms-danger-text)]',
};

const ICON_SIZE_CLASSES: Record<NonNullable<IconButtonProps['size']>, string> = {
  sm: 'size-8 rounded-lg',
  md: 'size-10 rounded-lg',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    { variant = 'ghost', size = 'md', className = '', type = 'button', ...props },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex shrink-0 items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] disabled:cursor-not-allowed disabled:opacity-50 ${ICON_VARIANT_CLASSES[variant]} ${ICON_SIZE_CLASSES[size]} ${className}`}
        {...props}
      />
    );
  }
);
