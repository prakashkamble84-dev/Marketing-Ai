import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  Calendar,
  AlertCircle,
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
import CreateCampaignDialog from './CreateCampaignDialog';
import CampaignDetailsDialog from './CampaignDetailsDialog';

function getStatusBadgeClass(status: CampaignStatus) {
  switch (status) {
    case 'Active':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'Scheduled':
      return 'border-sky-200 bg-sky-50 text-sky-700';
    case 'Paused':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'Completed':
      return 'border-slate-300 bg-slate-100 text-slate-700';
    default:
      return 'border-[#C7A15A]/40 bg-[#C7A15A]/10 text-slate-900';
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
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Campaigns</h1>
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
            Plan, organize, and track your marketing campaigns.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!canModifyCampaigns || loading}
            onClick={() => {
              setEditingCampaign(null);
              setIsFormOpen(true);
            }}
            className="flex items-center gap-2 rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} /> Create campaign
          </button>
          <Link
            to="/calendar"
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A]"
          >
            <Calendar size={16} />
            View calendar
          </Link>
        </div>
      </div>

      {/* Mode / Permission / Feedback Banners */}
      {!isPersistentMode && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          Demo mode active: displaying sample campaigns. Changes stay in your current browser session and are not saved to Supabase.
        </div>
      )}

      {isPersistentMode && !loading && !workspaceId && !error && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">No workspace linked to your profile yet</p>
            <p className="text-xs text-amber-800">
              Complete onboarding or ask an administrator to assign your account to a workspace before saving campaigns.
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
          You have <strong>Viewer</strong> access in this workspace. Creating, editing, and deleting campaigns require Editor, Admin, or Owner permissions.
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
            onClick={loadCampaigns}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'Total campaigns', value: summary.total },
          { label: 'Active campaigns', value: summary.active },
          { label: 'Draft campaigns', value: summary.draft },
          { label: 'Completed campaigns', value: summary.completed },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h3 className="text-sm text-slate-500">
              {card.label} {!isPersistentMode && <span className="text-xs">(Demo)</span>}
            </h3>
            <p className="mt-1 text-2xl font-bold text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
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
            placeholder="Search campaigns..."
            aria-label="Search campaigns"
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-900 focus:border-[#C7A15A] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | CampaignStatus)
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#C7A15A] focus:outline-none"
          >
            <option value="All">All statuses</option>
            {CAMPAIGN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by channel"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#C7A15A] focus:outline-none"
          >
            <option value="All">All channels</option>
            {CAMPAIGN_CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort campaigns"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CampaignSortOption)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#C7A15A] focus:outline-none"
          >
            <option value="recent">Recently updated</option>
            <option value="name">Name (A–Z)</option>
            <option value="startDate">Start date</option>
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

      {/* Loading / Empty / Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="h-5 w-2/3 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-full rounded bg-slate-100" />
              <div className="mt-2 h-3 w-4/5 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Megaphone size={32} className="mx-auto mb-3 text-slate-400" />
          <h3 className="text-base font-semibold text-slate-900">
            {hasActiveFilters ? 'No matching campaigns' : 'No campaigns yet'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {hasActiveFilters
              ? 'No campaigns match your current search or filter selection.'
              : 'Create your first campaign to organize objectives, channels, and timelines.'}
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
              canModifyCampaigns && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCampaign(null);
                    setIsFormOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  <Plus size={16} />
                  Create campaign
                </button>
              )
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCampaigns.map((campaign) => (
            <button
              key={campaign.id}
              type="button"
              onClick={() => setSelectedCampaign(campaign)}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold text-slate-900">
                    {campaign.name}
                  </h3>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium ${getStatusBadgeClass(
                      campaign.status
                    )}`}
                  >
                    {campaign.status}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#C7A15A]">
                  Objective: {campaign.objective}
                </p>
                <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                  {campaign.description || 'No description added.'}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span>
                  {campaign.channels.length
                    ? campaign.channels.join(', ')
                    : 'No channels'}
                </span>
                <span>
                  {campaign.startDate
                    ? `${campaign.startDate}${campaign.endDate ? ` → ${campaign.endDate}` : ''}`
                    : 'Unscheduled'}
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="divide-y divide-slate-100">
            {filteredCampaigns.map((campaign) => (
              <button
                key={campaign.id}
                type="button"
                onClick={() => setSelectedCampaign(campaign)}
                className="flex w-full flex-col gap-3 p-4 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C7A15A] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-slate-900">
                    {campaign.name}
                  </h3>
                  <p className="truncate text-xs text-slate-500">
                    {campaign.objective} · {campaign.description || 'No description'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs sm:shrink-0">
                  <span className="text-slate-500">
                    {campaign.channels.join(', ') || 'No channels'}
                  </span>
                  <span className="text-slate-400">
                    {campaign.startDate || 'Unscheduled'}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-medium ${getStatusBadgeClass(
                      campaign.status
                    )}`}
                  >
                    {campaign.status}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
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
