import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authorizedApiFetch,
  resolveFreshAccessToken,
  SupabaseAuthSessionProvider,
} from './apiAuth';

function makeAuthProvider(options: {
  initialToken?: string | null;
  expiresAt?: number | null;
  refreshedToken?: string | null;
  refreshError?: unknown;
}): {
  provider: SupabaseAuthSessionProvider;
  getRefreshCalls: () => number;
} {
  let refreshCalls = 0;
  return {
    provider: {
      getSession: async () => ({
        data: {
          session: options.initialToken
            ? {
                access_token: options.initialToken,
                expires_at: options.expiresAt ?? Math.floor(Date.now() / 1000) + 3600,
              }
            : null,
        },
        error: null,
      }),
      refreshSession: async () => {
        refreshCalls += 1;
        return {
          data: {
            session: options.refreshedToken
              ? {
                  access_token: options.refreshedToken,
                  expires_at: Math.floor(Date.now() / 1000) + 3600,
                }
              : null,
          },
          error: options.refreshError ?? null,
        };
      },
    },
    getRefreshCalls: () => refreshCalls,
  };
}

test('resolveFreshAccessToken returns valid token and refreshes near-expiry tokens', async () => {
  const now = 1_700_000_000;
  const fresh = makeAuthProvider({
    initialToken: 'token-valid',
    expiresAt: now + 600,
  });
  assert.equal(
    await resolveFreshAccessToken(fresh.provider, null, now),
    'token-valid'
  );
  assert.equal(fresh.getRefreshCalls(), 0);

  const expiring = makeAuthProvider({
    initialToken: 'token-expiring',
    expiresAt: now + 10,
    refreshedToken: 'token-refreshed',
  });
  assert.equal(
    await resolveFreshAccessToken(expiring.provider, null, now),
    'token-refreshed'
  );
  assert.equal(expiring.getRefreshCalls(), 1);

  const expiredAndRefreshFailed = makeAuthProvider({
    initialToken: 'token-expired',
    expiresAt: now - 10,
    refreshedToken: null,
    refreshError: new Error('Refresh token expired'),
  });
  assert.equal(
    await resolveFreshAccessToken(expiredAndRefreshFailed.provider, null, now),
    null
  );
});

test('authorizedApiFetch sends Bearer token, retries once after 401 refresh, and handles 403 cleanly', async () => {
  const { provider, getRefreshCalls } = makeAuthProvider({
    initialToken: 'token-old',
    refreshedToken: 'token-new',
  });

  const seenAuthHeaders: Array<string | undefined> = [];
  const retryResult = await authorizedApiFetch<{ response: string }>({
    url: '/api/chat',
    method: 'POST',
    body: { message: 'Hello' },
    isLiveMode: true,
    authProvider: provider,
    fetchFn: async (_input, init) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      seenAuthHeaders.push(headers.Authorization);
      if (headers.Authorization === 'Bearer token-old') {
        return new Response(
          JSON.stringify({ error: 'Invalid or expired authentication session.' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ response: 'Recovered reply' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  assert.equal(getRefreshCalls(), 1);
  assert.deepEqual(seenAuthHeaders, ['Bearer token-old', 'Bearer token-new']);
  assert.equal(retryResult.ok, true);
  assert.equal(retryResult.status, 200);
  assert.equal(retryResult.data?.response, 'Recovered reply');
  assert.equal(retryResult.needsSignIn, false);

  // When 401 persists after failed refresh, needsSignIn is true
  const failedRefresh = makeAuthProvider({
    initialToken: 'token-dead',
    refreshedToken: null,
    refreshError: new Error('Session revoked'),
  });
  const unauthResult = await authorizedApiFetch({
    url: '/api/chat',
    method: 'POST',
    body: { message: 'Hello' },
    isLiveMode: true,
    authProvider: failedRefresh.provider,
    fetchFn: async () =>
      new Response(JSON.stringify({ error: 'Invalid or expired authentication session.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
  });
  assert.equal(unauthResult.ok, false);
  assert.equal(unauthResult.status, 401);
  assert.equal(unauthResult.needsSignIn, true);

  // 403 EMAIL_NOT_VERIFIED preserves errorCode without triggering sign-in redirect loop
  const unverifiedResult = await authorizedApiFetch({
    url: '/api/chat',
    method: 'POST',
    body: { message: 'Hello' },
    isLiveMode: true,
    authProvider: provider,
    fetchFn: async () =>
      new Response(
        JSON.stringify({
          error: 'Please verify your email address before accessing workspace resources.',
          code: 'EMAIL_NOT_VERIFIED',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      ),
  });
  assert.equal(unverifiedResult.ok, false);
  assert.equal(unverifiedResult.status, 403);
  assert.equal(unverifiedResult.errorCode, 'EMAIL_NOT_VERIFIED');
  assert.equal(unverifiedResult.needsSignIn, false);
});

test('authorizedApiFetch omits Authorization header in development demo mode', async () => {
  let capturedAuthHeader: string | undefined;
  const demoResult = await authorizedApiFetch<{ response: string }>({
    url: '/api/chat',
    method: 'POST',
    body: { message: 'Demo prompt' },
    isLiveMode: false,
    authProvider: null,
    fetchFn: async (_input, init) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      capturedAuthHeader = headers.Authorization;
      return new Response(JSON.stringify({ response: 'Demo reply' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  assert.equal(capturedAuthHeader, undefined);
  assert.equal(demoResult.ok, true);
  assert.equal(demoResult.data?.response, 'Demo reply');
});
