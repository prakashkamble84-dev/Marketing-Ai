import { useCallback, useEffect, useState } from 'react';
import { Download, AlertCircle, RefreshCw } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ANALYTICS_DATA } from '../../data/analytics';
import { listCalendarEvents } from '../../services/calendarEvents';
import { listCampaigns } from '../../services/campaigns';
import {
  fetchWorkspaceContext,
  listContentAssets,
} from '../../services/contentAssets';
import { resolveModuleDataMode } from '../../utils/appMode';

const DEMO_SERIES = Array.from({ length: 30 }, (_, i) => ({
  day: i + 1,
  reach: 160 + ((i * 61) % 380),
  impressions: 340 + ((i * 113) % 720),
}));

export default function Analytics() {
  const { user, appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';

  const [, setPlatform] = useState('All');
  const [liveCounts, setLiveCounts] = useState({
    assets: 0,
    publishedAssets: 0,
    campaigns: 0,
    activeCampaigns: 0,
    scheduledEvents: 0,
  });
  const [loading, setLoading] = useState(
    dataMode === 'loading' || dataMode === 'live'
  );
  const [error, setError] = useState('');

  const loadLiveSummary = useCallback(async () => {
    if (dataMode === 'demo') {
      setError('');
      setLoading(false);
      return;
    }
    if (dataMode === 'loading') {
      setError('');
      setLoading(true);
      return;
    }
    if (dataMode === 'unauthenticated' || !user) {
      setError(authError || 'Please sign in to view workspace analytics.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const ctx = await fetchWorkspaceContext(user.id);
      if (!ctx.workspaceId) {
        setLiveCounts({
          assets: 0,
          publishedAssets: 0,
          campaigns: 0,
          activeCampaigns: 0,
          scheduledEvents: 0,
        });
        setLoading(false);
        return;
      }
      const [assets, campaigns, events] = await Promise.all([
        listContentAssets(ctx.workspaceId),
        listCampaigns(ctx.workspaceId),
        listCalendarEvents(ctx.workspaceId),
      ]);
      setLiveCounts({
        assets: assets.length,
        publishedAssets: assets.filter((a) => a.status === 'Published').length,
        campaigns: campaigns.length,
        activeCampaigns: campaigns.filter((c) => c.status === 'Active').length,
        scheduledEvents: events.filter((e) => e.status === 'Scheduled').length,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load workspace metrics.'
      );
    } finally {
      setLoading(false);
    }
  }, [authError, dataMode, user]);

  useEffect(() => {
    loadLiveSummary();
  }, [loadLiveSummary]);

  const exportCSV = () => {
    const rows = isDemoMode
      ? Object.entries(ANALYTICS_DATA.metrics).map(
          ([k, v]) => `${k},${(v as { value: string }).value}`
        )
      : [
          `Total Content Assets,${liveCounts.assets}`,
          `Published Content Assets,${liveCounts.publishedAssets}`,
          `Total Campaigns,${liveCounts.campaigns}`,
          `Active Campaigns,${liveCounts.activeCampaigns}`,
          `Scheduled Calendar Events,${liveCounts.scheduledEvents}`,
        ];
    const csvContent =
      'data:text/csv;charset=utf-8,Metric,Value\n' + rows.join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'analytics_report.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              Analytics & Performance
            </h1>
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
            Understand your marketing performance and growth.
          </p>
        </div>
        <div className="flex gap-3">
          <select
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            onChange={(e) => setPlatform(e.target.value)}
          >
            <option>All Platforms</option>
            <option>Instagram</option>
            <option>Facebook</option>
            <option>LinkedIn</option>
          </select>
          <button
            type="button"
            onClick={exportCSV}
            disabled={!isDemoMode && (loading || Boolean(error))}
            className="flex items-center gap-2 rounded-lg bg-[#171717] px-4 py-2 font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      {isDemoMode ? (
        <>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
            Demo mode active: displaying sample performance analytics because Supabase is not configured.
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
            {Object.entries(ANALYTICS_DATA.metrics).map(([key, m]) => (
              <div
                key={key}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <h3 className="text-xs capitalize text-slate-500">{key}</h3>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {(m as { value: string }).value}
                </p>
                <p className="mt-1 text-xs font-medium text-emerald-600">
                  {(m as { trend: string }).trend}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-semibold text-slate-900">
                Reach & Impressions
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={DEMO_SERIES}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis dataKey="day" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="reach"
                    stroke="#C7A15A"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="impressions"
                    stroke="#059669"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-lg font-semibold text-slate-900">
                Platform Performance
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={ANALYTICS_DATA.platformPerformance}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis dataKey="platform" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="engagement" fill="#C7A15A" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      ) : (
        <>
          {error && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
              {dataMode === 'unauthenticated' ? (
                <Link
                  to="/signin"
                  className="rounded-lg bg-[#171717] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Sign in
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={loadLiveSummary}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                >
                  <RefreshCw size={14} />
                  Retry
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {[
              { label: 'Total assets', value: liveCounts.assets },
              { label: 'Published assets', value: liveCounts.publishedAssets },
              { label: 'Total campaigns', value: liveCounts.campaigns },
              { label: 'Active campaigns', value: liveCounts.activeCampaigns },
              { label: 'Scheduled events', value: liveCounts.scheduledEvents },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <h3 className="text-xs text-slate-500">{item.label}</h3>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {loading ? '—' : item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">
              External channel telemetry is not connected yet
            </h3>
            <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500">
              Your workspace asset, campaign, and calendar counts above reflect live Supabase records. Connect external social and ad channel providers to track impressions, clicks, and conversions.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
