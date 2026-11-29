import { supabase } from '../lib/supabase';
import {
  Campaign,
  CampaignDbRow,
  CampaignFormInput,
  CampaignStatus,
} from '../types/campaign';
import { mapDbRowToCampaign } from '../utils/campaignUtils';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
}

const CAMPAIGN_SELECT_COLUMNS =
  'id, workspace_id, created_by, name, objective, channels, status, start_date, end_date, budget, description, created_at, updated_at';

export async function listCampaigns(workspaceId: string): Promise<Campaign[]> {
  const client = requireSupabase();

  const { data, error } = await client
    .from('campaigns')
    .select(CAMPAIGN_SELECT_COLUMNS)
    .eq('workspace_id', workspaceId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load campaigns.');
  }

  return ((data as CampaignDbRow[]) || []).map(mapDbRowToCampaign);
}

export async function createCampaign(
  workspaceId: string,
  userId: string,
  input: CampaignFormInput
): Promise<Campaign> {
  const client = requireSupabase();

  const payload = {
    workspace_id: workspaceId,
    created_by: userId,
    name: input.name.trim(),
    objective: input.objective,
    channels: input.channels,
    status: input.status,
    start_date: input.startDate || null,
    end_date: input.endDate || null,
    budget: input.budget,
    description: input.description.trim(),
  };

  const { data, error } = await client
    .from('campaigns')
    .insert(payload)
    .select(CAMPAIGN_SELECT_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to create campaign.');
  }

  return mapDbRowToCampaign(data as CampaignDbRow);
}

export async function updateCampaign(
  campaignId: string,
  workspaceId: string,
  input: CampaignFormInput
): Promise<Campaign> {
  const client = requireSupabase();

  const payload = {
    name: input.name.trim(),
    objective: input.objective,
    channels: input.channels,
    status: input.status,
    start_date: input.startDate || null,
    end_date: input.endDate || null,
    budget: input.budget,
    description: input.description.trim(),
  };

  const { data, error } = await client
    .from('campaigns')
    .update(payload)
    .eq('id', campaignId)
    .eq('workspace_id', workspaceId)
    .select(CAMPAIGN_SELECT_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update campaign.');
  }

  return mapDbRowToCampaign(data as CampaignDbRow);
}

export async function updateCampaignStatus(
  campaignId: string,
  workspaceId: string,
  status: CampaignStatus
): Promise<Campaign> {
  const client = requireSupabase();

  const { data, error } = await client
    .from('campaigns')
    .update({ status })
    .eq('id', campaignId)
    .eq('workspace_id', workspaceId)
    .select(CAMPAIGN_SELECT_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update campaign status.');
  }

  return mapDbRowToCampaign(data as CampaignDbRow);
}

export async function deleteCampaign(
  campaignId: string,
  workspaceId: string
): Promise<void> {
  const client = requireSupabase();

  const { error } = await client
    .from('campaigns')
    .delete()
    .eq('id', campaignId)
    .eq('workspace_id', workspaceId);

  if (error) {
    throw new Error(error.message || 'Failed to delete campaign.');
  }
}
