export interface AuthSessionSnapshot {
  access_token?: string | null;
  expires_at?: number | null;
}

export interface SupabaseAuthSessionProvider {
  getSession: () => Promise<{
    data: { session: AuthSessionSnapshot | null };
    error: unknown;
  }>;
  refreshSession: () => Promise<{
    data: { session: AuthSessionSnapshot | null };
    error: unknown;
  }>;
}

export interface AuthorizedApiJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
  errorCode?: string;
  needsSignIn: boolean;
}

const TOKEN_EXPIRY_LEEWAY_SECONDS = 30;

export async function resolveFreshAccessToken(
  authProvider: SupabaseAuthSessionProvider | null | undefined,
  fallbackSession?: AuthSessionSnapshot | null,
  nowEpochSeconds: number = Math.floor(Date.now() / 1000)
): Promise<string | null> {
  if (!authProvider) return null;

  const { data, error } = await authProvider.getSession();
  if (error) {
    return null;
  }

  let activeSession = data.session ?? fallbackSession ?? null;
  const expiresAt = activeSession?.expires_at;
  const needsRefresh =
    !activeSession?.access_token ||
    (typeof expiresAt === 'number' &&
      expiresAt <= nowEpochSeconds + TOKEN_EXPIRY_LEEWAY_SECONDS);

  if (needsRefresh) {
    const { data: refreshed, error: refreshError } =
      await authProvider.refreshSession();
    if (!refreshError && refreshed.session?.access_token) {
      activeSession = refreshed.session;
    } else if (
      typeof expiresAt === 'number' &&
      expiresAt <= nowEpochSeconds
    ) {
      return null;
    }
  }

  return activeSession?.access_token || null;
}

async function safeParseJson(
  response: Response
): Promise<Record<string, unknown> | null> {
  try {
    const parsed = await response.json();
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export async function authorizedApiFetch<T = Record<string, unknown>>(params: {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  isLiveMode: boolean;
  authProvider: SupabaseAuthSessionProvider | null | undefined;
  fallbackSession?: AuthSessionSnapshot | null;
  fetchFn?: typeof fetch;
}): Promise<AuthorizedApiJsonResult<T>> {
  const doFetch = params.fetchFn ?? fetch;
  const method = params.method ?? 'GET';
  const serializedBody =
    params.body !== undefined ? JSON.stringify(params.body) : undefined;

  const buildHeaders = (token: string | null): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (serializedBody !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  };

  let token: string | null = null;
  if (params.isLiveMode) {
    token = await resolveFreshAccessToken(
      params.authProvider,
      params.fallbackSession
    );
    if (!token) {
      return {
        ok: false,
        status: 401,
        data: null,
        error: 'Authentication required. Please sign in and try again.',
        needsSignIn: true,
      };
    }
  }

  let response = await doFetch(params.url, {
    method,
    headers: buildHeaders(token),
    body: serializedBody,
  });

  // On 401 in live mode, attempt one session refresh and retry once.
  if (params.isLiveMode && response.status === 401 && params.authProvider) {
    const { data: refreshed, error: refreshError } =
      await params.authProvider.refreshSession();
    const refreshedToken = !refreshError
      ? (refreshed.session?.access_token ?? null)
      : null;

    if (refreshedToken && refreshedToken !== token) {
      response = await doFetch(params.url, {
        method,
        headers: buildHeaders(refreshedToken),
        body: serializedBody,
      });
    }
  }

  const parsed = await safeParseJson(response);
  const error =
    typeof parsed?.error === 'string' && parsed.error.trim().length > 0
      ? parsed.error.trim()
      : undefined;
  const errorCode =
    typeof parsed?.code === 'string' && parsed.code.trim().length > 0
      ? parsed.code.trim()
      : undefined;

  return {
    ok: response.ok,
    status: response.status,
    data: parsed as T | null,
    error,
    errorCode,
    needsSignIn: response.status === 401,
  };
}
