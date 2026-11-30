import assert from 'node:assert/strict';
import test from 'node:test';
import { PLATFORM_FEATURES } from './featuresData';

test('PLATFORM_FEATURES defines six balanced capabilities for a 3-column grid', () => {
  assert.equal(PLATFORM_FEATURES.length, 6);

  const ids = new Set(PLATFORM_FEATURES.map((f) => f.id));
  assert.equal(ids.size, 6);

  assert.deepEqual(
    PLATFORM_FEATURES.slice(0, 3).map((f) => f.title),
    [
      'AI-Assisted Content Generation',
      'Campaign Management',
      'Advanced Analytics',
    ]
  );

  for (const feature of PLATFORM_FEATURES) {
    assert.ok(feature.moduleLabel.trim().length > 0);
    assert.ok(feature.title.trim().length > 0);
    assert.ok(feature.description.trim().length > 0);
    assert.ok(feature.highlight.trim().length > 0);
  }
});
