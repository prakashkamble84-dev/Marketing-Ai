export type ClientSupabaseConfigErrorCode =
  | 'missing'
  | 'invalid-url'
  | 'privileged-key-disallowed';

export interface ClientSupabaseValidationResult {
  isConfigured: boolean;
  url: string;
  anonKey: string;
  errorCode: ClientSupabaseConfigErrorCode | null;
  errorMessage: string | null;
}

function decodeBase64UrlToString(segment: string): string | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);

    if (typeof atob === 'function') {
      return atob(padded);
    }
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(padded, 'base64').toString('utf8');
    }
    return null;
  } catch {
    return null;
  }
}

export function extractJwtRoleClaim(token: string): string | null {
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;

  const decoded = decodeBase64UrlToString(parts[1]);
  if (!decoded) return null;

  try {
    const payload = JSON.parse(decoded) as Record<string, unknown>;
    return typeof payload.role === 'string' ? payload.role.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

export function isPrivilegedOrInvalidClientKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed) return false;

  if (/^sb_secret_/i.test(trimmed)) return true;
  if (/^AIza[0-9A-Za-z_-]{10,}/.test(trimmed)) return true;

  const jwtRole = extractJwtRoleClaim(trimmed);
  if (jwtRole === 'service_role' || jwtRole === 'supabase_admin') {
    return true;
  }

  return false;
}

export function validateClientSupabaseConfig(params: {
  url?: string;
  anonKey?: string;
}): ClientSupabaseValidationResult {
  const url = (params.url || '').trim();
  const anonKey = (params.anonKey || '').trim();

  if (!url && !anonKey) {
    return {
      isConfigured: false,
      url: '',
      anonKey: '',
      errorCode: 'missing',
      errorMessage: null,
    };
  }

  if (!url || !/^https?:\/\//i.test(url)) {
    return {
      isConfigured: false,
      url: '',
      anonKey: '',
      errorCode: 'invalid-url',
      errorMessage:
        'Client Supabase URL is missing or invalid. Check VITE_SUPABASE_URL.',
    };
  }

  if (!anonKey) {
    return {
      isConfigured: false,
      url: '',
      anonKey: '',
      errorCode: 'missing',
      errorMessage:
        'Client Supabase public anon key is missing. Check VITE_SUPABASE_ANON_KEY.',
    };
  }

  if (isPrivilegedOrInvalidClientKey(anonKey)) {
    return {
      isConfigured: false,
      url: '',
      anonKey: '',
      errorCode: 'privileged-key-disallowed',
      errorMessage:
        'Browser configuration rejected a privileged or non-anon key in VITE_SUPABASE_ANON_KEY.',
    };
  }

  return {
    isConfigured: true,
    url,
    anonKey,
    errorCode: null,
    errorMessage: null,
  };
}

export function isClientDemoModeAllowed(env?: {
  DEV?: boolean;
  PROD?: boolean;
}): boolean {
  if (!env) return false;
  return env.DEV === true && env.PROD !== true;
}
