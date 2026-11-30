import { createClient } from '@supabase/supabase-js';
import { NextFunction, Request, Response } from 'express';
import { isPrivilegedOrInvalidSupabaseAnonKey } from './serverConfig';

export const WORKSPACE_ROLES = ['Owner', 'Admin', 'Editor', 'Viewer'] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export type SupabaseServerConfigState =
  | { status: 'configured'; url: string; anonKey: string }
  | { status: 'unconfigured' }
  | { status: 'misconfigured'; reason: string };

export interface AuthenticatedUserContext {
  userId: string;
  email: string | null;
  emailVerified: boolean;
  token: string;
  isDemo?: boolean;
}

export interface WorkspaceAuthContext {
  workspaceId: string;
  role: WorkspaceRole;
  status: 'Active';
}

export interface AuthExpressRequest extends Request {
  auth?: AuthenticatedUserContext;
  workspaceAuth?: WorkspaceAuthContext;
}

export interface VerifiedTokenUser {
  userId: string;
  email?: string | null;
  emailVerified: boolean;
}

export type TokenUserVerifier = (token: string) => Promise<VerifiedTokenUser | null>;

export type WorkspaceMembershipFailureReason =
  | 'invalid-workspace-id'
  | 'inactive'
  | 'missing'
  | 'forbidden-workspace'
  | 'misconfigured'
  | 'error';

export type WorkspaceMembershipResolution =
  | {
      ok: true;
      workspaceId: string;
      role: WorkspaceRole;
      status: 'Active';
    }
  | {
      ok: false;
      reason: WorkspaceMembershipFailureReason;
      message?: string;
    };

export type WorkspaceMembershipResolver = (params: {
  userId: string;
  token: string;
  requestedWorkspaceId?: string | null;
}) => Promise<WorkspaceMembershipResolution>;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function normalizeWorkspaceRole(value: unknown): WorkspaceRole | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return (WORKSPACE_ROLES as readonly string[]).includes(trimmed)
    ? (trimmed as WorkspaceRole)
    : null;
}

export function resolveSupabaseServerConfig(
  env: Record<string, string | undefined> = process.env
): SupabaseServerConfigState {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();

  if (!url && !anonKey) {
    return { status: 'unconfigured' };
  }

  if (!url || !anonKey || !/^https?:\/\//i.test(url)) {
    return {
      status: 'misconfigured',
      reason: 'Supabase authentication configuration is incomplete.',
    };
  }

  if (isPrivilegedOrInvalidSupabaseAnonKey(anonKey)) {
    return {
      status: 'misconfigured',
      reason:
        'Supabase anon key configuration is invalid or uses a privileged secret key.',
    };
  }

  return { status: 'configured', url, anonKey };
}

export function extractBearerToken(
  authorizationHeader: string | string[] | undefined
): string | null {
  if (typeof authorizationHeader !== 'string') return null;
  const trimmed = authorizationHeader.trim();
  if (!trimmed) return null;

  const match = /^Bearer\s+([^\s]+)$/i.exec(trimmed);
  if (!match) return null;

  const token = match[1].trim();
  if (!token || token.length > 8192) return null;
  return token;
}

export function createSupabaseUserVerifier(
  url: string,
  anonKey: string
): TokenUserVerifier {
  const client = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return async (token: string) => {
    const { data, error } = await client.auth.getUser(token);
    if (error || !data?.user?.id) {
      return null;
    }

    const emailVerified = Boolean(
      data.user.email_confirmed_at ||
        (data.user as { confirmed_at?: string | null }).confirmed_at
    );

    return {
      userId: data.user.id,
      email: data.user.email ?? null,
      emailVerified,
    };
  };
}

export function createSupabaseMembershipResolver(
  url: string,
  anonKey: string
): WorkspaceMembershipResolver {
  return async ({ userId, token, requestedWorkspaceId }) => {
    if (requestedWorkspaceId && !isValidUuid(requestedWorkspaceId)) {
      return {
        ok: false,
        reason: 'invalid-workspace-id',
        message: 'Invalid workspace identifier.',
      };
    }

    // Use the verified caller's JWT so all queries execute strictly under Supabase RLS.
    const authedClient = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    const { data: memberships, error: membersError } = await authedClient
      .from('workspace_members')
      .select('workspace_id, role, status')
      .eq('user_id', userId)
      .order('joined_at', { ascending: true });

    if (membersError) {
      return {
        ok: false,
        reason: 'error',
        message: 'Unable to verify workspace membership right now.',
      };
    }

    const rows = (memberships || []) as Array<{
      workspace_id: string;
      role: string;
      status: string;
    }>;

    const activeRows = rows.filter(
      (row) => row.status === 'Active' && normalizeWorkspaceRole(row.role) !== null
    );

    if (requestedWorkspaceId) {
      const normalizedRequestedId = requestedWorkspaceId.trim().toLowerCase();
      const target = rows.find(
        (row) => row.workspace_id.toLowerCase() === normalizedRequestedId
      );
      if (!target) {
        return {
          ok: false,
          reason: 'forbidden-workspace',
          message: 'You do not have active access to the requested workspace.',
        };
      }
      if (target.status !== 'Active') {
        return {
          ok: false,
          reason: 'inactive',
          message: 'Your workspace membership is suspended or inactive.',
        };
      }
      const role = normalizeWorkspaceRole(target.role);
      if (!role) {
        return {
          ok: false,
          reason: 'forbidden-workspace',
          message: 'Your workspace role does not permit access.',
        };
      }
      return {
        ok: true,
        workspaceId: target.workspace_id,
        role,
        status: 'Active',
      };
    }

    if (activeRows.length === 0) {
      if (rows.length > 0) {
        return {
          ok: false,
          reason: 'inactive',
          message: 'Your workspace membership is suspended or inactive.',
        };
      }
      return {
        ok: false,
        reason: 'missing',
        message: 'An active workspace membership is required to access this resource.',
      };
    }

    // Use profiles.workspace_id only as a tie-breaker among already-verified Active memberships.
    let selected = activeRows[0];
    if (activeRows.length > 1) {
      const { data: profile } = await authedClient
        .from('profiles')
        .select('workspace_id')
        .eq('id', userId)
        .maybeSingle();

      const preferredId = (profile as { workspace_id?: string | null } | null)
        ?.workspace_id;
      if (preferredId) {
        const matched = activeRows.find((row) => row.workspace_id === preferredId);
        if (matched) {
          selected = matched;
        }
      }
    }

    const role = normalizeWorkspaceRole(selected.role);
    if (!role) {
      return {
        ok: false,
        reason: 'missing',
        message: 'An active workspace membership is required to access this resource.',
      };
    }

    return {
      ok: true,
      workspaceId: selected.workspace_id,
      role,
      status: 'Active',
    };
  };
}

function extractCandidateWorkspaceId(
  req: Request
): { ok: true; value: string | null } | { ok: false; message: string } {
  const rawSources = [
    req.params?.workspaceId,
    req.query?.workspaceId,
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? (req.body as Record<string, unknown>).workspaceId
      : undefined,
  ];

  const resolvedIds = new Set<string>();

  for (const raw of rawSources) {
    if (raw === undefined || raw === null) continue;
    if (typeof raw !== 'string') {
      return { ok: false, message: 'Invalid workspace identifier.' };
    }
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (!isValidUuid(trimmed)) {
      return { ok: false, message: 'Invalid workspace identifier.' };
    }
    resolvedIds.add(trimmed.toLowerCase());
  }

  if (resolvedIds.size > 1) {
    return { ok: false, message: 'Conflicting workspace identifiers.' };
  }

  const [singleId] = Array.from(resolvedIds);
  return { ok: true, value: singleId ?? null };
}

export interface AuthenticateUserOptions {
  getSupabaseConfig?: () => SupabaseServerConfigState;
  verifyToken?: TokenUserVerifier;
  allowDemoWhenUnconfigured?: boolean;
}

export function authenticateUser(options: AuthenticateUserOptions = {}) {
  return async (
    req: AuthExpressRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const supabaseConfig = options.getSupabaseConfig
      ? options.getSupabaseConfig()
      : resolveSupabaseServerConfig();

    if (supabaseConfig.status === 'misconfigured') {
      res.status(503).json({
        error: 'Authentication service is not configured properly.',
      });
      return;
    }

    if (supabaseConfig.status === 'unconfigured') {
      if (options.allowDemoWhenUnconfigured) {
        req.auth = {
          userId: 'demo-user',
          email: null,
          emailVerified: true,
          token: '',
          isDemo: true,
        };
        next();
        return;
      }

      res.status(503).json({
        error: 'Authentication service is required and not configured.',
      });
      return;
    }

    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      res.status(401).json({
        error: 'Authentication required. Please sign in and try again.',
      });
      return;
    }

    const verifier =
      options.verifyToken ??
      createSupabaseUserVerifier(supabaseConfig.url, supabaseConfig.anonKey);

    let verified: VerifiedTokenUser | null = null;
    try {
      verified = await verifier(token);
    } catch {
      res.status(401).json({
        error: 'Invalid or expired authentication session.',
      });
      return;
    }

    if (!verified || !verified.userId) {
      res.status(401).json({
        error: 'Invalid or expired authentication session.',
      });
      return;
    }

    req.auth = {
      userId: verified.userId,
      email: verified.email ?? null,
      emailVerified: Boolean(verified.emailVerified),
      token,
    };

    next();
  };
}

export function requireVerifiedEmail(
  req: AuthExpressRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.auth) {
    res.status(401).json({
      error: 'Authentication required. Please sign in and try again.',
    });
    return;
  }

  if (req.auth.isDemo) {
    next();
    return;
  }

  if (req.auth.emailVerified !== true) {
    res.status(403).json({
      error: 'Please verify your email address before accessing workspace resources.',
      code: 'EMAIL_NOT_VERIFIED',
    });
    return;
  }

  next();
}

export interface RequireActiveWorkspaceMemberOptions {
  getSupabaseConfig?: () => SupabaseServerConfigState;
  resolveMembership?: WorkspaceMembershipResolver;
}

export function requireActiveWorkspaceMember(
  options: RequireActiveWorkspaceMemberOptions = {}
) {
  return async (
    req: AuthExpressRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    if (!req.auth) {
      res.status(401).json({
        error: 'Authentication required. Please sign in and try again.',
      });
      return;
    }

    if (req.auth.isDemo) {
      req.workspaceAuth = {
        workspaceId: 'demo-workspace',
        role: 'Owner',
        status: 'Active',
      };
      next();
      return;
    }

    const workspaceCandidate = extractCandidateWorkspaceId(req);
    if (workspaceCandidate.ok === false) {
      res.status(400).json({
        error: workspaceCandidate.message,
      });
      return;
    }

    let resolver = options.resolveMembership;
    if (!resolver) {
      const supabaseConfig = options.getSupabaseConfig
        ? options.getSupabaseConfig()
        : resolveSupabaseServerConfig();

      if (supabaseConfig.status !== 'configured') {
        res.status(503).json({
          error: 'Workspace authorization service is not configured properly.',
        });
        return;
      }

      resolver = createSupabaseMembershipResolver(
        supabaseConfig.url,
        supabaseConfig.anonKey
      );
    }

    let resolution: WorkspaceMembershipResolution;
    try {
      resolution = await resolver({
        userId: req.auth.userId,
        token: req.auth.token,
        requestedWorkspaceId: workspaceCandidate.value,
      });
    } catch {
      res.status(503).json({
        error: 'Unable to verify workspace membership right now.',
      });
      return;
    }

    if (!resolution.ok) {
      switch (resolution.reason) {
        case 'invalid-workspace-id':
          res.status(400).json({
            error: resolution.message || 'Invalid workspace identifier.',
          });
          return;
        case 'inactive':
          res.status(403).json({
            error:
              resolution.message ||
              'Your workspace membership is suspended or inactive.',
            code: 'MEMBERSHIP_INACTIVE',
          });
          return;
        case 'forbidden-workspace':
          res.status(403).json({
            error:
              resolution.message ||
              'You do not have active access to the requested workspace.',
            code: 'WORKSPACE_FORBIDDEN',
          });
          return;
        case 'missing':
          res.status(403).json({
            error:
              resolution.message ||
              'An active workspace membership is required to access this resource.',
            code: 'WORKSPACE_REQUIRED',
          });
          return;
        default:
          res.status(503).json({
            error:
              resolution.message ||
              'Unable to verify workspace membership right now.',
          });
          return;
      }
    }

    if (resolution.status !== 'Active') {
      res.status(403).json({
        error: 'Your workspace membership is suspended or inactive.',
        code: 'MEMBERSHIP_INACTIVE',
      });
      return;
    }

    req.workspaceAuth = {
      workspaceId: resolution.workspaceId,
      role: resolution.role,
      status: 'Active',
    };

    next();
  };
}

export function requireWorkspaceRole(allowedRoles: readonly WorkspaceRole[]) {
  return (
    req: AuthExpressRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.auth) {
      res.status(401).json({
        error: 'Authentication required. Please sign in and try again.',
      });
      return;
    }

    if (!req.workspaceAuth || req.workspaceAuth.status !== 'Active') {
      res.status(403).json({
        error: 'An active workspace membership is required to access this resource.',
        code: 'WORKSPACE_REQUIRED',
      });
      return;
    }

    if (!allowedRoles.includes(req.workspaceAuth.role)) {
      res.status(403).json({
        error: 'Your workspace role does not permit this action.',
        code: 'INSUFFICIENT_ROLE',
      });
      return;
    }

    next();
  };
}
