import { Button, Card, StatusIndicator, StatusKind } from '../ui';

export default function IntegrationCard({
  integration,
  onManage,
}: {
  integration: any;
  onManage: (i: any) => void;
}) {
  const getStatusKind = (status: string): StatusKind => {
    switch (status) {
      case 'Connected':
        return 'success';
      case 'Demo':
        return 'warning';
      default:
        return 'neutral';
    }
  };

  return (
    <Card className="flex flex-col justify-between p-5 transition-colors hover:border-[var(--ms-border-strong)]">
      <div>
        <div className="mb-3.5 flex items-start justify-between gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-[var(--ms-border)] bg-[var(--ms-canvas)] font-display text-sm font-bold text-[var(--ms-text)]">
            {integration.name[0]}
          </div>
          <StatusIndicator
            status={getStatusKind(integration.status)}
            label={integration.status}
          />
        </div>
        {integration.category && (
          <p className="ms-meta mb-1 font-medium">{integration.category}</p>
        )}
        <h4 className="font-display text-base font-semibold text-[var(--ms-text)]">
          {integration.name}
        </h4>
        <p className="mt-1 text-sm leading-relaxed text-[var(--ms-text-secondary)]">
          {integration.description}
        </p>
      </div>
      <Button
        variant="secondary"
        size="md"
        fullWidth
        onClick={() => onManage(integration)}
        className="mt-5"
      >
        Manage
      </Button>
    </Card>
  );
}
