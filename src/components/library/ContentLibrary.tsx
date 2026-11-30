import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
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
import {
  Badge,
  BadgeVariant,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  SearchInput,
  Select,
  WorkspacePageHeader,
} from '../ui';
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

function getStatusBadgeVariant(status: AssetStatus): BadgeVariant {
  switch (status) {
    case 'Published':
      return 'success';
    case 'Ready':
      return 'purple';
    case 'Review':
      return 'warning';
    default:
      return 'neutral';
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
      <WorkspacePageHeader
        title="Content Library"
        description="Your marketing creatives, briefs, and copy organized in one place."
        isDemoMode={!isPersistentMode}
        actions={
          <>
            <Link
              to="/studio"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--ms-border-strong)] bg-[var(--ms-surface)] px-4 py-2 text-sm font-medium text-[var(--ms-text)] transition-colors hover:bg-[var(--ms-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              <Sparkles size={16} className="text-[var(--ms-gold-text)]" aria-hidden="true" />
              AI Studio
            </Link>
            <Button
              variant="primary"
              disabled={!canModifyAssets || loading}
              onClick={() => {
                setEditingAsset(null);
                setFormOpen(true);
              }}
            >
              <Plus size={16} aria-hidden="true" />
              Create asset
            </Button>
          </>
        }
      />

      {!isPersistentMode && (
        <div className="rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] px-4 py-3 text-xs leading-relaxed text-[var(--ms-warning-text)]">
          Demo mode active: displaying sample assets. Changes stay in your current browser session and are not saved to Supabase.
        </div>
      )}

      {isPersistentMode && !loading && !workspaceId && !error && (
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] p-4 text-sm text-[var(--ms-warning-text)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">No workspace linked to your profile yet</p>
            <p className="mt-0.5 text-xs opacity-90">
              Complete onboarding or ask an administrator to assign your account to a workspace before saving content assets.
            </p>
          </div>
          <Link
            to="/onboarding"
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-[#2A2A2A]"
          >
            Complete onboarding
          </Link>
        </div>
      )}

      {isPersistentMode && workspaceId && userRole === 'Viewer' && (
        <div className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-4 py-3 text-xs text-[var(--ms-text-secondary)]">
          You have <strong className="text-[var(--ms-text)]">Viewer</strong> access in this workspace. Creating, editing, and deleting assets require Editor, Admin, or Owner permissions.
        </div>
      )}

      {feedback && (
        <div
          className="flex items-center gap-2 rounded-xl border border-[var(--ms-success-border)] bg-[var(--ms-success-surface)] px-4 py-3 text-sm text-[var(--ms-success-text)]"
          role="status"
        >
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <ErrorBanner
          message={error}
          action={
            <Button variant="secondary" size="sm" onClick={loadWorkspaceAssets}>
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </Button>
          }
        />
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <h3 className="text-xs font-medium text-[var(--ms-text-muted)]">
            Total assets {!isPersistentMode && <span>(Demo)</span>}
          </h3>
          <p className="ms-tabular mt-1.5 font-display text-2xl font-bold text-[var(--ms-text)]">
            {summary.total}
          </p>
        </Card>
        <Card className="p-5">
          <h3 className="text-xs font-medium text-[var(--ms-text-muted)]">
            Ready to publish {!isPersistentMode && <span>(Demo)</span>}
          </h3>
          <p className="ms-tabular mt-1.5 font-display text-2xl font-bold text-[var(--ms-success-text)]">
            {summary.readyToPublish}
          </p>
        </Card>
        <Card className="p-5">
          <h3 className="text-xs font-medium text-[var(--ms-text-muted)]">
            Drafts {!isPersistentMode && <span>(Demo)</span>}
          </h3>
          <p className="ms-tabular mt-1.5 font-display text-2xl font-bold text-[var(--ms-text)]">
            {summary.drafts}
          </p>
        </Card>
      </div>

      {/* Filter & View Toolbar */}
      <Card className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          containerClassName="flex-1 lg:max-w-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search assets..."
          aria-label="Search assets"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by content type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'All' | AssetType)}
            className="w-auto min-w-[130px]"
          >
            <option value="All">All types</option>
            {ASSET_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | AssetStatus)}
            className="w-auto min-w-[130px]"
          >
            <option value="All">All statuses</option>
            {ASSET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Sort assets"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as AssetSortOption)}
            className="w-auto min-w-[155px]"
          >
            <option value="recent">Recently updated</option>
            <option value="name">Name (A–Z)</option>
            <option value="type">Content type</option>
          </Select>

          <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--ms-border)] bg-[var(--ms-surface-subtle)] p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex size-8 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] ${
                viewMode === 'grid'
                  ? 'bg-[#171717] text-white dark:bg-[#F8F7F4] dark:text-[#171717]'
                  : 'text-[var(--ms-text-secondary)] hover:bg-[var(--ms-surface)] hover:text-[var(--ms-text)]'
              }`}
            >
              <LayoutGrid size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`inline-flex size-8 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] ${
                viewMode === 'list'
                  ? 'bg-[#171717] text-white dark:bg-[#F8F7F4] dark:text-[#171717]'
                  : 'text-[var(--ms-text-secondary)] hover:bg-[var(--ms-surface)] hover:text-[var(--ms-text)]'
              }`}
            >
              <List size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)]"
            >
              <div className="h-36 bg-[var(--ms-surface-subtle)]" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-2/3 rounded bg-[var(--ms-border)]" />
                <div className="h-3 w-1/2 rounded bg-[var(--ms-surface-subtle)]" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredAssets.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={hasActiveFilters ? 'No matching assets' : 'No content assets yet'}
          description={
            hasActiveFilters
              ? 'No assets match your current search or filter selection.'
              : 'Create your first marketing creative to store copy, briefs, and campaign concepts here.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={resetFilters}>
                <RotateCcw size={15} aria-hidden="true" />
                Reset filters
              </Button>
            ) : canModifyAssets ? (
              <Button
                variant="primary"
                onClick={() => {
                  setEditingAsset(null);
                  setFormOpen(true);
                }}
              >
                <Plus size={16} aria-hidden="true" />
                Create asset
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredAssets.map((asset) => {
            const Icon = getTypeIcon(asset.type);
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => setSelectedAsset(asset)}
                className="group flex flex-col overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] text-left shadow-[var(--ms-shadow-subtle)] transition-colors hover:border-[var(--ms-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
              >
                <div className="flex h-36 w-full flex-col items-center justify-center border-b border-[var(--ms-border)] bg-[var(--ms-canvas)] p-4">
                  <div className="mb-2 flex size-10 items-center justify-center rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] text-[var(--ms-gold-text)] shadow-[var(--ms-shadow-subtle)] transition-transform group-hover:-translate-y-0.5">
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[var(--ms-text-secondary)]">
                    <span className="font-medium">{asset.type}</span>
                    {asset.platform && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--ms-text-muted)]">{asset.platform}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex w-full min-w-0 flex-1 flex-col justify-between p-4">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-sm font-semibold text-[var(--ms-text)]">
                      {asset.title}
                    </h3>
                    {asset.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ms-text-secondary)]">
                        {asset.description}
                      </p>
                    )}
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--ms-border)] pt-3 text-xs">
                    <span className="ms-tabular text-[var(--ms-text-muted)]">
                      {asset.date || '—'}
                    </span>
                    <Badge variant={getStatusBadgeVariant(asset.status)}>
                      {asset.status}
                    </Badge>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-[var(--ms-border)]">
            {filteredAssets.map((asset) => {
              const Icon = getTypeIcon(asset.type);
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setSelectedAsset(asset)}
                  className="flex w-full flex-col gap-3 p-4 text-left transition-colors hover:bg-[var(--ms-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ms-focus-ring)] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] text-[var(--ms-gold-text)]">
                      <Icon size={18} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-sm font-semibold text-[var(--ms-text)]">
                        {asset.title}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-[var(--ms-text-secondary)]">
                        {asset.description || asset.content || 'No description'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs sm:shrink-0">
                    <span className="text-[var(--ms-text-secondary)]">{asset.type}</span>
                    {asset.platform && (
                      <span className="text-[var(--ms-text-muted)]">
                        <span aria-hidden="true">· </span>
                        {asset.platform}
                      </span>
                    )}
                    <span className="ms-tabular text-[var(--ms-text-muted)]">
                      {asset.date || '—'}
                    </span>
                    <Badge variant={getStatusBadgeVariant(asset.status)}>
                      {asset.status}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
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
