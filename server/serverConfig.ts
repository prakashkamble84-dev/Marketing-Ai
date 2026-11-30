import fs from 'node:fs';
import path from 'node:path';

export type ServerRuntimeMode = 'production' | 'development';

export interface ProductionConfigValidationResult {
  ok: boolean;
  missing: string[];
  invalid: string[];
  message: string | null;
}

function decodeJwtRoleClaim(token: string): string | null {
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;

  try {
    const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
    const payload = JSON.parse(payloadJson) as Record<string, unknown>;
    return typeof payload.role === 'string'
      ? payload.role.trim().toLowerCase()
      : null;
  } catch {
    return null;
  }
}

export function isPrivilegedOrInvalidSupabaseAnonKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed) return false;

  if (/^sb_secret_/i.test(trimmed)) return true;
  if (/^AIza[0-9A-Za-z_-]{10,}/.test(trimmed)) return true;

  const role = decodeJwtRoleClaim(trimmed);
  if (role === 'service_role' || role === 'supabase_admin') {
    return true;
  }

  return false;
}

export function isGeminiApiKeyFormatValid(apiKey: string): boolean {
  const trimmed = apiKey.trim();
  if (!trimmed) return false;
  if (/\s/.test(trimmed)) return false;
  if (/^sb_(secret|publishable)_/i.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  if (/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(trimmed)) {
    return false;
  }
  return true;
}

export function resolveServerMode(params: {
  nodeEnv?: string;
  entryFilePath?: string;
}): ServerRuntimeMode {
  const normalizedEnv = (params.nodeEnv || '').trim().toLowerCase();
  if (normalizedEnv === 'production') {
    return 'production';
  }
  if (normalizedEnv === 'development') {
    return 'development';
  }

  // If invoked directly from compiled dist/server.js without NODE_ENV set, treat as production
  if (params.entryFilePath) {
    const normalizedPath = params.entryFilePath.replace(/\\/g, '/');
    if (
      normalizedPath.endsWith('/dist/server.js') ||
      normalizedPath.endsWith('/dist/server.mjs')
    ) {
      return 'production';
    }
  }

  return 'development';
}

export function validateProductionServerConfig(params: {
  mode: ServerRuntimeMode;
  env?: Record<string, string | undefined>;
}): ProductionConfigValidationResult {
  if (params.mode !== 'production') {
    return {
      ok: true,
      missing: [],
      invalid: [],
      message: null,
    };
  }

  const env = params.env ?? process.env;
  const missing: string[] = [];
  const invalid: string[] = [];

  const demoFlag = (env.ALLOW_DEMO_MODE || env.DEMO_MODE || '')
    .trim()
    .toLowerCase();
  if (demoFlag === 'true' || demoFlag === '1') {
    invalid.push('ALLOW_DEMO_MODE (demo mode is forbidden in production)');
  }

  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
  if (!supabaseUrl) {
    missing.push('SUPABASE_URL (or VITE_SUPABASE_URL)');
  } else if (!/^https?:\/\//i.test(supabaseUrl)) {
    invalid.push('SUPABASE_URL (must be a valid http/https URL)');
  }

  const supabaseAnonKey = (
    env.SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!supabaseAnonKey) {
    missing.push('SUPABASE_ANON_KEY (or VITE_SUPABASE_ANON_KEY)');
  } else if (isPrivilegedOrInvalidSupabaseAnonKey(supabaseAnonKey)) {
    invalid.push(
      'SUPABASE_ANON_KEY (must be a public anon key, never a secret or service_role key)'
    );
  }

  const geminiApiKey = (env.GEMINI_API_KEY || '').trim();
  if (!geminiApiKey) {
    missing.push('GEMINI_API_KEY');
  } else if (!isGeminiApiKeyFormatValid(geminiApiKey)) {
    invalid.push(
      'GEMINI_API_KEY (must contain a valid Google Gemini API key, not a Supabase key or URL)'
    );
  }

  if (missing.length === 0 && invalid.length === 0) {
    return {
      ok: true,
      missing,
      invalid,
      message: null,
    };
  }

  const parts: string[] = [];
  if (missing.length > 0) {
    parts.push(`Missing required production configuration: ${missing.join(', ')}.`);
  }
  if (invalid.length > 0) {
    parts.push(`Invalid production configuration: ${invalid.join(', ')}.`);
  }
  parts.push(
    'Production server startup aborted to prevent unauthenticated or demo fallback.'
  );

  return {
    ok: false,
    missing,
    invalid,
    message: parts.join(' '),
  };
}

export function assertProductionServerConfigReady(
  mode: ServerRuntimeMode,
  env: Record<string, string | undefined> = process.env
): void {
  const result = validateProductionServerConfig({ mode, env });
  if (!result.ok && result.message) {
    throw new Error(result.message);
  }
}

export function resolveDistPaths(cwd: string = process.cwd()): {
  distDir: string;
  indexHtmlPath: string;
} {
  const distDir = path.resolve(cwd, 'dist');
  return {
    distDir,
    indexHtmlPath: path.join(distDir, 'index.html'),
  };
}

export function assertProductionAssetsReady(
  indexHtmlPath: string,
  existsSyncFn: (filePath: string) => boolean = fs.existsSync
): void {
  if (!existsSyncFn(indexHtmlPath)) {
    throw new Error(
      `Production client bundle not found at "${indexHtmlPath}". Run "npm run build" before starting the production server.`
    );
  }
}
