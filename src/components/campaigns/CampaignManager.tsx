import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  LayoutGrid,
  List,
  Calendar,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Megaphone,
} from 'lucide-react';
import { CAMPAIGN_DATA } from '../../data/campaigns';
import { useAuth } from '../../context/AuthContext';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  CAMPAIGN_CHANNELS,
  CAMPAIGN_STATUSES,
  Campaign,
  CampaignFormInput,
  CampaignSortOption,
  CampaignStatus,
} from '../../types/campaign';
import { WorkspaceRole } from '../../types/contentAsset';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import {
  createCampaign,
  deleteCampaign,
  listCampaigns,
  updateCampaign,
  updateCampaignStatus,
} from '../../services/campaigns';
import {
  computeCampaignSummary,
  filterAndSortCampaigns,
  isValidStatusTransition,
} from '../../utils/campaignUtils';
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
import CreateCampaignDialog from './CreateCampaignDialog';
import CampaignDetailsDialog from './CampaignDetailsDialog';

function getStatusBadgeVariant(status: CampaignStatus): BadgeVariant {
  switch (status) {
    case 'Active':
      return 'success';
    case 'Scheduled':
      return 'purple';
    case 'Paused':
      return 'warning';
    case 'Completed':
      return 'neutral';
    default:
      return 'gold';
  }
}

export default function CampaignManager() {
  const { user, appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';
  const isPersistentMode = !isDemoMode;

  const [campaigns, setCampaigns] = useState<Campaign[]>(() =>
    isDemoMode ? CAMPAIGN_DATA : []
  );
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<WorkspaceRole>(
    isDemoMode ? 'Owner' : 'Viewer'
  );
  const [loading, setLoading] = useState<boolean>(
    dataMode === 'loading' || dataMode === 'live'
  );
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | CampaignStatus>('All');
  const [channelFilter, setChannelFilter] = useState('All');
  const [sortBy, setSortBy] = useState<CampaignSortOption>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);

  const loadCampaigns = useCallback(async () => {
    if (dataMode === 'demo') {
      setCampaigns(CAMPAIGN_DATA);
      setWorkspaceId(null);
      setUserRole('Owner');
      setError('');
      setLoading(false);
      return;
    }

    if (dataMode === 'loading') {
      setCampaigns([]);
      setWorkspaceId(null);
      setError('');
      setLoading(true);
      return;
    }

    if (dataMode === 'unauthenticated' || !user) {
      setCampaigns([]);
      setWorkspaceId(null);
      setUserRole('Viewer');
      setError(authError || 'Please sign in to access your workspace campaigns.');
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
        setCampaigns([]);
        setLoading(false);
        return;
      }

      const rows = await listCampaigns(ctx.workspaceId);
      setCampaigns(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load workspace campaigns.'
      );
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, [authError, dataMode, user]);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const canModifyCampaigns = isPersistentMode
    ? Boolean(
        dataMode === 'live' &&
          workspaceId &&
          ['Owner', 'Admin', 'Editor'].includes(userRole)
      )
    : true;

  const summary = useMemo(() => computeCampaignSummary(campaigns), [campaigns]);

  const filteredCampaigns = useMemo(
    () =>
      filterAndSortCampaigns(campaigns, {
        search,
        statusFilter,
        channelFilter,
        sortBy,
      }),
    [campaigns, search, statusFilter, channelFilter, sortBy]
  );

  const hasActiveFilters = Boolean(
    search.trim() || statusFilter !== 'All' || channelFilter !== 'All'
  );

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setChannelFilter('All');
    setSortBy('recent');
  };

  const showSuccess = (message: string) => {
    setFeedback(message);
    setTimeout(() => {
      setFeedback((current) => (current === message ? '' : current));
    }, 4000);
  };

  const handleSaveCampaign = async (input: CampaignFormInput) => {
    if (isPersistentMode) {
      if (dataMode !== 'live' || !user || !workspaceId) {
        throw new Error('No active authenticated workspace found for your account.');
      }

      if (editingCampaign) {
        const updated = await updateCampaign(editingCampaign.id, workspaceId, input);
        setCampaigns((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        if (selectedCampaign?.id === updated.id) {
          setSelectedCampaign(updated);
        }
        showSuccess('Campaign updated and saved to Supabase.');
      } else {
        const created = await createCampaign(workspaceId, user.id, input);
        setCampaigns((prev) => [created, ...prev]);
        showSuccess('Campaign created and saved to Supabase.');
      }
      return;
    }

    const nowIso = new Date().toISOString();
    if (editingCampaign) {
      const updated: Campaign = {
        ...editingCampaign,
        ...input,
        name: input.name.trim(),
        description: input.description.trim(),
        updatedAt: nowIso,
        isDemo: true,
      };
      setCampaigns((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      if (selectedCampaign?.id === updated.id) {
        setSelectedCampaign(updated);
      }
      showSuccess('Demo campaign updated locally (not persisted).');
    } else {
      const created: Campaign = {
        id: `demo-camp-${Date.now()}`,
        workspaceId: null,
        createdBy: null,
        name: input.name.trim(),
        objective: input.objective,
        channels: input.channels,
        status: input.status,
        startDate: input.startDate,
        endDate: input.endDate,
        budget: input.budget,
        description: input.description.trim(),
        updatedAt: nowIso,
        isDemo: true,
      };
      setCampaigns((prev) => [created, ...prev]);
      showSuccess('Demo campaign added locally (not persisted).');
    }
  };

  const handleChangeStatus = async (
    campaignId: string,
    nextStatus: CampaignStatus
  ) => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) {
      throw new Error('Campaign not found.');
    }
    if (!isValidStatusTransition(target.status, nextStatus)) {
      throw new Error(
        `Cannot transition campaign from ${target.status} to ${nextStatus}.`
      );
    }

    if (isPersistentMode) {
      if (dataMode !== 'live' || !workspaceId) {
        throw new Error('No active authenticated workspace found for your account.');
      }
      const updated = await updateCampaignStatus(campaignId, workspaceId, nextStatus);
      setCampaigns((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      if (selectedCampaign?.id === updated.id) {
        setSelectedCampaign(updated);
      }
      showSuccess(`Campaign status updated to ${nextStatus} in Supabase.`);
      return;
    }

    const updated: Campaign = {
      ...target,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    setCampaigns((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    if (selectedCampaign?.id === updated.id) {
      setSelectedCampaign(updated);
    }
    showSuccess(`Demo campaign moved to ${nextStatus} (not persisted).`);
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    if (isPersistentMode) {
      if (!workspaceId) {
        throw new Error('No active workspace found for your account.');
      }
      await deleteCampaign(campaignId, workspaceId);
      setCampaigns((prev) => prev.filter((item) => item.id !== campaignId));
      showSuccess('Campaign deleted from Supabase.');
      return;
    }

    setCampaigns((prev) => prev.filter((item) => item.id !== campaignId));
    showSuccess('Demo campaign removed from local session.');
  };

  return (
    <div className="space-y-6">
      <WorkspacePageHeader
        title="Campaigns"
        description="Plan, organize, and track your marketing campaigns across channels."
        isDemoMode={!isPersistentMode}
        actions={
          <>
            <Link
              to="/calendar"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--ms-border-strong)] bg-[var(--ms-surface)] px-4 py-2 text-sm font-medium text-[var(--ms-text)] transition-colors hover:bg-[var(--ms-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              <Calendar size={16} aria-hidden="true" />
              View calendar
            </Link>
            <Button
              variant="primary"
              disabled={!canModifyCampaigns || loading}
              onClick={() => {
                setEditingCampaign(null);
                setIsFormOpen(true);
              }}
            >
              <Plus size={16} aria-hidden="true" />
              Create campaign
            </Button>
          </>
        }
      />

      {!isPersistentMode && (
        <div className="rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] px-4 py-3 text-xs leading-relaxed text-[var(--ms-warning-text)]">
          Demo mode active: displaying sample campaigns. Changes stay in your current browser session and are not saved to Supabase.
        </div>
      )}

      {isPersistentMode && !loading && !workspaceId && !error && (
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] p-4 text-sm text-[var(--ms-warning-text)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">No workspace linked to your profile yet</p>
            <p className="mt-0.5 text-xs opacity-90">
              Complete onboarding or ask an administrator to assign your account to a workspace before saving campaigns.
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
          You have <strong className="text-[var(--ms-text)]">Viewer</strong> access in this workspace. Creating, editing, and deleting campaigns require Editor, Admin, or Owner permissions.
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
            <Button variant="secondary" size="sm" onClick={loadCampaigns}>
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </Button>
          }
        />
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total campaigns', value: summary.total, accent: 'text-[var(--ms-text)]' },
          { label: 'Active campaigns', value: summary.active, accent: 'text-[var(--ms-success-text)]' },
          { label: 'Draft campaigns', value: summary.draft, accent: 'text-[var(--ms-text)]' },
          { label: 'Completed campaigns', value: summary.completed, accent: 'text-[var(--ms-text)]' },
        ].map((card) => (
          <Card key={card.label} className="p-5">
            <h3 className="text-xs font-medium text-[var(--ms-text-muted)]">
              {card.label} {!isPersistentMode && <span>(Demo)</span>}
            </h3>
            <p className={`ms-tabular mt-1.5 font-display text-2xl font-bold ${card.accent}`}>
              {card.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Filter Toolbar */}
      <Card className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          containerClassName="flex-1 lg:max-w-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search campaigns..."
          aria-label="Search campaigns"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | CampaignStatus)
            }
            className="w-auto min-w-[130px]"
          >
            <option value="All">All statuses</option>
            {CAMPAIGN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by channel"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="w-auto min-w-[135px]"
          >
            <option value="All">All channels</option>
            {CAMPAIGN_CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Sort campaigns"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CampaignSortOption)}
            className="w-auto min-w-[155px]"
          >
            <option value="recent">Recently updated</option>
            <option value="name">Name (A–Z)</option>
            <option value="startDate">Start date</option>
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
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5"
            >
              <div className="h-5 w-2/3 rounded bg-[var(--ms-border)]" />
              <div className="mt-3 h-3 w-full rounded bg-[var(--ms-surface-subtle)]" />
              <div className="mt-2 h-3 w-4/5 rounded bg-[var(--ms-surface-subtle)]" />
            </div>
          ))}
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title={hasActiveFilters ? 'No matching campaigns' : 'No campaigns yet'}
          description={
            hasActiveFilters
              ? 'No campaigns match your current search or filter selection.'
              : 'Create your first campaign to organize objectives, channels, and timelines.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={resetFilters}>
                <RotateCcw size={15} aria-hidden="true" />
                Reset filters
              </Button>
            ) : canModifyCampaigns ? (
              <Button
                variant="primary"
                onClick={() => {
                  setEditingCampaign(null);
                  setIsFormOpen(true);
                }}
              >
                <Plus size={16} aria-hidden="true" />
                Create campaign
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredCampaigns.map((campaign) => (
            <button
              key={campaign.id}
              type="button"
              onClick={() => setSelectedCampaign(campaign)}
              className="flex flex-col justify-between rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 text-left shadow-[var(--ms-shadow-subtle)] transition-colors hover:border-[var(--ms-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              <div className="w-full min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="truncate font-display text-base font-semibold text-[var(--ms-text)]">
                    {campaign.name}
                  </h3>
                  <Badge variant={getStatusBadgeVariant(campaign.status)}>
                    {campaign.status}
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs font-medium text-[var(--ms-gold-text)]">
                  Objective: {campaign.objective}
                  {campaign.budget !== null && (
                    <span className="ms-tabular text-[var(--ms-text-muted)]">
                      {' · '}Budget ${campaign.budget.toLocaleString()}
                    </span>
                  )}
                </p>
                <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[var(--ms-text-secondary)]">
                  {campaign.description || 'No description added.'}
                </p>
              </div>

              <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-2 border-t border-[var(--ms-border)] pt-3 text-xs text-[var(--ms-text-muted)]">
                <span className="truncate">
                  {campaign.channels.length
                    ? campaign.channels.join(', ')
                    : 'No channels'}
                </span>
                <span className="ms-tabular shrink-0">
                  {campaign.startDate
                    ? `${campaign.startDate}${campaign.endDate ? ` → ${campaign.endDate}` : ''}`
                    : 'Unscheduled'}
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-[var(--ms-border)]">
            {filteredCampaigns.map((campaign) => (
              <button
                key={campaign.id}
                type="button"
                onClick={() => setSelectedCampaign(campaign)}
                className="flex w-full flex-col gap-3 p-4 text-left transition-colors hover:bg-[var(--ms-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ms-focus-ring)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm font-semibold text-[var(--ms-text)]">
                    {campaign.name}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-[var(--ms-text-secondary)]">
                    {campaign.objective}
                    {campaign.budget !== null &&
                      ` · $${campaign.budget.toLocaleString()}`}
                    {' · '}
                    {campaign.description || 'No description'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs sm:shrink-0">
                  <span className="text-[var(--ms-text-secondary)]">
                    {campaign.channels.join(', ') || 'No channels'}
                  </span>
                  <span className="ms-tabular text-[var(--ms-text-muted)]">
                    {campaign.startDate || 'Unscheduled'}
                  </span>
                  <Badge variant={getStatusBadgeVariant(campaign.status)}>
                    {campaign.status}
                  </Badge>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {selectedCampaign && (
        <CampaignDetailsDialog
          campaign={selectedCampaign}
          canEdit={canModifyCampaigns}
          onClose={() => setSelectedCampaign(null)}
          onEdit={(campaignToEdit) => {
            setSelectedCampaign(null);
            setEditingCampaign(campaignToEdit);
            setIsFormOpen(true);
          }}
          onChangeStatus={handleChangeStatus}
          onDelete={handleDeleteCampaign}
        />
      )}

      {isFormOpen && (
        <CreateCampaignDialog
          campaign={editingCampaign}
          isDemoMode={!isPersistentMode}
          onClose={() => {
            setIsFormOpen(false);
            setEditingCampaign(null);
          }}
          onSave={handleSaveCampaign}
        />
      )}
    </div>
  );
}
