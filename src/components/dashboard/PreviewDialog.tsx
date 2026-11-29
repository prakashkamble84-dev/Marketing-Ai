import { X } from 'lucide-react';

export default function PreviewDialog({ title, type, status, onClose }: { title: string, type: string, status: string, onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            <button onClick={onClose}><X size={20} /></button>
        </div>
        <div className="h-64 bg-slate-100 rounded-lg mb-4 flex items-center justify-center text-slate-400">Preview Image</div>
        <div className="space-y-2 text-sm">
            <p><strong>Type:</strong> {type}</p>
            <p><strong>Status:</strong> {status}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-lg bg-[#171717] py-2 font-medium text-white hover:bg-slate-800"
        >
          Close
        </button>
      </div>
    </div>
  );
}
