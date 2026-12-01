import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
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
  validatePasswordStrength,
} from '../../utils/authUtils';
import {
  getClientAuthConfigFeedback,
  isClientDemoModeAllowed,
} from '../../utils/envConfig';
import { Button, Card, ErrorBanner, FieldHelper, FieldLabel, Input } from '../ui';
import AuthSplitLayout from './AuthSplitLayout';

const SIGNUP_PANEL_HIGHLIGHTS = [
  'Configure your Brand Kit voice, audience, and objectives in minutes',
  'Draft channel-ready copy in Creative Studio and save to Content Library',
  'Coordinate campaigns, calendar dates, and team roles in one workspace',
] as const;

export default function SignUp() {
  const { session, isConfigured } = useAuth();
  const isDemoAllowed = isClientDemoModeAllowed(import.meta.env);
  const configFeedback = getClientAuthConfigFeedback({
    config: clientSupabaseConfig,
    isDemoAllowed,
    action: 'signup',
  });
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (isConfigured && session) {
      navigate('/overview', { replace: true });
    }
  }, [isConfigured, session, navigate]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!supabase || !isSupabaseConfigured) {
      setError(
        configFeedback.submitErrorMessage ||
          'Account registration is unavailable because required application configuration is missing.'
      );
      return;
    }

    const cleanEmail = normalizeAuthEmail(email);
    if (!isValidAuthEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const cleanName = fullName.trim();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: cleanName ? { full_name: cleanName } : undefined,
          emailRedirectTo:
            typeof window !== 'undefined'
              ? `${window.location.origin}/verify-email`
              : undefined,
        },
      });

      if (signUpError) {
        setError(
          mapAuthErrorMessage(
            signUpError.message,
            'Unable to create your account. Please try again.'
          )
        );
        return;
      }

      // Only proceed to onboarding when an authenticated session is issued
      if (data.session) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate(`/verify-email?email=${encodeURIComponent(cleanEmail)}`, {
          replace: true,
          state: { email: cleanEmail },
        });
      }
    } catch {
      setError('Unable to reach authentication service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      badgeLabel="Get Started"
      panelTitle="Set up your marketing workspace in minutes."
      panelDescription="Create your account to set up a dedicated Brand Kit, draft with Creative Studio, and organize campaigns from one unified hub."
      panelHighlights={SIGNUP_PANEL_HIGHLIGHTS}
    >
      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSignUp} noValidate className="space-y-5">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ms-purple-text)]">
              Marketing Studio AI
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--ms-text)]">
              Create Account
            </h1>
            <p className="mt-1 text-sm text-[var(--ms-text-secondary)]">
              Start building your brand workspace and content workflow.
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
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in
                  your environment to enable sign up.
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
            <FieldLabel htmlFor="signup-name">Full name</FieldLabel>
            <Input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="Alex Morgan"
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div>
            <FieldLabel htmlFor="signup-email" required>
              Email address
            </FieldLabel>
            <Input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <FieldLabel htmlFor="signup-password" required>
              Password
            </FieldLabel>
            <div className="relative">
              <Input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Create a strong password"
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
            <FieldHelper>Minimum 8 characters required.</FieldHelper>
          </div>

          <Button
            type="submit"
            variant="accent"
            size="lg"
            fullWidth
            disabled={loading || !isSupabaseConfigured}
          >
            {loading ? 'Creating account...' : 'Sign Up'}
          </Button>

          <p className="border-t border-[var(--ms-border)] pt-4 text-center text-sm text-[var(--ms-text-secondary)]">
            Already have an account?{' '}
            <Link
              to="/signin"
              className="font-semibold text-[var(--ms-purple-text)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
            >
              Sign in
            </Link>
          </p>
        </form>
      </Card>
    </AuthSplitLayout>
  );
}
