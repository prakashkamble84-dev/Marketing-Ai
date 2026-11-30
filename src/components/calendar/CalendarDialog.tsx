import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Megaphone, FolderOpen } from 'lucide-react';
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
import {
  Button,
  Dialog,
  DialogFooter,
  DialogHeader,
  ErrorBanner,
  FieldError,
  FieldLabel,
  Input,
  Panel,
  Select,
  Textarea,
} from '../ui';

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
    <Dialog
      onClose={onClose}
      busy={submitting || deleting}
      titleId="calendar-dialog-title"
    >
      <form onSubmit={handleSubmit}>
        <DialogHeader
          titleId="calendar-dialog-title"
          title={
            !canEdit
              ? 'Event Details'
              : isEditing
              ? 'Edit Scheduled Event'
              : 'Schedule Content'
          }
          description={
            isDemoMode
              ? 'Demo mode: internal calendar planning only (not published externally).'
              : 'Saved to your workspace calendar in Supabase (internal planning only).'
          }
          onClose={onClose}
          busy={submitting || deleting}
        />

        {submitError && <ErrorBanner message={submitError} className="mb-4" />}

        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="calendar-event-title" required>
              Content title
            </FieldLabel>
            <Input
              id="calendar-event-title"
              type="text"
              disabled={!canEdit}
              hasError={Boolean(errors.title)}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="e.g., Spring Skincare Reel"
            />
            {errors.title && <FieldError>{errors.title}</FieldError>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="calendar-event-date" required>
                Date
              </FieldLabel>
              <Input
                id="calendar-event-date"
                type="date"
                disabled={!canEdit}
                hasError={Boolean(errors.date)}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
                }}
              />
              {errors.date && <FieldError>{errors.date}</FieldError>}
            </div>

            <div>
              <FieldLabel htmlFor="calendar-event-time">Time (optional)</FieldLabel>
              <Input
                id="calendar-event-time"
                type="time"
                disabled={!canEdit}
                hasError={Boolean(errors.time)}
                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  if (errors.time) setErrors((prev) => ({ ...prev, time: undefined }));
                }}
              />
              {errors.time && <FieldError>{errors.time}</FieldError>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <FieldLabel htmlFor="calendar-event-type">Event type</FieldLabel>
              <Select
                id="calendar-event-type"
                disabled={!canEdit}
                value={type}
                onChange={(e) => setType(e.target.value as CalendarEventType)}
              >
                {CALENDAR_EVENT_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="calendar-event-channel">Channel</FieldLabel>
              <Select
                id="calendar-event-channel"
                disabled={!canEdit}
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
              >
                {CALENDAR_CHANNELS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="calendar-event-status">Status</FieldLabel>
              <Select
                id="calendar-event-status"
                disabled={!canEdit}
                value={status}
                onChange={(e) => setStatus(e.target.value as CalendarEventStatus)}
              >
                {CALENDAR_EVENT_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="calendar-event-campaign">Linked campaign</FieldLabel>
              <Select
                id="calendar-event-campaign"
                disabled={!canEdit}
                value={campaignId}
                onChange={(e) => {
                  setCampaignId(e.target.value);
                  if (errors.links) setErrors((prev) => ({ ...prev, links: undefined }));
                }}
              >
                <option value="">None</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="calendar-event-asset">
                Linked content asset
              </FieldLabel>
              <Select
                id="calendar-event-asset"
                disabled={!canEdit}
                value={contentAssetId}
                onChange={(e) => {
                  setContentAssetId(e.target.value);
                  if (errors.links) setErrors((prev) => ({ ...prev, links: undefined }));
                }}
              >
                <option value="">None</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          {errors.links && <FieldError>{errors.links}</FieldError>}

          {(campaignId || contentAssetId) && (
            <Panel className="flex flex-wrap gap-2 p-3 text-xs">
              {campaignId && (
                <Link
                  to="/campaigns"
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--ms-border)] bg-[var(--ms-surface)] px-2.5 py-1 font-medium text-[var(--ms-text)] hover:bg-[var(--ms-surface-subtle)]"
                >
                  <Megaphone
                    size={13}
                    className="text-[var(--ms-gold-text)]"
                    aria-hidden="true"
                  />
                  Open Campaigns
                </Link>
              )}
              {contentAssetId && (
                <Link
                  to="/assets"
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--ms-border)] bg-[var(--ms-surface)] px-2.5 py-1 font-medium text-[var(--ms-text)] hover:bg-[var(--ms-surface-subtle)]"
                >
                  <FolderOpen
                    size={13}
                    className="text-[var(--ms-gold-text)]"
                    aria-hidden="true"
                  />
                  Open Content Library
                </Link>
              )}
            </Panel>
          )}

          <div>
            <FieldLabel htmlFor="calendar-event-description">Notes / Caption</FieldLabel>
            <Textarea
              id="calendar-event-description"
              rows={3}
              disabled={!canEdit}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Publishing notes, visual direction, or copy reminders..."
            />
          </div>
        </div>

        <DialogFooter className="justify-between">
          {canEdit && isEditing && onDelete ? (
            <div className="flex items-center gap-2">
              {confirmingDelete ? (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={deleting}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    {deleting ? 'Deleting...' : 'Confirm delete'}
                  </Button>
                </>
              ) : (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmingDelete(true)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Delete
                </Button>
              )}
            </div>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={submitting || deleting}
            >
              {canEdit ? 'Cancel' : 'Close'}
            </Button>
            {canEdit && (
              <Button
                type="submit"
                variant="primary"
                disabled={submitting || deleting}
              >
                {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Schedule'}
              </Button>
            )}
          </div>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
