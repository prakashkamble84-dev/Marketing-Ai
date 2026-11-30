import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractJwtRoleClaim,
  isClientDemoModeAllowed,
  isPrivilegedOrInvalidClientKey,
  validateClientSupabaseConfig,
} from './envConfig';

function makeJwtWithRole(role: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString(
    'base64url'
  );
  const payload = Buffer.from(JSON.stringify({ role, iss: 'supabase' })).toString(
    'base64url'
  );
  return `${header}.${payload}.signature`;
}

test('validateClientSupabaseConfig accepts valid anon key and rejects privileged or invalid keys without leaking values', () => {
  const anonJwt = makeJwtWithRole('anon');
  const valid = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: anonJwt,
  });
  assert.equal(valid.isConfigured, true);
  assert.equal(valid.errorCode, null);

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

  const secretLike = 'sb_secret_synthetic_test_only_12345';
  const rejectedSecret = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: secretLike,
  });
  assert.equal(rejectedSecret.isConfigured, false);
  assert.equal(rejectedSecret.errorCode, 'privileged-key-disallowed');
  assert.equal(rejectedSecret.errorMessage?.includes(secretLike), false);

  const geminiLike = 'AIzaSySyntheticTestKeyOnly1234567890';
  const rejectedGemini = validateClientSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: geminiLike,
  });
  assert.equal(rejectedGemini.isConfigured, false);
  assert.equal(rejectedGemini.errorCode, 'privileged-key-disallowed');
  assert.equal(rejectedGemini.errorMessage?.includes(geminiLike), false);
});

test('isClientDemoModeAllowed returns true only in explicit development mode', () => {
  assert.equal(isClientDemoModeAllowed({ DEV: true, PROD: false }), true);
  assert.equal(isClientDemoModeAllowed({ DEV: false, PROD: true }), false);
  assert.equal(isClientDemoModeAllowed({ DEV: true, PROD: true }), false);
  assert.equal(isClientDemoModeAllowed({}), false);
  assert.equal(isClientDemoModeAllowed(undefined), false);
});
