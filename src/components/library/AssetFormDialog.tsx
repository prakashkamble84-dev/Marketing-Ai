import { useState } from 'react';
import {
  ASSET_STATUSES,
  ASSET_TYPES,
  AssetStatus,
  AssetType,
  ContentAsset,
  ContentAssetFormInput,
} from '../../types/contentAsset';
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

interface AssetFormDialogProps {
  asset?: ContentAsset | null;
  onClose: () => void;
  onSubmit: (input: ContentAssetFormInput) => Promise<void>;
  isDemoMode: boolean;
}

export default function AssetFormDialog({
  asset,
  onClose,
  onSubmit,
  isDemoMode,
}: AssetFormDialogProps) {
  const isEditing = Boolean(asset);

  const [title, setTitle] = useState(asset?.title ?? '');
  const [type, setType] = useState<AssetType>(asset?.type ?? 'Social Posts');
  const [status, setStatus] = useState<AssetStatus>(asset?.status ?? 'Draft');
  const [platform, setPlatform] = useState(asset?.platform ?? '');
  const [description, setDescription] = useState(asset?.description ?? '');
  const [content, setContent] = useState(asset?.content ?? '');
  const [fieldError, setFieldError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFieldError('Asset title is required.');
      return;
    }
    if (trimmedTitle.length > 200) {
      setFieldError('Asset title must be 200 characters or fewer.');
      return;
    }

    setFieldError('');
    setSubmitError('');
    setSubmitting(true);

    try {
      await onSubmit({
        title: trimmedTitle,
        description,
        type,
        status,
        content,
        platform,
      });
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to save asset. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog onClose={onClose} busy={submitting} titleId="asset-form-dialog-title">
      <form onSubmit={handleSubmit}>
        <DialogHeader
          titleId="asset-form-dialog-title"
          title={isEditing ? 'Edit Asset' : 'Create Asset'}
          description={
            isDemoMode
              ? 'Demo mode: changes stay in local browser state for this session.'
              : 'Saved securely to your workspace in Supabase.'
          }
          onClose={onClose}
          busy={submitting}
        />

        {submitError && <ErrorBanner message={submitError} className="mb-4" />}

        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="asset-title" required>
              Asset title
            </FieldLabel>
            <Input
              id="asset-title"
              type="text"
              hasError={Boolean(fieldError)}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldError) setFieldError('');
              }}
              placeholder="e.g., Summer Launch Carousel"
            />
            {fieldError && <FieldError>{fieldError}</FieldError>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="asset-type">Content type</FieldLabel>
              <Select
                id="asset-type"
                value={type}
                onChange={(e) => setType(e.target.value as AssetType)}
              >
                {ASSET_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="asset-status">Status</FieldLabel>
              <Select
                id="asset-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as AssetStatus)}
              >
                {ASSET_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="asset-platform">Channel / Platform</FieldLabel>
            <Input
              id="asset-platform"
              type="text"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="e.g., Instagram, LinkedIn, Email, Website"
            />
          </div>

          <div>
            <FieldLabel htmlFor="asset-description">Description</FieldLabel>
            <Textarea
              id="asset-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief creative summary or campaign note..."
            />
          </div>

          <div>
            <FieldLabel htmlFor="asset-content">Copy / Creative text</FieldLabel>
            <Textarea
              id="asset-content"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Post caption, ad headline and body, or script outline..."
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create asset'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
