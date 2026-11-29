export const CAMPAIGN_OBJECTIVES = ['Awareness', 'Engagement', 'Leads', 'Sales'] as const;
export type CampaignObjective = (typeof CAMPAIGN_OBJECTIVES)[number];

export const CAMPAIGN_STATUSES = ['Draft', 'Scheduled', 'Active', 'Paused', 'Completed'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const CAMPAIGN_CHANNELS = [
  'Instagram',
  'Facebook',
  'LinkedIn',
  'TikTok',
  'Email',
  'Website',
] as const;

export type CampaignSortOption = 'recent' | 'name' | 'startDate';

export interface Campaign {
  id: string;
  workspaceId: string | null;
  createdBy: string | null;
  name: string;
  objective: CampaignObjective;
  channels: string[];
  status: CampaignStatus;
  startDate: string;
  endDate: string;
  budget: number | null;
  description: string;
  createdAt?: string;
  updatedAt?: string;
  isDemo?: boolean;
}

export interface CampaignFormInput {
  name: string;
  objective: CampaignObjective;
  channels: string[];
  status: CampaignStatus;
  startDate: string;
  endDate: string;
  budget: number | null;
  description: string;
}

export interface CampaignDbRow {
  id: string;
  workspace_id: string;
  created_by: string;
  name: string;
  objective: CampaignObjective;
  channels: string[] | null;
  status: CampaignStatus;
  start_date: string | null;
  end_date: string | null;
  budget: number | string | null;
  description: string;
  created_at: string;
  updated_at: string;
}
