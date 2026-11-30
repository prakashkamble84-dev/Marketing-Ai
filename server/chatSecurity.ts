import express, { NextFunction, Request, Response, Router } from 'express';
import {
  AuthExpressRequest,
  SupabaseServerConfigState,
  TokenUserVerifier,
  WorkspaceMembershipResolver,
  authenticateUser,
  createSupabaseUserVerifier,
  extractBearerToken,
  isValidUuid,
  requireActiveWorkspaceMember,
  requireVerifiedEmail,
  requireWorkspaceRole,
  resolveSupabaseServerConfig,
} from './authMiddleware';
import { ServerRuntimeMode, isGeminiApiKeyFormatValid } from './serverConfig';

export {
  extractBearerToken,
  resolveSupabaseServerConfig,
  type SupabaseServerConfigState,
};

export const CHAT_LIMITS = {
  MAX_MESSAGE_LENGTH: 2000,
  MAX_HISTORY_ITEMS: 20,
  MAX_HISTORY_PART_LENGTH: 4000,
  MAX_TOTAL_HISTORY_CHARS: 24000,
  RATE_LIMIT_WINDOW_MS: 60_000,
  RATE_LIMIT_MAX_REQUESTS: 15,
  RATE_LIMIT_MAX_ENTRIES: 5000,
  REQUEST_TIMEOUT_MS: 25_000,
} as const;

export interface SanitizedChatTurn {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

export interface ValidatedChatPayload {
  message: string;
  history: SanitizedChatTurn[];
  workspaceId?: string;
}

export class ChatUpstreamTimeoutError extends Error {
  constructor(message = 'AI service timed out. Please try again.') {
    super(message);
    this.name = 'ChatUpstreamTimeoutError';
  }
}

export function validateChatPayload(
  body: unknown
):
  | { ok: true; data: ValidatedChatPayload }
  | { ok: false; status: number; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      ok: false,
      status: 400,
      error: 'Request body must be a JSON object.',
    };
  }

  const record = body as Record<string, unknown>;

  if (
    record.apiKey !== undefined ||
    record.geminiApiKey !== undefined ||
    record.gemini_api_key !== undefined
  ) {
    return {
      ok: false,
      status: 400,
      error: 'Client-supplied API credentials are not permitted.',
    };
  }

  let validatedWorkspaceId: string | undefined;
  if (record.workspaceId !== undefined && record.workspaceId !== null) {
    if (typeof record.workspaceId !== 'string') {
      return {
        ok: false,
        status: 400,
        error: 'Invalid workspace identifier.',
      };
    }
    const trimmedWorkspaceId = record.workspaceId.trim();
    if (trimmedWorkspaceId) {
      if (!isValidUuid(trimmedWorkspaceId)) {
        return {
          ok: false,
          status: 400,
          error: 'Invalid workspace identifier.',
        };
      }
      validatedWorkspaceId = trimmedWorkspaceId;
    }
  }

  if (typeof record.message !== 'string') {
    return {
      ok: false,
      status: 400,
      error: 'A text message is required.',
    };
  }

  const trimmedMessage = record.message.trim();
  if (!trimmedMessage) {
    return {
      ok: false,
      status: 400,
      error: 'Message cannot be empty.',
    };
  }

  if (trimmedMessage.length > CHAT_LIMITS.MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      status: 400,
      error: `Message exceeds the maximum length of ${CHAT_LIMITS.MAX_MESSAGE_LENGTH} characters.`,
    };
  }

  const rawHistory = record.history;
  if (rawHistory !== undefined && rawHistory !== null && !Array.isArray(rawHistory)) {
    return {
      ok: false,
      status: 400,
      error: 'Conversation history must be an array.',
    };
  }

  const historyList = Array.isArray(rawHistory) ? rawHistory : [];
  if (historyList.length > CHAT_LIMITS.MAX_HISTORY_ITEMS) {
    return {
      ok: false,
      status: 400,
      error: `Conversation history cannot exceed ${CHAT_LIMITS.MAX_HISTORY_ITEMS} messages.`,
    };
  }

  const sanitizedHistory: SanitizedChatTurn[] = [];
  let totalHistoryChars = 0;

  for (const item of historyList) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return {
        ok: false,
        status: 400,
        error: 'Each history entry must be an object.',
      };
    }

    const entry = item as Record<string, unknown>;
    if (entry.role !== 'user' && entry.role !== 'model') {
      return {
        ok: false,
        status: 400,
        error: 'History entries may only use "user" or "model" roles.',
      };
    }

    if (!Array.isArray(entry.parts) || entry.parts.length === 0 || entry.parts.length > 4) {
      return {
        ok: false,
        status: 400,
        error: 'Each history entry must include valid text parts.',
      };
    }

    const sanitizedParts: Array<{ text: string }> = [];
    for (const part of entry.parts) {
      if (!part || typeof part !== 'object' || Array.isArray(part)) {
        return {
          ok: false,
          status: 400,
          error: 'History message parts must be objects.',
        };
      }

      const partKeys = Object.keys(part as Record<string, unknown>);
      if (partKeys.length !== 1 || partKeys[0] !== 'text') {
        return {
          ok: false,
          status: 400,
          error: 'History message parts may only contain text content.',
        };
      }

      const partText = (part as Record<string, unknown>).text;
      if (typeof partText !== 'string') {
        return {
          ok: false,
          status: 400,
          error: 'History message part text must be a string.',
        };
      }

      const cleanText = partText.trim();
      if (!cleanText) {
        return {
          ok: false,
          status: 400,
          error: 'History message parts cannot be empty.',
        };
      }

      if (cleanText.length > CHAT_LIMITS.MAX_HISTORY_PART_LENGTH) {
        return {
          ok: false,
          status: 400,
          error: `History message exceeds maximum length of ${CHAT_LIMITS.MAX_HISTORY_PART_LENGTH} characters.`,
        };
      }

      totalHistoryChars += cleanText.length;
      if (totalHistoryChars > CHAT_LIMITS.MAX_TOTAL_HISTORY_CHARS) {
        return {
          ok: false,
          status: 400,
          error: 'Total conversation history size exceeds the allowed limit.',
        };
      }

      sanitizedParts.push({ text: cleanText });
    }

    sanitizedHistory.push({
      role: entry.role,
      parts: sanitizedParts,
    });
  }

  return {
    ok: true,
    data: {
      message: trimmedMessage,
      history: sanitizedHistory,
      ...(validatedWorkspaceId ? { workspaceId: validatedWorkspaceId } : {}),
    },
  };
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface RateLimiter {
  check: (key: string, now?: number) => {
    allowed: boolean;
    remaining: number;
    retryAfterSeconds: number;
  };
  size: () => number;
}

export function createBoundedRateLimiter(options?: {
  windowMs?: number;
  maxRequests?: number;
  maxEntries?: number;
}): RateLimiter {
  const windowMs = options?.windowMs ?? CHAT_LIMITS.RATE_LIMIT_WINDOW_MS;
  const maxRequests = options?.maxRequests ?? CHAT_LIMITS.RATE_LIMIT_MAX_REQUESTS;
  const maxEntries = options?.maxEntries ?? CHAT_LIMITS.RATE_LIMIT_MAX_ENTRIES;
  const buckets = new Map<string, RateLimitBucket>();

  function pruneExpired(now: number) {
    for (const [k, bucket] of buckets.entries()) {
      if (bucket.resetAt <= now) {
        buckets.delete(k);
      }
    }
  }

  return {
    check(key: string, now: number = Date.now()) {
      const existing = buckets.get(key);

      if (existing && existing.resetAt > now) {
        if (existing.count >= maxRequests) {
          return {
            allowed: false,
            remaining: 0,
            retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
          };
        }

        existing.count += 1;
        buckets.delete(key);
        buckets.set(key, existing);

        return {
          allowed: true,
          remaining: Math.max(0, maxRequests - existing.count),
          retryAfterSeconds: 0,
        };
      }

      if (existing) {
        buckets.delete(key);
      }

      if (buckets.size >= maxEntries) {
        pruneExpired(now);
      }

      while (buckets.size >= maxEntries) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey === undefined) break;
        buckets.delete(oldestKey);
      }

      buckets.set(key, {
        count: 1,
        resetAt: now + windowMs,
      });

      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - 1),
        retryAfterSeconds: 0,
      };
    },
    size() {
      return buckets.size;
    },
  };
}

export function createSupabaseTokenVerifier(
  url: string,
  anonKey: string
): TokenUserVerifier {
  return createSupabaseUserVerifier(url, anonKey);
}

export type ChatGenerator = (
  contents: SanitizedChatTurn[],
  signal?: AbortSignal
) => Promise<string>;

export interface ChatRouterDeps {
  mode?: ServerRuntimeMode;
  supabaseConfig?: SupabaseServerConfigState;
  verifyToken?: TokenUserVerifier;
  resolveMembership?: WorkspaceMembershipResolver;
  isGeminiConfigured?: () => boolean;
  generateReply?: ChatGenerator;
  rateLimiter?: RateLimiter;
  allowDemoFallback?: boolean;
  requestTimeoutMs?: number;
}

async function generateWithTimeout(
  generateReply: ChatGenerator,
  contents: SanitizedChatTurn[],
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new ChatUpstreamTimeoutError());
    }, timeoutMs);
  });

  try {
    return await Promise.race([
      generateReply(contents, controller.signal),
      timeoutPromise,
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export function createChatRouter(deps: ChatRouterDeps = {}): Router {
  const router = Router();
  const rateLimiter = deps.rateLimiter ?? createBoundedRateLimiter();
  const isExplicitProduction =
    deps.mode === 'production' || process.env.NODE_ENV === 'production';
  const allowDemoFallback = isExplicitProduction
    ? false
    : (deps.allowDemoFallback ?? true);
  const requestTimeoutMs = deps.requestTimeoutMs ?? CHAT_LIMITS.REQUEST_TIMEOUT_MS;

  const getSupabaseConfig = () =>
    deps.supabaseConfig ?? resolveSupabaseServerConfig();

  const jsonParser = express.json({ limit: '32kb' });

  router.post(
    '/api/chat',
    authenticateUser({
      getSupabaseConfig,
      verifyToken: deps.verifyToken,
      allowDemoWhenUnconfigured: allowDemoFallback,
    }),
    requireVerifiedEmail,
    (req: Request, res: Response, next: NextFunction) => {
      jsonParser(req, res, (err: unknown) => {
        if (!err) {
          next();
          return;
        }
        const status =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: number }).status)
            : 400;
        if (status === 413) {
          res.status(413).json({ error: 'Request payload is too large.' });
          return;
        }
        res.status(400).json({ error: 'Invalid JSON request body.' });
      });
    },
    requireActiveWorkspaceMember({
      getSupabaseConfig,
      resolveMembership: deps.resolveMembership,
    }),
    requireWorkspaceRole(['Owner', 'Admin', 'Editor']),
    async (req: AuthExpressRequest, res: Response) => {
      try {
        const auth = req.auth;
        const workspaceAuth = req.workspaceAuth;

        if (!auth || !workspaceAuth) {
          res.status(401).json({
            error: 'Authentication required. Please sign in and try again.',
          });
          return;
        }

        const rateLimitKey = auth.isDemo
          ? `demo:${req.ip || req.socket?.remoteAddress || 'demo-client'}`
          : `user:${auth.userId}`;

        const rateStatus = rateLimiter.check(rateLimitKey);
        if (!rateStatus.allowed) {
          res.setHeader('Retry-After', String(rateStatus.retryAfterSeconds));
          res.status(429).json({
            error: 'Rate limit exceeded. Please wait before sending more messages.',
          });
          return;
        }

        const validation = validateChatPayload(req.body);
        if (validation.ok === false) {
          res.status(validation.status).json({ error: validation.error });
          return;
        }

        const geminiReady = deps.isGeminiConfigured
          ? deps.isGeminiConfigured()
          : isGeminiApiKeyFormatValid(process.env.GEMINI_API_KEY || '');

        if (!geminiReady || !deps.generateReply) {
          res.status(503).json({
            error: 'AI assistant is not configured on the server.',
          });
          return;
        }

        const contents: SanitizedChatTurn[] = [
          ...validation.data.history,
          { role: 'user', parts: [{ text: validation.data.message }] },
        ];

        const replyText = (
          await generateWithTimeout(
            deps.generateReply,
            contents,
            requestTimeoutMs
          )
        ).trim();

        if (!replyText) {
          res.status(502).json({
            error: 'AI assistant returned an empty response. Please try again.',
          });
          return;
        }

        res.json({
          response: replyText,
          history: [
            ...contents,
            { role: 'model', parts: [{ text: replyText }] },
          ],
        });
      } catch (err) {
        if (
          err instanceof ChatUpstreamTimeoutError ||
          (err instanceof Error && err.name === 'AbortError')
        ) {
          res.status(503).json({
            error: 'AI assistant request timed out. Please try again shortly.',
          });
          return;
        }

        const safeCode =
          err instanceof Error ? err.name : 'ChatHandlerError';
        console.error(`Chat endpoint error [${safeCode}]`);
        res.status(500).json({
          error: 'Unable to process chat request right now. Please try again later.',
        });
      }
    }
  );

  return router;
}
