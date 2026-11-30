import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  evaluateRouteAccess,
  isUserEmailVerified,
  isValidAuthEmail,
  mapAuthErrorMessage,
  normalizeAuthEmail,
  validateOnboardingInput,
  validateOnboardingStep1,
  validatePasswordMatch,
  validatePasswordStrength,
} from './authUtils';

test('evaluateRouteAccess enforces auth when configured and allows Demo Mode only when unconfigured', () => {
  assert.equal(
    evaluateRouteAccess({ isConfigured: true, hasSession: false, loading: true }),
    'loading'
  );
  assert.equal(
    evaluateRouteAccess({ isConfigured: true, hasSession: false, loading: false }),
    'redirect-signin'
  );
  assert.equal(
    evaluateRouteAccess({ isConfigured: true, hasSession: true, loading: false }),
    'allow-authenticated'
  );
  assert.equal(
    evaluateRouteAccess({ isConfigured: false, hasSession: false, loading: false }),
    'allow-demo'
  );
  assert.equal(
    evaluateRouteAccess({
      isConfigured: true,
      hasSession: true,
      loading: false,
      emailVerified: false,
    }),
    'redirect-verify-email'
  );
  assert.equal(
    evaluateRouteAccess({
      isConfigured: true,
      hasSession: true,
      loading: false,
      emailVerified: true,
    }),
    'allow-authenticated'
  );
  assert.equal(
    evaluateRouteAccess({
      isConfigured: false,
      hasSession: false,
      loading: false,
      allowDemo: false,
    }),
    'redirect-signin'
  );
});

test('email and password validation helpers enforce normalization, format, strength, and confirmation match', () => {
  assert.equal(normalizeAuthEmail('  Alice@Example.COM '), 'alice@example.com');
  assert.equal(isValidAuthEmail('alice@example.com'), true);
  assert.equal(isValidAuthEmail('invalid-email'), false);

  assert.ok(validatePasswordStrength(''));
  assert.ok(validatePasswordStrength('short'));
  assert.equal(validatePasswordStrength('strongpass123'), null);

  assert.ok(validatePasswordMatch('strongpass123', 'mismatch'));
  assert.equal(validatePasswordMatch('strongpass123', 'strongpass123'), null);
});

test('onboarding validation enforces workspace name, industry, and description bounds', () => {
  const step1Bad = validateOnboardingStep1({
    name: 'A',
    industry: 'x'.repeat(121),
    description: '',
  });
  assert.ok(step1Bad.name);
  assert.ok(step1Bad.industry);

  const fullBad = validateOnboardingInput({
    name: 'Acme Studio',
    industry: 'Marketing',
    description: 'd'.repeat(2001),
  });
  assert.equal(fullBad.name, undefined);
  assert.ok(fullBad.description);

  const valid = validateOnboardingInput({
    name: 'Acme Studio',
    industry: 'Marketing',
    description: 'Full-service marketing team.',
  });
  assert.deepEqual(valid, {});
});

test('verified email and auth error mapping handle confirmed vs unconfirmed states accurately', () => {
  assert.equal(isUserEmailVerified(null), false);
  assert.equal(isUserEmailVerified({ email_confirmed_at: null }), false);
  assert.equal(
    isUserEmailVerified({ email_confirmed_at: '2026-11-28T00:00:00Z' }),
    true
  );

  assert.match(
    mapAuthErrorMessage('Please verify your email address', 'fallback'),
    /verify your email/i
  );
  assert.match(
    mapAuthErrorMessage('This invitation was issued for a different email address', 'fallback'),
    /different email address/i
  );
  assert.match(
    mapAuthErrorMessage('Invalid login credentials', 'fallback'),
    /incorrect email or password/i
  );
});

test('Phase 2 migration defines idempotent profile initialization, transactional onboarding RPC, and verified-email invitation checks', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/20261128050000_auth_onboarding_integrity.sql'
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');

  assert.match(sql, /create trigger trg_sync_profile_from_auth_user/i);
  assert.match(sql, /create or replace function public\.handle_auth_user_profile_sync\(\)/i);
  assert.match(sql, /create or replace function public\.complete_workspace_onboarding\(/i);
  assert.match(sql, /create or replace function public\.get_verified_auth_email\(\)/i);
  assert.match(sql, /email_confirmed_at is not null/i);
  assert.match(sql, /insert into public\.profiles[\s\S]*on conflict \(id\) do update/i);
  assert.match(sql, /for update;/i);
  assert.match(sql, /revoke all on function public\.complete_workspace_onboarding/i);
  assert.match(sql, /grant execute on function public\.complete_workspace_onboarding/i);
});
