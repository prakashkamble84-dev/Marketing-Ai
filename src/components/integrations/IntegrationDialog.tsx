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
          <Badge variant={integration.status === 'Connected' ? 'success' : 'gold'}>
            {integration.status}
          </Badge>
        }
      />
      <Panel className="space-y-3 p-4 text-sm text-[var(--ms-text-secondary)]">
        <p>
          <strong className="font-medium text-[var(--ms-text)]">Platform:</strong>{' '}
          {integration.name}
        </p>
        <p>
          <strong className="font-medium text-[var(--ms-text)]">Status:</strong>{' '}
          {integration.status}
        </p>
        <p>
          <strong className="font-medium text-[var(--ms-text)]">Permissions:</strong>{' '}
          Read and write access to social media channels.
        </p>
      </Panel>
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            onDisconnect(integration.id);
            onClose();
          }}
        >
          Disconnect
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
