import { useState } from 'react';
import { CheckCircle2, AlertCircle, PlayCircle } from 'lucide-react';

export default function IntegrationCard({ integration, onManage }: { integration: any, onManage: (i: any) => void }) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Connected': return <CheckCircle2 className="size-4 text-emerald-600" />;
      case 'Demo': return <PlayCircle className="size-4 text-[#C7A15A]" />;
      default: return <AlertCircle className="size-4 text-slate-400" />;
    }
  };

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-start mb-2">
          <div className="size-10 bg-slate-100 rounded-lg flex items-center justify-center font-bold text-slate-700">
            {integration.name[0]}
          </div>
          <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
            {getStatusIcon(integration.status)}
            {integration.status}
          </div>
        </div>
        <h4 className="font-semibold text-slate-900">{integration.name}</h4>
        <p className="text-sm text-slate-500 mt-1">{integration.description}</p>
      </div>
      <button 
        onClick={() => onManage(integration)}
        className="mt-4 w-full border border-slate-200 py-2 rounded-lg font-medium hover:bg-slate-50 text-sm"
      >
        Manage
      </button>
    </div>
  );
}
