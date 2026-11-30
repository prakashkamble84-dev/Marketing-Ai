import { HTMLAttributes } from 'react';

export function Card({
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] shadow-[var(--ms-shadow-subtle)] ${className}`}
      {...props}
    />
  );
}

export function Panel({
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] ${className}`}
      {...props}
    />
  );
}

export function CardHeader({
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`flex items-start justify-between gap-4 border-b border-[var(--ms-border)] px-5 py-4 ${className}`}
      {...props}
    />
  );
}

export function CardTitle({
  className = '',
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={`font-display text-base font-semibold text-[var(--ms-text)] ${className}`}
      {...props}
    />
  );
}

export function CardDescription({
  className = '',
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={`mt-1 text-sm leading-relaxed text-[var(--ms-text-secondary)] ${className}`}
      {...props}
    />
  );
}

export function CardContent({
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={`p-5 ${className}`} {...props} />;
}

export function CardFooter({
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`flex flex-wrap items-center justify-end gap-3 border-t border-[var(--ms-border)] px-5 py-3.5 ${className}`}
      {...props}
    />
  );
}
