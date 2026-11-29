import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Trash2, Megaphone, FolderOpen } from 'lucide-react';
import {
  CALENDAR_CHANNELS,
  CALENDAR_EVENT_STATUSES,
  CALENDAR_EVENT_TYPES,
  CalendarEvent,
  CalendarEventFormInput,
  CalendarEventStatus,
  CalendarEventType,
} from '../../types/calendarEvent';
import { Campaign } from '../../types/campaign';
import { ContentAsset } from '../../types/contentAsset';
import {
  formatLocalDate,
  validateCalendarEventInput,
} from '../../utils/calendarUtils';

interface CalendarDialogProps {
  event?: CalendarEvent | null;
  defaultDate?: string;
  campaigns: Campaign[];
  assets: ContentAsset[];
  canEdit: boolean;
  isDemoMode: boolean;
  onClose: () => void;
  onSave: (input: CalendarEventFormInput) => Promise<void>;
  onDelete?: (eventId: string) => Promise<void>;
}

export default function CalendarDialog({
  event,
  defaultDate,
  campaigns,
  assets,
  canEdit,
  isDemoMode,
  onClose,
  onSave,
  onDelete,
}: CalendarDialogProps) {
  const isEditing = Boolean(event);

  const [title, setTitle] = useState(event?.title ?? '');
  const [date, setDate] = useState(
    event?.date ?? defaultDate ?? formatLocalDate(new Date())
  );
  const [time, setTime] = useState(event?.time ?? '');
  const [type, setType] = useState<CalendarEventType>(event?.type ?? 'Social Post');
  const [channel, setChannel] = useState(event?.channel ?? 'Instagram');
  const [status, setStatus] = useState<CalendarEventStatus>(
    event?.status ?? 'Draft'
  );
  const [campaignId, setCampaignId] = useState<string>(event?.campaignId ?? '');
  const [contentAssetId, setContentAssetId] = useState<string>(
    event?.contentAssetId ?? ''
  );
  const [description, setDescription] = useState(event?.description ?? '');

  const [errors, setErrors] = useState<{
    title?: string;
    date?: string;
    time?: string;
    links?: string;
  }>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const workspaceCampaignIds = useMemo(
    () => new Set(campaigns.map((c) => c.id)),
    [campaigns]
  );
  const workspaceAssetIds = useMemo(
    () => new Set(assets.map((a) => a.id)),
    [assets]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting && !deleting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting, deleting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || submitting || deleting) return;

    const input: CalendarEventFormInput = {
      title,
      description,
      type,
      channel,
      date,
      time,
      status,
      campaignId: campaignId || null,
      contentAssetId: contentAssetId || null,
    };

    const validationErrors = validateCalendarEventInput(
      input,
      workspaceCampaignIds,
      workspaceAssetIds
    );

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitError('');
    setSubmitting(true);

    try {
      await onSave(input);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to save calendar event. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!event || !onDelete || deleting || submitting) return;
    setDeleting(true);
    setSubmitError('');
    try {
      await onDelete(event.id);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to delete calendar event.'
      );
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => !submitting && !deleting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="calendar-dialog-title"
    >
      <form
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="calendar-dialog-title" className="text-xl font-bold text-slate-900">
              {!canEdit
                ? 'Event Details'
                : isEditing
                ? 'Edit Scheduled Event'
                : 'Schedule Content'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isDemoMode
                ? 'Demo mode: internal calendar planning only (not published externally).'
                : 'Saved to your workspace calendar in Supabase (internal planning only).'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting || deleting}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A]"
          >
            <X size={20} />
          </button>
        </div>

        {submitError && (
          <div
            className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
            role="alert"
          >
            {submitError}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label
              htmlFor="calendar-event-title"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Content title <span className="text-rose-600">*</span>
            </label>
            <input
              id="calendar-event-title"
              type="text"
              disabled={!canEdit}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="e.g., Spring Skincare Reel"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20 disabled:bg-slate-50"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-rose-600" role="alert">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="calendar-event-date"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Date <span className="text-rose-600">*</span>
              </label>
              <input
                id="calendar-event-date"
                type="date"
                disabled={!canEdit}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20 disabled:bg-slate-50"
              />
              {errors.date && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.date}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="calendar-event-time"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Time (optional)
              </label>
              <input
                id="calendar-event-time"
                type="time"
                disabled={!canEdit}
                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  if (errors.time) setErrors((prev) => ({ ...prev, time: undefined }));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20 disabled:bg-slate-50"
              />
              {errors.time && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.time}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="calendar-event-type"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Event type
              </label>
              <select
                id="calendar-event-type"
                disabled={!canEdit}
                value={type}
                onChange={(e) => setType(e.target.value as CalendarEventType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none disabled:bg-slate-50"
              >
                {CALENDAR_EVENT_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calendar-event-channel"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Channel
              </label>
              <select
                id="calendar-event-channel"
                disabled={!canEdit}
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none disabled:bg-slate-50"
              >
                {CALENDAR_CHANNELS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calendar-event-status"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Status
              </label>
              <select
                id="calendar-event-status"
                disabled={!canEdit}
                value={status}
                onChange={(e) => setStatus(e.target.value as CalendarEventStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none disabled:bg-slate-50"
              >
                {CALENDAR_EVENT_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="calendar-event-campaign"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Linked campaign
              </label>
              <select
                id="calendar-event-campaign"
                disabled={!canEdit}
                value={campaignId}
                onChange={(e) => {
                  setCampaignId(e.target.value);
                  if (errors.links) setErrors((prev) => ({ ...prev, links: undefined }));
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none disabled:bg-slate-50"
              >
                <option value="">None</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calendar-event-asset"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Linked content asset
              </label>
              <select
                id="calendar-event-asset"
                disabled={!canEdit}
                value={contentAssetId}
                onChange={(e) => {
                  setContentAssetId(e.target.value);
                  if (errors.links) setErrors((prev) => ({ ...prev, links: undefined }));
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none disabled:bg-slate-50"
              >
                <option value="">None</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {errors.links && (
            <p className="text-xs text-rose-600" role="alert">
              {errors.links}
            </p>
          )}

          {(campaignId || contentAssetId) && (
            <div className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-[#F8F7F4] p-3 text-xs">
              {campaignId && (
                <Link
                  to="/campaigns"
                  className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 font-medium text-slate-700 border border-slate-200 hover:bg-slate-50"
                >
                  <Megaphone size={13} className="text-[#C7A15A]" />
                  Open Campaigns
                </Link>
              )}
              {contentAssetId && (
                <Link
                  to="/assets"
                  className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 font-medium text-slate-700 border border-slate-200 hover:bg-slate-50"
                >
                  <FolderOpen size={13} className="text-[#C7A15A]" />
                  Open Content Library
                </Link>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="calendar-event-description"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Notes / Caption
            </label>
            <textarea
              id="calendar-event-description"
              rows={3}
              disabled={!canEdit}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Publishing notes, visual direction, or copy reminders..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20 disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          {canEdit && isEditing && onDelete ? (
            <div className="flex items-center gap-2">
              {confirmingDelete ? (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={deleting}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                    {deleting ? 'Deleting...' : 'Confirm delete'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              )}
            </div>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting || deleting}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {canEdit ? 'Cancel' : 'Close'}
            </button>
            {canEdit && (
              <button
                type="submit"
                disabled={submitting || deleting}
                className="rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Schedule'}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
