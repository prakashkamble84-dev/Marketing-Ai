import { Badge, Button, Dialog, DialogHeader, Panel } from '../ui';

export default function PreviewDialog({
  title,
  type,
  status,
  onClose,
}: {
  title: string;
  type: string;
  status: string;
  onClose: () => void;
}) {
  return (
    <Dialog onClose={onClose} titleId="preview-dialog-title">
      <DialogHeader
        titleId="preview-dialog-title"
        title={title}
        onClose={onClose}
        closeLabel="Close preview"
      />
      <Panel className="mb-4 flex h-56 items-center justify-center text-sm text-[var(--ms-text-muted)]">
        Creative preview
      </Panel>
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-subtle)] p-4 text-sm">
        <div>
          <span className="block text-xs text-[var(--ms-text-muted)]">Type</span>
          <span className="mt-0.5 block font-medium text-[var(--ms-text)]">
            {type}
          </span>
        </div>
        <div>
          <span className="block text-xs text-[var(--ms-text-muted)]">Status</span>
          <span className="mt-1 inline-block">
            <Badge variant={status === 'Published' ? 'success' : 'gold'}>
              {status}
            </Badge>
          </span>
        </div>
      </div>
      <div className="mt-6">
        <Button variant="primary" fullWidth onClick={onClose}>
          Close
        </Button>
      </div>
    </Dialog>
  );
}
