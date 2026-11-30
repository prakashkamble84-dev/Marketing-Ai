import { FileText, Megaphone, Palette, Video } from 'lucide-react';

export const CONTENT_TYPES = [
  { id: 'social', name: 'Social post', icon: FileText, desc: 'Captions and social creative' },
  { id: 'ad', name: 'Ad creative', icon: Megaphone, desc: 'Promotional copy and campaigns' },
  { id: 'visuals', name: 'Product visuals', icon: Palette, desc: 'Product imagery concepts' },
  { id: 'video', name: 'Short-form video', icon: Video, desc: 'Concepts and scripts' },
];

export default function ContentTypeSelector({
  activeType,
  onSelect,
}: {
  activeType: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
      {CONTENT_TYPES.map((type) => {
        const Icon = type.icon;
        const isActive = activeType === type.id;
        return (
          <button
            key={type.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(type.id)}
            className={`flex min-h-[108px] flex-col items-center justify-center rounded-xl border p-4 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] ${
              isActive
                ? 'border-[#7655C9] bg-[var(--ms-lavender-soft)]'
                : 'border-[var(--ms-border)] bg-[var(--ms-surface)] hover:border-[var(--ms-border-strong)] hover:bg-[var(--ms-surface-subtle)]'
            }`}
          >
            <Icon
              aria-hidden="true"
              className={`mb-2 size-6 ${
                isActive
                  ? 'text-[var(--ms-purple-text)]'
                  : 'text-[var(--ms-text-muted)]'
              }`}
            />
            <span className="font-display text-sm font-semibold text-[var(--ms-text)]">
              {type.name}
            </span>
            <span className="mt-1 text-xs leading-snug text-[var(--ms-text-muted)]">
              {type.desc}
            </span>
          </button>
        );
      })}
    </div>
  );
}
