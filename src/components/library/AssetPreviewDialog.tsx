import { useEffect, useState } from 'react';
import {
  X,
  Copy,
  Check,
  Edit2,
  Trash2,
  Download,
  Image as ImageIcon,
  Video,
  FileText,
  Megaphone,
  LayoutTemplate,
} from 'lucide-react';
import { AssetType, ContentAsset } from '../../types/contentAsset';

interface AssetPreviewDialogProps {
  asset: ContentAsset;
  canEdit: boolean;
  onClose: () => void;
  onEdit: (asset: ContentAsset) => void;
  onDelete: (assetId: string) => Promise<void>;
}

function getAssetTypeIcon(type: AssetType) {
  switch (type) {
    case 'Images':
      return ImageIcon;
    case 'Videos':
      return Video;
    case 'Ads':
      return Megaphone;
    case 'Banners':
      return LayoutTemplate;
    default:
      return FileText;
  }
}

export default function AssetPreviewDialog({
  asset,
  canEdit,
  onClose,
  onEdit,
  onDelete,
}: AssetPreviewDialogProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, deleting]);

  const copyableText = (asset.content || asset.description || '').trim();
  const TypeIcon = getAssetTypeIcon(asset.type);

  const handleCopy = async () => {
    if (!copyableText) return;
    setCopyError('');
    try {
      await navigator.clipboard.writeText(copyableText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError('Clipboard access unavailable.');
    }
  };

  const handleDownload = () => {
    if (!copyableText) return;
    const fileBody = [
      `Title: ${asset.title}`,
      `Type: ${asset.type}`,
      `Status: ${asset.status}`,
      asset.platform ? `Platform: ${asset.platform}` : '',
      `Date: ${asset.date}`,
      '',
      asset.description ? `Description:\n${asset.description}\n` : '',
      asset.content ? `Content:\n${asset.content}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([fileBody], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${asset.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'asset'}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await onDelete(asset.id);
      onClose();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Unable to delete asset.'
      );
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => !deleting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="asset-preview-dialog-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="asset-preview-dialog-title" className="text-xl font-bold text-slate-900">
                {asset.title}
              </h2>
              {asset.isDemo && (
                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">
                  Demo sample
                </span>
              )}
            </div>
            {asset.description && (
              <p className="mt-1 text-sm text-slate-600">{asset.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            aria-label="Close preview"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mb-4 flex h-56 flex-col items-center justify-center rounded-xl border border-slate-200 bg-[#F8F7F4] p-6 text-center">
          <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-white text-[#C7A15A] shadow-sm border border-slate-200">
            <TypeIcon size={24} />
          </div>
          <p className="text-sm font-medium text-slate-800">{asset.type} preview</p>
          <p className="mt-1 text-xs text-slate-500">
            {asset.type === 'Videos'
              ? 'Video concept & script preview (no media stream attached)'
              : 'Creative brief & copy preview'}
          </p>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-4">
          <div>
            <span className="block text-xs text-slate-500">Type</span>
            <span className="font-medium text-slate-900">{asset.type}</span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Status</span>
            <span className="font-medium text-slate-900">{asset.status}</span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Platform</span>
            <span className="font-medium text-slate-900">{asset.platform || 'General'}</span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Last modified</span>
            <span className="font-medium text-slate-900">{asset.date || '—'}</span>
          </div>
        </div>

        {asset.content && (
          <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Creative Copy / Brief
            </h3>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
              {asset.content}
            </p>
          </div>
        )}

        {(copyError || deleteError) && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
            {copyError || deleteError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!copyableText}
            className="flex items-center gap-2 rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
            {copied ? 'Copied' : 'Copy content'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={!copyableText}
            className="flex items-center gap-2 rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Download .txt
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={() => onEdit(asset)}
              className="flex items-center gap-2 rounded-lg bg-slate-100 px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A15A]"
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
                    className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                    {deleting ? 'Deleting...' : 'Confirm delete'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="flex items-center gap-2 rounded-lg bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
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
