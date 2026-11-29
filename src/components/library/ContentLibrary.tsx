import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  Sparkles,
  Image as ImageIcon,
  Video,
  FileText,
  Megaphone,
  LayoutTemplate,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { ASSET_DATA } from '../../data/assets';
import { useAuth } from '../../context/AuthContext';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  ASSET_STATUSES,
  ASSET_TYPES,
  AssetSortOption,
  AssetStatus,
  AssetType,
  ContentAsset,
  ContentAssetFormInput,
  WorkspaceRole,
} from '../../types/contentAsset';
import {
  computeAssetSummary,
  filterAndSortAssets,
} from '../../utils/assetFilters';
import {
  createContentAsset,
  deleteContentAsset,
  fetchWorkspaceContext,
  listContentAssets,
  updateContentAsset,
} from '../../services/contentAssets';
import AssetPreviewDialog from './AssetPreviewDialog';
import AssetFormDialog from './AssetFormDialog';

function getTypeIcon(type: AssetType) {
  switch (type) {
    case 'Images':
      return ImageIcon;
    case 'Videos':
      return Video;
    case 'Ads':
      return Megaphone;
    case 'Banners':
      return LayoutTemplate;
    default:
      return FileText;
  }
}

function getStatusBadgeClass(status: AssetStatus) {
  switch (status) {
    case 'Published':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Ready':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Review':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export default function ContentLibrary() {
  const { user, appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';
  const isPersistentMode = !isDemoMode;

  const [assets, setAssets] = useState<ContentAsset[]>(() =>
    isDemoMode ? ASSET_DATA : []
  );
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<WorkspaceRole>(
    isDemoMode ? 'Owner' : 'Viewer'
  );
  const [loading, setLoading] = useState<boolean>(
    dataMode === 'loading' || dataMode === 'live'
  );
  const [error, setError] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | AssetType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | AssetStatus>('All');
  const [sortBy, setSortBy] = useState<AssetSortOption>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [selectedAsset, setSelectedAsset] = useState<ContentAsset | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<ContentAsset | null>(null);

  const loadWorkspaceAssets = useCallback(async () => {
    if (dataMode === 'demo') {
      setAssets(ASSET_DATA);
      setWorkspaceId(null);
      setUserRole('Owner');
      setError('');
      setLoading(false);
      return;
    }

    if (dataMode === 'loading') {
      setAssets([]);
      setWorkspaceId(null);
      setError('');
      setLoading(true);
      return;
    }

    if (dataMode === 'unauthenticated' || !user) {
      setAssets([]);
      setWorkspaceId(null);
      setUserRole('Viewer');
      setError(authError || 'Please sign in to access your workspace content library.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const ctx = await fetchWorkspaceContext(user.id);
      setWorkspaceId(ctx.workspaceId);
      setUserRole(ctx.role);

      if (!ctx.workspaceId) {
        setAssets([]);
        setLoading(false);
        return;
      }

      const rows = await listContentAssets(ctx.workspaceId);
      setAssets(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load workspace content assets.'
      );
      setAssets([]);
    } finally {
      setLoading(false);
    }
  }, [authError, dataMode, user]);

  useEffect(() => {
    loadWorkspaceAssets();
  }, [loadWorkspaceAssets]);

  const canModifyAssets = isPersistentMode
    ? Boolean(
        dataMode === 'live' &&
          workspaceId &&
          ['Owner', 'Admin', 'Editor'].includes(userRole)
      )
    : true;

  const summary = useMemo(() => computeAssetSummary(assets), [assets]);

  const filteredAssets = useMemo(
    () =>
      filterAndSortAssets(assets, {
        search,
        typeFilter,
        statusFilter,
        sortBy,
      }),
    [assets, search, typeFilter, statusFilter, sortBy]
  );

  const hasActiveFilters = Boolean(
    search.trim() || typeFilter !== 'All' || statusFilter !== 'All'
  );

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('All');
    setStatusFilter('All');
    setSortBy('recent');
  };

  const showSuccess = (message: string) => {
    setFeedback(message);
    setTimeout(() => {
      setFeedback((current) => (current === message ? '' : current));
    }, 4000);
  };

  const handleSaveAsset = async (input: ContentAssetFormInput) => {
    if (isPersistentMode) {
      if (dataMode !== 'live' || !user || !workspaceId) {
        throw new Error('No active authenticated workspace found for your account.');
      }

      if (editingAsset) {
        const updated = await updateContentAsset(editingAsset.id, workspaceId, input);
        setAssets((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        if (selectedAsset?.id === updated.id) {
          setSelectedAsset(updated);
        }
        showSuccess('Asset updated and saved to Supabase.');
      } else {
        const created = await createContentAsset(workspaceId, user.id, input);
        setAssets((prev) => [created, ...prev]);
        showSuccess('Asset created and saved to Supabase.');
      }
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (editingAsset) {
      const updated: ContentAsset = {
        ...editingAsset,
        ...input,
        title: input.title.trim(),
        description: input.description.trim(),
        content: input.content.trim(),
        platform: input.platform.trim(),
        date: today,
        updatedAt: new Date().toISOString(),
        isDemo: true,
      };
      setAssets((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      if (selectedAsset?.id === updated.id) {
        setSelectedAsset(updated);
      }
      showSuccess('Demo asset updated locally (not persisted).');
    } else {
      const created: ContentAsset = {
        id: `demo-${Date.now()}`,
        workspaceId: null,
        createdBy: null,
        title: input.title.trim(),
        description: input.description.trim(),
        type: input.type,
        status: input.status,
        content: input.content.trim(),
        platform: input.platform.trim(),
        date: today,
        updatedAt: new Date().toISOString(),
        isDemo: true,
      };
      setAssets((prev) => [created, ...prev]);
      showSuccess('Demo asset added locally (not persisted).');
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (isPersistentMode) {
      if (dataMode !== 'live' || !workspaceId) {
        throw new Error('No active authenticated workspace found for your account.');
      }
      await deleteContentAsset(assetId, workspaceId);
      setAssets((prev) => prev.filter((item) => item.id !== assetId));
      showSuccess('Asset deleted from Supabase.');
      return;
    }

    setAssets((prev) => prev.filter((item) => item.id !== assetId));
    showSuccess('Demo asset removed from local session.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Content Library</h1>
            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                isPersistentMode
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {isPersistentMode ? 'Supabase Connected' : 'Demo Mode'}
            </span>
          </div>
          <p className="mt-1 text-slate-600">
            Your marketing creatives, organized in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/studio"
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A]"
          >
            <Sparkles size={16} className="text-[#C7A15A]" />
            AI Studio
          </Link>
          <button
            type="button"
            disabled={!canModifyAssets || loading}
            onClick={() => {
              setEditingAsset(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-2 rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} />
            Create asset
          </button>
        </div>
      </div>

      {/* Mode / Permission / Feedback Banners */}
      {!isPersistentMode && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          Demo mode active: displaying sample assets. Changes stay in your current browser session and are not saved to Supabase.
        </div>
      )}

      {isPersistentMode && !loading && !workspaceId && !error && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">No workspace linked to your profile yet</p>
            <p className="text-xs text-amber-800">
              Complete onboarding or ask an administrator to assign your account to a workspace before saving content assets.
            </p>
          </div>
          <Link
            to="/onboarding"
            className="inline-flex items-center justify-center rounded-lg bg-[#171717] px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            Complete onboarding
          </Link>
        </div>
      )}

      {isPersistentMode && workspaceId && userRole === 'Viewer' && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          You have <strong>Viewer</strong> access in this workspace. Creating, editing, and deleting assets require Editor, Admin, or Owner permissions.
        </div>
      )}

      {feedback && (
        <div
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          role="status"
        >
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadWorkspaceAssets}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm text-slate-500">
            Total assets {!isPersistentMode && <span className="text-xs">(Demo)</span>}
          </h3>
          <p className="mt-1 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm text-slate-500">
            Ready to publish {!isPersistentMode && <span className="text-xs">(Demo)</span>}
          </h3>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {summary.readyToPublish}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm text-slate-500">
            Drafts {!isPersistentMode && <span className="text-xs">(Demo)</span>}
          </h3>
          <p className="mt-1 text-2xl font-bold text-slate-900">{summary.drafts}</p>
        </div>
      </div>

      {/* Search, Filters, Sort & View Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search assets..."
            aria-label="Search assets"
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-900 focus:border-[#C7A15A] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by content type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'All' | AssetType)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#C7A15A] focus:outline-none"
          >
            <option value="All">All types</option>
            {ASSET_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | AssetStatus)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#C7A15A] focus:outline-none"
          >
            <option value="All">All statuses</option>
            {ASSET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort assets"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as AssetSortOption)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#C7A15A] focus:outline-none"
          >
            <option value="recent">Recently updated</option>
            <option value="name">Name (A–Z)</option>
            <option value="type">Content type</option>
          </select>

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`rounded-md p-1.5 ${
                viewMode === 'grid'
                  ? 'bg-[#171717] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`rounded-md p-1.5 ${
                viewMode === 'list'
                  ? 'bg-[#171717] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="h-40 bg-slate-100" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-2/3 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <FileText size={32} className="mx-auto mb-3 text-slate-400" />
          <h3 className="text-base font-semibold text-slate-900">
            {hasActiveFilters ? 'No matching assets' : 'No content assets yet'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {hasActiveFilters
              ? 'No assets match your current search or filter selection.'
              : 'Create your first marketing creative to store copy, briefs, and campaign concepts here.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw size={15} />
                Reset filters
              </button>
            ) : (
              canModifyAssets && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAsset(null);
                    setFormOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  <Plus size={16} />
                  Create asset
                </button>
              )
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {filteredAssets.map((asset) => {
            const Icon = getTypeIcon(asset.type);
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => setSelectedAsset(asset)}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A]"
              >
                <div className="flex h-40 flex-col items-center justify-center bg-[#F8F7F4] p-4 text-slate-500">
                  <div className="mb-2 flex size-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#C7A15A] shadow-sm">
                    <Icon size={20} />
                  </div>
                  <span className="text-xs font-medium text-slate-600">{asset.type}</span>
                  {asset.platform && (
                    <span className="mt-0.5 text-[11px] text-slate-400">
                      {asset.platform}
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h4 className="truncate font-semibold text-slate-900 group-hover:text-[#171717]">
                    {asset.title}
                  </h4>
                  {asset.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {asset.description}
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">{asset.date || '—'}</span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-medium ${getStatusBadgeClass(
                        asset.status
                      )}`}
                    >
                      {asset.status}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="divide-y divide-slate-100">
            {filteredAssets.map((asset) => {
              const Icon = getTypeIcon(asset.type);
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setSelectedAsset(asset)}
                  className="flex w-full flex-col gap-3 p-4 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C7A15A] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-[#F8F7F4] text-[#C7A15A]">
                      <Icon size={18} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate font-semibold text-slate-900">{asset.title}</h4>
                      <p className="truncate text-xs text-slate-500">
                        {asset.description || asset.content || 'No description'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs sm:shrink-0">
                    <span className="text-slate-500">{asset.type}</span>
                    {asset.platform && (
                      <span className="text-slate-400">{asset.platform}</span>
                    )}
                    <span className="text-slate-400">{asset.date || '—'}</span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-medium ${getStatusBadgeClass(
                        asset.status
                      )}`}
                    >
                      {asset.status}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedAsset && (
        <AssetPreviewDialog
          asset={selectedAsset}
          canEdit={canModifyAssets}
          onClose={() => setSelectedAsset(null)}
          onEdit={(assetToEdit) => {
            setSelectedAsset(null);
            setEditingAsset(assetToEdit);
            setFormOpen(true);
          }}
          onDelete={handleDeleteAsset}
        />
      )}

      {formOpen && (
        <AssetFormDialog
          asset={editingAsset}
          isDemoMode={!isPersistentMode}
          onClose={() => {
            setFormOpen(false);
            setEditingAsset(null);
          }}
          onSubmit={handleSaveAsset}
        />
      )}
    </div>
  );
}
