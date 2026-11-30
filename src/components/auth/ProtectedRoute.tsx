import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { evaluateRouteAccess, isUserEmailVerified } from '../../utils/authUtils';
import { isClientDemoModeAllowed } from '../../utils/envConfig';

export default function ProtectedRoute() {
  const {
    session,
    user,
    loading,
    isConfigured,
    authError,
    isPasswordRecovery,
  } = useAuth();
  const location = useLocation();

  const decision = evaluateRouteAccess({
    isConfigured,
    hasSession: Boolean(session),
    loading,
    allowDemo: isClientDemoModeAllowed(import.meta.env),
    emailVerified: isPasswordRecovery ? true : isUserEmailVerified(user),
  });

  if (decision === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-4">
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm font-medium text-slate-700 shadow-sm">
          Verifying workspace session...
        </div>
      </div>
    );
  }

  if (decision === 'redirect-signin') {
    const redirectTarget = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to="/signin"
        replace
        state={{
          from: redirectTarget,
          authError: authError || undefined,
        }}
      />
    );
  }

  if (decision === 'redirect-verify-email') {
    const redirectTarget = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to="/verify-email"
        replace
        state={{
          email: user?.email || undefined,
          from: redirectTarget,
        }}
      />
    );
  }

  return <Outlet />;
}
