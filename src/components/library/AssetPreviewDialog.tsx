import { useState } from 'react';
import {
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
import {
  Badge,
  Button,
  Dialog,
  DialogFooter,
  DialogHeader,
  ErrorBanner,
  Panel,
} from '../ui';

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
    <Dialog
      onClose={onClose}
      busy={deleting}
      titleId="asset-preview-dialog-title"
      maxWidthClass="max-w-2xl"
    >
      <DialogHeader
        titleId="asset-preview-dialog-title"
        title={asset.title}
        description={asset.description || undefined}
        onClose={onClose}
        closeLabel="Close preview"
        busy={deleting}
        badge={
          asset.isDemo ? <Badge variant="warning">Demo sample</Badge> : undefined
        }
      />

      <Panel className="mb-4 flex h-52 flex-col items-center justify-center p-6 text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] text-[var(--ms-gold-text)] shadow-[var(--ms-shadow-subtle)]">
          <TypeIcon size={22} aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-[var(--ms-text)]">
          {asset.type} preview
        </p>
        <p className="mt-1 text-xs text-[var(--ms-text-muted)]">
          {asset.type === 'Videos'
            ? 'Video concept & script preview (no media stream attached)'
            : 'Creative brief & copy preview'}
        </p>
      </Panel>

      <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-subtle)] p-4 text-sm sm:grid-cols-4">
        <div>
          <span className="block text-xs text-[var(--ms-text-muted)]">Type</span>
          <span className="font-medium text-[var(--ms-text)]">{asset.type}</span>
        </div>
        <div>
          <span className="block text-xs text-[var(--ms-text-muted)]">Status</span>
          <span className="font-medium text-[var(--ms-text)]">{asset.status}</span>
        </div>
        <div>
          <span className="block text-xs text-[var(--ms-text-muted)]">Platform</span>
          <span className="font-medium text-[var(--ms-text)]">
            {asset.platform || 'General'}
          </span>
        </div>
        <div>
          <span className="block text-xs text-[var(--ms-text-muted)]">Last modified</span>
          <span className="ms-tabular font-medium text-[var(--ms-text)]">
            {asset.date || '—'}
          </span>
        </div>
      </div>

      {asset.content && (
        <div className="mb-5 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-4">
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--ms-text-muted)]">
            Creative Copy / Brief
          </h3>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ms-text-secondary)]">
            {asset.content}
          </p>
        </div>
      )}

      {(copyError || deleteError) && (
        <ErrorBanner message={copyError || deleteError} className="mb-4" />
      )}

      <DialogFooter className="justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            disabled={!copyableText}
          >
            {copied ? (
              <Check size={15} className="text-[var(--ms-success-text)]" aria-hidden="true" />
            ) : (
              <Copy size={15} aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy content'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleDownload}
            disabled={!copyableText}
          >
            <Download size={15} aria-hidden="true" />
            Download .txt
          </Button>

          {canEdit && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onEdit(asset)}
            >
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
