import { X } from 'lucide-react';

export default function IntegrationDialog({ integration, onClose, onDisconnect }: { integration: any, onClose: () => void, onDisconnect: (id: string) => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-slate-900">Manage {integration.name}</h2>
            <button onClick={onClose} className="p-1 rounded hover:bg-slate-100"><X size={20} /></button>
        </div>
        <div className="space-y-3 text-sm text-slate-600 mb-6">
            <p><strong>Platform:</strong> {integration.name}</p>
            <p><strong>Status:</strong> {integration.status}</p>
            <p><strong>Permissions:</strong> Read and write access to social media channels.</p>
        </div>
        <div className="flex justify-end gap-3">
            <button onClick={onClose} className="px-4 py-2 text-slate-600 hover:text-slate-900">Close</button>
            <button onClick={() => { onDisconnect(integration.id); onClose(); }} className="bg-rose-50 text-rose-600 px-4 py-2 rounded-lg font-medium hover:bg-rose-100">Disconnect</button>
        </div>
      </div>
    </div>
  );
}
