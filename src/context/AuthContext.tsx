import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { Session, User } from '@supabase/supabase-js';
import {
  supabase,
  isSupabaseConfigured,
  supabaseConfigError,
} from '../lib/supabase';
import {
  AppMode,
  isDemoAppMode,
  isLiveAppMode,
  resolveAppMode,
} from '../utils/appMode';
import { isClientDemoModeAllowed } from '../utils/envConfig';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  appMode: AppMode;
  isDemoMode: boolean;
  isLiveMode: boolean;
  authError: string | null;
  isPasswordRecovery: boolean;
  signOut: () => Promise<void>;
  clearPasswordRecovery: () => void;
}

const demoModeAllowedInEnv = isClientDemoModeAllowed(import.meta.env);
const unconfiguredProductionError = !isSupabaseConfigured && !demoModeAllowedInEnv
  ? supabaseConfigError ||
    'Authentication service is unavailable because required application configuration is missing.'
  : supabaseConfigError;

const initialMode = resolveAppMode({
  isConfigured: isSupabaseConfigured,
  loading: isSupabaseConfigured,
  hasSession: false,
  allowDemo: demoModeAllowedInEnv,
});

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  loading: isSupabaseConfigured,
  isConfigured: isSupabaseConfigured,
  appMode: initialMode,
  isDemoMode: isDemoAppMode(initialMode),
  isLiveMode: isLiveAppMode(initialMode),
  authError: unconfiguredProductionError,
  isPasswordRecovery: false,
  signOut: async () => {},
  clearPasswordRecovery: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(
    unconfiguredProductionError
  );
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setSession(null);
      setAuthError(unconfiguredProductionError);
      setLoading(false);
      return;
    }

    let cancelled = false;

    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession }, error }) => {
        if (cancelled) return;
        if (error) {
          setSession(null);
          setAuthError(
            error.message || 'Unable to verify your authentication session.'
          );
        } else {
          setSession(initialSession);
          setAuthError(null);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setSession(null);
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Unable to reach the authentication service.'
        );
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (cancelled) return;
      setSession(nextSession);
      if (nextSession) {
        setAuthError(null);
      }
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    setIsPasswordRecovery(false);
    setAuthError(null);
    if (!supabase) {
      setSession(null);
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message || 'Unable to sign out.');
    }
    setSession(null);
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const appMode = useMemo(
    () =>
      resolveAppMode({
        isConfigured: isSupabaseConfigured,
        loading,
        hasSession: Boolean(session),
        allowDemo: demoModeAllowedInEnv,
      }),
    [loading, session]
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        isConfigured: isSupabaseConfigured,
        appMode,
        isDemoMode: isDemoAppMode(appMode),
        isLiveMode: isLiveAppMode(appMode),
        authError,
        isPasswordRecovery,
        signOut,
        clearPasswordRecovery,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
