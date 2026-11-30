import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  addMonths,
  addWeeks,
  format,
  isSameMonth,
  isToday,
  subMonths,
  subWeeks,
} from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  Sparkles,
  Calendar as CalendarIcon,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { getDemoEvents } from '../../data/calendarEvents';
import { CAMPAIGN_DATA } from '../../data/campaigns';
import { ASSET_DATA } from '../../data/assets';
import { useAuth } from '../../context/AuthContext';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  CALENDAR_CHANNELS,
  CALENDAR_EVENT_STATUSES,
  CALENDAR_EVENT_TYPES,
  CalendarEvent,
  CalendarEventFormInput,
  CalendarEventStatus,
  CalendarEventType,
  CalendarViewMode,
} from '../../types/calendarEvent';
import { Campaign } from '../../types/campaign';
import { ContentAsset, WorkspaceRole } from '../../types/contentAsset';
import {
  fetchWorkspaceContext,
  listContentAssets,
} from '../../services/contentAssets';
import { listCampaigns } from '../../services/campaigns';
import {
  createCalendarEvent,
  deleteCalendarEvent,
  listCalendarEvents,
  updateCalendarEvent,
} from '../../services/calendarEvents';
import {
  filterAndSortCalendarEvents,
  formatLocalDate,
  getMonthGridDays,
  getWeekDays,
  groupEventsByDate,
  parseLocalDate,
} from '../../utils/calendarUtils';
import {
  Badge,
  BadgeVariant,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  IconButton,
  SearchInput,
  Select,
  TabList,
  TabTrigger,
  WorkspacePageHeader,
} from '../ui';
import CalendarDialog from './CalendarDialog';

function getEventChipClasses(status: CalendarEventStatus): string {
  switch (status) {
    case 'Scheduled':
      return 'border-[var(--ms-success-border)] bg-[var(--ms-success-surface)] text-[var(--ms-success-text)]';
    case 'Completed':
      return 'border-[#7655C9]/25 bg-[var(--ms-lavender-soft)] text-[var(--ms-purple-text)]';
    case 'Cancelled':
      return 'border-[var(--ms-danger-border)] bg-[var(--ms-danger-surface)] text-[var(--ms-danger-text)]';
    default:
      return 'border-[#C7A15A]/45 bg-[#C7A15A]/12 text-[var(--ms-gold-text)]';
  }
}

function getEventBadgeVariant(status: CalendarEventStatus): BadgeVariant {
  switch (status) {
    case 'Scheduled':
      return 'success';
    case 'Completed':
      return 'purple';
    case 'Cancelled':
      return 'danger';
    default:
      return 'gold';
  }
}

export default function Calendar() {
  const { user, appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';
  const isPersistentMode = !isDemoMode;

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');

  const [events, setEvents] = useState<CalendarEvent[]>(() =>
    isDemoMode ? getDemoEvents() : []
  );
  const [campaigns, setCampaigns] = useState<Campaign[]>(() =>
    isDemoMode ? CAMPAIGN_DATA : []
  );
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
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState<'All' | CalendarEventType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | CalendarEventStatus>('All');

  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [defaultDialogDate, setDefaultDialogDate] = useState<string>('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const loadCalendarWorkspaceData = useCallback(async () => {
    if (dataMode === 'demo') {
      setEvents(getDemoEvents());
      setCampaigns(CAMPAIGN_DATA);
      setAssets(ASSET_DATA);
      setWorkspaceId(null);
      setUserRole('Owner');
      setError('');
      setLoading(false);
      return;
    }

    if (dataMode === 'loading') {
      setEvents([]);
      setCampaigns([]);
      setAssets([]);
      setWorkspaceId(null);
      setError('');
      setLoading(true);
      return;
    }

    if (dataMode === 'unauthenticated' || !user) {
      setEvents([]);
      setCampaigns([]);
      setAssets([]);
      setWorkspaceId(null);
      setUserRole('Viewer');
      setError(authError || 'Please sign in to access your workspace calendar.');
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
        setEvents([]);
        setCampaigns([]);
        setAssets([]);
        setLoading(false);
        return;
      }

      const [eventRows, campaignRows, assetRows] = await Promise.all([
        listCalendarEvents(ctx.workspaceId),
        listCampaigns(ctx.workspaceId),
        listContentAssets(ctx.workspaceId),
      ]);

      setEvents(eventRows);
      setCampaigns(campaignRows);
      setAssets(assetRows);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load workspace calendar events.'
      );
      setEvents([]);
      setCampaigns([]);
      setAssets([]);
    } finally {
      setLoading(false);
    }
  }, [authError, dataMode, user]);

  useEffect(() => {
    loadCalendarWorkspaceData();
  }, [loadCalendarWorkspaceData]);

  const canModifyEvents = isPersistentMode
    ? Boolean(
        dataMode === 'live' &&
          workspaceId &&
          ['Owner', 'Admin', 'Editor'].includes(userRole)
      )
    : true;

  const campaignNameMap = useMemo(
    () => new Map(campaigns.map((c) => [c.id, c.name])),
    [campaigns]
  );
  const assetTitleMap = useMemo(
    () => new Map(assets.map((a) => [a.id, a.title])),
    [assets]
  );

  const filteredEvents = useMemo(
    () =>
      filterAndSortCalendarEvents(events, {
        search,
        channelFilter,
        typeFilter,
        statusFilter,
      }),
    [events, search, channelFilter, typeFilter, statusFilter]
  );

  const monthDays = useMemo(() => getMonthGridDays(currentDate), [currentDate]);
  const weekDays = useMemo(() => getWeekDays(currentDate), [currentDate]);

  const visibleEventsInMonth = useMemo(
    () =>
      filteredEvents.filter((e) => {
        const parsed = parseLocalDate(e.date);
        return parsed ? isSameMonth(parsed, currentDate) : false;
      }),
    [filteredEvents, currentDate]
  );

  const agendaGroups = useMemo(
    () => groupEventsByDate(visibleEventsInMonth),
    [visibleEventsInMonth]
  );

  const hasActiveFilters = Boolean(
    search.trim() ||
      channelFilter !== 'All' ||
      typeFilter !== 'All' ||
      statusFilter !== 'All'
  );

  const resetFilters = () => {
    setSearch('');
    setChannelFilter('All');
    setTypeFilter('All');
    setStatusFilter('All');
  };

  const showSuccess = (message: string) => {
    setFeedback(message);
    setTimeout(() => {
      setFeedback((current) => (current === message ? '' : current));
    }, 4000);
  };

  const openNewEventDialog = (dateString?: string) => {
    setSelectedEvent(null);
    setDefaultDialogDate(dateString ?? formatLocalDate(currentDate));
    setIsDialogOpen(true);
  };

  const handleSaveEvent = async (input: CalendarEventFormInput) => {
    if (isPersistentMode) {
      if (!user || !workspaceId) {
        throw new Error('No active workspace found for your account.');
      }

      if (selectedEvent) {
        const updated = await updateCalendarEvent(
          selectedEvent.id,
          workspaceId,
          input
        );
        setEvents((prev) =>
          prev.map((ev) => (ev.id === updated.id ? updated : ev))
        );
        showSuccess('Calendar event updated in Supabase.');
      } else {
        const created = await createCalendarEvent(workspaceId, user.id, input);
        setEvents((prev) => [...prev, created]);
        showSuccess('Content scheduled and saved to Supabase.');
      }
      return;
    }

    const nowIso = new Date().toISOString();
    if (selectedEvent) {
      const updated: CalendarEvent = {
        ...selectedEvent,
        ...input,
        title: input.title.trim(),
        description: input.description.trim(),
        channel: input.channel.trim(),
        time: input.time.trim(),
        updatedAt: nowIso,
        isDemo: true,
      };
      setEvents((prev) =>
        prev.map((ev) => (ev.id === updated.id ? updated : ev))
      );
      showSuccess('Demo event updated locally (not persisted).');
    } else {
      const created: CalendarEvent = {
        id: `demo-ev-${Date.now()}`,
        workspaceId: null,
        createdBy: null,
        title: input.title.trim(),
        description: input.description.trim(),
        type: input.type,
        channel: input.channel.trim(),
        date: input.date,
        time: input.time.trim(),
        status: input.status,
        campaignId: input.campaignId,
        contentAssetId: input.contentAssetId,
        updatedAt: nowIso,
        isDemo: true,
      };
      setEvents((prev) => [...prev, created]);
      showSuccess('Demo event scheduled locally (not persisted).');
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (isPersistentMode) {
      if (!workspaceId) {
        throw new Error('No active workspace found for your account.');
      }
      await deleteCalendarEvent(eventId, workspaceId);
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      showSuccess('Calendar event deleted from Supabase.');
      return;
    }

    setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
    showSuccess('Demo event removed from local session.');
  };

  const handleNavigatePrev = () => {
    if (viewMode === 'week') {
      setCurrentDate((prev) => subWeeks(prev, 1));
    } else {
      setCurrentDate((prev) => subMonths(prev, 1));
    }
  };

  const handleNavigateNext = () => {
    if (viewMode === 'week') {
      setCurrentDate((prev) => addWeeks(prev, 1));
    } else {
      setCurrentDate((prev) => addMonths(prev, 1));
    }
  };

  const periodHeading =
    viewMode === 'week'
      ? `Week of ${format(weekDays[0], 'MMM d')} – ${format(weekDays[6], 'MMM d, yyyy')}`
      : format(currentDate, 'MMMM yyyy');

  return (
    <div className="space-y-6">
      <WorkspacePageHeader
        title="Marketing Calendar"
        description="Plan your content schedule and keep every campaign milestone on track."
        isDemoMode={!isPersistentMode}
        actions={
          <>
            <Link
              to="/studio"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--ms-border-strong)] bg-[var(--ms-surface)] px-4 py-2 text-sm font-medium text-[var(--ms-text)] transition-colors hover:bg-[var(--ms-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              <Sparkles size={16} className="text-[var(--ms-gold-text)]" aria-hidden="true" />
              Create content
            </Link>
            <Button
              variant="primary"
              disabled={!canModifyEvents || loading}
              onClick={() => openNewEventDialog()}
            >
              <Plus size={16} aria-hidden="true" />
              Schedule content
            </Button>
          </>
        }
      />

      {!isPersistentMode && (
        <div className="rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] px-4 py-3 text-xs leading-relaxed text-[var(--ms-warning-text)]">
          Demo mode active: displaying sample calendar events for internal planning only. Changes stay in your current browser session and do not publish externally or persist to Supabase.
        </div>
      )}

      {isPersistentMode && !loading && !workspaceId && !error && (
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] p-4 text-sm text-[var(--ms-warning-text)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">No workspace linked to your profile yet</p>
            <p className="mt-0.5 text-xs opacity-90">
              Complete onboarding or ask an administrator to assign your account to a workspace before scheduling events.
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
          You have <strong className="text-[var(--ms-text)]">Viewer</strong> access in this workspace. Creating, editing, and deleting calendar events require Editor, Admin, or Owner permissions.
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
            <Button variant="secondary" size="sm" onClick={loadCalendarWorkspaceData}>
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </Button>
          }
        />
      )}

      {/* Filter Bar */}
      <Card className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          containerClassName="flex-1 lg:max-w-xs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search scheduled events..."
          aria-label="Search calendar events"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by channel"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="w-auto min-w-[130px]"
          >
            <option value="All">All channels</option>
            {CALENDAR_CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by event type"
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'All' | CalendarEventType)
            }
            className="w-auto min-w-[125px]"
          >
            <option value="All">All types</option>
            {CALENDAR_EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | CalendarEventStatus)
            }
            className="w-auto min-w-[130px]"
          >
            <option value="All">All statuses</option>
            {CALENDAR_EVENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>
      </Card>

      {/* Calendar Surface */}
      <Card className="p-4 sm:p-5">
        <div className="mb-5 flex flex-col gap-3 border-b border-[var(--ms-border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="ms-heading-section ms-tabular">{periodHeading}</h2>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabList label="Calendar view mode">
              {(['month', 'week', 'agenda'] as const).map((mode) => (
                <TabTrigger
                  key={mode}
                  selected={viewMode === mode}
                  aria-controls="calendar-view-panel"
                  onClick={() => setViewMode(mode)}
                  className="capitalize"
                >
                  {mode}
                </TabTrigger>
              ))}
            </TabList>

            <div className="flex items-center gap-1.5">
              <IconButton
                variant="secondary"
                size="sm"
                onClick={handleNavigatePrev}
                aria-label="Previous period"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </IconButton>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCurrentDate(new Date())}
              >
                Today
              </Button>
              <IconButton
                variant="secondary"
                size="sm"
                onClick={handleNavigateNext}
                aria-label="Next period"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </IconButton>
            </div>
          </div>
        </div>

        <div id="calendar-view-panel" role="tabpanel" aria-label={`${viewMode} view`}>
          {loading ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
              {Array.from({ length: 7 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-subtle)]"
                />
              ))}
            </div>
          ) : viewMode === 'month' ? (
            <>
              {/* Desktop & Tablet 7-column Grid */}
              <div className="hidden overflow-hidden rounded-xl border border-[var(--ms-border)] md:grid md:grid-cols-7 md:gap-px md:bg-[var(--ms-border)]">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div
                    key={day}
                    className="bg-[var(--ms-surface-subtle)] px-2 py-2.5 text-center text-xs font-semibold text-[var(--ms-text-secondary)]"
                  >
                    {day}
                  </div>
                ))}
                {monthDays.map((day) => {
                  const dayIso = formatLocalDate(day);
                  const dayEvents = filteredEvents.filter((e) => e.date === dayIso);
                  const inCurrentMonth = isSameMonth(day, currentDate);
                  const today = isToday(day);

                  return (
                    <div
                      key={dayIso}
                      className={`min-w-0 min-h-[118px] p-2 transition-colors ${
                        inCurrentMonth
                          ? 'bg-[var(--ms-surface)]'
                          : 'bg-[var(--ms-canvas)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          disabled={!canModifyEvents}
                          onClick={() => openNewEventDialog(dayIso)}
                          title={
                            canModifyEvents
                              ? `Schedule content for ${dayIso}`
                              : dayIso
                          }
                          className={`ms-tabular inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ms-focus-ring)] ${
                            today
                              ? 'bg-[#7655C9] text-white'
                              : inCurrentMonth
                              ? 'text-[var(--ms-text)] hover:bg-[var(--ms-surface-subtle)]'
                              : 'text-[var(--ms-text-muted)] hover:bg-[var(--ms-surface-subtle)]'
                          }`}
                        >
                          {format(day, 'd')}
                        </button>
                      </div>
                      <div className="mt-1.5 space-y-1">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              setSelectedEvent(ev);
                              setIsDialogOpen(true);
                            }}
                            title={`${ev.time ? `${ev.time} ` : ''}${ev.title} (${ev.status})`}
                            className={`block w-full min-w-0 truncate rounded-md border px-1.5 py-1 text-left text-[11px] font-medium transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ms-focus-ring)] ${getEventChipClasses(
                              ev.status
                            )}`}
                          >
                            {ev.time && (
                              <span className="ms-tabular mr-1 font-semibold">
                                {ev.time}
                              </span>
                            )}
                            {ev.title}
                          </button>
                        ))}
                        {dayEvents.length > 3 && (
                          <button
                            type="button"
                            onClick={() => setViewMode('agenda')}
                            className="ms-tabular block w-full text-left text-[11px] font-semibold text-[var(--ms-purple-text)] hover:underline"
                          >
                            +{dayEvents.length - 3} more
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mobile Agenda Fallback for Month View */}
              <div className="space-y-3 md:hidden">
                {agendaGroups.length === 0 ? (
                  <EmptyState
                    icon={CalendarIcon}
                    title={`No events scheduled for ${format(currentDate, 'MMMM yyyy')}`}
                    description="Schedule a post, campaign milestone, or video draft to view it here."
                  />
                ) : (
                  agendaGroups.map((group) => (
                    <div
                      key={group.date}
                      className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-3"
                    >
                      <p className="ms-tabular mb-2 text-xs font-semibold text-[var(--ms-text-secondary)]">
                        {group.date}
                      </p>
                      <div className="space-y-2">
                        {group.events.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              setSelectedEvent(ev);
                              setIsDialogOpen(true);
                            }}
                            className="w-full rounded-lg border border-[var(--ms-border)] bg-[var(--ms-surface)] p-3 text-left shadow-[var(--ms-shadow-subtle)]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-display text-sm font-semibold text-[var(--ms-text)]">
                                {ev.title}
                              </span>
                              <Badge variant={getEventBadgeVariant(ev.status)}>
                                {ev.status}
                              </Badge>
                            </div>
                            <p className="ms-tabular mt-1 text-xs text-[var(--ms-text-muted)]">
                              {ev.time || 'All day'} · {ev.channel || 'General'} · {ev.type}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : viewMode === 'week' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
              {weekDays.map((day) => {
                const dayIso = formatLocalDate(day);
                const dayEvents = filteredEvents.filter((e) => e.date === dayIso);
                const today = isToday(day);

                return (
                  <div
                    key={dayIso}
                    className={`flex min-w-0 min-h-[190px] flex-col rounded-xl border p-3 ${
                      today
                        ? 'border-[#7655C9] bg-[var(--ms-lavender-soft)]/35'
                        : 'border-[var(--ms-border)] bg-[var(--ms-surface)]'
                    }`}
                  >
                    <div className="mb-2.5 flex items-center justify-between border-b border-[var(--ms-border)] pb-2">
                      <div className="min-w-0">
                        <span className="block text-[11px] font-medium text-[var(--ms-text-muted)]">
                          {format(day, 'EEE')}
                        </span>
                        <span className="ms-tabular font-display text-sm font-bold text-[var(--ms-text)]">
                          {format(day, 'MMM d')}
                        </span>
                      </div>
                      {canModifyEvents && (
                        <IconButton
                          variant="ghost"
                          size="sm"
                          onClick={() => openNewEventDialog(dayIso)}
                          aria-label={`Schedule content for ${dayIso}`}
                        >
                          <Plus size={14} aria-hidden="true" />
                        </IconButton>
                      )}
                    </div>
                    <div className="space-y-2">
                      {dayEvents.length === 0 ? (
                        <p className="text-xs text-[var(--ms-text-muted)]">No events</p>
                      ) : (
                        dayEvents.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              setSelectedEvent(ev);
                              setIsDialogOpen(true);
                            }}
                            className={`w-full min-w-0 rounded-lg border p-2 text-left text-xs transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ms-focus-ring)] ${getEventChipClasses(
                              ev.status
                            )}`}
                          >
                            <p className="truncate font-semibold">{ev.title}</p>
                            <p className="ms-tabular mt-0.5 truncate text-[11px] opacity-85">
                              {ev.time || 'All day'} · {ev.channel || 'General'}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : agendaGroups.length === 0 ? (
            <EmptyState
              icon={CalendarIcon}
              title={
                hasActiveFilters
                  ? 'No matching calendar events'
                  : `No events scheduled for ${format(currentDate, 'MMMM yyyy')}`
              }
              description={
                hasActiveFilters
                  ? 'Try clearing or adjusting your active filters.'
                  : 'Schedule a post, video, email, or campaign milestone to see it listed chronologically.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="secondary" onClick={resetFilters}>
                    <RotateCcw size={15} aria-hidden="true" />
                    Reset filters
                  </Button>
                ) : canModifyEvents ? (
                  <Button variant="primary" onClick={() => openNewEventDialog()}>
                    <Plus size={16} aria-hidden="true" />
                    Schedule content
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              {agendaGroups.map((group) => (
                <div
                  key={group.date}
                  className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-canvas)] p-4"
                >
                  <h3 className="ms-tabular mb-3 font-display text-sm font-semibold text-[var(--ms-text)]">
                    {group.date}
                  </h3>
                  <div className="space-y-2">
                    {group.events.map((ev) => {
                      const linkedCampaign = ev.campaignId
                        ? campaignNameMap.get(ev.campaignId)
                        : null;
                      const linkedAsset = ev.contentAssetId
                        ? assetTitleMap.get(ev.contentAssetId)
                        : null;

                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            setSelectedEvent(ev);
                            setIsDialogOpen(true);
                          }}
                          className="flex w-full flex-col gap-2 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4 text-left shadow-[var(--ms-shadow-subtle)] transition-colors hover:border-[var(--ms-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-semibold text-[var(--ms-text)]">
                                {ev.title}
                              </span>
                              <Badge variant={getEventBadgeVariant(ev.status)}>
                                {ev.status}
                              </Badge>
                            </div>
                            {ev.description && (
                              <p className="mt-1 truncate text-xs text-[var(--ms-text-secondary)]">
                                {ev.description}
                              </p>
                            )}
                            {(linkedCampaign || linkedAsset) && (
                              <p className="mt-1 text-xs text-[var(--ms-text-muted)]">
                                {linkedCampaign && `Campaign: ${linkedCampaign}`}
                                {linkedCampaign && linkedAsset && ' · '}
                                {linkedAsset && `Asset: ${linkedAsset}`}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ms-text-secondary)] sm:shrink-0">
                            <span className="ms-tabular inline-flex items-center gap-1">
                              <Clock size={13} aria-hidden="true" />
                              {ev.time || 'All day'}
                            </span>
                            <span>{ev.channel || 'General'}</span>
                            <span className="text-[var(--ms-text-muted)]">{ev.type}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {isDialogOpen && (
        <CalendarDialog
          event={selectedEvent}
          defaultDate={defaultDialogDate}
          campaigns={campaigns}
          assets={assets}
          canEdit={canModifyEvents}
          isDemoMode={!isPersistentMode}
          onClose={() => {
            setIsDialogOpen(false);
            setSelectedEvent(null);
            setDefaultDialogDate('');
          }}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
        />
      )}
    </div>
  );
}
