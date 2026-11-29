import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import { fetchWorkspaceContext } from '../services/contentAssets';
import { fetchWorkspaceSettings } from '../services/teamWorkspace';

export interface BrandState {
  name: string;
  description: string;
  industry: string;
  audience: string;
  language: string;
  primaryColor: string;
  voice: string;
}

const DEMO_BRAND: BrandState = {
  name: 'Acme Studio',
  description: 'Premium marketing agency.',
  industry: 'Marketing',
  audience: 'Small businesses',
  language: 'English',
  primaryColor: '#C7A15A',
  voice: 'Professional',
};

const LIVE_EMPTY_BRAND: BrandState = {
  name: '',
  description: '',
  industry: '',
  audience: '',
  language: 'English',
  primaryColor: '#C7A15A',
  voice: 'Professional',
};

interface BrandContextValue {
  brand: BrandState;
  setBrand: React.Dispatch<React.SetStateAction<BrandState>>;
  brandLoading: boolean;
  brandError: string | null;
}

const BrandContext = createContext<BrandContextValue>({
  brand: LIVE_EMPTY_BRAND,
  setBrand: () => {},
  brandLoading: false,
  brandError: null,
});

export function BrandProvider({ children }: { children: ReactNode }) {
  const { appMode, user } = useAuth();
  const [brand, setBrand] = useState<BrandState>(() =>
    appMode === 'demo' ? DEMO_BRAND : LIVE_EMPTY_BRAND
  );
  const [brandLoading, setBrandLoading] = useState(
    appMode === 'live-loading' || appMode === 'live-authenticated'
  );
  const [brandError, setBrandError] = useState<string | null>(null);

  useEffect(() => {
    if (appMode === 'demo') {
      setBrand(DEMO_BRAND);
      setBrandLoading(false);
      setBrandError(null);
      return;
    }

    if (appMode === 'live-loading') {
      setBrand(LIVE_EMPTY_BRAND);
      setBrandLoading(true);
      setBrandError(null);
      return;
    }

    if (appMode === 'live-unauthenticated' || !user) {
      setBrand(LIVE_EMPTY_BRAND);
      setBrandLoading(false);
      setBrandError(null);
      return;
    }

    let cancelled = false;
    setBrandLoading(true);
    setBrandError(null);

    fetchWorkspaceContext(user.id)
      .then(async (ctx) => {
        if (cancelled) return;
        if (!ctx.workspaceId) {
          setBrand(LIVE_EMPTY_BRAND);
          return;
        }
        const ws = await fetchWorkspaceSettings(ctx.workspaceId);
        if (cancelled) return;
        setBrand((prev) => ({
          ...prev,
          name: ws.name,
          industry: ws.industry,
          description: ws.description,
        }));
      })
      .catch((err) => {
        if (cancelled) return;
        setBrand(LIVE_EMPTY_BRAND);
        setBrandError(
          err instanceof Error
            ? err.message
            : 'Unable to load workspace brand settings.'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setBrandLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [appMode, user]);

  return (
    <BrandContext.Provider
      value={{ brand, setBrand, brandLoading, brandError }}
    >
      {children}
    </BrandContext.Provider>
  );
}

export const useBrand = () => useContext(BrandContext);
