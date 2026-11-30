import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isDemoAppMode,
  isLiveAppMode,
  resolveAppMode,
  resolveModuleDataMode,
  shouldUseDemoFixtures,
} from './appMode';

test('resolveAppMode returns demo ONLY when Supabase is genuinely unconfigured', () => {
  const mode = resolveAppMode({
    isConfigured: false,
    loading: false,
    hasSession: false,
  });
  assert.equal(mode, 'demo');
  assert.equal(isDemoAppMode(mode), true);
  assert.equal(isLiveAppMode(mode), false);
  assert.equal(shouldUseDemoFixtures(mode), true);
  assert.equal(resolveModuleDataMode(mode), 'demo');

  // Even while loading, unconfigured environment stays demo
  assert.equal(
    resolveAppMode({ isConfigured: false, loading: true, hasSession: false }),
    'demo'
  );
});

test('resolveAppMode never falls back to demo when Supabase is configured', () => {
  const loadingMode = resolveAppMode({
    isConfigured: true,
    loading: true,
    hasSession: false,
  });
  assert.equal(loadingMode, 'live-loading');
  assert.equal(isDemoAppMode(loadingMode), false);
  assert.equal(isLiveAppMode(loadingMode), true);
  assert.equal(shouldUseDemoFixtures(loadingMode), false);
  assert.equal(resolveModuleDataMode(loadingMode), 'loading');

  const unauthMode = resolveAppMode({
    isConfigured: true,
    loading: false,
    hasSession: false,
  });
  assert.equal(unauthMode, 'live-unauthenticated');
  assert.equal(isDemoAppMode(unauthMode), false);
  assert.equal(isLiveAppMode(unauthMode), true);
  assert.equal(shouldUseDemoFixtures(unauthMode), false);
  assert.equal(resolveModuleDataMode(unauthMode), 'unauthenticated');

  const authMode = resolveAppMode({
    isConfigured: true,
    loading: false,
    hasSession: true,
  });
  assert.equal(authMode, 'live-authenticated');
  assert.equal(isDemoAppMode(authMode), false);
  assert.equal(isLiveAppMode(authMode), true);
  assert.equal(shouldUseDemoFixtures(authMode), false);
  assert.equal(resolveModuleDataMode(authMode), 'live');
});

test('resolveAppMode blocks demo fallback when allowDemo is false in production', () => {
  const prodUnconfigured = resolveAppMode({
    isConfigured: false,
    loading: false,
    hasSession: false,
    allowDemo: false,
  });
  assert.equal(prodUnconfigured, 'live-unauthenticated');
  assert.equal(isDemoAppMode(prodUnconfigured), false);
  assert.equal(isLiveAppMode(prodUnconfigured), true);
  assert.equal(shouldUseDemoFixtures(prodUnconfigured), false);
  assert.equal(resolveModuleDataMode(prodUnconfigured), 'unauthenticated');
});
