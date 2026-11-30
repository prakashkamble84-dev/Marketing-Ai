import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Sparkles,
  Edit2,
  Trash2,
  CheckCircle2,
  DollarSign,
  Target,
} from 'lucide-react';
import { Campaign, CampaignStatus } from '../../types/campaign';
import { getAllowedStatusTransitions } from '../../utils/campaignUtils';
import {
  Badge,
  Button,
  Dialog,
  DialogFooter,
  DialogHeader,
  ErrorBanner,
  Panel,
} from '../ui';

interface CampaignDetailsDialogProps {
  campaign: Campaign;
  canEdit: boolean;
  onClose: () => void;
  onEdit: (campaign: Campaign) => void;
  onChangeStatus: (campaignId: string, nextStatus: CampaignStatus) => Promise<void>;
  onDelete: (campaignId: string) => Promise<void>;
}

export default function CampaignDetailsDialog({
  campaign,
  canEdit,
  onClose,
  onEdit,
  onChangeStatus,
  onDelete,
}: CampaignDetailsDialogProps) {
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmCompleteStatus, setConfirmCompleteStatus] =
    useState<CampaignStatus | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');

  const allowedTransitions = getAllowedStatusTransitions(campaign.status);

  const runStatusUpdate = async (nextStatus: CampaignStatus) => {
    if (updatingStatus) return;
    setUpdatingStatus(true);
    setActionError('');
    try {
      await onChangeStatus(campaign.id, nextStatus);
      setConfirmCompleteStatus(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update campaign status.'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleStatusClick = (nextStatus: CampaignStatus) => {
    if (nextStatus === 'Completed') {
      setConfirmCompleteStatus(nextStatus);
      return;
    }
    runStatusUpdate(nextStatus);
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setActionError('');
    try {
      await onDelete(campaign.id);
      onClose();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to delete campaign.'
      );
      setDeleting(false);
    }
  };

  return (
    <Dialog
      onClose={onClose}
      busy={deleting || updatingStatus}
      titleId="campaign-details-title"
      maxWidthClass="max-w-2xl"
    >
      <DialogHeader
        titleId="campaign-details-title"
        title={campaign.name}
        description={campaign.description || undefined}
        onClose={onClose}
        closeLabel="Close campaign details"
        busy={deleting || updatingStatus}
        badge={
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <Badge variant={campaign.status === 'Active' ? 'success' : 'gold'}>
              {campaign.status}
            </Badge>
            {campaign.isDemo && <Badge variant="warning">Demo sample</Badge>}
          </span>
        }
      />

      <Panel className="mb-5 grid grid-cols-1 gap-3 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="flex items-center gap-1 text-xs text-[var(--ms-text-muted)]">
            <Target size={12} aria-hidden="true" /> Objective
          </span>
          <span className="mt-0.5 block font-semibold text-[var(--ms-text)]">
            {campaign.objective}
          </span>
        </div>
        <div>
          <span className="flex items-center gap-1 text-xs text-[var(--ms-text-muted)]">
            <Calendar size={12} aria-hidden="true" /> Dates
          </span>
          <span className="ms-tabular mt-0.5 block font-semibold text-[var(--ms-text)]">
            {campaign.startDate || campaign.endDate
              ? `${campaign.startDate || 'TBD'} → ${campaign.endDate || 'TBD'}`
              : 'Not scheduled'}
          </span>
        </div>
        <div>
          <span className="flex items-center gap-1 text-xs text-[var(--ms-text-muted)]">
            <DollarSign size={12} aria-hidden="true" /> Budget
          </span>
          <span className="ms-tabular mt-0.5 block font-semibold text-[var(--ms-text)]">
            {campaign.budget !== null
              ? `$${campaign.budget.toLocaleString()}`
              : 'Not set'}
          </span>
        </div>
        <div>
          <span className="block text-xs text-[var(--ms-text-muted)]">Channels</span>
          <span className="mt-0.5 block font-semibold text-[var(--ms-text)]">
            {campaign.channels.length ? campaign.channels.join(', ') : 'None selected'}
          </span>
        </div>
      </Panel>

      {canEdit && allowedTransitions.length > 0 && (
        <div className="mb-5 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4">
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--ms-text-muted)]">
            Workflow Status Transitions
          </h3>
          <p className="mb-3 text-xs text-[var(--ms-text-secondary)]">
            Updating status organizes your internal campaign plan and does not publish or spend on external ad platforms.
          </p>
          <div className="flex flex-wrap gap-2">
            {allowedTransitions.map((nextStatus) => (
              <Button
                key={nextStatus}
                variant="secondary"
                size="sm"
                disabled={updatingStatus}
                onClick={() => handleStatusClick(nextStatus)}
              >
                <CheckCircle2
                  size={14}
                  className="text-[var(--ms-gold-text)]"
                  aria-hidden="true"
                />
                Move to {nextStatus}
              </Button>
            ))}
          </div>

          {confirmCompleteStatus && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] p-3 text-xs text-[var(--ms-warning-text)]">
              <span>
                Mark this campaign as <strong>Completed</strong>? Completed campaigns are archived from active workflows.
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmCompleteStatus(null)}
                  disabled={updatingStatus}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => runStatusUpdate(confirmCompleteStatus)}
                  disabled={updatingStatus}
                >
                  {updatingStatus ? 'Updating...' : 'Confirm Completed'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mb-5 rounded-xl border border-dashed border-[var(--ms-border-strong)] bg-[var(--ms-surface-subtle)] p-4 text-xs text-[var(--ms-text-secondary)]">
        Live ad spend and conversion performance appear once an analytics or ad-platform integration is connected.
      </div>

      {actionError && <ErrorBanner message={actionError} className="mb-4" />}

      <DialogFooter className="justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/studio"
            className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-[var(--ms-border)] bg-[var(--ms-surface-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--ms-text)] transition-colors hover:bg-[var(--ms-border)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
          >
            <Sparkles size={15} className="text-[var(--ms-gold-text)]" aria-hidden="true" />
            Create content
          </Link>
          <Link
            to="/calendar"
            className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-[var(--ms-border)] bg-[var(--ms-surface-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--ms-text)] transition-colors hover:bg-[var(--ms-border)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
          >
            <Calendar size={15} aria-hidden="true" />
            View calendar
          </Link>

          {canEdit && (
            <Button variant="secondary" size="sm" onClick={() => onEdit(campaign)}>
              <Edit2 size={15} aria-hidden="true" />
              Edit
            </Button>
          )}
        </div>

        {canEdit && (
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
                  <Trash2 size={15} aria-hidden="true" />
                  {deleting ? 'Deleting...' : 'Confirm delete'}
                </Button>
              </>
            ) : (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setConfirmingDelete(true)}
              >
                <Trash2 size={15} aria-hidden="true" />
                Delete
              </Button>
            )}
          </div>
        )}
      </DialogFooter>
    </Dialog>
  );
}
