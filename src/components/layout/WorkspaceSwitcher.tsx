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
        className="flex w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 hover:bg-slate-50 disabled:cursor-default disabled:opacity-80"
      >
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex size-6 shrink-0 items-center justify-center rounded bg-emerald-600 text-xs font-semibold text-white">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <span className="truncate">{displayName}</span>
        </div>
        <ChevronsUpDown className="size-4 shrink-0 text-slate-500" />
      </button>

      {isOpen && workspaces.length > 0 && (
        <ul
          className="absolute top-full z-20 mt-1 w-full rounded-md border border-slate-200 bg-white shadow-lg"
          role="listbox"
        >
          {workspaces.map((ws) => (
            <li key={ws.id} role="option" aria-selected={selected?.id === ws.id}>
              <button
                type="button"
                onClick={() => {
                  setSelected(ws);
                  setIsOpen(false);
                }}
                className="flex w-full items-center justify-between px-3 py-2 text-sm text-slate-900 hover:bg-slate-50"
              >
                <span className="truncate">{ws.name}</span>
                {selected?.id === ws.id && <Check className="size-4 text-emerald-600" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
