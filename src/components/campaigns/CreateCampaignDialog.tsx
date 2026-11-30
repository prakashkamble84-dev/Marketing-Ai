import { useState } from 'react';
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
import {
  Button,
  Dialog,
  DialogFooter,
  DialogHeader,
  ErrorBanner,
  FieldError,
  FieldLabel,
  Input,
  Select,
  Textarea,
} from '../ui';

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
    <Dialog onClose={onClose} busy={submitting} titleId="campaign-dialog-title">
      <form onSubmit={handleSubmit}>
        <DialogHeader
          titleId="campaign-dialog-title"
          title={isEditing ? 'Edit Campaign' : 'Create Campaign'}
          description={
            isDemoMode
              ? 'Demo mode: changes remain in your local browser session.'
              : 'Saved securely to your workspace in Supabase.'
          }
          onClose={onClose}
          busy={submitting}
        />

        {submitError && <ErrorBanner message={submitError} className="mb-4" />}

        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="campaign-name" required>
              Campaign name
            </FieldLabel>
            <Input
              id="campaign-name"
              type="text"
              hasError={Boolean(errors.name)}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="e.g., Autumn Product Launch"
            />
            {errors.name && <FieldError>{errors.name}</FieldError>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="campaign-objective">Objective</FieldLabel>
              <Select
                id="campaign-objective"
                value={objective}
                onChange={(e) => setObjective(e.target.value as CampaignObjective)}
              >
                {CAMPAIGN_OBJECTIVES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="campaign-status">Status</FieldLabel>
              <Select
                id="campaign-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as CampaignStatus)}
              >
                {CAMPAIGN_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-[var(--ms-text)]">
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
                    className={`min-h-[34px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] ${
                      selected
                        ? 'border-[#7655C9] bg-[var(--ms-lavender-soft)] text-[var(--ms-purple-text)]'
                        : 'border-[var(--ms-border)] bg-[var(--ms-surface)] text-[var(--ms-text-secondary)] hover:bg-[var(--ms-surface-subtle)]'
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
              <FieldLabel htmlFor="campaign-start">Start date</FieldLabel>
              <Input
                id="campaign-start"
                type="date"
                hasError={Boolean(errors.dates)}
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (errors.dates) setErrors((prev) => ({ ...prev, dates: undefined }));
                }}
              />
            </div>

            <div>
              <FieldLabel htmlFor="campaign-end">End date</FieldLabel>
              <Input
                id="campaign-end"
                type="date"
                hasError={Boolean(errors.dates)}
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  if (errors.dates) setErrors((prev) => ({ ...prev, dates: undefined }));
                }}
              />
            </div>
          </div>
          {errors.dates && <FieldError>{errors.dates}</FieldError>}

          <div>
            <FieldLabel htmlFor="campaign-budget">
              Planned budget (USD, optional)
            </FieldLabel>
            <Input
              id="campaign-budget"
              type="number"
              min="0"
              step="0.01"
              hasError={Boolean(errors.budget)}
              value={budgetText}
              onChange={(e) => {
                setBudgetText(e.target.value);
                if (errors.budget) setErrors((prev) => ({ ...prev, budget: undefined }));
              }}
              placeholder="e.g., 1500"
            />
            {errors.budget && <FieldError>{errors.budget}</FieldError>}
          </div>

          <div>
            <FieldLabel htmlFor="campaign-description">Description</FieldLabel>
            <Textarea
              id="campaign-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key deliverables, creative direction, or audience notes..."
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting
              ? 'Saving...'
              : isEditing
              ? 'Save changes'
              : 'Create campaign'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
