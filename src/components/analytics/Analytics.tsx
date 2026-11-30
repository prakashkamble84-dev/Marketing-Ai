import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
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
  LoadingState,
  Panel,
  Select,
  StatusIndicator,
  WorkspacePageHeader,
} from '../ui';

const DEMO_SERIES = Array.from({ length: 30 }, (_, i) => ({
  day: `Day ${i + 1}`,
  reach: 160 + ((i * 61) % 380),
  impressions: 340 + ((i * 113) % 720),
}));

const METRIC_LABELS: Record<string, string> = {
  reach: 'Reach',
  impressions: 'Impressions',
  engagement: 'Engagement Rate',
  clicks: 'Total Clicks',
  conversions: 'Conversions',
  growth: 'Audience Growth',
};

export default function Analytics() {
  const { user, appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';

  const [platform, setPlatform] = useState('All');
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

  const platformRows = useMemo(() => {
    const base = ANALYTICS_DATA.platformPerformance.map((row) => ({
      ...row,
      engagementRate: parseFloat(row.engagement) || 0,
    }));
    if (platform === 'All') return base;
    return base.filter((row) => row.platform === platform);
  }, [platform]);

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
    <div className="space-y-6 sm:space-y-8">
      <WorkspacePageHeader
        eyebrow="Performance & Attribution"
        title="Analytics & Performance"
        description="Understand your marketing reach, campaign engagement, and workspace output."
        isDemoMode={isDemoMode}
        actions={
          <>
            {isDemoMode && (
              <Select
                aria-label="Filter platform breakdown"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-auto min-w-[155px]"
              >
                <option value="All">All Platforms</option>
                {ANALYTICS_DATA.platformPerformance.map((p) => (
                  <option key={p.platform} value={p.platform}>
                    {p.platform}
                  </option>
                ))}
              </Select>
            )}
            <Button
              variant="primary"
              size="md"
              onClick={exportCSV}
              disabled={!isDemoMode && (loading || Boolean(error))}
            >
              <Download size={16} aria-hidden="true" />
              Export CSV
            </Button>
          </>
        }
      />

      {isDemoMode ? (
        <>
          <Panel className="flex flex-wrap items-center gap-2.5 px-4 py-3 text-xs text-[var(--ms-text-secondary)]">
            <Badge variant="warning">Demo Session</Badge>
            <span>
              Displaying sample performance analytics because live channel telemetry is not connected.
            </span>
          </Panel>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            {Object.entries(ANALYTICS_DATA.metrics).map(([key, m]) => {
              const metric = m as { value: string; trend: string };
              const isNegative = metric.trend.startsWith('-');
              return (
                <Card key={key} className="p-4">
                  <p className="text-xs font-medium text-[var(--ms-text-muted)]">
                    {METRIC_LABELS[key] || key}
                  </p>
                  <p className="ms-tabular mt-1.5 font-display text-xl font-bold text-[var(--ms-text)]">
                    {metric.value}
                  </p>
                  <p
                    className={`ms-tabular mt-1 text-xs font-semibold ${
                      isNegative
                        ? 'text-[var(--ms-danger-text)]'
                        : 'text-[var(--ms-success-text)]'
                    }`}
                  >
                    {metric.trend} vs prior period
                  </p>
                </Card>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card className="min-w-0">
              <CardHeader>
                <div>
                  <CardTitle>Reach & Impressions</CardTitle>
                  <CardDescription className="text-xs">
                    30-day sample reach and impression trajectory
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[260px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={DEMO_SERIES}
                      margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#E7E5E4"
                      />
                      <XAxis
                        dataKey="day"
                        stroke="#666666"
                        fontSize={11}
                        tickLine={false}
                        interval={6}
                      />
                      <YAxis
                        stroke="#666666"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--ms-surface)',
                          borderColor: 'var(--ms-border)',
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                          color: 'var(--ms-text)',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line
                        name="Reach"
                        type="monotone"
                        dataKey="reach"
                        stroke="#7655C9"
                        strokeWidth={2.25}
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                      <Line
                        name="Impressions"
                        type="monotone"
                        dataKey="impressions"
                        stroke="#C7A15A"
                        strokeWidth={2.25}
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="min-w-0">
              <CardHeader>
                <div>
                  <CardTitle>Platform Engagement</CardTitle>
                  <CardDescription className="text-xs">
                    {platform === 'All'
                      ? 'Engagement rate (%) across sample channels'
                      : `Filtered to ${platform}`}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[260px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={platformRows}
                      margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#E7E5E4"
                      />
                      <XAxis
                        dataKey="platform"
                        stroke="#666666"
                        fontSize={11}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#666666"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val) => `${val}%`}
                      />
                      <Tooltip
                        formatter={(value) => [`${value ?? 0}%`, 'Engagement']}
                        contentStyle={{
                          backgroundColor: 'var(--ms-surface)',
                          borderColor: 'var(--ms-border)',
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                          color: 'var(--ms-text)',
                        }}
                      />
                      <Bar
                        name="Engagement %"
                        dataKey="engagementRate"
                        fill="#7655C9"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={48}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card className="overflow-hidden">
              <CardHeader>
                <div>
                  <CardTitle>Top Performing Content</CardTitle>
                  <CardDescription className="text-xs">
                    Sample asset reach, engagement, and click counts
                  </CardDescription>
                </div>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-[var(--ms-text-secondary)]">
                  <thead className="border-b border-[var(--ms-border)] bg-[var(--ms-canvas)] text-xs font-semibold text-[var(--ms-text-muted)]">
                    <tr>
                      <th className="px-5 py-3">Asset</th>
                      <th className="px-5 py-3">Channel</th>
                      <th className="px-5 py-3 text-right">Reach</th>
                      <th className="px-5 py-3 text-right">Engagement</th>
                      <th className="px-5 py-3 text-right">Clicks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ms-border)]">
                    {ANALYTICS_DATA.topContent.map((row) => (
                      <tr
                        key={row.title}
                        className="transition-colors hover:bg-[var(--ms-canvas)]/70"
                      >
                        <td className="px-5 py-3.5 font-medium text-[var(--ms-text)]">
                          {row.title}
                        </td>
                        <td className="px-5 py-3.5 text-xs">{row.platform}</td>
                        <td className="ms-tabular px-5 py-3.5 text-right">
                          {row.reach}
                        </td>
                        <td className="ms-tabular px-5 py-3.5 text-right font-medium text-[var(--ms-success-text)]">
                          {row.engagement}
                        </td>
                        <td className="ms-tabular px-5 py-3.5 text-right">
                          {row.clicks}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader>
                <div>
                  <CardTitle>Channel Status Summary</CardTitle>
                  <CardDescription className="text-xs">
                    Demo platform reach and connection readiness
                  </CardDescription>
                </div>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-[var(--ms-text-secondary)]">
                  <thead className="border-b border-[var(--ms-border)] bg-[var(--ms-canvas)] text-xs font-semibold text-[var(--ms-text-muted)]">
                    <tr>
                      <th className="px-5 py-3">Platform</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Reach</th>
                      <th className="px-5 py-3 text-right">Engagement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ms-border)]">
                    {platformRows.map((row) => (
                      <tr
                        key={row.platform}
                        className="transition-colors hover:bg-[var(--ms-canvas)]/70"
                      >
                        <td className="px-5 py-3.5 font-medium text-[var(--ms-text)]">
                          {row.platform}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusIndicator
                            status={
                              row.status === 'Connected' ? 'success' : 'neutral'
                            }
                            label={row.status}
                          />
                        </td>
                        <td className="ms-tabular px-5 py-3.5 text-right">
                          {row.reach}
                        </td>
                        <td className="ms-tabular px-5 py-3.5 text-right">
                          {row.engagement}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </>
      ) : (
        <>
          {error && (
            <ErrorBanner
              message={error}
              onRetry={dataMode === 'unauthenticated' ? undefined : loadLiveSummary}
              action={
                dataMode === 'unauthenticated' ? (
                  <Link
                    to="/signin"
                    className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[#171717] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2A2A2A] dark:bg-[#F8F7F4] dark:text-[#171717] dark:hover:bg-[#E7E5E4]"
                  >
                    Sign in
                  </Link>
                ) : undefined
              }
            />
          )}

          {loading ? (
            <LoadingState rows={3} label="Loading workspace analytics..." />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {[
                  { label: 'Total assets', value: liveCounts.assets },
                  { label: 'Published assets', value: liveCounts.publishedAssets },
                  { label: 'Total campaigns', value: liveCounts.campaigns },
                  { label: 'Active campaigns', value: liveCounts.activeCampaigns },
                  { label: 'Scheduled events', value: liveCounts.scheduledEvents },
                ].map((item) => (
                  <Card key={item.label} className="p-4">
                    <p className="text-xs font-medium text-[var(--ms-text-muted)]">
                      {item.label}
                    </p>
                    <p className="ms-tabular mt-1.5 font-display text-2xl font-bold text-[var(--ms-text)]">
                      {item.value}
                    </p>
                  </Card>
                ))}
              </div>

              <EmptyState
                icon={BarChart3}
                title="External channel telemetry is not connected yet"
                description="Your workspace asset, campaign, and calendar counts above reflect live Supabase records. Connect external social and ad channel providers to track impressions, clicks, and conversions."
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
