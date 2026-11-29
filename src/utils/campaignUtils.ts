import {
  Campaign,
  CampaignDbRow,
  CampaignFormInput,
  CampaignSortOption,
  CampaignStatus,
} from '../types/campaign';

export interface CampaignFilterState {
  search: string;
  statusFilter: 'All' | CampaignStatus;
  channelFilter: string;
  sortBy: CampaignSortOption;
}

export interface CampaignSummary {
  total: number;
  active: number;
  draft: number;
  completed: number;
}

export interface CampaignValidationErrors {
  name?: string;
  dates?: string;
  budget?: string;
}

const ALLOWED_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  Draft: ['Scheduled', 'Active'],
  Scheduled: ['Active', 'Paused'],
  Active: ['Paused', 'Completed'],
  Paused: ['Active', 'Completed'],
  Completed: [],
};

export function getAllowedStatusTransitions(
  status: CampaignStatus
): CampaignStatus[] {
  return ALLOWED_TRANSITIONS[status] ?? [];
}

export function isValidStatusTransition(
  from: CampaignStatus,
  to: CampaignStatus
): boolean {
  if (from === to) return true;
  return getAllowedStatusTransitions(from).includes(to);
}

export function mapDbRowToCampaign(row: CampaignDbRow): Campaign {
  const parsedBudget =
    row.budget === null || row.budget === undefined || row.budget === ''
      ? null
      : Number(row.budget);

  return {
    id: row.id,
    workspaceId: row.workspace_id,
    createdBy: row.created_by,
    name: row.name,
    objective: row.objective,
    channels: Array.isArray(row.channels) ? row.channels : [],
    status: row.status,
    startDate: row.start_date ?? '',
    endDate: row.end_date ?? '',
    budget: Number.isFinite(parsedBudget) ? parsedBudget : null,
    description: row.description ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isDemo: false,
  };
}

export function validateCampaignInput(
  input: CampaignFormInput
): CampaignValidationErrors {
  const errors: CampaignValidationErrors = {};

  const trimmedName = input.name.trim();
  if (!trimmedName) {
    errors.name = 'Campaign name is required.';
  } else if (trimmedName.length > 200) {
    errors.name = 'Campaign name must be 200 characters or fewer.';
  }

  if (input.startDate && input.endDate && input.endDate < input.startDate) {
    errors.dates = 'End date cannot precede start date.';
  }

  if (input.budget !== null && (Number.isNaN(input.budget) || input.budget < 0)) {
    errors.budget = 'Budget must be zero or a positive amount.';
  }

  return errors;
}

export function filterAndSortCampaigns(
  campaigns: Campaign[],
  filters: CampaignFilterState
): Campaign[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = campaigns.filter((campaign) => {
    const matchesSearch =
      !query ||
      campaign.name.toLowerCase().includes(query) ||
      campaign.description.toLowerCase().includes(query) ||
      campaign.objective.toLowerCase().includes(query) ||
      campaign.channels.some((ch) => ch.toLowerCase().includes(query));

    const matchesStatus =
      filters.statusFilter === 'All' || campaign.status === filters.statusFilter;

    const matchesChannel =
      filters.channelFilter === 'All' ||
      campaign.channels.includes(filters.channelFilter);

    return matchesSearch && matchesStatus && matchesChannel;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    if (filters.sortBy === 'startDate') {
      const aDate = a.startDate || '9999-12-31';
      const bDate = b.startDate || '9999-12-31';
      const diff = aDate.localeCompare(bDate);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    }
    const aUpdated = a.updatedAt || a.startDate || '';
    const bUpdated = b.updatedAt || b.startDate || '';
    return bUpdated.localeCompare(aUpdated);
  });
}

export function computeCampaignSummary(campaigns: Campaign[]): CampaignSummary {
  let active = 0;
  let draft = 0;
  let completed = 0;

  for (const campaign of campaigns) {
    if (campaign.status === 'Active') active += 1;
    else if (campaign.status === 'Draft') draft += 1;
    else if (campaign.status === 'Completed') completed += 1;
  }

  return {
    total: campaigns.length,
    active,
    draft,
    completed,
  };
}
