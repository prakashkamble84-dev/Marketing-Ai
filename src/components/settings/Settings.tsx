import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Lock,
  Palette,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBrand } from '../../context/BrandContext';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import { updateWorkspaceSettings } from '../../services/teamWorkspace';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorBanner,
  FieldHelper,
  FieldLabel,
  Input,
  Panel,
  StatusIndicator,
  Textarea,
  WorkspacePageHeader,
} from '../ui';

type SettingsTabId = 'general' | 'profile' | 'notifications' | 'appearance' | 'security';

export default function Settings() {
  const { user, appMode, authError } = useAuth();
  const { brand, setBrand, brandLoading, brandError } = useBrand();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';

  const [activeTab, setActiveTab] = useState<SettingsTabId>('general');
  const [localBrand, setLocalBrand] = useState(brand);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveFeedback, setSaveFeedback] = useState('');

  useEffect(() => {
    if (!isDirty) {
      setLocalBrand(brand);
    }
  }, [brand, isDirty]);

  const tabs: { id: SettingsTabId; name: string; icon: typeof SettingsIcon }[] = [
    { id: 'general', name: 'General', icon: SettingsIcon },
    { id: 'profile', name: 'Profile', icon: User },
    { id: 'notifications', name: 'Notifications', icon: Bell },
    { id: 'appearance', name: 'Appearance', icon: Palette },
    { id: 'security', name: 'Security', icon: Lock },
  ];

  const handleSave = async () => {
    if (isDemoMode) {
      setBrand(localBrand);
      setIsDirty(false);
      setSaveFeedback('Demo workspace settings updated locally.');
      return;
    }

    if (dataMode !== 'live' || !user) {
      setSaveError(authError || 'Sign in to save workspace settings.');
      return;
    }

    setSaving(true);
    setSaveError('');
    setSaveFeedback('');

    try {
      const ctx = await fetchWorkspaceContext(user.id);
      if (!ctx.workspaceId) {
        throw new Error('No active workspace linked to your account.');
      }
      const updated = await updateWorkspaceSettings(ctx.workspaceId, {
        name: localBrand.name,
        industry: localBrand.industry,
        description: localBrand.description,
      });
      setBrand((prev) => ({
        ...prev,
        name: updated.name,
        industry: updated.industry,
        description: updated.description,
      }));
      setIsDirty(false);
      setSaveFeedback('Workspace settings saved to Supabase.');
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save workspace settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setLocalBrand(brand);
    setIsDirty(false);
    setSaveError('');
  };

  const isEmailVerified = Boolean(user?.email_confirmed_at);

  return (
    <div className="space-y-6 sm:space-y-8">
      <WorkspacePageHeader
        eyebrow="Workspace Preferences"
        title="Settings"
        description="Manage your workspace profile, preferences, and account security details."
        isDemoMode={isDemoMode}
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={handleReset}
              disabled={!isDirty || saving}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Reset
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleSave}
              disabled={!isDirty || saving || (!isDemoMode && brandLoading)}
            >
              <Save size={15} aria-hidden="true" />
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </>
        }
      />

      {!isDemoMode && (brandError || saveError || authError) && (
        <ErrorBanner message={saveError || brandError || authError || ''} />
      )}

      {saveFeedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[var(--ms-success-border)] bg-[var(--ms-success-surface)] px-4 py-3 text-sm text-[var(--ms-success-text)]"
        >
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>{saveFeedback}</span>
        </div>
      )}

      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        <nav
          role="tablist"
          aria-label="Settings sections"
          className="flex gap-1.5 overflow-x-auto pb-1 md:w-60 md:shrink-0 md:flex-col md:overflow-visible md:pb-0"
        >
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`settings-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`settings-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] md:w-full ${
                  isSelected
                    ? 'bg-[#171717] text-white shadow-sm dark:bg-[#F8F7F4] dark:text-[#171717]'
                    : 'text-[var(--ms-text-secondary)] hover:bg-[var(--ms-surface)] hover:text-[var(--ms-text)]'
                }`}
              >
                <tab.icon size={16} aria-hidden="true" />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </nav>

        <Card
          id={`settings-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`settings-tab-${activeTab}`}
          className="min-w-0 flex-1"
        >
          {activeTab === 'general' && (
            <>
              <CardHeader>
                <div>
                  <CardTitle>General Settings</CardTitle>
                  <CardDescription className="text-xs">
                    {isDemoMode
                      ? 'Demo mode: changes update your local browser brand context.'
                      : 'Updates are saved directly to your workspace record in Supabase.'}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="settings-workspace-name">
                      Workspace name
                    </FieldLabel>
                    <Input
                      id="settings-workspace-name"
                      value={localBrand.name}
                      disabled={saving || (!isDemoMode && brandLoading)}
                      onChange={(e) => {
                        setLocalBrand({ ...localBrand, name: e.target.value });
                        setIsDirty(true);
                        setSaveFeedback('');
                      }}
                      placeholder="Workspace Name"
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="settings-workspace-industry">
                      Industry
                    </FieldLabel>
                    <Input
                      id="settings-workspace-industry"
                      value={localBrand.industry}
                      disabled={saving || (!isDemoMode && brandLoading)}
                      onChange={(e) => {
                        setLocalBrand({
                          ...localBrand,
                          industry: e.target.value,
                        });
                        setIsDirty(true);
                        setSaveFeedback('');
                      }}
                      placeholder="Industry"
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="settings-workspace-description">
                    Business description
                  </FieldLabel>
                  <Textarea
                    id="settings-workspace-description"
                    rows={4}
                    value={localBrand.description}
                    disabled={saving || (!isDemoMode && brandLoading)}
                    onChange={(e) => {
                      setLocalBrand({
                        ...localBrand,
                        description: e.target.value,
                      });
                      setIsDirty(true);
                      setSaveFeedback('');
                    }}
                    placeholder="Business Description"
                  />
                  <FieldHelper>
                    Used across workspace previews and Brand Kit context.
                  </FieldHelper>
                </div>
              </CardContent>
            </>
          )}

          {activeTab === 'profile' && (
            <>
              <CardHeader>
                <div>
                  <CardTitle>Account Profile</CardTitle>
                  <CardDescription className="text-xs">
                    Authenticated user identity linked to this session
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Panel className="space-y-3 p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[var(--ms-text-muted)]">Email address</span>
                    <span className="font-medium text-[var(--ms-text)]">
                      {user?.email || (isDemoMode ? 'demo@marketingstudio.local' : 'Not signed in')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ms-border)] pt-3">
                    <span className="text-[var(--ms-text-muted)]">Session mode</span>
                    <Badge variant={isDemoMode ? 'warning' : 'success'}>
                      {isDemoMode ? 'Demo Mode' : 'Supabase Auth'}
                    </Badge>
                  </div>
                  {!isDemoMode && user && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ms-border)] pt-3">
                      <span className="text-[var(--ms-text-muted)]">
                        Email verification
                      </span>
                      <StatusIndicator
                        status={isEmailVerified ? 'success' : 'warning'}
                        label={isEmailVerified ? 'Verified' : 'Pending verification'}
                      />
                    </div>
                  )}
                </Panel>
                <p className="ms-helper">
                  Workspace roles and member invitations are managed from{' '}
                  <Link
                    to="/team"
                    className="font-medium text-[var(--ms-purple-text)] underline underline-offset-2"
                  >
                    Team & Workspace
                  </Link>
                  .
                </p>
              </CardContent>
            </>
          )}

          {activeTab === 'notifications' && (
            <>
              <CardHeader>
                <div>
                  <CardTitle>Notifications</CardTitle>
                  <CardDescription className="text-xs">
                    Workspace alert and invitation delivery status
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Panel className="space-y-2 p-4 text-sm text-[var(--ms-text-secondary)]">
                  <p className="font-medium text-[var(--ms-text)]">
                    In-app status notifications are active
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--ms-text-muted)]">
                    {isDemoMode
                      ? 'Demo mode displays immediate in-app confirmations for workspace updates and sample invitations.'
                      : 'Workspace invitation emails rely on the Supabase send-workspace-invite Edge Function when configured; invitation codes can also be copied directly from Team & Workspace.'}
                  </p>
                </Panel>
              </CardContent>
            </>
          )}

          {activeTab === 'appearance' && (
            <>
              <CardHeader>
                <div>
                  <CardTitle>Appearance & Brand Surface</CardTitle>
                  <CardDescription className="text-xs">
                    Workspace visual tokens and brand identity styling
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Panel className="space-y-3 p-4 text-sm text-[var(--ms-text-secondary)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[var(--ms-text)]">
                      Workspace theme
                    </span>
                    <Badge variant="neutral">Warm Ivory & Charcoal</Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ms-text-muted)]">
                    Customize your brand voice, logo initials, and brand colors in{' '}
                    <Link
                      to="/brand-kit"
                      className="font-medium text-[var(--ms-purple-text)] underline underline-offset-2"
                    >
                      Brand Kit
                    </Link>
                    .
                  </p>
                </Panel>
              </CardContent>
            </>
          )}

          {activeTab === 'security' && (
            <>
              <CardHeader>
                <div>
                  <CardTitle>Security & Access</CardTitle>
                  <CardDescription className="text-xs">
                    Authentication status, password recovery, and role-based access
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Panel className="space-y-3 p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[var(--ms-text-muted)]">
                      Authentication provider
                    </span>
                    <span className="font-medium text-[var(--ms-text)]">
                      {isDemoMode ? 'Local Demo Session' : 'Supabase Auth (JWT + RLS)'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ms-border)] pt-3">
                    <span className="text-[var(--ms-text-muted)]">
                      Password management
                    </span>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-[var(--ms-purple-text)] underline underline-offset-2"
                    >
                      Reset password
                    </Link>
                  </div>
                </Panel>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
