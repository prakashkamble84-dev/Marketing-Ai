import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  extractJwtRoleClaim,
  getClientAuthConfigFeedback,
  isClientDemoModeAllowed,
  isPrivilegedOrInvalidClientKey,
  isValidClientPublicKeyFormat,
  validateClientSupabaseConfig,
} from './envConfig';

function makeJwtWithRole(role: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString(
    'base64url'
  );
  const payload = Buffer.from(JSON.stringify({ role, iss: 'supabase' })).toString(
    'base64url'
  );
  return `${header}.${payload}.signature123`;
}

test('validateClientSupabaseConfig accepts valid anon JWT and publishable keys including quoted/padded values', () => {
  const anonJwt = makeJwtWithRole('anon');
  const validJwt = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: anonJwt,
  });
  assert.equal(validJwt.isConfigured, true);
  assert.equal(validJwt.url, 'https://example.supabase.co');
  assert.equal(validJwt.anonKey, anonJwt);
  assert.equal(validJwt.errorCode, null);

  const publishableKey = 'sb_publishable_synthetic_public_key_123456';
  const validPublishable = validateClientSupabaseConfig({
    url: ' "https://example.supabase.co/" ',
    anonKey: ` '${publishableKey}' `,
  });
  assert.equal(validPublishable.isConfigured, true);
  assert.equal(validPublishable.url, 'https://example.supabase.co');
  assert.equal(validPublishable.anonKey, publishableKey);
  assert.equal(validPublishable.errorCode, null);
  assert.equal(isValidClientPublicKeyFormat(publishableKey), true);
  assert.equal(isValidClientPublicKeyFormat(anonJwt), true);
});

test('validateClientSupabaseConfig rejects secret/privileged keys without leaking values', () => {
  const serviceRoleJwt = makeJwtWithRole('service_role');
  assert.equal(extractJwtRoleClaim(serviceRoleJwt), 'service_role');
  assert.equal(isPrivilegedOrInvalidClientKey(serviceRoleJwt), true);

  const rejectedJwt = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: serviceRoleJwt,
  });
  assert.equal(rejectedJwt.isConfigured, false);
  assert.equal(rejectedJwt.errorCode, 'privileged-key-disallowed');
  assert.equal(rejectedJwt.errorMessage?.includes(serviceRoleJwt), false);

  const adminJwt = makeJwtWithRole('supabase_admin');
  const rejectedAdmin = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: adminJwt,
  });
  assert.equal(rejectedAdmin.isConfigured, false);
  assert.equal(rejectedAdmin.errorCode, 'privileged-key-disallowed');

  const secretLike = 'sb_secret_synthetic_test_only_12345';
  const rejectedSecret = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: secretLike,
  });
  assert.equal(rejectedSecret.isConfigured, false);
  assert.equal(rejectedSecret.errorCode, 'privileged-key-disallowed');
  assert.equal(rejectedSecret.errorMessage?.includes(secretLike), false);

  const mgmtLike = 'sbp_synthetic_management_token_12345';
  const rejectedMgmt = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: mgmtLike,
  });
  assert.equal(rejectedMgmt.isConfigured, false);
  assert.equal(rejectedMgmt.errorCode, 'privileged-key-disallowed');
  assert.equal(rejectedMgmt.errorMessage?.includes(mgmtLike), false);

  const geminiLike = 'AIzaSySyntheticTestKeyOnly1234567890';
  const rejectedGemini = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: geminiLike,
  });
  assert.equal(rejectedGemini.isConfigured, false);
  assert.equal(rejectedGemini.errorCode, 'privileged-key-disallowed');
  assert.equal(rejectedGemini.errorMessage?.includes(geminiLike), false);
});

test('validateClientSupabaseConfig distinguishes missing URL, missing key, invalid URL, and invalid key format', () => {
  const anonJwt = makeJwtWithRole('anon');

  const bothMissing = validateClientSupabaseConfig({});
  assert.equal(bothMissing.isConfigured, false);
  assert.equal(bothMissing.errorCode, 'missing');

  const missingUrl = validateClientSupabaseConfig({
    url: 'undefined',
    anonKey: anonJwt,
  });
  assert.equal(missingUrl.isConfigured, false);
  assert.equal(missingUrl.errorCode, 'missing-url');

  const invalidUrl = validateClientSupabaseConfig({
    url: 'example.supabase.co',
    anonKey: anonJwt,
  });
  assert.equal(invalidUrl.isConfigured, false);
  assert.equal(invalidUrl.errorCode, 'invalid-url');

  const missingKey = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: 'null',
  });
  assert.equal(missingKey.isConfigured, false);
  assert.equal(missingKey.errorCode, 'missing-key');

  const invalidKey = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: 'not-a-valid-supabase-key',
  });
  assert.equal(invalidKey.isConfigured, false);
  assert.equal(invalidKey.errorCode, 'invalid-key-format');
  assert.equal(
    invalidKey.errorMessage?.includes('not-a-valid-supabase-key'),
    false
  );
});

test('getClientAuthConfigFeedback provides shared user-safe production messages and distinct Sign In vs Sign Up copy', () => {
  const missingConfig = validateClientSupabaseConfig({});
  const signInProd = getClientAuthConfigFeedback({
    config: missingConfig,
    isDemoAllowed: false,
    action: 'signin',
  });
  const signUpProd = getClientAuthConfigFeedback({
    config: missingConfig,
    isDemoAllowed: false,
    action: 'signup',
  });

  assert.equal(signInProd.isAvailable, false);
  assert.equal(signInProd.showDemoModeLink, false);
  assert.equal(signInProd.showDevEnvHint, false);
  assert.doesNotMatch(
    signInProd.bannerMessage || '',
    /Account registration is unavailable/i
  );
  assert.doesNotMatch(signInProd.bannerMessage || '', /VITE_SUPABASE_/);
  assert.match(
    signInProd.bannerMessage || '',
    /Authentication service is unavailable/i
  );

  assert.equal(signUpProd.isAvailable, false);
  assert.equal(signUpProd.showDemoModeLink, false);
  assert.equal(signUpProd.showDevEnvHint, false);
  assert.doesNotMatch(signUpProd.bannerMessage || '', /VITE_SUPABASE_/);
  assert.match(
    signUpProd.bannerMessage || '',
    /Account registration is unavailable/i
  );

  const invalidKeyConfig = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: 'bad-key',
  });
  const invalidKeySignUp = getClientAuthConfigFeedback({
    config: invalidKeyConfig,
    isDemoAllowed: false,
    action: 'signup',
  });
  assert.equal(invalidKeySignUp.errorCode, 'invalid-key-format');
  assert.match(
    invalidKeySignUp.bannerMessage || '',
    /public client key is invalid/i
  );
  assert.doesNotMatch(invalidKeySignUp.bannerMessage || '', /bad-key/);

  const validConfig = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: makeJwtWithRole('anon'),
  });
  const available = getClientAuthConfigFeedback({
    config: validConfig,
    isDemoAllowed: false,
    action: 'signin',
  });
  assert.equal(available.isAvailable, true);
  assert.equal(available.bannerMessage, null);
  assert.equal(available.submitErrorMessage, null);
});

test('SignIn, SignUp, AuthContext, ForgotPassword, VerifyEmail, and netlify.toml share the canonical config selector', () => {
  const root = process.cwd();
  for (const relPath of [
    'src/context/AuthContext.tsx',
    'src/components/auth/SignIn.tsx',
    'src/components/auth/SignUp.tsx',
    'src/components/auth/ForgotPassword.tsx',
    'src/components/auth/VerifyEmail.tsx',
  ]) {
    const content = fs.readFileSync(path.join(root, relPath), 'utf8');
    assert.match(content, /clientSupabaseConfig/);
    assert.match(content, /getClientAuthConfigFeedback/);
  }

  const signInContent = fs.readFileSync(
    path.join(root, 'src/components/auth/SignIn.tsx'),
    'utf8'
  );
  assert.doesNotMatch(signInContent, /Account registration is unavailable/i);

  const netlifyToml = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
  assert.match(netlifyToml, /command\s*=\s*"npm run build:client"/);
  assert.match(netlifyToml, /publish\s*=\s*"dist"/);
  assert.match(netlifyToml, /to\s*=\s*"\/index\.html"/);
  assert.match(netlifyToml, /status\s*=\s*200/);
});

test('isClientDemoModeAllowed returns true only in explicit development mode', () => {
  assert.equal(isClientDemoModeAllowed({ DEV: true, PROD: false }), true);
  assert.equal(isClientDemoModeAllowed({ DEV: false, PROD: true }), false);
  assert.equal(isClientDemoModeAllowed({ DEV: true, PROD: true }), false);
  assert.equal(isClientDemoModeAllowed({}), false);
  assert.equal(isClientDemoModeAllowed(undefined), false);
});
