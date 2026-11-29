import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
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
  const [confirmCompleteStatus, setConfirmCompleteStatus] = useState<CampaignStatus | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');

  const allowedTransitions = getAllowedStatusTransitions(campaign.status);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleting && !updatingStatus) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, deleting, updatingStatus]);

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => !deleting && !updatingStatus && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="campaign-details-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="campaign-details-title" className="text-xl font-bold text-slate-900">
                {campaign.name}
              </h2>
              <span className="rounded-md border border-[#C7A15A]/40 bg-[#C7A15A]/10 px-2 py-0.5 text-xs font-medium text-slate-900">
                {campaign.status}
              </span>
              {campaign.isDemo && (
                <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                  Demo sample
                </span>
              )}
            </div>
            {campaign.description && (
              <p className="mt-1.5 text-sm text-slate-600">{campaign.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={deleting || updatingStatus}
            aria-label="Close campaign details"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-[#F8F7F4] p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Target size={12} /> Objective
            </span>
            <span className="mt-0.5 block font-semibold text-slate-900">
              {campaign.objective}
            </span>
          </div>
          <div>
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Calendar size={12} /> Dates
            </span>
            <span className="mt-0.5 block font-semibold text-slate-900">
              {campaign.startDate || campaign.endDate
                ? `${campaign.startDate || 'TBD'} → ${campaign.endDate || 'TBD'}`
                : 'Not scheduled'}
            </span>
          </div>
          <div>
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <DollarSign size={12} /> Budget
            </span>
            <span className="mt-0.5 block font-semibold text-slate-900">
              {campaign.budget !== null
                ? `$${campaign.budget.toLocaleString()}`
                : 'Not set'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Channels</span>
            <span className="mt-0.5 block font-semibold text-slate-900">
              {campaign.channels.length ? campaign.channels.join(', ') : 'None selected'}
            </span>
          </div>
        </div>

        {canEdit && allowedTransitions.length > 0 && (
          <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Workflow Status Transitions
            </h3>
            <p className="mb-3 text-xs text-slate-500">
              Updating status organizes your internal campaign plan and does not publish or spend on external ad platforms.
            </p>
            <div className="flex flex-wrap gap-2">
              {allowedTransitions.map((nextStatus) => (
                <button
                  key={nextStatus}
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleStatusClick(nextStatus)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A] disabled:opacity-50"
                >
                  <CheckCircle2 size={14} className="text-[#C7A15A]" />
                  Move to {nextStatus}
                </button>
              ))}
            </div>

            {confirmCompleteStatus && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <span>
                  Mark this campaign as <strong>Completed</strong>? Completed campaigns are archived from active workflows.
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmCompleteStatus(null)}
                    disabled={updatingStatus}
                    className="rounded border border-amber-300 bg-white px-2.5 py-1 font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => runStatusUpdate(confirmCompleteStatus)}
                    disabled={updatingStatus}
                    className="rounded bg-[#171717] px-2.5 py-1 font-medium text-white"
                  >
                    {updatingStatus ? 'Updating...' : 'Confirm Completed'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mb-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          Live ad spend and conversion performance appear once an analytics or ad-platform integration is connected.
        </div>

        {actionError && (
          <div
            className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
            role="alert"
          >
            {actionError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <Link
            to="/studio"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200"
          >
            <Sparkles size={16} className="text-[#C7A15A]" />
            Create content
          </Link>
          <Link
            to="/calendar"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200"
          >
            <Calendar size={16} />
            View calendar
          </Link>

          {canEdit && (
            <button
              type="button"
              onClick={() => onEdit(campaign)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200"
            >
              <Edit2 size={16} />
              Edit
            </button>
          )}

          {canEdit && (
            <div className="ml-auto flex items-center gap-2">
              {confirmingDelete ? (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={deleting}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                    {deleting ? 'Deleting...' : 'Confirm delete'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 size={16} />
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
