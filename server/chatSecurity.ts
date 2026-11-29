import { createClient } from '@supabase/supabase-js';
import express, { Request, Response, NextFunction, Router } from 'express';

export const CHAT_LIMITS = {
  MAX_MESSAGE_LENGTH: 2000,
  MAX_HISTORY_ITEMS: 20,
  MAX_HISTORY_PART_LENGTH: 4000,
  MAX_TOTAL_HISTORY_CHARS: 24000,
  RATE_LIMIT_WINDOW_MS: 60_000,
  RATE_LIMIT_MAX_REQUESTS: 15,
  RATE_LIMIT_MAX_ENTRIES: 5000,
} as const;

export interface SanitizedChatTurn {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

export interface ValidatedChatPayload {
  message: string;
  history: SanitizedChatTurn[];
}

export type SupabaseServerConfigState =
  | { status: 'configured'; url: string; anonKey: string }
  | { status: 'unconfigured' }
  | { status: 'misconfigured'; reason: string };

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
        // Refresh insertion order for LRU eviction behavior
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

export type TokenVerifier = (token: string) => Promise<{ userId: string } | null>;

export function createSupabaseTokenVerifier(
  url: string,
  anonKey: string
): TokenVerifier {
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
    return { userId: data.user.id };
  };
}

export type ChatGenerator = (
  contents: SanitizedChatTurn[]
) => Promise<string>;

export interface ChatRouterDeps {
  supabaseConfig?: SupabaseServerConfigState;
  verifyToken?: TokenVerifier;
  isGeminiConfigured?: () => boolean;
  generateReply?: ChatGenerator;
  rateLimiter?: RateLimiter;
}

export function createChatRouter(deps: ChatRouterDeps = {}): Router {
  const router = Router();
  const rateLimiter = deps.rateLimiter ?? createBoundedRateLimiter();

  const jsonParser = express.json({ limit: '32kb' });

  router.post(
    '/api/chat',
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
    async (req: Request, res: Response) => {
      try {
        const supabaseConfig =
          deps.supabaseConfig ?? resolveSupabaseServerConfig();

        if (supabaseConfig.status === 'misconfigured') {
          res.status(503).json({
            error: 'Authentication service is not configured properly.',
          });
          return;
        }

        let rateLimitKey: string;

        if (supabaseConfig.status === 'configured') {
          const token = extractBearerToken(req.headers.authorization);
          if (!token) {
            res.status(401).json({
              error: 'Authentication required. Please sign in and try again.',
            });
            return;
          }

          const verifier =
            deps.verifyToken ??
            createSupabaseTokenVerifier(
              supabaseConfig.url,
              supabaseConfig.anonKey
            );

          let verifiedUser: { userId: string } | null = null;
          try {
            verifiedUser = await verifier(token);
          } catch {
            res.status(401).json({
              error: 'Invalid or expired authentication session.',
            });
            return;
          }

          if (!verifiedUser) {
            res.status(401).json({
              error: 'Invalid or expired authentication session.',
            });
            return;
          }

          rateLimitKey = `user:${verifiedUser.userId}`;
        } else {
          const clientIp = req.ip || req.socket?.remoteAddress || 'demo-client';
          rateLimitKey = `demo:${clientIp}`;
        }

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
          : Boolean(process.env.GEMINI_API_KEY?.trim());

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

        const replyText = (await deps.generateReply(contents)).trim();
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
