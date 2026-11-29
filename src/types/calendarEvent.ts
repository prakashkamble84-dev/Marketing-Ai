export const CALENDAR_EVENT_TYPES = [
  'Social Post',
  'Video',
  'Email',
  'Campaign Milestone',
  'Website',
] as const;
export type CalendarEventType = (typeof CALENDAR_EVENT_TYPES)[number];

export const CALENDAR_EVENT_STATUSES = [
  'Draft',
  'Scheduled',
  'Completed',
  'Cancelled',
] as const;
export type CalendarEventStatus = (typeof CALENDAR_EVENT_STATUSES)[number];

export const CALENDAR_CHANNELS = [
  'Instagram',
  'Facebook',
  'LinkedIn',
  'TikTok',
  'Email',
  'Website',
] as const;

export type CalendarViewMode = 'month' | 'week' | 'agenda';

export interface CalendarEvent {
  id: string;
  workspaceId: string | null;
  createdBy: string | null;
  title: string;
  description: string;
  type: CalendarEventType;
  channel: string;
  date: string; // YYYY-MM-DD local date
  time: string; // HH:mm or ''
  status: CalendarEventStatus;
  campaignId: string | null;
  contentAssetId: string | null;
  createdAt?: string;
  updatedAt?: string;
  isDemo?: boolean;
}

export interface CalendarEventFormInput {
  title: string;
  description: string;
  type: CalendarEventType;
  channel: string;
  date: string;
  time: string;
  status: CalendarEventStatus;
  campaignId: string | null;
  contentAssetId: string | null;
}

export interface CalendarEventDbRow {
  id: string;
  workspace_id: string;
  created_by: string;
  title: string;
  description: string;
  event_type: CalendarEventType;
  channel: string;
  scheduled_date: string;
  scheduled_time: string;
  status: CalendarEventStatus;
  campaign_id: string | null;
  content_asset_id: string | null;
  created_at: string;
  updated_at: string;
}
