import { useState } from 'react';
import { Link } from 'react-router-dom';
import { clientSupabaseConfig, isSupabaseConfigured } from '../../lib/supabase';
import { sendPasswordResetEmail } from '../../services/authOnboarding';
import {
  isValidAuthEmail,
  mapAuthErrorMessage,
  normalizeAuthEmail,
} from '../../utils/authUtils';
import {
  getClientAuthConfigFeedback,
  isClientDemoModeAllowed,
} from '../../utils/envConfig';

export default function ForgotPassword() {
  const configFeedback = getClientAuthConfigFeedback({
    config: clientSupabaseConfig,
    isDemoAllowed: isClientDemoModeAllowed(import.meta.env),
    action: 'recovery',
  });
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!isSupabaseConfigured) {
      setError(
        configFeedback.submitErrorMessage ||
          'Password recovery is unavailable because required application configuration is missing.'
      );
      return;
    }

    const cleanEmail = normalizeAuthEmail(email);
    if (!isValidAuthEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await sendPasswordResetEmail(cleanEmail);
      setSubmitted(true);
    } catch (err) {
      setError(
        mapAuthErrorMessage(
          err instanceof Error ? err.message : undefined,
          'Unable to process password reset request.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-4">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C7A15A]">
            Marketing Studio AI
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Forgot Password
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Enter your email address and we&apos;ll send a password reset link.
          </p>
        </div>

        {!configFeedback.isAvailable && configFeedback.bannerMessage && (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800"
          >
            {configFeedback.bannerMessage}
          </div>
        )}

        {submitted && (
          <p
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
          >
            If an account exists for that email address, a password reset link
            has been sent.
          </p>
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
            htmlFor="forgot-email"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Email address
          </label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !isSupabaseConfigured}
          className="w-full rounded-lg bg-[#171717] p-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? 'Sending reset link...' : 'Send Reset Link'}
        </button>

        <p className="text-center text-sm text-slate-600">
          Remembered your password?{' '}
          <Link to="/signin" className="font-medium text-[#C7A15A] hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
