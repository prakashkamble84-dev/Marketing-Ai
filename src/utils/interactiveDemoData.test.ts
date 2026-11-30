import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEMO_AI_STUDIO_SAMPLE,
  DEMO_CALENDAR_ACTIVITIES,
  DEMO_CALENDAR_GRID,
  DEMO_CAMPAIGNS,
  DEMO_CONTENT_LIBRARY_ITEMS,
  DEMO_TABS,
  resolveNextDemoTab,
} from './interactiveDemoData';

test('DEMO_TABS defines all four product demo workflows in order', () => {
  assert.deepEqual(
    DEMO_TABS.map((t) => ({ id: t.id, label: t.label })),
    [
      { id: 'ai-studio', label: 'AI Studio' },
      { id: 'content-library', label: 'Content Library' },
      { id: 'campaigns', label: 'Campaigns' },
      { id: 'calendar', label: 'Marketing Calendar' },
    ]
  );
});

test('resolveNextDemoTab supports arrow keys, Home, End, and wrap-around navigation', () => {
  assert.equal(resolveNextDemoTab('ai-studio', 'ArrowRight'), 'content-library');
  assert.equal(resolveNextDemoTab('calendar', 'ArrowRight'), 'ai-studio');
  assert.equal(resolveNextDemoTab('ai-studio', 'ArrowLeft'), 'calendar');
  assert.equal(resolveNextDemoTab('campaigns', 'ArrowUp'), 'content-library');
  assert.equal(resolveNextDemoTab('campaigns', 'ArrowDown'), 'calendar');
  assert.equal(resolveNextDemoTab('campaigns', 'Home'), 'ai-studio');
  assert.equal(resolveNextDemoTab('ai-studio', 'End'), 'calendar');
  assert.equal(resolveNextDemoTab('ai-studio', 'Enter'), null);
});

test('sample datasets include required AI Studio, Content Library, Campaigns, and Calendar items', () => {
  assert.equal(
    DEMO_AI_STUDIO_SAMPLE.sampleBadge,
    'SAMPLE AI-GENERATED CONTENT'
  );
  assert.equal(DEMO_AI_STUDIO_SAMPLE.platform, 'Instagram');
  assert.equal(DEMO_CONTENT_LIBRARY_ITEMS.length, 4);
  assert.equal(DEMO_CAMPAIGNS.length, 2);
  assert.equal(DEMO_CAMPAIGNS[0].progress, 68);
  assert.equal(DEMO_CAMPAIGNS[1].progress, 32);
  assert.equal(DEMO_CALENDAR_ACTIVITIES.length, 3);
  assert.equal(DEMO_CALENDAR_GRID.length, 35);
});
