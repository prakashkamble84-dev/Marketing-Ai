import {
  CheckCircle2,
  Clock,
  FileEdit,
  FileText,
  FolderOpen,
  Layers,
  Mail,
} from 'lucide-react';
import {
  DEMO_CONTENT_LIBRARY_ITEMS,
  DemoAssetStatus,
} from '../../utils/interactiveDemoData';

function getStatusBadgeClasses(status: DemoAssetStatus) {
  switch (status) {
    case 'Published':
      return 'border-emerald-200 bg-emerald-50 text-[#047857]';
    case 'Scheduled':
      return 'border-sky-200 bg-sky-50 text-[#0369A1]';
    case 'Draft':
      return 'border-[#E7E5E4] bg-[#F8F7F4] text-[#525252]';
  }
}

function renderStatusIcon(status: DemoAssetStatus) {
  switch (status) {
    case 'Published':
      return <CheckCircle2 className="size-3.5" aria-hidden="true" />;
    case 'Scheduled':
      return <Clock className="size-3.5" aria-hidden="true" />;
    case 'Draft':
      return <FileEdit className="size-3.5" aria-hidden="true" />;
  }
}

function renderAssetTypeIcon(type: string) {
  switch (type) {
    case 'Social Carousel':
      return <Layers className="size-4 text-[var(--ms-purple-text)]" aria-hidden="true" />;
    case 'Email Digest':
      return <Mail className="size-4 text-[var(--ms-purple-text)]" aria-hidden="true" />;
    default:
      return <FileText className="size-4 text-[var(--ms-purple-text)]" aria-hidden="true" />;
  }
}

export default function DemoContentLibrary() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FolderOpen className="size-4 text-[var(--ms-purple-text)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--ms-text)]">
            Sample content library
          </h3>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ms-text-muted)]">
          Sample workspace assets · 4 items
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {DEMO_CONTENT_LIBRARY_ITEMS.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-[#7655C9]/20 bg-[var(--ms-lavender-soft)]">
                {renderAssetTypeIcon(item.type)}
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${getStatusBadgeClasses(
                  item.status
                )}`}
              >
                {renderStatusIcon(item.status)}
                <span>{item.status}</span>
              </span>
            </div>

            <div className="mt-4">
              <h4 className="font-display text-base font-semibold text-[var(--ms-text)]">
                {item.title}
              </h4>
              <p className="mt-1 text-xs text-[var(--ms-text-secondary)]">
                {item.type} · {item.updatedAt}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
