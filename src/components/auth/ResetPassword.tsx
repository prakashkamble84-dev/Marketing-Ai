import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { updateAccountPassword } from '../../services/authOnboarding';
import {
  mapAuthErrorMessage,
  validatePasswordMatch,
} from '../../utils/authUtils';

export default function ResetPassword() {
  const { session, loading: authLoading, clearPasswordRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!isSupabaseConfigured || !session) {
      setError(
        'Your password reset session is missing or expired. Please request a new reset link.'
      );
      return;
    }

    const validationError = validatePasswordMatch(password, confirmPassword);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await updateAccountPassword(password);
      clearPasswordRecovery();
      setSuccess('Password updated successfully. Redirecting to your workspace...');
      setTimeout(() => {
        navigate('/overview', { replace: true });
      }, 1200);
    } catch (err) {
      setError(
        mapAuthErrorMessage(
          err instanceof Error ? err.message : undefined,
          'Unable to update password. Please request a new reset link.'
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
            Reset Password
          </h1>
        </div>

        {!authLoading && (!isSupabaseConfigured || !session) && (
          <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <p>
              No active password recovery session was detected. Request a fresh
              password reset link to continue.
            </p>
            <Link
              to="/forgot-password"
              className="inline-block font-semibold text-amber-900 underline"
            >
              Request new reset link
            </Link>
          </div>
        )}

        {success && (
          <p
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800"
          >
            {success}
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
            htmlFor="reset-password-input"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            New password (minimum 8 characters)
          </label>
          <div className="relative">
            <input
              id="reset-password-input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="New password"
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

        <div>
          <label
            htmlFor="reset-confirm-password-input"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Confirm new password
          </label>
          <input
            id="reset-confirm-password-input"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Confirm password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
          />
        </div>

        <button
          type="submit"
          disabled={loading || authLoading || !isSupabaseConfigured || !session}
          className="w-full rounded-lg bg-[#171717] p-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? 'Updating password...' : 'Update Password'}
        </button>

        <p className="text-center text-sm text-slate-600">
          <Link to="/signin" className="font-medium text-[#C7A15A] hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
