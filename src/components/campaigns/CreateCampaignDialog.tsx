import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CAMPAIGN_CHANNELS,
  CAMPAIGN_OBJECTIVES,
  CAMPAIGN_STATUSES,
  Campaign,
  CampaignFormInput,
  CampaignObjective,
  CampaignStatus,
} from '../../types/campaign';
import { validateCampaignInput } from '../../utils/campaignUtils';

interface CreateCampaignDialogProps {
  campaign?: Campaign | null;
  isDemoMode: boolean;
  onClose: () => void;
  onSave: (input: CampaignFormInput) => Promise<void>;
}

export default function CreateCampaignDialog({
  campaign,
  isDemoMode,
  onClose,
  onSave,
}: CreateCampaignDialogProps) {
  const isEditing = Boolean(campaign);

  const [name, setName] = useState(campaign?.name ?? '');
  const [objective, setObjective] = useState<CampaignObjective>(
    campaign?.objective ?? 'Awareness'
  );
  const [status, setStatus] = useState<CampaignStatus>(campaign?.status ?? 'Draft');
  const [channels, setChannels] = useState<string[]>(
    campaign?.channels.length ? campaign.channels : ['Instagram']
  );
  const [startDate, setStartDate] = useState(campaign?.startDate ?? '');
  const [endDate, setEndDate] = useState(campaign?.endDate ?? '');
  const [budgetText, setBudgetText] = useState(
    campaign?.budget !== null && campaign?.budget !== undefined
      ? String(campaign.budget)
      : ''
  );
  const [description, setDescription] = useState(campaign?.description ?? '');

  const [errors, setErrors] = useState<{
    name?: string;
    dates?: string;
    budget?: string;
  }>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  const toggleChannel = (channel: string) => {
    setChannels((prev) =>
      prev.includes(channel)
        ? prev.filter((item) => item !== channel)
        : [...prev, channel]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const parsedBudget =
      budgetText.trim() === '' ? null : Number(budgetText.trim());

    const input: CampaignFormInput = {
      name,
      objective,
      channels,
      status,
      startDate,
      endDate,
      budget: parsedBudget,
      description,
    };

    const validationErrors = validateCampaignInput(input);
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
          : 'Unable to save campaign. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="campaign-dialog-title"
    >
      <form
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="campaign-dialog-title" className="text-xl font-bold text-slate-900">
              {isEditing ? 'Edit Campaign' : 'Create Campaign'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isDemoMode
                ? 'Demo mode: changes remain in your local browser session.'
                : 'Saved securely to your workspace in Supabase.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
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
              htmlFor="campaign-name"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Campaign name <span className="text-rose-600">*</span>
            </label>
            <input
              id="campaign-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="e.g., Autumn Product Launch"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600" role="alert">
                {errors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="campaign-objective"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Objective
              </label>
              <select
                id="campaign-objective"
                value={objective}
                onChange={(e) => setObjective(e.target.value as CampaignObjective)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
              >
                {CAMPAIGN_OBJECTIVES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="campaign-status"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Status
              </label>
              <select
                id="campaign-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as CampaignStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
              >
                {CAMPAIGN_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              Channels
            </span>
            <div className="flex flex-wrap gap-2">
              {CAMPAIGN_CHANNELS.map((channel) => {
                const selected = channels.includes(channel);
                return (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => toggleChannel(channel)}
                    aria-pressed={selected}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A] ${
                      selected
                        ? 'border-[#C7A15A] bg-[#C7A15A]/15 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {channel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="campaign-start"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Start date
              </label>
              <input
                id="campaign-start"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (errors.dates) setErrors((prev) => ({ ...prev, dates: undefined }));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
              />
            </div>

            <div>
              <label
                htmlFor="campaign-end"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                End date
              </label>
              <input
                id="campaign-end"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  if (errors.dates) setErrors((prev) => ({ ...prev, dates: undefined }));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
              />
            </div>
          </div>
          {errors.dates && (
            <p className="text-xs text-rose-600" role="alert">
              {errors.dates}
            </p>
          )}

          <div>
            <label
              htmlFor="campaign-budget"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Planned budget (USD, optional)
            </label>
            <input
              id="campaign-budget"
              type="number"
              min="0"
              step="0.01"
              value={budgetText}
              onChange={(e) => {
                setBudgetText(e.target.value);
                if (errors.budget) setErrors((prev) => ({ ...prev, budget: undefined }));
              }}
              placeholder="e.g., 1500"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
            />
            {errors.budget && (
              <p className="mt-1 text-xs text-rose-600" role="alert">
                {errors.budget}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="campaign-description"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Description
            </label>
            <textarea
              id="campaign-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key deliverables, creative direction, or audience notes..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#171717] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A] disabled:opacity-50"
          >
            {submitting
              ? 'Saving...'
              : isEditing
              ? 'Save changes'
              : 'Create campaign'}
          </button>
        </div>
      </form>
    </div>
  );
}
