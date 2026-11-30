import { useMemo, useState } from 'react';
import { CheckCircle2, Plug, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { INTEGRATIONS_DATA } from '../../data/integrations';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingState,
  Panel,
  SearchInput,
  Select,
  WorkspacePageHeader,
} from '../ui';
import IntegrationCard from './IntegrationCard';
import IntegrationDialog from './IntegrationDialog';

export default function IntegrationsHub() {
  const { appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';

  const [integrations, setIntegrations] = useState(INTEGRATIONS_DATA);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selected, setSelected] = useState<any | null>(null);
  const [feedback, setFeedback] = useState('');

  const categories = useMemo(
    () => Array.from(new Set(integrations.map((i) => i.category))),
    [integrations]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return integrations.filter((item) => {
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === 'All' || item.status === statusFilter;
      const matchesCategory =
        categoryFilter === 'All' || item.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [categoryFilter, integrations, search, statusFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'All' ||
    categoryFilter !== 'All';

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setCategoryFilter('All');
  };

  const handleDisconnect = (id: string) => {
    const target = integrations.find((i) => i.id === id);
    setIntegrations((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status: 'Not connected' } : i))
    );
    if (target) {
      setFeedback(`Disconnected ${target.name} from the local demo session.`);
    }
  };

  const totalCount = integrations.length;
  const connectedCount = integrations.filter(
    (i) => i.status === 'Connected'
  ).length;
  const availableCount = integrations.filter(
    (i) => i.status === 'Not connected'
  ).length;

  return (
    <div className="space-y-6 sm:space-y-8">
      <WorkspacePageHeader
        eyebrow="Channels & Connections"
        title="Integrations"
        description="Connect your marketing tools and manage your business channels."
        isDemoMode={isDemoMode}
      />

      {isDemoMode ? (
        <>
          <Panel className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-[var(--ms-text-secondary)]">
            <div className="flex items-center gap-2.5">
              <Badge variant="warning">Demo Session</Badge>
              <span>
                Showing sample integration statuses in local browser state.
              </span>
            </div>
          </Panel>

          {feedback && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-[var(--ms-success-border)] bg-[var(--ms-success-surface)] px-4 py-3 text-sm text-[var(--ms-success-text)]"
            >
              <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
              <span>{feedback}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { label: 'Total integrations', value: totalCount },
              { label: 'Connected', value: connectedCount },
              { label: 'Available to connect', value: availableCount },
            ].map((stat) => (
              <Card key={stat.label} className="p-5">
                <p className="text-xs font-medium text-[var(--ms-text-muted)]">
                  {stat.label}
                </p>
                <p className="ms-tabular mt-1.5 font-display text-2xl font-bold text-[var(--ms-text)]">
                  {stat.value}
                </p>
              </Card>
            ))}
          </div>

          <Card className="p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <SearchInput
                aria-label="Search integrations"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search integrations by name or description..."
                containerClassName="w-full lg:max-w-sm"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <Select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-auto min-w-[140px]"
                >
                  <option value="All">All statuses</option>
                  <option value="Connected">Connected</option>
                  <option value="Demo">Demo</option>
                  <option value="Not connected">Not connected</option>
                </Select>

                <Select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-auto min-w-[145px]"
                >
                  <option value="All">All categories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>

                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleResetFilters}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Plug}
              title="No matching integrations"
              description="Try clearing your search term or adjusting the status and category filters."
              action={
                <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                  Reset filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {filtered.map((item) => (
                <IntegrationCard
                  key={item.id}
                  integration={item}
                  onManage={setSelected}
                />
              ))}
            </div>
          )}

          {selected && (
            <IntegrationDialog
              integration={selected}
              onClose={() => setSelected(null)}
              onDisconnect={handleDisconnect}
            />
          )}
        </>
      ) : dataMode === 'loading' ? (
        <LoadingState rows={4} label="Loading workspace integrations..." />
      ) : dataMode === 'unauthenticated' ? (
        <ErrorBanner
          message={
            authError ||
            'Authentication required. Please sign in to inspect workspace channel integrations.'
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
          icon={Plug}
          title="No live channel integrations configured yet"
          description="External social and ad-platform OAuth connections are not yet linked for this workspace."
        />
      )}
    </div>
  );
}
