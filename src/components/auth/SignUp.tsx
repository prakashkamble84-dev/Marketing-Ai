import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  isValidAuthEmail,
  mapAuthErrorMessage,
  normalizeAuthEmail,
  validatePasswordStrength,
} from '../../utils/authUtils';
import { isClientDemoModeAllowed } from '../../utils/envConfig';

export default function SignUp() {
  const { session, isConfigured } = useAuth();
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
        'Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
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
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-4">
      <form
        onSubmit={handleSignUp}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C7A15A]">
            Marketing Studio AI
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">Create Account</h1>
        </div>

        {!isSupabaseConfigured && (
          <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <p>
              {isClientDemoModeAllowed(import.meta.env) ? (
                <>
                  Supabase is not configured. Set{' '}
                  <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in
                  your environment to enable sign up.
                </>
              ) : (
                'Account registration is unavailable because required application configuration is missing.'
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
            htmlFor="signup-name"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Full name
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            placeholder="Alex Morgan"
            maxLength={120}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
          />
        </div>

        <div>
          <label
            htmlFor="signup-email"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Email address
          </label>
          <input
            id="signup-email"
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
          <label
            htmlFor="signup-password"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Password (minimum 8 characters)
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Create a strong password"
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
          {loading ? 'Creating account...' : 'Sign Up'}
        </button>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/signin" className="font-medium text-[#C7A15A] hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
