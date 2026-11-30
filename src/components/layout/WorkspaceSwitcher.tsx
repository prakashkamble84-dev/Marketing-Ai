import { useState, useRef, useEffect } from 'react';
import { ChevronsUpDown, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBrand } from '../../context/BrandContext';
import { supabase } from '../../lib/supabase';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import { resolveModuleDataMode } from '../../utils/appMode';

interface WorkspaceOption {
  id: string;
  name: string;
}

const DEMO_WORKSPACES: WorkspaceOption[] = [
  { id: 'demo-1', name: 'Acme Studio' },
  { id: 'demo-2', name: 'Marketing Lab' },
];

export default function WorkspaceSwitcher() {
  const { user, appMode } = useAuth();
  const { brand } = useBrand();
  const dataMode = resolveModuleDataMode(appMode);

  const [isOpen, setIsOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>(() =>
    dataMode === 'demo' ? DEMO_WORKSPACES : []
  );
  const [selected, setSelected] = useState<WorkspaceOption | null>(() =>
    dataMode === 'demo' ? DEMO_WORKSPACES[0] : null
  );
  const [loadError, setLoadError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (dataMode === 'demo') {
      setWorkspaces(DEMO_WORKSPACES);
      setSelected(DEMO_WORKSPACES[0]);
      setLoadError(false);
      return;
    }

    if (dataMode === 'loading') {
      setWorkspaces([]);
      setSelected(null);
      setLoadError(false);
      return;
    }

    if (dataMode === 'unauthenticated' || !user || !supabase) {
      setWorkspaces([]);
      setSelected(null);
      setLoadError(false);
      return;
    }

    let cancelled = false;
    setLoadError(false);

    (async () => {
      try {
        const ctx = await fetchWorkspaceContext(user.id);
        const { data, error } = await supabase
          .from('workspace_members')
          .select('workspace_id, workspaces ( id, name )')
          .eq('user_id', user.id)
          .eq('status', 'Active');

        if (cancelled) return;
        if (error) {
          setLoadError(true);
          setWorkspaces([]);
          setSelected(null);
          return;
        }

        const list: WorkspaceOption[] = ((data as Array<{
          workspace_id: string;
          workspaces: { id: string; name: string } | { id: string; name: string }[] | null;
        }>) || [])
          .map((row) => {
            const ws = Array.isArray(row.workspaces)
              ? row.workspaces[0]
              : row.workspaces;
            return {
              id: row.workspace_id,
              name: ws?.name || brand.name || 'Workspace',
            };
          });

        setWorkspaces(list);
        const active =
          list.find((item) => item.id === ctx.workspaceId) || list[0] || null;
        setSelected(active);
      } catch {
        if (!cancelled) {
          setLoadError(true);
          setWorkspaces([]);
          setSelected(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [brand.name, dataMode, user]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const displayName =
    dataMode === 'loading'
      ? 'Loading workspace...'
      : dataMode === 'unauthenticated'
      ? 'Not signed in'
      : loadError
      ? 'Workspace error'
      : selected?.name || (dataMode === 'demo' ? 'Acme Studio' : 'No workspace');

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => workspaces.length > 0 && setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        disabled={workspaces.length === 0}
        className="flex min-h-[42px] w-full items-center justify-between rounded-lg border border-[var(--ms-border)] bg-[var(--ms-surface)] px-3 py-2 text-sm text-[var(--ms-text)] transition-colors hover:border-[var(--ms-border-strong)] hover:bg-[var(--ms-canvas)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] disabled:cursor-default disabled:opacity-80"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-6 shrink-0 items-center justify-center rounded-md bg-[#171717] text-xs font-semibold text-[#C7A15A]">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <span className="truncate font-medium">{displayName}</span>
        </div>
        <ChevronsUpDown className="size-4 shrink-0 text-[var(--ms-text-muted)]" aria-hidden="true" />
      </button>

      {isOpen && workspaces.length > 0 && (
        <ul
          className="absolute top-full z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] py-1 shadow-[var(--ms-shadow-popover)]"
          role="listbox"
        >
          {workspaces.map((ws) => {
            const isSelected = selected?.id === ws.id;
            return (
              <li key={ws.id} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    setSelected(ws);
                    setIsOpen(false);
                  }}
                  className={`flex min-h-[38px] w-full items-center justify-between px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ms-focus-ring)] ${
                    isSelected
                      ? 'bg-[var(--ms-lavender-soft)] font-medium text-[var(--ms-purple-text)]'
                      : 'text-[var(--ms-text)] hover:bg-[var(--ms-surface-subtle)]'
                  }`}
                >
                  <span className="truncate">{ws.name}</span>
                  {isSelected && (
                    <Check
                      className="size-4 shrink-0 text-[var(--ms-purple-text)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
