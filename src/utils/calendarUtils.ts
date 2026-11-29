import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import {
  CalendarEvent,
  CalendarEventDbRow,
  CalendarEventFormInput,
  CalendarEventStatus,
  CalendarEventType,
} from '../types/calendarEvent';

export interface CalendarFilterState {
  search: string;
  channelFilter: string;
  typeFilter: 'All' | CalendarEventType;
  statusFilter: 'All' | CalendarEventStatus;
}

export interface CalendarValidationErrors {
  title?: string;
  date?: string;
  time?: string;
  links?: string;
}

export function parseLocalDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

export function formatLocalDate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function getMonthGridDays(currentDate: Date): Date[] {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  return eachDayOfInterval({ start: gridStart, end: gridEnd });
}

export function getWeekDays(currentDate: Date): Date[] {
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
}

export function mapDbRowToCalendarEvent(row: CalendarEventDbRow): CalendarEvent {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    createdBy: row.created_by,
    title: row.title,
    description: row.description ?? '',
    type: row.event_type,
    channel: row.channel ?? '',
    date: row.scheduled_date,
    time: row.scheduled_time ?? '',
    status: row.status,
    campaignId: row.campaign_id ?? null,
    contentAssetId: row.content_asset_id ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isDemo: false,
  };
}

export function validateCalendarEventInput(
  input: CalendarEventFormInput,
  workspaceCampaignIds?: Set<string>,
  workspaceAssetIds?: Set<string>
): CalendarValidationErrors {
  const errors: CalendarValidationErrors = {};

  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    errors.title = 'Content title is required.';
  } else if (trimmedTitle.length > 200) {
    errors.title = 'Content title must be 200 characters or fewer.';
  }

  if (!parseLocalDate(input.date)) {
    errors.date = 'Please select a valid scheduled date.';
  }

  if (
    input.time.trim() !== '' &&
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time.trim())
  ) {
    errors.time = 'Time must be in 24-hour HH:mm format.';
  }

  if (
    input.campaignId &&
    workspaceCampaignIds &&
    !workspaceCampaignIds.has(input.campaignId)
  ) {
    errors.links = 'Selected campaign does not belong to the active workspace.';
  }

  if (
    input.contentAssetId &&
    workspaceAssetIds &&
    !workspaceAssetIds.has(input.contentAssetId)
  ) {
    errors.links = 'Selected content asset does not belong to the active workspace.';
  }

  return errors;
}

export function filterAndSortCalendarEvents(
  events: CalendarEvent[],
  filters: CalendarFilterState
): CalendarEvent[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = events.filter((event) => {
    const matchesSearch =
      !query ||
      event.title.toLowerCase().includes(query) ||
      event.description.toLowerCase().includes(query) ||
      event.channel.toLowerCase().includes(query);

    const matchesChannel =
      filters.channelFilter === 'All' || event.channel === filters.channelFilter;

    const matchesType =
      filters.typeFilter === 'All' || event.type === filters.typeFilter;

    const matchesStatus =
      filters.statusFilter === 'All' || event.status === filters.statusFilter;

    return matchesSearch && matchesChannel && matchesType && matchesStatus;
  });

  return [...filtered].sort((a, b) => {
    const dateDiff = a.date.localeCompare(b.date);
    if (dateDiff !== 0) return dateDiff;
    const timeDiff = (a.time || '99:99').localeCompare(b.time || '99:99');
    if (timeDiff !== 0) return timeDiff;
    return a.title.localeCompare(b.title);
  });
}

export function groupEventsByDate(
  events: CalendarEvent[]
): Array<{ date: string; events: CalendarEvent[] }> {
  const map = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const existing = map.get(event.date) ?? [];
    existing.push(event);
    map.set(event.date, existing);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dayEvents]) => ({ date, events: dayEvents }));
}
