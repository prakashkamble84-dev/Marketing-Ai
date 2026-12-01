import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  clientSupabaseConfig,
  isSupabaseConfigured,
  supabase,
} from '../../lib/supabase';
import {
  isValidAuthEmail,
  mapAuthErrorMessage,
  normalizeAuthEmail,
} from '../../utils/authUtils';
import {
  getClientAuthConfigFeedback,
  isClientDemoModeAllowed,
} from '../../utils/envConfig';
import { Button, Card, ErrorBanner, FieldLabel, Input } from '../ui';
import AuthSplitLayout from './AuthSplitLayout';

function getSafeRedirectTarget(state: unknown): string {
  if (
    state &&
    typeof state === 'object' &&
    'from' in state &&
    typeof (state as { from?: unknown }).from === 'string'
  ) {
    const candidate = (state as { from: string }).from;
    if (candidate.startsWith('/') && !candidate.startsWith('//')) {
      return candidate;
    }
  }
  return '/overview';
}

const SIGNIN_PANEL_HIGHLIGHTS = [
  'Return directly to your saved Brand Kit and Creative Studio drafts',
  'Track multi-channel campaigns, content approvals, and scheduled posts',
  'Collaborate securely within role-based team workspaces',
] as const;

export default function SignIn() {
  const { session, isConfigured, authError } = useAuth();
  const location = useLocation();
  const redirectedAuthError =
    location.state &&
    typeof location.state === 'object' &&
    'authError' in location.state &&
    typeof (location.state as { authError?: unknown }).authError === 'string'
      ? (location.state as { authError: string }).authError
      : '';
  const isDemoAllowed = isClientDemoModeAllowed(import.meta.env);
  const configFeedback = getClientAuthConfigFeedback({
    config: clientSupabaseConfig,
    isDemoAllowed,
    action: 'signin',
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const initialFormError =
    redirectedAuthError &&
    redirectedAuthError !== configFeedback.bannerMessage
      ? redirectedAuthError
      : authError && authError !== configFeedback.bannerMessage
        ? authError
        : '';
  const [error, setError] = useState(initialFormError);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const redirectTo = getSafeRedirectTarget(location.state);

  useEffect(() => {
    if (isConfigured && session) {
      navigate(redirectTo, { replace: true });
    }
  }, [isConfigured, session, navigate, redirectTo]);

  useEffect(() => {
    if (
      authError &&
      authError !== configFeedback.bannerMessage &&
      !error
    ) {
      setError(authError);
    }
  }, [authError, configFeedback.bannerMessage, error]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!supabase || !isSupabaseConfigured) {
      setError(
        configFeedback.submitErrorMessage ||
          'Authentication service is unavailable because required application configuration is missing.'
      );
      return;
    }

    const cleanEmail = normalizeAuthEmail(email);
    if (!isValidAuthEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (signInError) {
        setError(
          mapAuthErrorMessage(
            signInError.message,
            'Unable to sign in. Please check your credentials.'
          )
        );
        return;
      }

      navigate(redirectTo, { replace: true });
    } catch {
      setError('Unable to reach authentication service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      badgeLabel="Workspace Access"
      panelTitle="Welcome back to your marketing workspace."
      panelDescription="Sign in to pick up your campaigns, review content library drafts, and generate brand-aligned copy in Creative Studio."
      panelHighlights={SIGNIN_PANEL_HIGHLIGHTS}
    >
      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSignIn} noValidate className="space-y-5">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ms-purple-text)]">
              Marketing Studio AI
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--ms-text)]">
              Sign In
            </h1>
            <p className="mt-1 text-sm text-[var(--ms-text-secondary)]">
              Enter your account credentials to open your workspace.
            </p>
          </div>

          {!configFeedback.isAvailable && configFeedback.bannerMessage && (
            <div
              role="alert"
              className="space-y-2 rounded-xl border border-[var(--ms-warning-border)] bg-[var(--ms-warning-surface)] p-3.5 text-xs leading-relaxed text-[var(--ms-warning-text)]"
            >
              <p>{configFeedback.bannerMessage}</p>
              {configFeedback.showDevEnvHint && (
                <p>
                  Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to
                  enable authentication.
                </p>
              )}
              {configFeedback.showDemoModeLink && (
                <Link
                  to="/overview"
                  className="inline-block font-semibold underline underline-offset-2"
                >
                  Continue in Demo Mode
                </Link>
              )}
            </div>
          )}

          {error && error !== configFeedback.bannerMessage && (
            <ErrorBanner message={error} />
          )}

          <div>
            <FieldLabel htmlFor="signin-email">Email address</FieldLabel>
            <Input
              id="signin-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <FieldLabel htmlFor="signin-password" className="mb-0">
                Password
              </FieldLabel>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[var(--ms-purple-text)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-[var(--ms-text-muted)] transition-colors hover:bg-[var(--ms-surface-subtle)] hover:text-[var(--ms-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ms-focus-ring)]"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            variant="accent"
            size="lg"
            fullWidth
            disabled={loading || !isSupabaseConfigured}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>

          <p className="border-t border-[var(--ms-border)] pt-4 text-center text-sm text-[var(--ms-text-secondary)]">
            Don&apos;t have an account?{' '}
            <Link
              to="/signup"
              className="font-semibold text-[var(--ms-purple-text)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              Sign up
            </Link>
          </p>
        </form>
      </Card>
    </AuthSplitLayout>
  );
}
