import { useState } from 'react';
import { CreditCard, Download, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BILLING_DATA } from '../../data/billing';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorBanner,
  IconButton,
  LoadingState,
  Panel,
  StatusIndicator,
  TabList,
  TabTrigger,
  WorkspacePageHeader,
} from '../ui';

export default function Billing() {
  const { appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';
  const [billingCycle, setBillingCycle] = useState<'Monthly' | 'Yearly'>('Monthly');
  const [demoNotice, setDemoNotice] = useState('');

  const plans = [
    {
      name: 'Starter',
      audience: 'For solo founders and early marketing launches',
      price: billingCycle === 'Monthly' ? '$19' : '$190',
      summary: 'Up to 100 generations/mo · 25 GB storage · 2 members',
    },
    {
      name: 'Professional',
      audience: 'For growing teams managing multi-channel campaigns',
      price: billingCycle === 'Monthly' ? '$49' : '$490',
      summary: 'Up to 500 generations/mo · 100 GB storage · 5 members',
    },
    {
      name: 'Business',
      audience: 'For larger marketing teams with shared governance',
      price: billingCycle === 'Monthly' ? '$99' : '$990',
      summary: 'Up to 2,000 generations/mo · 500 GB storage · 15 members',
    },
  ];

  const usageMeters = [
    {
      label: 'AI Generations',
      used: BILLING_DATA.limits.generations.used,
      total: BILLING_DATA.limits.generations.total,
      unit: '',
    },
    {
      label: 'Asset Storage',
      used: BILLING_DATA.limits.storage.used,
      total: BILLING_DATA.limits.storage.total,
      unit: ' GB',
    },
    {
      label: 'Workspace Seats',
      used: BILLING_DATA.limits.members.used,
      total: BILLING_DATA.limits.members.total,
      unit: '',
    },
  ];

  const handleDownloadDemoReceipt = (invoice: (typeof BILLING_DATA.invoices)[number]) => {
    const csv = `Invoice,Date,Plan,Amount,Status\n${invoice.id},${invoice.date},${invoice.plan},${invoice.amount},${invoice.status}\n`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${invoice.id}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setDemoNotice(`Downloaded sample invoice summary for ${invoice.id}.`);
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <WorkspacePageHeader
        eyebrow="Subscription & Usage"
        title="Plan & Billing"
        description="Manage your subscription plan, usage limits, and billing history."
        isDemoMode={isDemoMode}
      />

      {isDemoMode ? (
        <>
          <Panel className="flex flex-wrap items-center gap-2.5 px-4 py-3 text-xs text-[var(--ms-text-secondary)]">
            <Badge variant="warning">Demo Session</Badge>
            <span>
              Displaying sample subscription plan, usage meters, and invoice history. No live payment provider is charged.
            </span>
          </Panel>

          {demoNotice && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-[#7655C9]/25 bg-[var(--ms-lavender-soft)] px-4 py-3 text-sm text-[var(--ms-purple-text)]"
            >
              <Info size={16} className="shrink-0" aria-hidden="true" />
              <span>{demoNotice}</span>
            </div>
          )}

          {/* Current Plan & Usage */}
          <Card>
            <CardHeader className="flex-col sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <CardTitle>Current Plan: {BILLING_DATA.plan}</CardTitle>
                  <StatusIndicator status="success" label={BILLING_DATA.status} />
                </div>
                <CardDescription className="ms-tabular text-xs">
                  Billing cycle: {BILLING_DATA.cycle}{' '}
                  <span aria-hidden="true">·</span> Next renewal:{' '}
                  {BILLING_DATA.nextRenewal}
                </CardDescription>
              </div>
              <Button
                variant="primary"
                size="md"
                onClick={() =>
                  setDemoNotice(
                    'Demo mode preview: connect a live billing provider to process plan upgrades or payment method updates.'
                  )
                }
              >
                Upgrade Plan
              </Button>
            </CardHeader>

            <CardContent>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {usageMeters.map((meter) => {
                  const pct = Math.min(
                    100,
                    Math.round((meter.used / meter.total) * 100)
                  );
                  return (
                    <div key={meter.label} className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-[var(--ms-text)]">
                          {meter.label}
                        </span>
                        <span className="ms-tabular text-[var(--ms-text-muted)]">
                          {meter.used}
                          {meter.unit} / {meter.total}
                          {meter.unit} ({pct}%)
                        </span>
                      </div>
                      <div
                        className="h-2 w-full overflow-hidden rounded-full bg-[var(--ms-surface-subtle)]"
                        role="progressbar"
                        aria-label={meter.label}
                        aria-valuenow={meter.used}
                        aria-valuemin={0}
                        aria-valuemax={meter.total}
                      >
                        <div
                          className="h-full rounded-full bg-[#7655C9] transition-[width]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Plan Tiers */}
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="ms-heading-section">Available Plans</h2>
                <p className="ms-meta mt-0.5">
                  Compare workspace plan quotas across monthly and annual billing cadences.
                </p>
              </div>
              <TabList label="Billing cadence">
                <TabTrigger
                  selected={billingCycle === 'Monthly'}
                  onClick={() => setBillingCycle('Monthly')}
                >
                  Monthly
                </TabTrigger>
                <TabTrigger
                  selected={billingCycle === 'Yearly'}
                  onClick={() => setBillingCycle('Yearly')}
                >
                  Yearly
                </TabTrigger>
              </TabList>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {plans.map((p) => {
                const isCurrent = p.name === BILLING_DATA.plan;
                return (
                  <Card
                    key={p.name}
                    className={`flex flex-col justify-between ${
                      isCurrent ? 'border-[#7655C9]/45' : ''
                    }`}
                  >
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-[var(--ms-text)]">
                          {p.name}
                        </h3>
                        {isCurrent && <Badge variant="purple">Current Plan</Badge>}
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--ms-text-secondary)]">
                        {p.audience}
                      </p>
                      <p className="ms-tabular pt-1 font-display text-3xl font-bold text-[var(--ms-text)]">
                        {p.price}
                        <span className="ml-1 text-sm font-normal text-[var(--ms-text-muted)]">
                          /{billingCycle === 'Monthly' ? 'mo' : 'yr'}
                        </span>
                      </p>
                      <p className="ms-tabular border-t border-[var(--ms-border)] pt-3 text-xs text-[var(--ms-text-muted)]">
                        {p.summary}
                      </p>
                    </CardContent>
                    <CardFooter className="justify-stretch border-t-0 pt-0">
                      <Button
                        variant={isCurrent ? 'secondary' : 'primary'}
                        size="md"
                        fullWidth
                        onClick={() =>
                          setDemoNotice(
                            isCurrent
                              ? `${p.name} is already the active sample plan in demo mode.`
                              : `Demo mode preview: selecting ${p.name} (${billingCycle}) requires a connected payment provider in live mode.`
                          )
                        }
                      >
                        {isCurrent ? 'Current Plan' : `Select ${p.name}`}
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Billing History */}
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Billing History</CardTitle>
                <CardDescription className="text-xs">
                  Sample invoices generated for your demo workspace
                </CardDescription>
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-[var(--ms-text-secondary)]">
                <thead className="border-b border-[var(--ms-border)] bg-[var(--ms-canvas)] text-xs font-semibold text-[var(--ms-text-muted)]">
                  <tr>
                    <th className="px-5 py-3">Invoice</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Plan</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ms-border)]">
                  {BILLING_DATA.invoices.map((i) => (
                    <tr
                      key={i.id}
                      className="transition-colors hover:bg-[var(--ms-canvas)]/70"
                    >
                      <td className="ms-tabular px-5 py-3.5 font-medium text-[var(--ms-text)]">
                        {i.id}
                      </td>
                      <td className="ms-tabular px-5 py-3.5 text-xs">
                        {i.date}
                      </td>
                      <td className="px-5 py-3.5">{i.plan}</td>
                      <td className="ms-tabular px-5 py-3.5 text-right font-medium text-[var(--ms-text)]">
                        {i.amount}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusIndicator status="success" label={i.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <IconButton
                          variant="secondary"
                          size="sm"
                          aria-label={`Download receipt for ${i.id}`}
                          onClick={() => handleDownloadDemoReceipt(i)}
                        >
                          <Download size={14} aria-hidden="true" />
                        </IconButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : dataMode === 'loading' ? (
        <LoadingState rows={4} label="Loading billing information..." />
      ) : dataMode === 'unauthenticated' ? (
        <ErrorBanner
          message={
            authError ||
            'Authentication required. Please sign in to inspect billing status for your workspace.'
          }
          action={
            <Link
              to="/signin"
              className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[#171717] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2A2A2A] dark:bg-[#F8F7F4] dark:text-[#171717] dark:hover:bg-[#E7E5E4]"
            >
              Sign in
            </Link>
          }
        />
      ) : (
        <EmptyState
          icon={CreditCard}
          title="Live billing provider is not connected yet"
          description="No active subscription or invoice records are synced for this workspace in Live Mode. Connect a billing provider to manage subscriptions and invoices."
        />
      )}
    </div>
  );
}
