import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { createApiRouter } from './apiRouter';
import {
  TokenUserVerifier,
  WorkspaceMembershipResolver,
  isValidUuid,
  normalizeWorkspaceRole,
} from './authMiddleware';
import { createBoundedRateLimiter } from './chatSecurity';

const WS_ALPHA = '11111111-1111-4111-8111-111111111111';
const WS_BETA = '22222222-2222-4222-8222-222222222222';

async function withApiServer(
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

function buildTestApiRouter(options?: {
  geminiThrowTimeout?: boolean;
  rateMax?: number;
}) {
  const users: Record<
    string,
    { userId: string; email: string; emailVerified: boolean }
  > = {
    'token-unverified': {
      userId: 'user-unverified',
      email: 'unverified@example.com',
      emailVerified: false,
    },
    'token-nomember': {
      userId: 'user-nomember',
      email: 'nomember@example.com',
      emailVerified: true,
    },
    'token-suspended': {
      userId: 'user-suspended',
      email: 'suspended@example.com',
      emailVerified: true,
    },
    'token-pending': {
      userId: 'user-pending',
      email: 'pending@example.com',
      emailVerified: true,
    },
    'token-viewer': {
      userId: 'user-viewer',
      email: 'viewer@example.com',
      emailVerified: true,
    },
    'token-editor': {
      userId: 'user-editor',
      email: 'editor@example.com',
      emailVerified: true,
    },
    'token-admin': {
      userId: 'user-admin',
      email: 'admin@example.com',
      emailVerified: true,
    },
    'token-owner': {
      userId: 'user-owner',
      email: 'owner@example.com',
      emailVerified: true,
    },
  };

  const memberships: Record<
    string,
    Array<{
      workspaceId: string;
      role: 'Owner' | 'Admin' | 'Editor' | 'Viewer';
      status: 'Active' | 'Suspended' | 'Pending';
    }>
  > = {
    'user-nomember': [],
    'user-suspended': [
      { workspaceId: WS_ALPHA, role: 'Editor', status: 'Suspended' },
    ],
    'user-pending': [
      { workspaceId: WS_ALPHA, role: 'Editor', status: 'Pending' },
    ],
    'user-viewer': [{ workspaceId: WS_ALPHA, role: 'Viewer', status: 'Active' }],
    'user-editor': [{ workspaceId: WS_ALPHA, role: 'Editor', status: 'Active' }],
    'user-admin': [{ workspaceId: WS_ALPHA, role: 'Admin', status: 'Active' }],
    'user-owner': [{ workspaceId: WS_ALPHA, role: 'Owner', status: 'Active' }],
  };

  const verifyToken: TokenUserVerifier = async (token) => {
    if (token === 'token-expired') return null;
    if (token === 'token-boom') {
      throw new Error('Internal JWT signature verification failed');
    }
    return users[token] ?? null;
  };

  const resolveMembership: WorkspaceMembershipResolver = async ({
    userId,
    requestedWorkspaceId,
  }) => {
    if (requestedWorkspaceId && !isValidUuid(requestedWorkspaceId)) {
      return { ok: false, reason: 'invalid-workspace-id' };
    }

    const rows = memberships[userId] ?? [];
    if (requestedWorkspaceId) {
      const target = rows.find((row) => row.workspaceId === requestedWorkspaceId);
      if (!target) {
        return { ok: false, reason: 'forbidden-workspace' };
      }
      if (target.status !== 'Active') {
        return { ok: false, reason: 'inactive' };
      }
      return {
        ok: true,
        workspaceId: target.workspaceId,
        role: target.role,
        status: 'Active',
      };
    }

    const active = rows.find((row) => row.status === 'Active');
    if (!active) {
      if (rows.length > 0) {
        return { ok: false, reason: 'inactive' };
      }
      return { ok: false, reason: 'missing' };
    }

    return {
      ok: true,
      workspaceId: active.workspaceId,
      role: active.role,
      status: 'Active',
    };
  };

  let geminiCalls = 0;

  const router = createApiRouter({
    mode: 'production',
    allowDemoFallback: false,
    supabaseConfig: {
      status: 'configured',
      url: 'https://example.supabase.co',
      anonKey: 'anon-key',
    },
    verifyToken,
    resolveMembership,
    isGeminiConfigured: () => true,
    requestTimeoutMs: options?.geminiThrowTimeout ? 20 : 5000,
    rateLimiter: createBoundedRateLimiter({
      windowMs: 60_000,
      maxRequests: options?.rateMax ?? 20,
      maxEntries: 100,
    }),
    generateReply: async (contents, signal) => {
      geminiCalls += 1;
      if (options?.geminiThrowTimeout) {
        await new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        });
      }
      const last = contents[contents.length - 1]?.parts[0]?.text || '';
      return `Verified AI response: ${last}`;
    },
  });

  return {
    router,
    getGeminiCalls: () => geminiCalls,
  };
}

test('UUID and role helpers reject invalid identifiers and unknown roles', () => {
  assert.equal(isValidUuid(WS_ALPHA), true);
  assert.equal(isValidUuid('not-a-uuid'), false);
  assert.equal(normalizeWorkspaceRole('Owner'), 'Owner');
  assert.equal(normalizeWorkspaceRole('Admin'), 'Admin');
  assert.equal(normalizeWorkspaceRole('Editor'), 'Editor');
  assert.equal(normalizeWorkspaceRole('Viewer'), 'Viewer');
  assert.equal(normalizeWorkspaceRole('SuperAdmin'), null);
});

test('Public health route succeeds without secrets and unknown /api routes return 404', async () => {
  const { router } = buildTestApiRouter();
  await withApiServer(router, async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const body = (await healthRes.json()) as Record<string, unknown>;
    assert.deepEqual(body, { ok: true, mode: 'production' });

    const missingRes = await fetch(`${baseUrl}/api/nonexistent`);
    assert.equal(missingRes.status, 404);
  });
});

test('Authentication rejects missing, malformed, invalid, and expired tokens with sanitized 401 responses', async () => {
  const { router, getGeminiCalls } = buildTestApiRouter();
  await withApiServer(router, async (baseUrl) => {
    const protectedRequests: Array<{ url: string; method: string; body?: string }> = [
      { url: `${baseUrl}/api/auth/session`, method: 'GET' },
      { url: `${baseUrl}/api/workspace/context`, method: 'GET' },
      { url: `${baseUrl}/api/workspace/admin/status`, method: 'GET' },
      {
        url: `${baseUrl}/api/chat`,
        method: 'POST',
        body: JSON.stringify({ message: 'Hello' }),
      },
    ];

    for (const target of protectedRequests) {
      // Missing header
      const missingRes = await fetch(target.url, {
        method: target.method,
        headers: target.body ? { 'Content-Type': 'application/json' } : undefined,
        body: target.body,
      });
      assert.equal(missingRes.status, 401);

      // Malformed header
      const malformedRes = await fetch(target.url, {
        method: target.method,
        headers: {
          Authorization: 'Token abc123',
          ...(target.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: target.body,
      });
      assert.equal(malformedRes.status, 401);

      // Invalid/expired token
      const expiredRes = await fetch(target.url, {
        method: target.method,
        headers: {
          Authorization: 'Bearer token-expired',
          ...(target.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: target.body,
      });
      assert.equal(expiredRes.status, 401);

      // Throwing verifier never leaks internal details
      const boomRes = await fetch(target.url, {
        method: target.method,
        headers: {
          Authorization: 'Bearer token-boom',
          ...(target.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: target.body,
      });
      assert.equal(boomRes.status, 401);
      const boomBody = (await boomRes.json()) as { error: string };
      assert.equal(boomBody.error.includes('JWT signature'), false);
    }

    assert.equal(getGeminiCalls(), 0);
  });
});

test('Email verification is enforced on workspace and AI routes while /api/auth/session reports verification status', async () => {
  const { router, getGeminiCalls } = buildTestApiRouter();
  await withApiServer(router, async (baseUrl) => {
    const sessionRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: 'Bearer token-unverified' },
    });
    assert.equal(sessionRes.status, 200);
    const sessionData = (await sessionRes.json()) as {
      userId: string;
      emailVerified: boolean;
    };
    assert.equal(sessionData.userId, 'user-unverified');
    assert.equal(sessionData.emailVerified, false);

    const ctxRes = await fetch(`${baseUrl}/api/workspace/context`, {
      headers: { Authorization: 'Bearer token-unverified' },
    });
    assert.equal(ctxRes.status, 403);
    const ctxBody = (await ctxRes.json()) as { code: string };
    assert.equal(ctxBody.code, 'EMAIL_NOT_VERIFIED');

    const adminRes = await fetch(`${baseUrl}/api/workspace/admin/status`, {
      headers: { Authorization: 'Bearer token-unverified' },
    });
    assert.equal(adminRes.status, 403);

    const chatRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-unverified',
      },
      body: JSON.stringify({ message: 'Generate ad copy' }),
    });
    assert.equal(chatRes.status, 403);
    assert.equal(getGeminiCalls(), 0);
  });
});

test('Missing, suspended, pending memberships and cross-workspace access are rejected with 403', async () => {
  const { router, getGeminiCalls } = buildTestApiRouter();
  await withApiServer(router, async (baseUrl) => {
    for (const token of ['token-nomember', 'token-suspended', 'token-pending']) {
      const ctxRes = await fetch(`${baseUrl}/api/workspace/context`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(ctxRes.status, 403);

      const chatRes = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: 'Generate ad copy' }),
      });
      assert.equal(chatRes.status, 403);
    }

    // Cross-workspace access attempt by active Editor for workspace Beta (only member of Alpha)
    const crossCtxRes = await fetch(
      `${baseUrl}/api/workspace/context?workspaceId=${WS_BETA}`,
      {
        headers: { Authorization: 'Bearer token-editor' },
      }
    );
    assert.equal(crossCtxRes.status, 403);

    const crossChatRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-editor',
      },
      body: JSON.stringify({
        message: 'Generate post for another workspace',
        workspaceId: WS_BETA,
      }),
    });
    assert.equal(crossChatRes.status, 403);

    // Invalid workspaceId format -> 400
    const badWsRes = await fetch(
      `${baseUrl}/api/workspace/context?workspaceId=not-a-uuid`,
      {
        headers: { Authorization: 'Bearer token-editor' },
      }
    );
    assert.equal(badWsRes.status, 400);

    assert.equal(getGeminiCalls(), 0);
  });
});

test('RBAC enforces Viewer read-only, Editor AI access without Admin, and Owner/Admin privileges', async () => {
  const { router, getGeminiCalls } = buildTestApiRouter();
  await withApiServer(router, async (baseUrl) => {
    // Viewer can read workspace context -> 200
    const viewerCtx = await fetch(`${baseUrl}/api/workspace/context`, {
      headers: { Authorization: 'Bearer token-viewer' },
    });
    assert.equal(viewerCtx.status, 200);
    const viewerData = (await viewerCtx.json()) as {
      role: string;
      permissions: { canRead: boolean; canCreateContent: boolean; canManageWorkspace: boolean };
    };
    assert.equal(viewerData.role, 'Viewer');
    assert.equal(viewerData.permissions.canRead, true);
    assert.equal(viewerData.permissions.canCreateContent, false);
    assert.equal(viewerData.permissions.canManageWorkspace, false);

    // Viewer cannot call AI chat or admin status -> 403
    const viewerChat = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-viewer',
      },
      body: JSON.stringify({
        message: 'Write post',
        workspaceId: WS_ALPHA,
        role: 'Owner', // Client-spoofed role must be ignored
      }),
    });
    assert.equal(viewerChat.status, 403);
    assert.equal(getGeminiCalls(), 0);

    const viewerAdmin = await fetch(`${baseUrl}/api/workspace/admin/status`, {
      headers: { Authorization: 'Bearer token-viewer' },
    });
    assert.equal(viewerAdmin.status, 403);

    // Editor can read workspace context and generate AI content -> 200, but cannot access admin route -> 403
    const editorCtx = await fetch(`${baseUrl}/api/workspace/context`, {
      headers: { Authorization: 'Bearer token-editor' },
    });
    assert.equal(editorCtx.status, 200);

    const editorChat = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-editor',
      },
      body: JSON.stringify({
        message: 'Launch tagline',
        workspaceId: WS_ALPHA,
      }),
    });
    assert.equal(editorChat.status, 200);
    const chatJson = (await editorChat.json()) as { response: string };
    assert.equal(chatJson.response, 'Verified AI response: Launch tagline');
    assert.equal(getGeminiCalls(), 1);

    const editorAdmin = await fetch(`${baseUrl}/api/workspace/admin/status`, {
      headers: { Authorization: 'Bearer token-editor' },
    });
    assert.equal(editorAdmin.status, 403);

    // Admin and Owner can access admin status -> 200
    const adminRes = await fetch(`${baseUrl}/api/workspace/admin/status`, {
      headers: { Authorization: 'Bearer token-admin' },
    });
    assert.equal(adminRes.status, 200);

    const ownerRes = await fetch(`${baseUrl}/api/workspace/admin/status`, {
      headers: { Authorization: 'Bearer token-owner' },
    });
    assert.equal(ownerRes.status, 200);
  });
});

test('POST /api/chat rejects client-supplied apiKey and times out gracefully with 503', async () => {
  const { router } = buildTestApiRouter({ geminiThrowTimeout: true });
  await withApiServer(router, async (baseUrl) => {
    const keyInjectRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-editor',
      },
      body: JSON.stringify({
        message: 'Hello',
        apiKey: 'AIzaInjectedClientKeyValue1234567890',
      }),
    });
    assert.equal(keyInjectRes.status, 400);

    const timeoutRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-editor',
      },
      body: JSON.stringify({ message: 'Slow prompt' }),
    });
    assert.equal(timeoutRes.status, 503);
    const timeoutBody = (await timeoutRes.json()) as { error: string };
    assert.match(timeoutBody.error, /timed out/i);
  });
});

test('POST /api/chat enforces auth before body parsing, rejects conflicting workspaceId sources, and sets safe headers', async () => {
  const { router, getGeminiCalls } = buildTestApiRouter();
  await withApiServer(router, async (baseUrl) => {
    // Malformed JSON without auth must still return 401 (auth runs before JSON parser)
    const unauthMalformedRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-valid-json',
    });
    assert.equal(unauthMalformedRes.status, 401);
    assert.equal(unauthMalformedRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(unauthMalformedRes.headers.get('cache-control'), 'no-store');
    assert.equal(unauthMalformedRes.headers.get('access-control-allow-origin'), null);

    // Conflicting workspaceId in query vs body must return 400
    const conflictRes = await fetch(
      `${baseUrl}/api/chat?workspaceId=${WS_ALPHA}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-editor',
        },
        body: JSON.stringify({
          message: 'Conflicting workspace check',
          workspaceId: WS_BETA,
        }),
      }
    );
    assert.equal(conflictRes.status, 400);
    assert.equal(getGeminiCalls(), 0);
  });
});

test('Production API router strictly blocks demo fallback even if allowDemoFallback=true is passed', async () => {
  let geminiCalls = 0;
  const prodRouter = createApiRouter({
    mode: 'production',
    allowDemoFallback: true,
    supabaseConfig: { status: 'unconfigured' },
    isGeminiConfigured: () => true,
    generateReply: async () => {
      geminiCalls += 1;
      return 'Should never run in production';
    },
  });

  await withApiServer(prodRouter, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Bypass test' }),
    });
    assert.equal(res.status, 503);
    assert.equal(geminiCalls, 0);
  });
});

test('Membership resolvers order workspace_members by joined_at matching the database schema', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const middlewareSource = fs.readFileSync(
    path.resolve(process.cwd(), 'server/authMiddleware.ts'),
    'utf8'
  );
  const serviceSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/services/contentAssets.ts'),
    'utf8'
  );

  assert.match(middlewareSource, /\.from\('workspace_members'\)[\s\S]*?\.order\('joined_at'/);
  assert.doesNotMatch(middlewareSource, /\.from\('workspace_members'\)[\s\S]*?\.order\('created_at'/);
  assert.match(serviceSource, /\.from\('workspace_members'\)[\s\S]*?\.order\('joined_at'/);
  assert.doesNotMatch(serviceSource, /\.from\('workspace_members'\)[\s\S]*?\.order\('created_at'/);
});
