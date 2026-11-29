import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ASSET_STATUSES,
  ASSET_TYPES,
  AssetStatus,
  AssetType,
  ContentAsset,
  ContentAssetFormInput,
} from '../../types/contentAsset';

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

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="asset-form-dialog-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 id="asset-form-dialog-title" className="text-xl font-bold text-slate-900">
              {isEditing ? 'Edit Asset' : 'Create Asset'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isDemoMode
                ? 'Demo mode: changes stay in local browser state for this session.'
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
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
            {submitError}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label htmlFor="asset-title" className="mb-1 block text-sm font-medium text-slate-700">
              Asset title <span className="text-rose-600">*</span>
            </label>
            <input
              id="asset-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldError) setFieldError('');
              }}
              placeholder="e.g., Summer Launch Carousel"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
            />
            {fieldError && (
              <p className="mt-1 text-xs text-rose-600" role="alert">
                {fieldError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="asset-type" className="mb-1 block text-sm font-medium text-slate-700">
                Content type
              </label>
              <select
                id="asset-type"
                value={type}
                onChange={(e) => setType(e.target.value as AssetType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
              >
                {ASSET_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="asset-status" className="mb-1 block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                id="asset-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as AssetStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
              >
                {ASSET_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="asset-platform" className="mb-1 block text-sm font-medium text-slate-700">
              Channel / Platform
            </label>
            <input
              id="asset-platform"
              type="text"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="e.g., Instagram, LinkedIn, Email, Website"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
            />
          </div>

          <div>
            <label htmlFor="asset-description" className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="asset-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief creative summary or campaign note..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
            />
          </div>

          <div>
            <label htmlFor="asset-content" className="mb-1 block text-sm font-medium text-slate-700">
              Copy / Creative text
            </label>
            <textarea
              id="asset-content"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Post caption, ad headline and body, or script outline..."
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
            {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create asset'}
          </button>
        </div>
      </form>
    </div>
  );
}
