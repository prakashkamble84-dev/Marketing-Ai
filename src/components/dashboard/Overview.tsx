import {
  Sparkles,
  CalendarDays,
  FileText,
  ArrowRight,
  BarChart3,
  Megaphone,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { listCalendarEvents } from '../../services/calendarEvents';
import { listCampaigns } from '../../services/campaigns';
import {
  fetchWorkspaceContext,
  listContentAssets,
} from '../../services/contentAssets';
import { fetchWorkspaceSettings } from '../../services/teamWorkspace';
import { CalendarEvent } from '../../types/calendarEvent';
import { Campaign } from '../../types/campaign';
import { ContentAsset } from '../../types/contentAsset';
import { resolveModuleDataMode } from '../../utils/appMode';
import PreviewDialog from './PreviewDialog';

const DEMO_TREND_DATA = Array.from({ length: 30 }, (_, i) => ({
  day: i + 1,
  reach: 180 + ((i * 53) % 340) + Math.round(Math.sin(i / 3) * 45),
  engagement: Number((3.2 + ((i * 7) % 19) * 0.1).toFixed(1)),
}));

const DEMO_RECENT_ASSETS = [
  {
    id: 'demo-ov-1',
    title: 'Skincare Summer',
    type: 'Ad Creative',
    status: 'Published',
    bg: 'bg-emerald-50',
  },
  {
    id: 'demo-ov-2',
    title: 'Tech Launch',
    type: 'Banner',
    status: 'Review',
    bg: 'bg-amber-50',
  },
  {
    id: 'demo-ov-3',
    title: 'Coffee Promo',
    type: 'Social Post',
    status: 'Published',
    bg: 'bg-sky-50',
  },
  {
    id: 'demo-ov-4',
    title: 'Spring Fashion',
    type: 'Email',
    status: 'Published',
    bg: 'bg-rose-50',
  },
];

const CARD_BACKGROUNDS = [
  'bg-emerald-50',
  'bg-amber-50',
  'bg-sky-50',
  'bg-rose-50',
];

const StatCard = ({
  title,
  value,
  icon: Icon,
  trend,
}: {
  title: string;
  value: string;
  icon: any;
  trend?: string;
}) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="mb-3 flex items-center gap-3">
      <div className="rounded-lg bg-slate-100 p-2 text-[#C7A15A]">
        <Icon className="size-5" />
      </div>
      <span className="text-sm font-medium text-slate-600">{title}</span>
    </div>
    <div className="flex items-baseline gap-2">
      <span className="text-2xl font-bold text-slate-900">{value}</span>
      {trend && (
        <span className="text-xs font-medium text-emerald-600">{trend}</span>
      )}
    </div>
  </div>
);

const AssetCard = ({
  title,
  type,
  status,
  bg,
  onClick,
}: {
  title: string;
  type: string;
  status: string;
  bg: string;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm transition-shadow hover:shadow-md"
  >
    <div className={`flex h-40 items-center justify-center ${bg}`}>
      <FileText size={40} className="text-slate-400" />
    </div>
    <div className="p-4">
      <h4 className="mb-1 truncate font-semibold text-slate-900">{title}</h4>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{type}</span>
        <span className="font-medium text-emerald-700">{status}</span>
      </div>
    </div>
  </button>
);

export default function Overview() {
  const navigate = useNavigate();
  const { user, appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';

  const [selectedAsset, setSelectedAsset] = useState<{
    title: string;
    type: string;
    status: string;
  } | null>(null);

  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState<string>(
    isDemoMode ? 'Acme Studio' : ''
  );
  const [assets, setAssets] = useState<ContentAsset[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(
    dataMode === 'loading' || dataMode === 'live'
  );
  const [error, setError] = useState<string>('');

  const loadLiveOverview = useCallback(async () => {
    if (dataMode === 'demo') {
      setWorkspaceId(null);
      setWorkspaceName('Acme Studio');
      setAssets([]);
      setCampaigns([]);
      setEvents([]);
      setError('');
      setLoading(false);
      return;
    }

    if (dataMode === 'loading') {
      setWorkspaceId(null);
      setWorkspaceName('');
      setAssets([]);
      setCampaigns([]);
      setEvents([]);
      setError('');
      setLoading(true);
      return;
    }

    if (dataMode === 'unauthenticated' || !user) {
      setWorkspaceId(null);
      setWorkspaceName('');
      setAssets([]);
      setCampaigns([]);
      setEvents([]);
      setError(authError || 'Please sign in to access your workspace overview.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const ctx = await fetchWorkspaceContext(user.id);
      setWorkspaceId(ctx.workspaceId);

      if (!ctx.workspaceId) {
        setWorkspaceName('');
        setAssets([]);
        setCampaigns([]);
        setEvents([]);
        setLoading(false);
        return;
      }

      const [ws, assetRows, campaignRows, eventRows] = await Promise.all([
        fetchWorkspaceSettings(ctx.workspaceId),
        listContentAssets(ctx.workspaceId),
        listCampaigns(ctx.workspaceId),
        listCalendarEvents(ctx.workspaceId),
      ]);

      setWorkspaceName(ws.name);
      setAssets(assetRows);
      setCampaigns(campaignRows);
      setEvents(eventRows);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load workspace overview data.'
      );
      setAssets([]);
      setCampaigns([]);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [authError, dataMode, user]);

  useEffect(() => {
    loadLiveOverview();
  }, [loadLiveOverview]);

  const draftCount = assets.filter((a) => a.status === 'Draft').length;
  const reviewCount = assets.filter((a) => a.status === 'Review').length;
  const publishedCount = assets.filter((a) => a.status === 'Published').length;
  const activeCampaignCount = campaigns.filter((c) => c.status === 'Active').length;
  const scheduledEventCount = events.filter((e) => e.status === 'Scheduled').length;
  const recentLiveAssets = assets.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* A. Welcome Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              {isDemoMode
                ? 'Good morning, Acme Studio!'
                : loading
                ? 'Loading workspace...'
                : workspaceName
                ? `Good morning, ${workspaceName}!`
                : 'Workspace Overview'}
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
            Your marketing workspace, ready for the next big idea.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate('/studio')}
            className="rounded-lg bg-[#171717] px-5 py-2.5 font-medium text-white hover:bg-slate-800"
          >
            Create content
          </button>
          <button
            type="button"
            onClick={() => navigate('/calendar')}
            className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-white"
          >
            View calendar
          </button>
        </div>
      </div>

      {isDemoMode && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          Demo mode active: displaying sample overview metrics and performance charts because Supabase is not configured in this environment.
        </div>
      )}

      {!isDemoMode && error && (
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
              onClick={loadLiveOverview}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
            >
              <RefreshCw size={14} />
              Retry
            </button>
          )}
        </div>
      )}

      {!isDemoMode && !loading && !error && !workspaceId && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">No workspace linked to your profile yet</p>
            <p className="text-xs text-amber-800">
              Complete workspace onboarding or accept a team invitation to view your live workspace overview.
            </p>
          </div>
          <Link
            to="/onboarding"
            className="inline-flex items-center justify-center rounded-lg bg-[#171717] px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            Complete onboarding
          </Link>
        </div>
      )}

      {/* B. Health Overview */}
      <div className="space-y-4">
        {isDemoMode ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <StatCard title="Content published" value="24" icon={FileText} trend="+12%" />
              <StatCard title="Audience reach" value="12.8K" icon={BarChart3} trend="+5%" />
              <StatCard title="Engagement" value="4.8%" icon={Sparkles} trend="+1.2%" />
              <StatCard title="Scheduled" value="8" icon={CalendarDays} />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-6 text-lg font-semibold text-slate-900">
                Performance Trends (Demo 30 Days)
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={DEMO_TREND_DATA}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="day" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: 'none',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="reach"
                    name="Reach"
                    stroke="#C7A15A"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="engagement"
                    name="Engagement"
                    stroke="#059669"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <StatCard
              title="Content published"
              value={loading ? '—' : String(publishedCount)}
              icon={FileText}
            />
            <StatCard
              title="Total content assets"
              value={loading ? '—' : String(assets.length)}
              icon={BarChart3}
            />
            <StatCard
              title="Active campaigns"
              value={loading ? '—' : String(activeCampaignCount)}
              icon={Megaphone}
            />
            <StatCard
              title="Scheduled events"
              value={loading ? '—' : String(scheduledEventCount)}
              icon={CalendarDays}
            />
          </div>
        )}
      </div>

      {/* C. My Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="size-2 rounded-full bg-emerald-500" />
            <span className="font-semibold text-slate-900">Drafts</span>
          </div>
          <span className="text-2xl font-bold text-slate-900">
            {isDemoMode ? '12' : loading ? '—' : String(draftCount)}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="size-2 rounded-full bg-amber-500" />
            <span className="font-semibold text-slate-900">Awaiting Approval</span>
          </div>
          <span className="text-2xl font-bold text-slate-900">
            {isDemoMode ? '5' : loading ? '—' : String(reviewCount)}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="size-2 rounded-full bg-sky-500" />
            <span className="font-semibold text-slate-900">Published</span>
          </div>
          <span className="text-2xl font-bold text-slate-900">
            {isDemoMode ? '89' : loading ? '—' : String(publishedCount)}
          </span>
        </div>
      </div>

      {/* D. Creative Studio */}
      <div>
        <h3 className="mb-1 text-lg font-semibold text-slate-900">Creative studio</h3>
        <p className="mb-4 text-sm text-slate-600">
          Turn an idea into marketing content.
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {['Social post', 'AI video', 'Product visuals'].map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => navigate('/studio')}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-6 text-left text-slate-900 hover:border-slate-300"
            >
              <span>{label}</span>
              <ArrowRight size={16} />
            </button>
          ))}
        </div>
      </div>

      {/* E. Recent Assets */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Recent creations</h3>
          <Link
            to="/assets"
            className="text-xs font-medium text-[#9A7B3E] hover:underline"
          >
            View all assets
          </Link>
        </div>

        {isDemoMode ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {DEMO_RECENT_ASSETS.map((asset) => (
              <AssetCard
                key={asset.id}
                {...asset}
                onClick={() => setSelectedAsset(asset)}
              />
            ))}
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : recentLiveAssets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-800">
              No content assets created in this workspace yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Create your first asset in the Content Library to see recent creations here.
            </p>
            <Link
              to="/assets"
              className="mt-4 inline-flex items-center rounded-lg bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Open Content Library
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {recentLiveAssets.map((asset, idx) => (
              <AssetCard
                key={asset.id}
                title={asset.title}
                type={asset.type}
                status={asset.status}
                bg={CARD_BACKGROUNDS[idx % CARD_BACKGROUNDS.length]}
                onClick={() =>
                  setSelectedAsset({
                    title: asset.title,
                    type: asset.type,
                    status: asset.status,
                  })
                }
              />
            ))}
          </div>
        )}
      </div>

      {selectedAsset && (
        <PreviewDialog
          {...selectedAsset}
          onClose={() => setSelectedAsset(null)}
        />
      )}
    </div>
  );
}
