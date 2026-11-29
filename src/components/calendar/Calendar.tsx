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
  Search,
  Sparkles,
  Calendar as CalendarIcon,
  AlertCircle,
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
import CalendarDialog from './CalendarDialog';

function getEventBadgeClass(status: CalendarEventStatus) {
  switch (status) {
    case 'Scheduled':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'Completed':
      return 'border-sky-200 bg-sky-50 text-sky-800';
    case 'Cancelled':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    default:
      return 'border-[#C7A15A]/40 bg-[#C7A15A]/15 text-slate-900';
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
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Marketing Calendar</h1>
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
            Plan your content and keep every campaign on track.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/studio"
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A]"
          >
            <Sparkles size={16} className="text-[#C7A15A]" />
            Create content
          </Link>
          <button
            type="button"
            disabled={!canModifyEvents || loading}
            onClick={() => openNewEventDialog()}
            className="flex items-center gap-2 rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} /> Schedule content
          </button>
        </div>
      </div>

      {/* Mode / Permission / Feedback Banners */}
      {!isPersistentMode && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          Demo mode active: displaying sample calendar events for internal planning only. Changes stay in your current browser session and do not publish externally or persist to Supabase.
        </div>
      )}

      {isPersistentMode && !loading && !workspaceId && !error && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">No workspace linked to your profile yet</p>
            <p className="text-xs text-amber-800">
              Complete onboarding or ask an administrator to assign your account to a workspace before scheduling events.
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
          You have <strong>Viewer</strong> access in this workspace. Creating, editing, and deleting calendar events require Editor, Admin, or Owner permissions.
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
            onClick={loadCalendarWorkspaceData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-xs">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search scheduled events..."
            aria-label="Search calendar events"
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-900 focus:border-[#C7A15A] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by channel"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#C7A15A] focus:outline-none"
          >
            <option value="All">All channels</option>
            {CALENDAR_CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by event type"
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'All' | CalendarEventType)
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#C7A15A] focus:outline-none"
          >
            <option value="All">All types</option>
            {CALENDAR_EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | CalendarEventStatus)
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#C7A15A] focus:outline-none"
          >
            <option value="All">All statuses</option>
            {CALENDAR_EVENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw size={14} />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Calendar Surface */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">{periodHeading}</h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 p-0.5 text-xs font-medium">
              {(['month', 'week', 'agenda'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  aria-pressed={viewMode === mode}
                  className={`rounded-md px-3 py-1.5 capitalize ${
                    viewMode === mode
                      ? 'bg-[#171717] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleNavigatePrev}
                aria-label="Previous period"
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => setCurrentDate(new Date())}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleNavigateNext}
                aria-label="Next period"
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
            {Array.from({ length: 7 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-lg border border-slate-100 bg-slate-50"
              />
            ))}
          </div>
        ) : viewMode === 'month' ? (
          <>
            {/* Desktop / Tablet 7-column grid */}
            <div className="hidden overflow-hidden rounded-lg border border-slate-200 md:grid md:grid-cols-7 md:gap-px md:bg-slate-200">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div
                  key={day}
                  className="bg-slate-50 p-2 text-center text-xs font-semibold text-slate-600"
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
                    className={`min-h-[112px] p-2 ${
                      inCurrentMonth ? 'bg-white' : 'bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        disabled={!canModifyEvents}
                        onClick={() => openNewEventDialog(dayIso)}
                        title={
                          canModifyEvents
                            ? `Schedule content for ${dayIso}`
                            : dayIso
                        }
                        className={`inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold ${
                          today
                            ? 'bg-[#171717] text-white'
                            : inCurrentMonth
                            ? 'text-slate-900 hover:bg-slate-100'
                            : 'text-slate-400 hover:bg-slate-100'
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
                          className={`block w-full truncate rounded border px-1.5 py-1 text-left text-xs font-medium ${getEventBadgeClass(
                            ev.status
                          )}`}
                        >
                          {ev.time ? `${ev.time} ` : ''}
                          {ev.title}
                        </button>
                      ))}
                      {dayEvents.length > 3 && (
                        <button
                          type="button"
                          onClick={() => setViewMode('agenda')}
                          className="block w-full text-left text-[11px] font-medium text-[#C7A15A] hover:underline"
                        >
                          +{dayEvents.length - 3} more
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile agenda fallback for Month view */}
            <div className="space-y-3 md:hidden">
              {agendaGroups.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  No events scheduled for {format(currentDate, 'MMMM yyyy')}.
                </div>
              ) : (
                agendaGroups.map((group) => (
                  <div
                    key={group.date}
                    className="rounded-lg border border-slate-200 bg-[#F8F7F4] p-3"
                  >
                    <p className="mb-2 text-xs font-semibold text-slate-700">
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
                          className="w-full rounded-lg border border-slate-200 bg-white p-3 text-left shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-900">
                              {ev.title}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${getEventBadgeClass(
                                ev.status
                              )}`}
                            >
                              {ev.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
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
          <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
            {weekDays.map((day) => {
              const dayIso = formatLocalDate(day);
              const dayEvents = filteredEvents.filter((e) => e.date === dayIso);
              const today = isToday(day);

              return (
                <div
                  key={dayIso}
                  className={`flex min-h-[180px] flex-col rounded-xl border p-3 ${
                    today
                      ? 'border-[#C7A15A] bg-[#F8F7F4]'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <span className="block text-[11px] uppercase text-slate-500">
                        {format(day, 'EEE')}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {format(day, 'MMM d')}
                      </span>
                    </div>
                    {canModifyEvents && (
                      <button
                        type="button"
                        onClick={() => openNewEventDialog(dayIso)}
                        aria-label={`Schedule content for ${dayIso}`}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                      >
                        <Plus size={14} />
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {dayEvents.length === 0 ? (
                      <p className="text-xs text-slate-400">No events</p>
                    ) : (
                      dayEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            setSelectedEvent(ev);
                            setIsDialogOpen(true);
                          }}
                          className={`w-full rounded-lg border p-2 text-left text-xs ${getEventBadgeClass(
                            ev.status
                          )}`}
                        >
                          <p className="font-semibold truncate">{ev.title}</p>
                          <p className="mt-0.5 text-[11px] opacity-80">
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
          <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
            <CalendarIcon size={32} className="mx-auto mb-3 text-slate-400" />
            <h3 className="text-base font-semibold text-slate-900">
              {hasActiveFilters
                ? 'No matching calendar events'
                : `No events scheduled for ${format(currentDate, 'MMMM yyyy')}`}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              {hasActiveFilters
                ? 'Try clearing or adjusting your active filters.'
                : 'Schedule a post, video, email, or campaign milestone to see it listed chronologically.'}
            </p>
            <div className="mt-4 flex justify-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw size={15} />
                  Reset filters
                </button>
              ) : (
                canModifyEvents && (
                  <button
                    type="button"
                    onClick={() => openNewEventDialog()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    <Plus size={16} />
                    Schedule content
                  </button>
                )
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {agendaGroups.map((group) => (
              <div
                key={group.date}
                className="rounded-xl border border-slate-200 bg-[#F8F7F4] p-4"
              >
                <h3 className="mb-3 text-sm font-semibold text-slate-800">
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
                        className="flex w-full flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              {ev.title}
                            </span>
                            <span
                              className={`rounded border px-2 py-0.5 text-xs font-medium ${getEventBadgeClass(
                                ev.status
                              )}`}
                            >
                              {ev.status}
                            </span>
                          </div>
                          {ev.description && (
                            <p className="mt-1 truncate text-xs text-slate-500">
                              {ev.description}
                            </p>
                          )}
                          {(linkedCampaign || linkedAsset) && (
                            <p className="mt-1 text-[11px] text-slate-500">
                              {linkedCampaign && `Campaign: ${linkedCampaign}`}
                              {linkedCampaign && linkedAsset && ' · '}
                              {linkedAsset && `Asset: ${linkedAsset}`}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 sm:shrink-0">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={13} />
                            {ev.time || 'All day'}
                          </span>
                          <span>{ev.channel || 'General'}</span>
                          <span className="text-slate-400">{ev.type}</span>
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
