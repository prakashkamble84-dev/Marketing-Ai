import {
  Sparkles,
  CalendarDays,
  FileText,
  ArrowRight,
  BarChart3,
  Megaphone,
  RefreshCw,
  Palette,
  Video,
  Plus,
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
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorBanner,
  StatusIndicator,
  WorkspacePageHeader,
} from '../ui';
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
  },
  {
    id: 'demo-ov-2',
    title: 'Tech Launch',
    type: 'Banner',
    status: 'Review',
  },
  {
    id: 'demo-ov-3',
    title: 'Coffee Promo',
    type: 'Social Post',
    status: 'Published',
  },
  {
    id: 'demo-ov-4',
    title: 'Spring Fashion',
    type: 'Email',
    status: 'Published',
  },
];

const QUICK_CREATE_OPTIONS = [
  {
    label: 'Social post',
    description: 'Draft captions and campaign hooks tailored to your voice.',
    icon: FileText,
  },
  {
    label: 'AI video',
    description: 'Outline short-form scripts, scenes, and talking points.',
    icon: Video,
  },
  {
    label: 'Product visuals',
    description: 'Generate creative concepts for product launches.',
    icon: Palette,
  },
];

function StatCard({
  title,
  value,
  icon: Icon,
  trend,
}: {
  title: string;
  value: string;
  icon: typeof FileText;
  trend?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-[var(--ms-text-muted)]">
          {title}
        </span>
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ms-border)] bg-[var(--ms-surface-subtle)] text-[var(--ms-gold-text)]">
          <Icon className="size-4" aria-hidden="true" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-2.5">
        <span className="ms-tabular font-display text-2xl font-bold tracking-tight text-[var(--ms-text)]">
          {value}
        </span>
        {trend && (
          <span className="ms-tabular text-xs font-semibold text-[var(--ms-success-text)]">
            {trend}
          </span>
        )}
      </div>
    </Card>
  );
}

function AssetCard({
  title,
  type,
  status,
  onClick,
}: {
  title: string;
  type: string;
  status: string;
  onClick: () => void;
}) {
  const statusVariant =
    status === 'Published' ? 'success' : status === 'Review' ? 'warning' : 'neutral';

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full overflow-hidden rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] text-left shadow-[var(--ms-shadow-subtle)] transition-colors hover:border-[var(--ms-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
    >
      <div className="flex h-36 flex-col items-center justify-center border-b border-[var(--ms-border)] bg-[var(--ms-canvas)] p-4">
        <div className="flex size-10 items-center justify-center rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] text-[var(--ms-gold-text)] shadow-[var(--ms-shadow-subtle)] transition-transform group-hover:-translate-y-0.5">
          <FileText size={20} aria-hidden="true" />
        </div>
        <span className="mt-2 text-xs font-medium text-[var(--ms-text-secondary)]">
          {type}
        </span>
      </div>
      <div className="p-4">
        <h4 className="truncate font-display text-sm font-semibold text-[var(--ms-text)]">
          {title}
        </h4>
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="truncate text-[var(--ms-text-muted)]">Preview brief</span>
          <Badge variant={statusVariant}>{status}</Badge>
        </div>
      </div>
    </button>
  );
}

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

  const pageTitle = isDemoMode
    ? 'Good morning, Acme Studio!'
    : loading
    ? 'Loading workspace...'
    : workspaceName
    ? `Good morning, ${workspaceName}!`
    : 'Workspace Overview';

  return (
    <div className="space-y-8">
      <WorkspacePageHeader
        title={pageTitle}
        description="Your marketing workspace, ready for the next big idea."
        isDemoMode={isDemoMode}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/calendar')}>
              <CalendarDays size={16} aria-hidden="true" />
              View calendar
            </Button>
            <Button variant="primary" onClick={() => navigate('/studio')}>
              <Sparkles size={16} aria-hidden="true" />
              Create content
            </Button>
          </>
        }
      />

      {isDemoMode && (
        <div className="rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] px-4 py-3 text-xs leading-relaxed text-[var(--ms-warning-text)]">
          Demo mode active: displaying sample overview metrics and performance charts because Supabase is not configured in this environment.
        </div>
      )}

      {!isDemoMode && error && (
        <ErrorBanner
          message={error}
          onRetry={dataMode === 'unauthenticated' ? undefined : loadLiveOverview}
          action={
            dataMode === 'unauthenticated' ? (
              <Link
                to="/signin"
                className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[#171717] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2A2A2A] dark:bg-[#F8F7F4] dark:text-[#171717]"
              >
                Sign in
              </Link>
            ) : (
              <Button variant="secondary" size="sm" onClick={loadLiveOverview}>
                <RefreshCw size={14} aria-hidden="true" />
                Retry
              </Button>
            )
          }
        />
      )}

      {!isDemoMode && !loading && !error && !workspaceId && (
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] p-4 text-sm text-[var(--ms-warning-text)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">No workspace linked to your profile yet</p>
            <p className="mt-0.5 text-xs opacity-90">
              Complete workspace onboarding or accept a team invitation to view your live workspace overview.
            </p>
          </div>
          <Link
            to="/onboarding"
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-[#2A2A2A]"
          >
            Complete onboarding
          </Link>
        </div>
      )}

      {/* Health Overview KPI Grid */}
      <section aria-label="Workspace metrics" className="space-y-4">
        {isDemoMode ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard title="Content published" value="24" icon={FileText} trend="+12%" />
              <StatCard title="Audience reach" value="12.8K" icon={BarChart3} trend="+5%" />
              <StatCard title="Engagement" value="4.8%" icon={Sparkles} trend="+1.2%" />
              <StatCard title="Scheduled" value="8" icon={CalendarDays} />
            </div>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Performance Trends</CardTitle>
                  <CardDescription>
                    30-day sample reach and engagement trajectory (Demo data)
                  </CardDescription>
                </div>
                <Badge variant="gold">30 Days</Badge>
              </CardHeader>
              <CardContent>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={DEMO_TREND_DATA}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="var(--ms-border)"
                      />
                      <XAxis
                        dataKey="day"
                        stroke="var(--ms-text-muted)"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="var(--ms-text-muted)"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid var(--ms-border)',
                          backgroundColor: 'var(--ms-surface)',
                          color: 'var(--ms-text)',
                          boxShadow: 'var(--ms-shadow-popover)',
                          fontSize: '12px',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="reach"
                        name="Reach"
                        stroke="#7655C9"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="engagement"
                        name="Engagement"
                        stroke="#10B981"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
      </section>

      {/* Workflow Status Summary */}
      <section aria-label="Content pipeline summary" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="flex items-center justify-between p-5">
          <StatusIndicator
            status="info"
            label={<span className="text-sm font-semibold text-[var(--ms-text)]">Drafts</span>}
          />
          <span className="ms-tabular font-display text-2xl font-bold text-[var(--ms-text)]">
            {isDemoMode ? '12' : loading ? '—' : String(draftCount)}
          </span>
        </Card>
        <Card className="flex items-center justify-between p-5">
          <StatusIndicator
            status="warning"
            label={
              <span className="text-sm font-semibold text-[var(--ms-text)]">
                Awaiting approval
              </span>
            }
          />
          <span className="ms-tabular font-display text-2xl font-bold text-[var(--ms-text)]">
            {isDemoMode ? '5' : loading ? '—' : String(reviewCount)}
          </span>
        </Card>
        <Card className="flex items-center justify-between p-5">
          <StatusIndicator
            status="success"
            label={<span className="text-sm font-semibold text-[var(--ms-text)]">Published</span>}
          />
          <span className="ms-tabular font-display text-2xl font-bold text-[var(--ms-text)]">
            {isDemoMode ? '89' : loading ? '—' : String(publishedCount)}
          </span>
        </Card>
      </section>

      {/* Creative Studio Launchpad */}
      <section aria-label="Creative studio launchpad" className="space-y-4">
        <div>
          <h2 className="ms-heading-section">Creative studio</h2>
          <p className="mt-1 text-sm text-[var(--ms-text-secondary)]">
            Turn an idea into on-brand marketing content.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {QUICK_CREATE_OPTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate('/studio')}
                className="group flex items-start justify-between gap-4 rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] p-5 text-left shadow-[var(--ms-shadow-subtle)] transition-colors hover:border-[#7655C9]/50 hover:bg-[var(--ms-lavender-soft)]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Icon
                      size={16}
                      className="shrink-0 text-[var(--ms-purple-text)]"
                      aria-hidden="true"
                    />
                    <span className="font-display text-sm font-semibold text-[var(--ms-text)]">
                      {item.label}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ms-text-secondary)]">
                    {item.description}
                  </p>
                </div>
                <ArrowRight
                  size={16}
                  className="mt-0.5 shrink-0 text-[var(--ms-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--ms-purple-text)]"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Creations */}
      <section aria-label="Recent creations" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="ms-heading-section">Recent creations</h2>
          <Link
            to="/assets"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ms-purple-text)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
          >
            View all assets
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {isDemoMode ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_RECENT_ASSETS.map((asset) => (
              <AssetCard
                key={asset.id}
                title={asset.title}
                type={asset.type}
                status={asset.status}
                onClick={() => setSelectedAsset(asset)}
              />
            ))}
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)]"
              />
            ))}
          </div>
        ) : recentLiveAssets.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No content assets created in this workspace yet"
            description="Create your first asset in the Content Library to see recent creations here."
            action={
              <Link
                to="/assets"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-[#2A2A2A] dark:bg-[#F8F7F4] dark:text-[#171717]"
              >
                <Plus size={14} aria-hidden="true" />
                Open Content Library
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentLiveAssets.map((asset) => (
              <AssetCard
                key={asset.id}
                title={asset.title}
                type={asset.type}
                status={asset.status}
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
      </section>

      {selectedAsset && (
        <PreviewDialog
          {...selectedAsset}
          onClose={() => setSelectedAsset(null)}
        />
      )}
    </div>
  );
}
