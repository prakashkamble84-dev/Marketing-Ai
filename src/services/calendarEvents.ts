import { supabase } from '../lib/supabase';
import {
  CalendarEvent,
  CalendarEventDbRow,
  CalendarEventFormInput,
} from '../types/calendarEvent';
import { mapDbRowToCalendarEvent } from '../utils/calendarUtils';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
}

const CALENDAR_SELECT_COLUMNS =
  'id, workspace_id, created_by, title, description, event_type, channel, scheduled_date, scheduled_time, status, campaign_id, content_asset_id, created_at, updated_at';

async function assertLinkedRecordsInWorkspace(
  workspaceId: string,
  campaignId: string | null,
  contentAssetId: string | null
) {
  const client = requireSupabase();

  if (campaignId) {
    const { data, error } = await client
      .from('campaigns')
      .select('id')
      .eq('id', campaignId)
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (error || !data) {
      throw new Error('Linked campaign was not found in the active workspace.');
    }
  }

  if (contentAssetId) {
    const { data, error } = await client
      .from('content_assets')
      .select('id')
      .eq('id', contentAssetId)
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (error || !data) {
      throw new Error('Linked content asset was not found in the active workspace.');
    }
  }
}

export async function listCalendarEvents(
  workspaceId: string
): Promise<CalendarEvent[]> {
  const client = requireSupabase();

  const { data, error } = await client
    .from('calendar_events')
    .select(CALENDAR_SELECT_COLUMNS)
    .eq('workspace_id', workspaceId)
    .order('scheduled_date', { ascending: true })
    .order('scheduled_time', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to load calendar events.');
  }

  return ((data as CalendarEventDbRow[]) || []).map(mapDbRowToCalendarEvent);
}

export async function createCalendarEvent(
  workspaceId: string,
  userId: string,
  input: CalendarEventFormInput
): Promise<CalendarEvent> {
  const client = requireSupabase();

  await assertLinkedRecordsInWorkspace(
    workspaceId,
    input.campaignId,
    input.contentAssetId
  );

  const payload = {
    workspace_id: workspaceId,
    created_by: userId,
    title: input.title.trim(),
    description: input.description.trim(),
    event_type: input.type,
    channel: input.channel.trim(),
    scheduled_date: input.date,
    scheduled_time: input.time.trim(),
    status: input.status,
    campaign_id: input.campaignId || null,
    content_asset_id: input.contentAssetId || null,
  };

  const { data, error } = await client
    .from('calendar_events')
    .insert(payload)
    .select(CALENDAR_SELECT_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to schedule calendar event.');
  }

  return mapDbRowToCalendarEvent(data as CalendarEventDbRow);
}

export async function updateCalendarEvent(
  eventId: string,
  workspaceId: string,
  input: CalendarEventFormInput
): Promise<CalendarEvent> {
  const client = requireSupabase();

  await assertLinkedRecordsInWorkspace(
    workspaceId,
    input.campaignId,
    input.contentAssetId
  );

  const payload = {
    title: input.title.trim(),
    description: input.description.trim(),
    event_type: input.type,
    channel: input.channel.trim(),
    scheduled_date: input.date,
    scheduled_time: input.time.trim(),
    status: input.status,
    campaign_id: input.campaignId || null,
    content_asset_id: input.contentAssetId || null,
  };

  const { data, error } = await client
    .from('calendar_events')
    .update(payload)
    .eq('id', eventId)
    .eq('workspace_id', workspaceId)
    .select(CALENDAR_SELECT_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update calendar event.');
  }

  return mapDbRowToCalendarEvent(data as CalendarEventDbRow);
}

export async function deleteCalendarEvent(
  eventId: string,
  workspaceId: string
): Promise<void> {
  const client = requireSupabase();

  const { error } = await client
    .from('calendar_events')
    .delete()
    .eq('id', eventId)
    .eq('workspace_id', workspaceId);

  if (error) {
    throw new Error(error.message || 'Failed to delete calendar event.');
  }
}
