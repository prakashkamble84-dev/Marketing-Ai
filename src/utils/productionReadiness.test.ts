import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  assertProductionAssetsReady,
  assertProductionServerConfigReady,
  isGeminiApiKeyFormatValid,
  resolveDistPaths,
  resolveServerMode,
  validateProductionServerConfig,
} from '../../server/serverConfig';

const ROOT_DIR = process.cwd();

function collectFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, out);
    } else if (entry.isFile()) {
      out.push(fullPath);
    }
  }
  return out;
}

test('resolveServerMode detects explicit NODE_ENV and compiled entry point', () => {
  assert.equal(resolveServerMode({ nodeEnv: 'production' }), 'production');
  assert.equal(resolveServerMode({ nodeEnv: 'development' }), 'development');
  assert.equal(
    resolveServerMode({ entryFilePath: '/app/dist/server.js' }),
    'production'
  );
  assert.equal(
    resolveServerMode({ entryFilePath: '/app/server.ts' }),
    'development'
  );
});

test('assertProductionAssetsReady throws clear guidance when dist/index.html is missing', () => {
  const { distDir, indexHtmlPath } = resolveDistPaths('/app/example');
  assert.equal(distDir, path.resolve('/app/example', 'dist'));
  assert.equal(indexHtmlPath, path.resolve('/app/example', 'dist', 'index.html'));

  assert.throws(
    () => assertProductionAssetsReady(indexHtmlPath, () => false),
    /Run "npm run build"/
  );
  assert.doesNotThrow(() =>
    assertProductionAssetsReady(indexHtmlPath, () => true)
  );
});

test('package.json build script produces dist/server.js matching start script', () => {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')
  ) as { scripts: Record<string, string> };

  assert.equal(pkg.scripts.dev, 'tsx server.ts');
  assert.match(pkg.scripts['build:client'], /vite build/);
  assert.match(pkg.scripts['build:server'], /--outfile=dist\/server\.js/);
  assert.match(pkg.scripts.build, /vite build/);
  assert.match(pkg.scripts.build, /build:server/);
  assert.equal(pkg.scripts.start, 'NODE_ENV=production node dist/server.js');
});

test('.env.example contains empty placeholders only with expected variable names and .gitignore excludes real env files', () => {
  const envExample = fs.readFileSync(
    path.join(ROOT_DIR, '.env.example'),
    'utf8'
  );
  const nonEmptyLines = envExample
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

  const varNames = nonEmptyLines.map((line) => {
    assert.match(line, /^[A-Z0-9_]+=$/);
    assert.doesNotMatch(line, /^VITE_GEMINI/i);
    assert.doesNotMatch(line, /SERVICE_ROLE/i);
    return line.slice(0, -1);
  });

  assert.deepEqual(varNames, [
    'VITE_SUPABASE_URL',
    'VITE_SUPABASE_ANON_KEY',
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'GEMINI_API_KEY',
    'APP_URL',
  ]);

  const gitignore = fs.readFileSync(
    path.join(ROOT_DIR, '.gitignore'),
    'utf8'
  );
  assert.match(gitignore, /^\.env$/m);
  assert.match(gitignore, /^\.env\*$/m);
  assert.match(gitignore, /^!\.env\.example$/m);
});

test('production server startup validation fails safely on missing or misassigned config without exposing values', () => {
  assert.doesNotThrow(() =>
    assertProductionServerConfigReady('development', {})
  );

  const missingResult = validateProductionServerConfig({
    mode: 'production',
    env: {},
  });
  assert.equal(missingResult.ok, false);
  assert.match(missingResult.message || '', /SUPABASE_URL/);
  assert.match(missingResult.message || '', /SUPABASE_ANON_KEY/);
  assert.match(missingResult.message || '', /GEMINI_API_KEY/);

  const leakedSecret = 'sb_secret_synthetic_never_expose_999';
  const misassignedGemini = validateProductionServerConfig({
    mode: 'production',
    env: {
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_ANON_KEY: 'public-anon-key-placeholder',
      GEMINI_API_KEY: leakedSecret,
    },
  });
  assert.equal(misassignedGemini.ok, false);
  assert.match(misassignedGemini.message || '', /GEMINI_API_KEY/);
  assert.equal((misassignedGemini.message || '').includes(leakedSecret), false);

  const demoAttempt = validateProductionServerConfig({
    mode: 'production',
    env: {
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_ANON_KEY: 'public-anon-key-placeholder',
      GEMINI_API_KEY: 'valid-gemini-server-key-placeholder',
      ALLOW_DEMO_MODE: 'true',
    },
  });
  assert.equal(demoAttempt.ok, false);
  assert.match(demoAttempt.message || '', /ALLOW_DEMO_MODE/);

  assert.equal(isGeminiApiKeyFormatValid('sb_secret_fake'), false);
  assert.equal(isGeminiApiKeyFormatValid('https://example.supabase.co'), false);
  assert.equal(
    isGeminiApiKeyFormatValid('eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.sig'),
    false
  );

  assert.doesNotThrow(() =>
    assertProductionServerConfigReady('production', {
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_ANON_KEY: 'public-anon-key-placeholder',
      GEMINI_API_KEY: 'AIzaSySyntheticTestServerKeyOnly',
    })
  );
});

test('workspace source files and built client assets contain no committed secret tokens or client-exposed server credentials', () => {
  const secretPatterns = [
    /\bsb_secret_[A-Za-z0-9_-]+/,
    /\bAIzaSy[0-9A-Za-z_-]{20,}/,
    /\beyJhbGciOi[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
  ];

  const sourceFiles = [
    ...collectFiles(path.join(ROOT_DIR, 'src')),
    ...collectFiles(path.join(ROOT_DIR, 'server')),
    ...collectFiles(path.join(ROOT_DIR, 'supabase')),
    path.join(ROOT_DIR, '.env.example'),
    path.join(ROOT_DIR, 'server.ts'),
  ].filter((filePath) => !filePath.endsWith('.test.ts'));

  for (const filePath of sourceFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    for (const pattern of secretPatterns) {
      assert.equal(
        pattern.test(content),
        false,
        `Unexpected secret-like literal found in ${path.relative(ROOT_DIR, filePath)}`
      );
    }

    if (filePath.startsWith(path.join(ROOT_DIR, 'src'))) {
      assert.equal(
        /VITE_GEMINI_API_KEY|GEMINI_API_KEY|SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY/.test(
          content
        ),
        false,
        `Forbidden server credential reference found in client source: ${path.relative(ROOT_DIR, filePath)}`
      );
    }
  }

  const distAssetsDir = path.join(ROOT_DIR, 'dist', 'assets');
  if (fs.existsSync(distAssetsDir)) {
    const bundleFiles = collectFiles(distAssetsDir).filter((f) =>
      f.endsWith('.js')
    );
    const forbiddenBundlePatterns = [
      /\bsb_secret_[A-Za-z0-9_-]+/,
      /\bAIzaSy[0-9A-Za-z_-]{20,}/,
    ];
    const jwtGlobalPattern =
      /\beyJhbGciOi[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;

    for (const bundlePath of bundleFiles) {
      const bundleContent = fs.readFileSync(bundlePath, 'utf8');
      for (const pattern of forbiddenBundlePatterns) {
        assert.equal(
          pattern.test(bundleContent),
          false,
          `Unexpected secret literal in client bundle: ${path.relative(ROOT_DIR, bundlePath)}`
        );
      }

      const bundleJwts = bundleContent.match(jwtGlobalPattern) || [];
      for (const jwt of bundleJwts) {
        const payload = JSON.parse(
          Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8')
        ) as { role?: unknown };
        assert.equal(
          payload.role,
          'anon',
          `Unexpected non-anon JWT role in client bundle: ${path.relative(ROOT_DIR, bundlePath)}`
        );
      }

      assert.equal(
        /SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY|VITE_GEMINI_API_KEY/.test(
          bundleContent
        ),
        false,
        `Server credential name found in client bundle: ${path.relative(ROOT_DIR, bundlePath)}`
      );
    }
  }
});

test('Supabase migrations maintain strict chronological order and Phase 3-4 security invariants', () => {
  const migrationsDir = path.join(ROOT_DIR, 'supabase', 'migrations');
  const files = fs.readdirSync(migrationsDir).sort();

  assert.deepEqual(files, [
    '20261109000000_init_schema.sql',
    '20261128000000_content_assets.sql',
    '20261128010000_campaigns.sql',
    '20261128020000_calendar_events.sql',
    '20261128030000_team_workspace.sql',
    '20261128040000_notifications.sql',
    '20261128050000_auth_onboarding_integrity.sql',
    '20261128060000_unified_rls_hardening.sql',
    '20261128070000_notification_reliability.sql',
    '20261128080000_onboarding_email_verification.sql',
  ]);

  const onboardingSql = fs.readFileSync(
    path.join(migrationsDir, '20261128050000_auth_onboarding_integrity.sql'),
    'utf8'
  );
  assert.match(onboardingSql, /complete_workspace_onboarding/i);
  assert.match(onboardingSql, /set search_path = public/i);

  const emailVerificationSql = fs.readFileSync(
    path.join(
      migrationsDir,
      '20261128080000_onboarding_email_verification.sql'
    ),
    'utf8'
  );
  assert.match(emailVerificationSql, /v_email_confirmed_at IS NULL/i);

  const rlsSql = fs.readFileSync(
    path.join(migrationsDir, '20261128060000_unified_rls_hardening.sql'),
    'utf8'
  );
  assert.match(rlsSql, /m\.status = 'Active'/i);
  assert.match(rlsSql, /protect_profile_membership_columns/i);

  const notifSql = fs.readFileSync(
    path.join(migrationsDir, '20261128070000_notification_reliability.sql'),
    'utf8'
  );
  assert.match(notifSql, /notify_pending_invitations_for_user/i);
  assert.match(notifSql, /mark_workspace_notifications_read/i);
  assert.match(notifSql, /notifications_workspace_recipient_dedupe_uidx/i);
});
