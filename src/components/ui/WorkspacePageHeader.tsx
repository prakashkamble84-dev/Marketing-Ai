import { ReactNode } from 'react';
import { Badge } from './Badge';

export interface WorkspacePageHeaderProps {
  title: string;
  description: string;
  isDemoMode?: boolean;
  showModeBadge?: boolean;
  actions?: ReactNode;
  eyebrow?: string;
}

export function WorkspacePageHeader({
  title,
  description,
  isDemoMode = false,
  showModeBadge = true,
  actions,
  eyebrow,
}: WorkspacePageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-[var(--ms-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        {eyebrow && (
          <p className="text-xs font-semibold tracking-wide text-[var(--ms-gold-text)]">
            {eyebrow}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="ms-heading-page truncate">{title}</h1>
          {showModeBadge && (
            <Badge variant={isDemoMode ? 'warning' : 'success'}>
              {isDemoMode ? 'Demo Mode' : 'Supabase Connected'}
            </Badge>
          )}
        </div>
        <p className="ms-body max-w-2xl">{description}</p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          {actions}
        </div>
      )}
    </header>
  );
}
