import { useState } from 'react';
import { Search, Filter } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { INTEGRATIONS_DATA } from '../../data/integrations';
import { resolveModuleDataMode } from '../../utils/appMode';
import IntegrationCard from './IntegrationCard';
import IntegrationDialog from './IntegrationDialog';

export default function IntegrationsHub() {
  const { appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';

  const [integrations, setIntegrations] = useState(INTEGRATIONS_DATA);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any | null>(null);

  const filtered = integrations.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleDisconnect = (id: string) => {
    setIntegrations(
      integrations.map((i) =>
        i.id === id ? { ...i, status: 'Not connected' } : i
      )
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Integrations</h1>
            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                isDemoMode
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              {isDemoMode ? 'Demo Mode' : 'Supabase Connected'}
            </span>
          </div>
          <p className="mt-1 text-slate-600">
            Connect your marketing tools and manage your business channels.
          </p>
        </div>
      </div>

      {isDemoMode ? (
        <>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
            Demo mode active: showing sample integration statuses in local browser state.
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {['Total', 'Connected', 'Available'].map((label) => (
              <div
                key={label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h3 className="text-sm text-slate-500">{label} integrations</h3>
                <p className="text-2xl font-bold text-slate-900">
                  {label === 'Total'
                    ? integrations.length
                    : label === 'Connected'
                    ? integrations.filter((i) => i.status === 'Connected').length
                    : integrations.filter((i) => i.status === 'Not connected').length}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="relative max-w-sm flex-1">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={16}
              />
              <input
                placeholder="Search integrations..."
                className="w-full rounded-full border py-2 pl-10 pr-4 text-sm"
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
            >
              <Filter size={16} /> Filter
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {filtered.map((i) => (
              <IntegrationCard
                key={i.id}
                integration={i}
                onManage={setSelected}
              />
            ))}
          </div>

          {selected && (
            <IntegrationDialog
              integration={selected}
              onClose={() => setSelected(null)}
              onDisconnect={handleDisconnect}
            />
          )}
        </>
      ) : dataMode === 'loading' ? (
        <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : dataMode === 'unauthenticated' ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800"
        >
          <p className="font-semibold">Authentication required</p>
          <p className="mt-1">
            {authError || 'Please sign in to inspect workspace channel integrations.'}
          </p>
          <Link
            to="/signin"
            className="mt-4 inline-block rounded-lg bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            Sign in
          </Link>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">
            No live channel integrations configured yet
          </h3>
          <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500">
            External social and ad-platform OAuth connections are not yet linked for this workspace.
          </p>
        </div>
      )}
    </div>
  );
}
