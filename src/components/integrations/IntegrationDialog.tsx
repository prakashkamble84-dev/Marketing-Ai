import { Badge, Button, Dialog, DialogFooter, DialogHeader, Panel } from '../ui';

export default function IntegrationDialog({
  integration,
  onClose,
  onDisconnect,
}: {
  integration: any;
  onClose: () => void;
  onDisconnect: (id: string) => void;
}) {
  const isActive =
    integration.status === 'Connected' || integration.status === 'Demo';

  return (
    <Dialog
      onClose={onClose}
      titleId="integration-dialog-title"
      maxWidthClass="max-w-md"
    >
      <DialogHeader
        titleId="integration-dialog-title"
        title={`Manage ${integration.name}`}
        onClose={onClose}
        closeLabel={`Close ${integration.name} dialog`}
        badge={
          <Badge
            variant={
              integration.status === 'Connected'
                ? 'success'
                : integration.status === 'Demo'
                ? 'warning'
                : 'neutral'
            }
          >
            {integration.status}
          </Badge>
        }
      />
      <Panel className="space-y-3 p-4 text-sm text-[var(--ms-text-secondary)]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-[var(--ms-text)]">Platform</span>
          <span>{integration.name}</span>
        </div>
        {integration.category && (
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[var(--ms-text)]">Category</span>
            <span>{integration.category}</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-[var(--ms-text)]">Status</span>
          <span>{integration.status}</span>
        </div>
        <div className="border-t border-[var(--ms-border)] pt-3">
          <p className="font-medium text-[var(--ms-text)]">Access scope</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ms-text-muted)]">
            {isActive
              ? 'Sample read and publish scope shown in demo session state.'
              : 'Not connected. Live OAuth provider linking is required to authorize external channel access.'}
          </p>
        </div>
      </Panel>
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        {isActive && (
          <Button
            variant="danger"
            onClick={() => {
              onDisconnect(integration.id);
              onClose();
            }}
          >
            Disconnect
          </Button>
        )}
      </DialogFooter>
    </Dialog>
  );
}
