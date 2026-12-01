export type ClientSupabaseConfigErrorCode =
  | 'missing'
  | 'missing-url'
  | 'missing-key'
  | 'invalid-url'
  | 'invalid-key-format'
  | 'privileged-key-disallowed';

export interface ClientSupabaseValidationResult {
  isConfigured: boolean;
  url: string;
  anonKey: string;
  errorCode: ClientSupabaseConfigErrorCode | null;
  errorMessage: string | null;
}

export type ClientAuthContextAction = 'signin' | 'signup' | 'recovery' | 'verify';

export interface ClientAuthConfigFeedback {
  isAvailable: boolean;
  errorCode: ClientSupabaseConfigErrorCode | null;
  bannerMessage: string | null;
  submitErrorMessage: string | null;
  showDevEnvHint: boolean;
  showDemoModeLink: boolean;
}

function normalizeEnvInput(raw?: string): string {
  if (typeof raw !== 'string') return '';
  let value = raw.trim();
  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    value = value.slice(1, -1).trim();
  }
  const lower = value.toLowerCase();
  if (lower === 'undefined' || lower === 'null') {
    return '';
  }
  return value;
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

function parseJwtSegmentJson(segment: string): Record<string, unknown> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(segment)) return null;
  const decoded = decodeBase64UrlToString(segment);
  if (!decoded) return null;
  try {
    const parsed = JSON.parse(decoded) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function extractJwtRoleClaim(token: string): string | null {
  const parts = normalizeEnvInput(token).split('.');
  if (parts.length !== 3) return null;

  const payload = parseJwtSegmentJson(parts[1]);
  if (!payload) return null;

  return typeof payload.role === 'string'
    ? payload.role.trim().toLowerCase()
    : null;
}

export function isPrivilegedOrInvalidClientKey(key: string): boolean {
  const trimmed = normalizeEnvInput(key);
  if (!trimmed) return false;

  if (/^sb_secret_/i.test(trimmed)) return true;
  if (/^sbp_/i.test(trimmed)) return true;
  if (/^AIza[0-9A-Za-z_-]{10,}/.test(trimmed)) return true;

  const jwtRole = extractJwtRoleClaim(trimmed);
  if (
    jwtRole &&
    (jwtRole === 'service_role' ||
      jwtRole === 'supabase_admin' ||
      jwtRole !== 'anon')
  ) {
    return true;
  }

  return false;
}

export function isValidClientPublicKeyFormat(key: string): boolean {
  const trimmed = normalizeEnvInput(key);
  if (!trimmed || /\s/.test(trimmed)) return false;

  if (/^sb_publishable_[A-Za-z0-9_-]{12,}$/.test(trimmed)) {
    return true;
  }

  const parts = trimmed.split('.');
  if (parts.length === 3 && /^[A-Za-z0-9_-]{8,}$/.test(parts[2])) {
    const header = parseJwtSegmentJson(parts[0]);
    const payload = parseJwtSegmentJson(parts[1]);
    if (!header || !payload) return false;
    const role =
      typeof payload.role === 'string' ? payload.role.trim().toLowerCase() : null;
    return role === 'anon';
  }

  return false;
}

function normalizeValidSupabaseUrl(rawUrl: string): string | null {
  if (!rawUrl || /\s/.test(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (!parsed.hostname) return null;
    return rawUrl.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function validateClientSupabaseConfig(params: {
  url?: string;
  anonKey?: string;
}): ClientSupabaseValidationResult {
  const rawUrl = normalizeEnvInput(params.url);
  const anonKey = normalizeEnvInput(params.anonKey);

  if (!rawUrl && !anonKey) {
    return {
      isConfigured: false,
      url: '',
      anonKey: '',
      errorCode: 'missing',
      errorMessage: null,
    };
  }

  if (!rawUrl) {
    return {
      isConfigured: false,
      url: '',
      anonKey: '',
      errorCode: 'missing-url',
      errorMessage:
        'Client Supabase URL is missing. Check VITE_SUPABASE_URL.',
    };
  }

  const validUrl = normalizeValidSupabaseUrl(rawUrl);
  if (!validUrl) {
    return {
      isConfigured: false,
      url: '',
      anonKey: '',
      errorCode: 'invalid-url',
      errorMessage:
        'Client Supabase URL is invalid. Check VITE_SUPABASE_URL.',
    };
  }

  if (!anonKey) {
    return {
      isConfigured: false,
      url: '',
      anonKey: '',
      errorCode: 'missing-key',
      errorMessage:
        'Client Supabase public key is missing. Check VITE_SUPABASE_ANON_KEY.',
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

  if (!isValidClientPublicKeyFormat(anonKey)) {
    return {
      isConfigured: false,
      url: '',
      anonKey: '',
      errorCode: 'invalid-key-format',
      errorMessage:
        'Client Supabase public key format is invalid. Check VITE_SUPABASE_ANON_KEY.',
    };
  }

  return {
    isConfigured: true,
    url: validUrl,
    anonKey,
    errorCode: null,
    errorMessage: null,
  };
}

const ACTION_SUBJECT: Record<ClientAuthContextAction, string> = {
  signin: 'Authentication service',
  signup: 'Account registration',
  recovery: 'Password recovery',
  verify: 'Email verification',
};

export function getClientAuthConfigFeedback(params: {
  config: ClientSupabaseValidationResult;
  isDemoAllowed: boolean;
  action: ClientAuthContextAction;
}): ClientAuthConfigFeedback {
  const { config, isDemoAllowed, action } = params;

  if (config.isConfigured) {
    return {
      isAvailable: true,
      errorCode: null,
      bannerMessage: null,
      submitErrorMessage: null,
      showDevEnvHint: false,
      showDemoModeLink: false,
    };
  }

  const code: ClientSupabaseConfigErrorCode = config.errorCode || 'missing';
  const subject = ACTION_SUBJECT[action];

  if (isDemoAllowed) {
    const devMessage =
      code === 'missing'
        ? 'Supabase is not configured in this development environment.'
        : config.errorMessage ||
          'Supabase authentication is not configured in this development environment.';

    return {
      isAvailable: false,
      errorCode: code,
      bannerMessage: devMessage,
      submitErrorMessage:
        code === 'missing'
          ? 'Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
          : devMessage,
      showDevEnvHint: true,
      showDemoModeLink: true,
    };
  }

  let prodMessage: string;
  switch (code) {
    case 'missing-url':
      prodMessage = `${subject} is unavailable because the Supabase project URL configuration is missing.`;
      break;
    case 'missing-key':
      prodMessage = `${subject} is unavailable because the Supabase public client key configuration is missing.`;
      break;
    case 'invalid-url':
      prodMessage = `${subject} is unavailable because the configured Supabase project URL is invalid.`;
      break;
    case 'invalid-key-format':
      prodMessage = `${subject} is unavailable because the configured Supabase public client key is invalid.`;
      break;
    case 'privileged-key-disallowed':
      prodMessage = `${subject} is disabled because an invalid or server-only credential was supplied to client configuration.`;
      break;
    case 'missing':
    default:
      prodMessage = `${subject} is unavailable because required application configuration is missing.`;
      break;
  }

  return {
    isAvailable: false,
    errorCode: code,
    bannerMessage: prodMessage,
    submitErrorMessage: prodMessage,
    showDevEnvHint: false,
    showDemoModeLink: false,
  };
}

export function isClientDemoModeAllowed(env?: {
  DEV?: boolean;
  PROD?: boolean;
}): boolean {
  if (!env) return false;
  return env.DEV === true && env.PROD !== true;
}
