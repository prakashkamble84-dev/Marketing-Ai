import { Router, Response } from 'express';
import {
  AuthExpressRequest,
  SupabaseServerConfigState,
  TokenUserVerifier,
  WorkspaceMembershipResolver,
  authenticateUser,
  requireActiveWorkspaceMember,
  requireVerifiedEmail,
  requireWorkspaceRole,
  resolveSupabaseServerConfig,
} from './authMiddleware';
import {
  ChatGenerator,
  RateLimiter,
  createChatRouter,
} from './chatSecurity';
import { ServerRuntimeMode } from './serverConfig';

export interface ApiRouterDeps {
  mode: ServerRuntimeMode;
  supabaseConfig?: SupabaseServerConfigState;
  verifyToken?: TokenUserVerifier;
  resolveMembership?: WorkspaceMembershipResolver;
  isGeminiConfigured?: () => boolean;
  generateReply?: ChatGenerator;
  rateLimiter?: RateLimiter;
  allowDemoFallback?: boolean;
  requestTimeoutMs?: number;
}

export function createApiRouter(deps: ApiRouterDeps): Router {
  const router = Router();
  const allowDemoFallback =
    deps.mode === 'production'
      ? false
      : (deps.allowDemoFallback ?? true);

  const getSupabaseConfig = () =>
    deps.supabaseConfig ?? resolveSupabaseServerConfig();

  router.use('/api', (_req, res: Response, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Public health check: exposes only status and server mode (zero secrets or config values).
  router.get('/api/health', (_req, res: Response) => {
    res.json({ ok: true, mode: deps.mode });
  });

  // Authenticated-user route: validates Bearer token via Supabase and returns verified identity only.
  router.get(
    '/api/auth/session',
    authenticateUser({
      getSupabaseConfig,
      verifyToken: deps.verifyToken,
      allowDemoWhenUnconfigured: false,
    }),
    (req: AuthExpressRequest, res: Response) => {
      const auth = req.auth!;
      res.json({
        userId: auth.userId,
        email: auth.email,
        emailVerified: auth.emailVerified,
      });
    }
  );

  // Verified + active workspace member read route (Owner, Admin, Editor, Viewer).
  router.get(
    '/api/workspace/context',
    authenticateUser({
      getSupabaseConfig,
      verifyToken: deps.verifyToken,
      allowDemoWhenUnconfigured: false,
    }),
    requireVerifiedEmail,
    requireActiveWorkspaceMember({
      getSupabaseConfig,
      resolveMembership: deps.resolveMembership,
    }),
    requireWorkspaceRole(['Owner', 'Admin', 'Editor', 'Viewer']),
    (req: AuthExpressRequest, res: Response) => {
      const auth = req.auth!;
      const workspaceAuth = req.workspaceAuth!;
      res.json({
        userId: auth.userId,
        workspaceId: workspaceAuth.workspaceId,
        role: workspaceAuth.role,
        status: workspaceAuth.status,
        permissions: {
          canRead: true,
          canCreateContent: workspaceAuth.role !== 'Viewer',
          canManageWorkspace:
            workspaceAuth.role === 'Owner' || workspaceAuth.role === 'Admin',
        },
      });
    }
  );

  // Verified + active workspace admin route (Owner, Admin only).
  router.get(
    '/api/workspace/admin/status',
    authenticateUser({
      getSupabaseConfig,
      verifyToken: deps.verifyToken,
      allowDemoWhenUnconfigured: false,
    }),
    requireVerifiedEmail,
    requireActiveWorkspaceMember({
      getSupabaseConfig,
      resolveMembership: deps.resolveMembership,
    }),
    requireWorkspaceRole(['Owner', 'Admin']),
    (req: AuthExpressRequest, res: Response) => {
      const workspaceAuth = req.workspaceAuth!;
      res.json({
        workspaceId: workspaceAuth.workspaceId,
        role: workspaceAuth.role,
        adminAccess: true,
      });
    }
  );

  // Verified + active workspace content creation AI route (Owner, Admin, Editor).
  router.use(
    createChatRouter({
      mode: deps.mode,
      supabaseConfig: deps.supabaseConfig,
      verifyToken: deps.verifyToken,
      resolveMembership: deps.resolveMembership,
      isGeminiConfigured: deps.isGeminiConfigured,
      generateReply: deps.generateReply,
      rateLimiter: deps.rateLimiter,
      allowDemoFallback,
      requestTimeoutMs: deps.requestTimeoutMs,
    })
  );

  router.use('/api', (_req, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  return router;
}
