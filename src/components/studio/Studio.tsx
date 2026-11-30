import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  FolderOpen,
  Palette,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBrand } from '../../context/BrandContext';
import { supabase } from '../../lib/supabase';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import { WorkspaceRole } from '../../types/contentAsset';
import { resolveModuleDataMode } from '../../utils/appMode';
import { authorizedApiFetch } from '../../utils/apiAuth';
import { mapChatApiError } from '../../utils/chatUtils';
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
  FieldHelper,
  FieldLabel,
  Input,
  LoadingState,
  Panel,
  Select,
  WorkspacePageHeader,
} from '../ui';
import ContentTypeSelector, { CONTENT_TYPES } from './ContentTypeSelector';

export default function Studio() {
  const { session, user, appMode, authError } = useAuth();
  const { brand, brandLoading } = useBrand();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';

  const [activeType, setActiveType] = useState('social');
  const [form, setForm] = useState({
    product: '',
    audience: '',
    goal: 'Awareness',
    voice: brand.voice,
  });
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [copied, setCopied] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<WorkspaceRole>(
    isDemoMode ? 'Owner' : 'Viewer'
  );
  const [contextLoading, setContextLoading] = useState<boolean>(
    dataMode === 'loading' || dataMode === 'live'
  );

  useEffect(() => {
    setForm((prev) => ({ ...prev, voice: brand.voice }));
  }, [brand.voice]);

  useEffect(() => {
    if (isDemoMode) {
      setWorkspaceId(null);
      setUserRole('Owner');
      setContextLoading(false);
      return;
    }

    if (dataMode === 'loading') {
      setContextLoading(true);
      return;
    }

    if (dataMode === 'unauthenticated' || !user) {
      setWorkspaceId(null);
      setUserRole('Viewer');
      setContextLoading(false);
      return;
    }

    let cancelled = false;
    setContextLoading(true);

    fetchWorkspaceContext(user.id)
      .then((ctx) => {
        if (cancelled) return;
        setWorkspaceId(ctx.workspaceId);
        setUserRole(ctx.role);
      })
      .catch(() => {
        if (cancelled) return;
        setWorkspaceId(null);
        setUserRole('Viewer');
      })
      .finally(() => {
        if (!cancelled) {
          setContextLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dataMode, isDemoMode, user]);

  const canGenerateContent = isDemoMode
    ? true
    : Boolean(
        dataMode === 'live' &&
          !contextLoading &&
          workspaceId &&
          ['Owner', 'Admin', 'Editor'].includes(userRole)
      );

  const selectedContentType =
    CONTENT_TYPES.find((item) => item.id === activeType) ?? CONTENT_TYPES[0];

  const handleGenerate = async () => {
    setError('');
    setNeedsSignIn(false);
    setNeedsEmailVerification(false);
    setCopied(false);

    if (isDemoMode) {
      setLoading(true);
      setTimeout(() => {
        setResult(
          `Generated ${activeType} content for ${form.product || 'your product'} using the ${form.voice} voice of ${brand.name}: "Exciting news for ${form.audience || 'your audience'}! Check out our new ${form.product || 'launch'}..."`
        );
        setLoading(false);
      }, 400);
      return;
    }

    if (dataMode === 'loading' || contextLoading) {
      setError('Verifying your workspace session. Please wait.');
      return;
    }

    if (dataMode === 'unauthenticated' || !supabase) {
      setNeedsSignIn(true);
      setError(authError || mapChatApiError(401));
      return;
    }

    if (!workspaceId) {
      setError('Complete workspace setup before generating marketing content.');
      return;
    }

    if (!['Owner', 'Admin', 'Editor'].includes(userRole)) {
      setError(
        'Viewers have read-only workspace access and cannot generate AI content.'
      );
      return;
    }

    if (!form.product.trim()) {
      setError('Please describe what you are promoting.');
      return;
    }

    setLoading(true);
    try {
      const prompt = [
        `Create a concise ${activeType} marketing draft for ${brand.name || 'our brand'}.`,
        `Promoting: ${form.product.trim()}.`,
        form.audience.trim() ? `Target audience: ${form.audience.trim()}.` : '',
        `Goal: ${form.goal}.`,
        `Brand voice: ${form.voice}.`,
      ]
        .filter(Boolean)
        .join(' ');

      const apiResult = await authorizedApiFetch<{ response?: string }>({
        url: '/api/chat',
        method: 'POST',
        body: {
          message: prompt,
          history: [],
          workspaceId,
        },
        isLiveMode: true,
        authProvider: supabase.auth,
        fallbackSession: session,
      });

      const payload = apiResult.data;

      if (!apiResult.ok || typeof payload?.response !== 'string') {
        if (apiResult.needsSignIn) {
          setNeedsSignIn(true);
        }
        if (apiResult.errorCode === 'EMAIL_NOT_VERIFIED') {
          setNeedsEmailVerification(true);
        }
        setError(
          mapChatApiError(apiResult.status, apiResult.error, apiResult.errorCode)
        );
        return;
      }

      setResult(payload.response);
    } catch {
      setError('Unable to connect to the content generation service.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyResult = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-8">
      <WorkspacePageHeader
        title="AI Studio"
        description={
          brandLoading
            ? 'Loading workspace brand context...'
            : `Create on-brand marketing content for ${brand.name || 'your workspace'}.`
        }
        isDemoMode={isDemoMode}
        actions={
          <>
            <Link
              to="/brand-kit"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--ms-border-strong)] bg-[var(--ms-surface)] px-4 py-2 text-sm font-medium text-[var(--ms-text)] transition-colors hover:bg-[var(--ms-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              <Palette size={16} className="text-[var(--ms-gold-text)]" aria-hidden="true" />
              Brand Kit
            </Link>
            <Link
              to="/assets"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--ms-border-strong)] bg-[var(--ms-surface)] px-4 py-2 text-sm font-medium text-[var(--ms-text)] transition-colors hover:bg-[var(--ms-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              <FolderOpen size={16} aria-hidden="true" />
              Content Library
            </Link>
          </>
        }
      />

      {isDemoMode && (
        <div className="rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] px-4 py-3 text-xs leading-relaxed text-[var(--ms-warning-text)]">
          Demo mode active: content generation returns local preview copy because Supabase is not configured in this environment.
        </div>
      )}

      {!isDemoMode && dataMode === 'live' && !contextLoading && !workspaceId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] px-4 py-3 text-sm text-[var(--ms-warning-text)]">
          <span>
            You do not have an active workspace yet. Finish onboarding to unlock AI content generation.
          </span>
          <Link
            to="/onboarding"
            className="inline-flex min-h-[36px] items-center rounded-lg bg-[#171717] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2A2A2A]"
          >
            Complete Workspace Setup
          </Link>
        </div>
      )}

      {!isDemoMode &&
        dataMode === 'live' &&
        !contextLoading &&
        workspaceId &&
        userRole === 'Viewer' && (
          <div className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface)] px-4 py-3 text-sm text-[var(--ms-text-secondary)]">
            You have <strong className="text-[var(--ms-text)]">Viewer</strong> access in this workspace. Content generation is limited to Owners, Admins, and Editors.
          </div>
        )}

      <section aria-label="Content format selector" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--ms-text)]">
            Select content format
          </h2>
          <span className="text-xs text-[var(--ms-text-muted)]">
            Active: {selectedContentType.name}
          </span>
        </div>
        <ContentTypeSelector activeType={activeType} onSelect={setActiveType} />
      </section>

      {error && (
        <ErrorBanner
          message={error}
          action={
            needsSignIn ? (
              <Link
                to="/signin"
                className="inline-flex min-h-[34px] items-center rounded-lg bg-[#171717] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2A2A2A]"
              >
                Sign in again
              </Link>
            ) : needsEmailVerification ? (
              <Link
                to="/verify-email"
                className="inline-flex min-h-[34px] items-center rounded-lg bg-[#171717] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2A2A2A]"
              >
                Verify email
              </Link>
            ) : undefined
          }
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Prompt & Generation Settings */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>Content Configuration</CardTitle>
              <CardDescription>
                Provide campaign details and let your Brand Kit guide tone.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <FieldLabel htmlFor="studio-product" required={!isDemoMode}>
                What are you promoting?
              </FieldLabel>
              <Input
                id="studio-product"
                placeholder="e.g., Botanical Hydration Serum launch"
                disabled={!canGenerateContent}
                value={form.product}
                onChange={(e) => setForm({ ...form, product: e.target.value })}
              />
            </div>

            <div>
              <FieldLabel htmlFor="studio-audience">Target audience</FieldLabel>
              <Input
                id="studio-audience"
                placeholder="e.g., Eco-conscious skincare shoppers"
                disabled={!canGenerateContent}
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
              />
            </div>

            <div>
              <FieldLabel htmlFor="studio-goal">Campaign goal</FieldLabel>
              <Select
                id="studio-goal"
                disabled={!canGenerateContent}
                value={form.goal}
                onChange={(e) => setForm({ ...form, goal: e.target.value })}
              >
                <option>Awareness</option>
                <option>Engagement</option>
                <option>Leads</option>
                <option>Sales</option>
              </Select>
            </div>

            <Panel className="p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--ms-text-muted)]">
                  Applied Brand Context
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ms-text)]">
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full border border-[var(--ms-border)]"
                    style={{ backgroundColor: brand.primaryColor }}
                  />
                  {brand.name || 'Workspace'}
                </span>
              </div>
              <FieldHelper className="mt-1.5">
                Voice: <strong className="text-[var(--ms-text)]">{form.voice}</strong> · Updated from your workspace Brand Kit.
              </FieldHelper>
            </Panel>

            <Button
              type="button"
              variant="accent"
              size="lg"
              fullWidth
              onClick={handleGenerate}
              disabled={loading || !canGenerateContent}
            >
              <Sparkles size={16} aria-hidden="true" />
              {loading ? 'Generating...' : 'Generate content'}
            </Button>
          </CardContent>
        </Card>

        {/* Right Column: Creative Brief & Output */}
        <Card className="flex flex-col lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Creative Brief & Output</CardTitle>
              <CardDescription>
                Live brief parameters paired with your generated draft.
              </CardDescription>
            </div>
            <Badge variant="purple">{selectedContentType.name}</Badge>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col gap-5">
            <Panel className="p-4">
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-[var(--ms-text-muted)]">Brand</dt>
                  <dd className="mt-0.5 flex min-w-0 items-center gap-2 font-medium text-[var(--ms-text)]">
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: brand.primaryColor }}
                    />
                    <span className="truncate">{brand.name || 'Workspace'}</span>
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-[var(--ms-text-muted)]">Content type</dt>
                  <dd className="mt-0.5 truncate font-medium text-[var(--ms-text)]">
                    {selectedContentType.name} ({activeType})
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-[var(--ms-text-muted)]">Promoting</dt>
                  <dd className="mt-0.5 truncate font-medium text-[var(--ms-text)]">
                    {form.product.trim() || 'Not specified yet'}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-[var(--ms-text-muted)]">Target audience</dt>
                  <dd className="mt-0.5 truncate font-medium text-[var(--ms-text)]">
                    {form.audience.trim() || 'General audience'}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-[var(--ms-text-muted)]">Goal</dt>
                  <dd className="mt-0.5 truncate font-medium text-[var(--ms-text)]">{form.goal}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-[var(--ms-text-muted)]">Brand voice</dt>
                  <dd className="mt-0.5 truncate font-medium text-[var(--ms-text)]">{form.voice}</dd>
                </div>
              </dl>
            </Panel>

            {loading ? (
              <div className="rounded-xl border border-[var(--ms-border)] bg-[var(--ms-surface-subtle)] p-5">
                <LoadingState rows={3} label="Generating marketing content..." />
              </div>
            ) : result ? (
              <div className="flex flex-1 flex-col rounded-xl border border-[var(--ms-border-strong)] bg-[var(--ms-canvas)] p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ms-border)] pb-3">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-semibold text-[var(--ms-text)]">
                      {isDemoMode ? 'Generated Draft (Demo)' : 'Generated Draft'}
                    </h3>
                    <Badge variant={isDemoMode ? 'warning' : 'success'}>
                      {isDemoMode ? 'Preview' : 'Ready'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyResult}
                    >
                      {copied ? (
                        <Check size={14} className="text-[var(--ms-success-text)]" aria-hidden="true" />
                      ) : (
                        <Copy size={14} aria-hidden="true" />
                      )}
                      {copied ? 'Copied' : 'Copy'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleGenerate}
                      disabled={loading || !canGenerateContent}
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      Regenerate
                    </Button>
                  </div>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ms-text)]">
                  {result}
                </p>
              </div>
            ) : (
              <EmptyState
                icon={Sparkles}
                title="Ready to draft your campaign copy"
                description="Fill in what you are promoting on the left and click Generate content to create an on-brand draft."
                className="flex-1"
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
