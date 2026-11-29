import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAssetSummary,
  filterAndSortAssets,
  mapDbRowToContentAsset,
} from './assetFilters';
import { ContentAsset } from '../types/contentAsset';

const sampleAssets: ContentAsset[] = [
  {
    id: '1',
    workspaceId: 'ws-a',
    createdBy: 'u-1',
    title: 'Beta Launch Video',
    description: 'Short product walkthrough',
    type: 'Videos',
    status: 'Draft',
    content: 'Watch how it works in 15 seconds.',
    platform: 'TikTok',
    date: '2026-10-20',
    updatedAt: '2026-10-20T10:00:00Z',
  },
  {
    id: '2',
    workspaceId: 'ws-a',
    createdBy: 'u-1',
    title: 'Alpha Campaign Banner',
    description: 'Hero header for autumn launch',
    type: 'Banners',
    status: 'Published',
    content: 'New collection is live now.',
    platform: 'Website',
    date: '2026-10-28',
    updatedAt: '2026-10-28T10:00:00Z',
  },
  {
    id: '3',
    workspaceId: 'ws-a',
    createdBy: 'u-1',
    title: 'Morning Coffee Social',
    description: 'Carousel post for espresso blend',
    type: 'Social Posts',
    status: 'Ready',
    content: 'Freshly roasted every Tuesday.',
    platform: 'Instagram',
    date: '2026-10-25',
    updatedAt: '2026-10-25T10:00:00Z',
  },
];

test('mapDbRowToContentAsset maps snake_case database row to ContentAsset', () => {
  const mapped = mapDbRowToContentAsset({
    id: 'asset-99',
    workspace_id: 'ws-123',
    created_by: 'user-456',
    title: 'Holiday Promo',
    description: 'Winter sale copy',
    type: 'Ads',
    status: 'Ready',
    content: 'Save 20% this weekend.',
    platform: 'Instagram',
    created_at: '2026-11-01T08:00:00Z',
    updated_at: '2026-11-10T12:30:00Z',
  });

  assert.equal(mapped.id, 'asset-99');
  assert.equal(mapped.workspaceId, 'ws-123');
  assert.equal(mapped.createdBy, 'user-456');
  assert.equal(mapped.date, '2026-11-10');
  assert.equal(mapped.isDemo, false);
});

test('filterAndSortAssets combines search, type, status, and sorting', () => {
  const recent = filterAndSortAssets(sampleAssets, {
    search: '',
    typeFilter: 'All',
    statusFilter: 'All',
    sortBy: 'recent',
  });
  assert.deepEqual(recent.map((a) => a.id), ['2', '3', '1']);

  const byName = filterAndSortAssets(sampleAssets, {
    search: '',
    typeFilter: 'All',
    statusFilter: 'All',
    sortBy: 'name',
  });
  assert.deepEqual(byName.map((a) => a.title), [
    'Alpha Campaign Banner',
    'Beta Launch Video',
    'Morning Coffee Social',
  ]);

  const filtered = filterAndSortAssets(sampleAssets, {
    search: 'instagram',
    typeFilter: 'Social Posts',
    statusFilter: 'Ready',
    sortBy: 'recent',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, '3');
});

test('computeAssetSummary counts total, ready/published, and drafts accurately', () => {
  const summary = computeAssetSummary(sampleAssets);
  assert.deepEqual(summary, {
    total: 3,
    readyToPublish: 2,
    drafts: 1,
  });
});
