import { LayoutGrid, FileText, Megaphone, Palette, Video } from 'lucide-react';

export const CONTENT_TYPES = [
  { id: 'social', name: 'Social post', icon: FileText, desc: 'Captions and social creative' },
  { id: 'ad', name: 'Ad creative', icon: Megaphone, desc: 'Promotional copy and campaigns' },
  { id: 'visuals', name: 'Product visuals', icon: Palette, desc: 'Product imagery concepts' },
  { id: 'video', name: 'Short-form video', icon: Video, desc: 'Concepts and scripts' },
];

export default function ContentTypeSelector({ activeType, onSelect }: { activeType: string, onSelect: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {CONTENT_TYPES.map((type) => {
        const Icon = type.icon;
        const isActive = activeType === type.id;
        return (
          <button
            key={type.id}
            onClick={() => onSelect(type.id)}
            className={`p-4 rounded-xl border flex flex-col items-center text-center transition-all ${
              isActive ? 'border-[#C7A15A] bg-[#C7A15A]/5' : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <Icon className={`size-6 mb-2 ${isActive ? 'text-[#C7A15A]' : 'text-slate-500'}`} />
            <span className="font-semibold text-sm text-slate-900">{type.name}</span>
            <span className="text-xs text-slate-500 mt-1">{type.desc}</span>
          </button>
        );
      })}
    </div>
  );
}
