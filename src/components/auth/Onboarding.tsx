import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBrand } from '../../context/BrandContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { completeWorkspaceOnboarding } from '../../services/authOnboarding';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import {
  OnboardingValidationErrors,
  validateOnboardingInput,
  validateOnboardingStep1,
} from '../../utils/authUtils';

import { resolveModuleDataMode } from '../../utils/appMode';

export default function Onboarding() {
  const { user, appMode, authError } = useAuth();
  const { brand, setBrand } = useBrand();
  const navigate = useNavigate();

  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';
  const isLiveAuthenticated = dataMode === 'live' && Boolean(user);

  const [step, setStep] = useState(1);
  const [data, setData] = useState({ name: '', industry: '', description: '' });
  const [errors, setErrors] = useState<OnboardingValidationErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [checkingExisting, setCheckingExisting] = useState(
    dataMode === 'loading' || dataMode === 'live'
  );
  const [lookupError, setLookupError] = useState('');
  const [existingWorkspaceId, setExistingWorkspaceId] = useState<string | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (isDemoMode) {
      setCheckingExisting(false);
      setLookupError('');
      setExistingWorkspaceId(null);
      return;
    }

    if (dataMode === 'loading') {
      setCheckingExisting(true);
      setLookupError('');
      return;
    }

    if (dataMode === 'unauthenticated' || !user) {
      setCheckingExisting(false);
      setLookupError(authError || 'Please sign in to complete workspace onboarding.');
      return;
    }

    let cancelled = false;
    setCheckingExisting(true);
    setLookupError('');

    fetchWorkspaceContext(user.id)
      .then((ctx) => {
        if (!cancelled && ctx.workspaceId) {
          setExistingWorkspaceId(ctx.workspaceId);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLookupError(
            err instanceof Error
              ? err.message
              : 'Unable to verify existing workspace status.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingExisting(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authError, dataMode, isDemoMode, user]);

  const handleNextStep = () => {
    const stepErrors = validateOnboardingStep1(data);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setSubmitError('');
    setStep(2);
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;

    if (isDemoMode) {
      navigate('/overview', { replace: true });
      return;
    }

    if (!isLiveAuthenticated) {
      setSubmitError(authError || 'Please sign in to complete workspace onboarding.');
      return;
    }

    const validationErrors = validateOnboardingInput(data);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      if (validationErrors.name || validationErrors.industry) {
        setStep(1);
      }
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setErrors({});
    setSubmitError('');

    try {
      await completeWorkspaceOnboarding(data);
      setBrand({
        ...brand,
        name: data.name.trim(),
        industry: data.industry.trim(),
        description: data.description.trim(),
      });
      navigate('/overview', { replace: true });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to complete workspace onboarding. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-4">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C7A15A]">
            Workspace Setup
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Step {step} of 2
          </h1>
        </div>

        {isDemoMode && (
          <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <p className="font-semibold">Demo Mode Active</p>
            <p>
              Supabase is not configured in this environment, so workspace
              onboarding is not persisted to a database.
            </p>
            <Link
              to="/overview"
              className="inline-block rounded-lg bg-[#171717] px-4 py-2 font-medium text-white hover:bg-slate-800"
            >
              Continue to Demo Workspace
            </Link>
          </div>
        )}

        {!isDemoMode && checkingExisting && (
          <p className="text-sm text-slate-500">Checking workspace status...</p>
        )}

        {!isDemoMode && !checkingExisting && lookupError && (
          <div
            role="alert"
            className="space-y-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800"
          >
            <p className="font-semibold">Unable to continue onboarding</p>
            <p>{lookupError}</p>
            {dataMode === 'unauthenticated' && (
              <Link
                to="/signin"
                className="inline-block rounded-lg bg-[#171717] px-4 py-2 font-medium text-white hover:bg-slate-800"
              >
                Sign in
              </Link>
            )}
          </div>
        )}

        {isLiveAuthenticated && !checkingExisting && !lookupError && existingWorkspaceId && (
          <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-semibold">Workspace already configured</p>
            <p className="text-xs text-emerald-800">
              Your account is already linked to an active workspace.
            </p>
            <Link
              to="/overview"
              className="inline-block rounded-lg bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Go to Workspace
            </Link>
          </div>
        )}

        {isLiveAuthenticated && !checkingExisting && !lookupError && !existingWorkspaceId && (
          <>
            {submitError && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-sm text-rose-700"
              >
                {submitError}
              </p>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="onboarding-workspace-name"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Workspace Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="onboarding-workspace-name"
                    placeholder="Acme Studio"
                    value={data.name}
                    onChange={(e) => {
                      setData({ ...data, name: e.target.value });
                      if (errors.name) setErrors({ ...errors, name: undefined });
                    }}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
                  />
                  {errors.name && (
                    <p role="alert" className="mt-1 text-xs text-rose-600">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="onboarding-industry"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Industry
                  </label>
                  <input
                    id="onboarding-industry"
                    placeholder="e.g., SaaS, Retail, Agency"
                    value={data.industry}
                    onChange={(e) => {
                      setData({ ...data, industry: e.target.value });
                      if (errors.industry)
                        setErrors({ ...errors, industry: undefined });
                    }}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
                  />
                  {errors.industry && (
                    <p role="alert" className="mt-1 text-xs text-rose-600">
                      {errors.industry}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNextStep}
                  className="w-full rounded-lg bg-[#171717] p-2.5 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Continue
                </button>
              </div>
            )}

            {step === 2 && (
              <form onSubmit={handleFinish} className="space-y-4">
                <div>
                  <label
                    htmlFor="onboarding-description"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Business Description
                  </label>
                  <textarea
                    id="onboarding-description"
                    rows={4}
                    placeholder="Tell us about your business..."
                    value={data.description}
                    onChange={(e) => {
                      setData({ ...data, description: e.target.value });
                      if (errors.description)
                        setErrors({ ...errors, description: undefined });
                    }}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-[#C7A15A] focus:outline-none focus:ring-2 focus:ring-[#C7A15A]/20"
                  />
                  {errors.description && (
                    <p role="alert" className="mt-1 text-xs text-rose-600">
                      {errors.description}
                    </p>
                  )}
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setStep(1)}
                    className="w-1/3 rounded-lg border border-slate-300 p-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-2/3 rounded-lg bg-[#171717] p-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {submitting ? 'Creating Workspace...' : 'Complete Onboarding'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
