import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  isValidAuthEmail,
  mapAuthErrorMessage,
  normalizeAuthEmail,
} from '../../utils/authUtils';
import { isClientDemoModeAllowed } from '../../utils/envConfig';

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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(() => redirectedAuthError || authError || '');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const redirectTo = getSafeRedirectTarget(location.state);

  useEffect(() => {
    if (isConfigured && session) {
      navigate(redirectTo, { replace: true });
    }
  }, [isConfigured, session, navigate, redirectTo]);

  useEffect(() => {
    if (authError && !error) {
      setError(authError);
    }
  }, [authError, error]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!supabase || !isSupabaseConfigured) {
      setError(
        'Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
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
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-4">
      <form
        onSubmit={handleSignIn}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C7A15A]">
            Marketing Studio AI
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">Sign In</h1>
        </div>

        {!isSupabaseConfigured && (
          <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <p>
              {isClientDemoModeAllowed(import.meta.env) ? (
                <>
                  Supabase is not configured. Set{' '}
                  <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to
                  enable authentication.
                </>
              ) : (
                'Authentication service is unavailable because required application configuration is missing.'
              )}
            </p>
            {isClientDemoModeAllowed(import.meta.env) && (
              <Link
                to="/overview"
                className="inline-block font-semibold text-amber-900 underline"
              >
                Continue in Demo Mode
              </Link>
            )}
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-sm text-rose-700"
          >
            {error}
          </p>
        )}

        <div>
          <label
            htmlFor="signin-email"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Email address
          </label>
          <input
            id="signin-email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="signin-password"
              className="block text-xs font-medium text-slate-700"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#C7A15A] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="signin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2.5 pr-10 text-sm focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-[#171717] p-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          disabled={loading || !isSupabaseConfigured}
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

        <p className="text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-medium text-[#C7A15A] hover:underline">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
}
