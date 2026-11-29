import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCampaignSummary,
  filterAndSortCampaigns,
  getAllowedStatusTransitions,
  isValidStatusTransition,
  mapDbRowToCampaign,
  validateCampaignInput,
} from './campaignUtils';
import { Campaign } from '../types/campaign';

const sampleCampaigns: Campaign[] = [
  {
    id: 'c1',
    workspaceId: 'ws-1',
    createdBy: 'u-1',
    name: 'Autumn Launch',
    objective: 'Sales',
    channels: ['Instagram', 'Website'],
    status: 'Active',
    startDate: '2026-10-01',
    endDate: '2026-10-31',
    budget: 2500,
    description: 'Seasonal product push',
    updatedAt: '2026-10-20T10:00:00Z',
  },
  {
    id: 'c2',
    workspaceId: 'ws-1',
    createdBy: 'u-1',
    name: 'Brand Story',
    objective: 'Awareness',
    channels: ['LinkedIn'],
    status: 'Draft',
    startDate: '2026-11-10',
    endDate: '2026-11-30',
    budget: null,
    description: 'Founder narrative series',
    updatedAt: '2026-10-25T10:00:00Z',
  },
  {
    id: 'c3',
    workspaceId: 'ws-1',
    createdBy: 'u-1',
    name: 'Spring Recap',
    objective: 'Engagement',
    channels: ['Email'],
    status: 'Completed',
    startDate: '2026-09-01',
    endDate: '2026-09-15',
    budget: 800,
    description: 'Subscriber wrap-up',
    updatedAt: '2026-09-16T10:00:00Z',
  },
];

test('mapDbRowToCampaign converts Postgres row and numeric budget properly', () => {
  const mapped = mapDbRowToCampaign({
    id: 'row-1',
    workspace_id: 'ws-9',
    created_by: 'user-9',
    name: 'Winter Promo',
    objective: 'Sales',
    channels: ['Instagram', 'Email'],
    status: 'Scheduled',
    start_date: '2026-12-01',
    end_date: '2026-12-24',
    budget: '1500.50',
    description: 'Holiday campaign',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-05T00:00:00Z',
  });

  assert.equal(mapped.id, 'row-1');
  assert.equal(mapped.workspaceId, 'ws-9');
  assert.equal(mapped.budget, 1500.5);
  assert.deepEqual(mapped.channels, ['Instagram', 'Email']);
  assert.equal(mapped.isDemo, false);
});

test('filterAndSortCampaigns filters by search, status, channel and sorts properly', () => {
  const recent = filterAndSortCampaigns(sampleCampaigns, {
    search: '',
    statusFilter: 'All',
    channelFilter: 'All',
    sortBy: 'recent',
  });
  assert.deepEqual(recent.map((c) => c.id), ['c2', 'c1', 'c3']);

  const byStart = filterAndSortCampaigns(sampleCampaigns, {
    search: '',
    statusFilter: 'All',
    channelFilter: 'All',
    sortBy: 'startDate',
  });
  assert.deepEqual(byStart.map((c) => c.id), ['c3', 'c1', 'c2']);

  const filtered = filterAndSortCampaigns(sampleCampaigns, {
    search: 'seasonal',
    statusFilter: 'Active',
    channelFilter: 'Instagram',
    sortBy: 'name',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'c1');
});

test('status transitions enforce workflow rules and summary counts accurately', () => {
  assert.deepEqual(getAllowedStatusTransitions('Draft'), ['Scheduled', 'Active']);
  assert.deepEqual(getAllowedStatusTransitions('Completed'), []);
  assert.equal(isValidStatusTransition('Active', 'Completed'), true);
  assert.equal(isValidStatusTransition('Completed', 'Active'), false);

  const summary = computeCampaignSummary(sampleCampaigns);
  assert.deepEqual(summary, {
    total: 3,
    active: 1,
    draft: 1,
    completed: 1,
  });
});

test('validateCampaignInput rejects blank names, inverted dates, and negative budget', () => {
  const errors = validateCampaignInput({
    name: '   ',
    objective: 'Awareness',
    channels: ['Instagram'],
    status: 'Draft',
    startDate: '2026-11-20',
    endDate: '2026-11-10',
    budget: -100,
    description: '',
  });

  assert.ok(errors.name);
  assert.ok(errors.dates);
  assert.ok(errors.budget);
});
