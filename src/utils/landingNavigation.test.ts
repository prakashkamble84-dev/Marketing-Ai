import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LANDING_NAV_ITEMS,
  normalizeSectionId,
  resolveScrollBehavior,
  scrollToLandingSection,
} from './landingNavigation';

test('LANDING_NAV_ITEMS exposes required top-bar section anchors', () => {
  assert.deepEqual(
    LANDING_NAV_ITEMS.map((item) => ({
      id: item.id,
      label: item.label,
      href: item.href,
    })),
    [
      { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
      { id: 'demo', label: 'Demo', href: '#demo' },
      { id: 'features', label: 'Features', href: '#features' },
    ]
  );
});

test('normalizeSectionId strips leading hash and whitespace', () => {
  assert.equal(normalizeSectionId('#demo'), 'demo');
  assert.equal(normalizeSectionId(' features '), 'features');
  assert.equal(normalizeSectionId('#'), '');
});

test('resolveScrollBehavior honors prefers-reduced-motion', () => {
  assert.equal(resolveScrollBehavior(false), 'smooth');
  assert.equal(resolveScrollBehavior(true), 'auto');
});

test('scrollToLandingSection scrolls target into view with expected behavior', () => {
  const calls: Array<ScrollIntoViewOptions | undefined> = [];
  const found = scrollToLandingSection('#demo', {
    getElementById: (id) =>
      id === 'demo'
        ? {
            scrollIntoView: (options) => {
              calls.push(options);
            },
          }
        : null,
    prefersReducedMotion: () => false,
  });

  assert.equal(found, true);
  assert.deepEqual(calls, [{ behavior: 'smooth', block: 'start' }]);

  const reducedCalls: Array<ScrollIntoViewOptions | undefined> = [];
  const reducedFound = scrollToLandingSection('how-it-works', {
    getElementById: (id) =>
      id === 'how-it-works'
        ? {
            scrollIntoView: (options) => {
              reducedCalls.push(options);
            },
          }
        : null,
    prefersReducedMotion: () => true,
  });

  assert.equal(reducedFound, true);
  assert.deepEqual(reducedCalls, [{ behavior: 'auto', block: 'start' }]);
});

test('scrollToLandingSection returns false when target element is absent', () => {
  const found = scrollToLandingSection('#missing', {
    getElementById: () => null,
    prefersReducedMotion: () => false,
  });

  assert.equal(found, false);
});
