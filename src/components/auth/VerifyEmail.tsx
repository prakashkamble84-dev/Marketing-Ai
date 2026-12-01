import { useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { clientSupabaseConfig, isSupabaseConfigured } from '../../lib/supabase';
import { resendVerificationEmail } from '../../services/authOnboarding';
import {
  isUserEmailVerified,
  isValidAuthEmail,
  mapAuthErrorMessage,
  normalizeAuthEmail,
} from '../../utils/authUtils';
import {
  getClientAuthConfigFeedback,
  isClientDemoModeAllowed,
} from '../../utils/envConfig';

export default function VerifyEmail() {
  const { user, session } = useAuth();
  const configFeedback = getClientAuthConfigFeedback({
    config: clientSupabaseConfig,
    isDemoAllowed: isClientDemoModeAllowed(import.meta.env),
    action: 'verify',
  });
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const initialEmail =
    (location.state as { email?: string } | null)?.email ||
    searchParams.get('email') ||
    user?.email ||
    '';

  const [email, setEmail] = useState(initialEmail);
  const [resending, setResending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const verified = Boolean(session && isUserEmailVerified(user));

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resending || !isSupabaseConfigured) return;

    const cleanEmail = normalizeAuthEmail(email);
    if (!isValidAuthEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setResending(true);
    setError('');
    setFeedback('');

    try {
      await resendVerificationEmail(cleanEmail);
      setFeedback(
        'Verification email sent. Please check your inbox and spam folder.'
      );
    } catch (err) {
      setError(
        mapAuthErrorMessage(
          err instanceof Error ? err.message : undefined,
          'Unable to resend verification email.'
        )
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-4">
      <div className="w-full max-w-md space-y-5 rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        {verified ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={24} />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Email Verified</h1>
            <p className="text-sm text-slate-600">
              Your email ({user?.email}) is confirmed. You can now finish
              setting up your workspace.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Link
                to="/onboarding"
                className="w-full rounded-lg bg-[#171717] px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-slate-800"
              >
                Continue to Workspace Setup
              </Link>
              <Link
                to="/overview"
                className="text-xs font-medium text-slate-600 hover:underline"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleResend} noValidate className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-[#C7A15A]/15 text-[#C7A15A]">
                <Mail size={20} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Verify Your Email
                </h1>
                <p className="text-xs text-slate-500">
                  Confirm your email before accessing onboarding or workspace
                  invitations.
                </p>
              </div>
            </div>

            {!configFeedback.isAvailable && configFeedback.bannerMessage && (
              <div
                role="alert"
                className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800"
              >
                {configFeedback.bannerMessage}
              </div>
            )}

            {feedback && (
              <p
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800"
              >
                {feedback}
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700"
              >
                {error}
              </p>
            )}

            <div>
              <label
                htmlFor="verify-email-input"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Account email
              </label>
              <input
                id="verify-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
              />
            </div>

            <button
              type="submit"
              disabled={resending || !isSupabaseConfigured}
              className="w-full rounded-lg bg-[#171717] p-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {resending ? 'Sending...' : 'Resend Verification Email'}
            </button>

            <p className="text-center text-sm text-slate-600">
              Already confirmed?{' '}
              <Link
                to="/signin"
                className="font-medium text-[#C7A15A] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
