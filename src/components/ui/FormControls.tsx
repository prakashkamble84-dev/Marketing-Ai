import {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  forwardRef,
} from 'react';
import { Search } from 'lucide-react';

const CONTROL_BASE_CLASSES =
  'w-full rounded-lg border bg-[var(--ms-surface)] text-sm text-[var(--ms-text)] placeholder:text-[var(--ms-text-muted)] transition-colors focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:bg-[var(--ms-surface-subtle)] disabled:opacity-75';

function getControlBorderClasses(hasError?: boolean) {
  return hasError
    ? 'border-[var(--ms-danger)] focus:border-[var(--ms-danger)] focus-visible:ring-rose-500/20'
    : 'border-[var(--ms-border-strong)] focus:border-[var(--ms-focus-ring)] focus-visible:ring-[var(--ms-focus-halo)]';
}

export interface FieldLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export function FieldLabel({
  required,
  className = '',
  children,
  ...props
}: FieldLabelProps) {
  return (
    <label
      className={`mb-1.5 block text-sm font-medium text-[var(--ms-text)] ${className}`}
      {...props}
    >
      {children}
      {required && (
        <span className="ml-0.5 text-[var(--ms-danger-text)]" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export function FieldHelper({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={`mt-1 text-xs leading-relaxed text-[var(--ms-text-muted)] ${className}`}>
      {children}
    </p>
  );
}

export function FieldError({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      role="alert"
      className={`mt-1 text-xs font-medium text-[var(--ms-danger-text)] ${className}`}
    >
      {children}
    </p>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { hasError = false, className = '', ...props },
  ref
) {
  return (
    <input
      ref={ref}
      aria-invalid={hasError || undefined}
      className={`min-h-[40px] px-3 py-2 ${CONTROL_BASE_CLASSES} ${getControlBorderClasses(hasError)} ${className}`}
      {...props}
    />
  );
});

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ hasError = false, className = '', ...props }, ref) {
    return (
      <textarea
        ref={ref}
        aria-invalid={hasError || undefined}
        className={`px-3 py-2 ${CONTROL_BASE_CLASSES} ${getControlBorderClasses(hasError)} ${className}`}
        {...props}
      />
    );
  }
);

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { hasError = false, className = '', ...props },
  ref
) {
  return (
    <select
      ref={ref}
      aria-invalid={hasError || undefined}
      className={`min-h-[40px] px-3 py-2 ${CONTROL_BASE_CLASSES} ${getControlBorderClasses(hasError)} ${className}`}
      {...props}
    />
  );
});

export interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
  containerClassName?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput({ containerClassName = '', className = '', ...props }, ref) {
    return (
      <div className={`relative ${containerClassName}`}>
        <Search
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--ms-text-muted)]"
        />
        <input
          ref={ref}
          type="search"
          className={`min-h-[40px] pr-3 pl-9 py-2 ${CONTROL_BASE_CLASSES} ${getControlBorderClasses(false)} ${className}`}
          {...props}
        />
      </div>
    );
  }
);
