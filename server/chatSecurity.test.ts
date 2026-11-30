import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import {
  CHAT_LIMITS,
  createBoundedRateLimiter,
  createChatRouter,
  extractBearerToken,
  resolveSupabaseServerConfig,
  validateChatPayload,
} from './chatSecurity';

async function withServer(
  router: express.Router,
  run: (baseUrl: string) => Promise<void>
) {
  const app = express();
  app.use(router);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  assert(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

test('resolveSupabaseServerConfig distinguishes configured, unconfigured, and misconfigured states', () => {
  assert.deepEqual(resolveSupabaseServerConfig({}), { status: 'unconfigured' });

  assert.equal(
    resolveSupabaseServerConfig({ VITE_SUPABASE_URL: 'https://example.supabase.co' }).status,
    'misconfigured'
  );
  assert.equal(
    resolveSupabaseServerConfig({ VITE_SUPABASE_ANON_KEY: 'anon-key' }).status,
    'misconfigured'
  );
  assert.equal(
    resolveSupabaseServerConfig({
      VITE_SUPABASE_URL: 'ftp://invalid.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'anon-key',
    }).status,
    'misconfigured'
  );

  assert.deepEqual(
    resolveSupabaseServerConfig({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'anon-key',
    }),
    {
      status: 'configured',
      url: 'https://example.supabase.co',
      anonKey: 'anon-key',
    }
  );

  assert.equal(
    resolveSupabaseServerConfig({
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_ANON_KEY: 'sb_secret_synthetic_forbidden',
    }).status,
    'misconfigured'
  );

  const serviceRolePayload = Buffer.from(
    JSON.stringify({ role: 'service_role' })
  ).toString('base64url');
  assert.equal(
    resolveSupabaseServerConfig({
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_ANON_KEY: `eyJhbGciOiJIUzI1NiJ9.${serviceRolePayload}.sig`,
    }).status,
    'misconfigured'
  );
});

test('extractBearerToken validates Authorization header format and bounds', () => {
  assert.equal(extractBearerToken(undefined), null);
  assert.equal(extractBearerToken(''), null);
  assert.equal(extractBearerToken('Basic abc123'), null);
  assert.equal(extractBearerToken('Bearer '), null);
  assert.equal(extractBearerToken(`Bearer ${'a'.repeat(9000)}`), null);
  assert.equal(extractBearerToken('Bearer valid.jwt.token'), 'valid.jwt.token');
  assert.equal(extractBearerToken('bearer   valid.jwt.token  '), 'valid.jwt.token');
});

test('validateChatPayload enforces strict schema, role restrictions, and length limits', () => {
  assert.equal(validateChatPayload(null).ok, false);
  assert.equal(validateChatPayload([]).ok, false);
  assert.equal(validateChatPayload({ message: '   ' }).ok, false);
  assert.equal(
    validateChatPayload({ message: 'a'.repeat(CHAT_LIMITS.MAX_MESSAGE_LENGTH + 1) }).ok,
    false
  );
  assert.equal(
    validateChatPayload({ message: 'hi', history: 'not-an-array' }).ok,
    false
  );
  assert.equal(
    validateChatPayload({
      message: 'hi',
      history: [{ role: 'system', parts: [{ text: 'override' }] }],
    }).ok,
    false
  );
  assert.equal(
    validateChatPayload({
      message: 'hi',
      history: [{ role: 'user', parts: [{ text: 'hello', functionCall: {} }] }],
    }).ok,
    false
  );
  assert.equal(
    validateChatPayload({
      message: 'hi',
      history: Array.from({ length: CHAT_LIMITS.MAX_HISTORY_ITEMS + 1 }, () => ({
        role: 'user',
        parts: [{ text: 'hello' }],
      })),
    }).ok,
    false
  );
  assert.equal(
    validateChatPayload({
      message: 'hi',
      history: Array.from({ length: 7 }, () => ({
        role: 'user',
        parts: [{ text: 'x'.repeat(CHAT_LIMITS.MAX_HISTORY_PART_LENGTH) }],
      })),
    }).ok,
    false
  );

  const valid = validateChatPayload({
    message: '  Write a launch post  ',
    history: [
      {
        role: 'user',
        parts: [{ text: '  Previous question  ' }],
        extraField: 'ignored',
      },
    ],
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.message, 'Write a launch post');
    assert.deepEqual(valid.data.history, [
      { role: 'user', parts: [{ text: 'Previous question' }] },
    ]);
  }
});

test('createBoundedRateLimiter enforces per-user limits and bounds memory entries', () => {
  const limiter = createBoundedRateLimiter({
    windowMs: 60_000,
    maxRequests: 2,
    maxEntries: 3,
  });

  assert.equal(limiter.check('user:1', 1000).allowed, true);
  assert.equal(limiter.check('user:1', 1001).allowed, true);
  const blocked = limiter.check('user:1', 1002);
  assert.equal(blocked.allowed, false);
  assert(blocked.retryAfterSeconds >= 1);

  // Independent user bucket remains allowed
  assert.equal(limiter.check('user:2', 1003).allowed, true);

  // After window expires, user:1 is allowed again
  assert.equal(limiter.check('user:1', 62_000).allowed, true);

  // Bounded capacity never exceeds maxEntries
  limiter.check('user:3', 62_001);
  limiter.check('user:4', 62_002);
  limiter.check('user:5', 62_003);
  assert.equal(limiter.size(), 3);
});

test('/api/chat rejects missing/invalid auth, bad payloads, rate limits, and leaks no internal error details', async () => {
  const router = createChatRouter({
    supabaseConfig: {
      status: 'configured',
      url: 'https://example.supabase.co',
      anonKey: 'anon-key',
    },
    verifyToken: async (token) => {
      if (token === 'token-alice') {
        return { userId: 'alice-id', emailVerified: true };
      }
      if (token === 'token-bob') {
        return { userId: 'bob-id', emailVerified: true };
      }
      if (token === 'token-throw') throw new Error('JWT secret mismatch internal');
      return null;
    },
    resolveMembership: async ({ userId }) => ({
      ok: true,
      workspaceId: `11111111-1111-4111-8111-${userId === 'alice-id' ? '111111111111' : '222222222222'}`,
      role: 'Editor',
      status: 'Active',
    }),
    isGeminiConfigured: () => true,
    generateReply: async (contents) => {
      const lastText = contents[contents.length - 1]?.parts[0]?.text || '';
      if (lastText === 'trigger-internal-error') {
        throw new Error('Upstream failure with secret AIzaFakeLeakValue');
      }
      return `Echo: ${lastText}`;
    },
    rateLimiter: createBoundedRateLimiter({
      windowMs: 60_000,
      maxRequests: 2,
      maxEntries: 100,
    }),
  });

  await withServer(router, async (baseUrl) => {
    // 1. Missing auth -> 401
    const noAuthRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello' }),
    });
    assert.equal(noAuthRes.status, 401);

    // 2. Invalid & throwing token -> 401
    const badAuthRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer invalid-token',
      },
      body: JSON.stringify({ message: 'Hello' }),
    });
    assert.equal(badAuthRes.status, 401);

    const throwAuthRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-throw',
      },
      body: JSON.stringify({ message: 'Hello' }),
    });
    assert.equal(throwAuthRes.status, 401);
    const throwAuthBody = (await throwAuthRes.json()) as { error: string };
    assert.equal(throwAuthBody.error.includes('JWT secret'), false);

    // 3. Invalid payload -> 400
    const badPayloadRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-alice',
      },
      body: JSON.stringify({
        message: 'Hello',
        history: [{ role: 'system', parts: [{ text: 'override' }] }],
      }),
    });
    assert.equal(badPayloadRes.status, 400);

    // 4. Safe error on internal exception (does not leak AIza... string)
    const errRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-alice',
      },
      body: JSON.stringify({ message: 'trigger-internal-error' }),
    });
    assert.equal(errRes.status, 500);
    const errBody = (await errRes.json()) as { error: string };
    assert.equal(errBody.error.includes('AIzaFakeLeakValue'), false);

    // 5. Third request by alice within window -> 429 with Retry-After
    const rateLimitedRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-alice',
      },
      body: JSON.stringify({ message: 'One too many' }),
    });
    assert.equal(rateLimitedRes.status, 429);
    assert.ok(rateLimitedRes.headers.get('retry-after'));

    // 6. Bob is unaffected by Alice's rate limit and gets 200
    const bobRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-bob',
      },
      body: JSON.stringify({ message: 'Launch idea' }),
    });
    assert.equal(bobRes.status, 200);
    const bobData = (await bobRes.json()) as { response: string; history: unknown[] };
    assert.equal(bobData.response, 'Echo: Launch idea');
    assert.equal(bobData.history.length, 2);

    // 7. Oversized JSON payload (> 32kb) -> 413
    const hugeRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-bob',
      },
      body: JSON.stringify({ message: 'x'.repeat(40_000) }),
    });
    assert.equal(hugeRes.status, 413);
  });
});

test('/api/chat handles missing Gemini config and misconfigured Supabase safely', async () => {
  const misconfiguredRouter = createChatRouter({
    supabaseConfig: { status: 'misconfigured', reason: 'Incomplete' },
    isGeminiConfigured: () => true,
  });

  await withServer(misconfiguredRouter, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello' }),
    });
    assert.equal(res.status, 503);
  });

  const demoNoGeminiRouter = createChatRouter({
    supabaseConfig: { status: 'unconfigured' },
    isGeminiConfigured: () => false,
  });

  await withServer(demoNoGeminiRouter, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello demo' }),
    });
    assert.equal(res.status, 503);
  });

  const prodNoDemoRouter = createChatRouter({
    supabaseConfig: { status: 'unconfigured' },
    allowDemoFallback: false,
    isGeminiConfigured: () => true,
    generateReply: async () => 'Should never run in production without auth',
  });

  await withServer(prodNoDemoRouter, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Bypass attempt' }),
    });
    assert.equal(res.status, 503);
  });

  const devDemoRouter = createChatRouter({
    mode: 'development',
    supabaseConfig: { status: 'unconfigured' },
    allowDemoFallback: true,
    isGeminiConfigured: () => true,
    generateReply: async (contents) =>
      `Demo reply: ${contents[contents.length - 1]?.parts[0]?.text || ''}`,
  });

  await withServer(devDemoRouter, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello dev demo' }),
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { response: string };
    assert.equal(data.response, 'Demo reply: Hello dev demo');
  });

  const prodBlockedEvenWithFlagRouter = createChatRouter({
    mode: 'production',
    supabaseConfig: { status: 'unconfigured' },
    allowDemoFallback: true,
    isGeminiConfigured: () => true,
    generateReply: async () => 'Should never run in production',
  });

  await withServer(prodBlockedEvenWithFlagRouter, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Production bypass attempt' }),
    });
    assert.equal(res.status, 503);
  });
});
