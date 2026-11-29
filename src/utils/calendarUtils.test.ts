import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortCalendarEvents,
  formatLocalDate,
  getMonthGridDays,
  getWeekDays,
  groupEventsByDate,
  mapDbRowToCalendarEvent,
  parseLocalDate,
  validateCalendarEventInput,
} from './calendarUtils';
import { CalendarEvent, CalendarEventDbRow, CalendarEventFormInput } from '../types/calendarEvent';

test('mapDbRowToCalendarEvent maps snake_case row to CalendarEvent with isDemo=false', () => {
  const row: CalendarEventDbRow = {
    id: 'evt-1',
    workspace_id: 'ws-1',
    created_by: 'usr-1',
    title: 'Holiday Launch Reel',
    description: 'Short product teaser reel',
    event_type: 'Video',
    channel: 'Instagram',
    scheduled_date: '2026-11-18',
    scheduled_time: '09:30',
    status: 'Scheduled',
    campaign_id: 'cmp-1',
    content_asset_id: 'ast-1',
    created_at: '2026-11-01T10:00:00.000Z',
    updated_at: '2026-11-02T10:00:00.000Z',
  };

  const mapped = mapDbRowToCalendarEvent(row);
  assert.equal(mapped.id, 'evt-1');
  assert.equal(mapped.workspaceId, 'ws-1');
  assert.equal(mapped.createdBy, 'usr-1');
  assert.equal(mapped.title, 'Holiday Launch Reel');
  assert.equal(mapped.description, 'Short product teaser reel');
  assert.equal(mapped.type, 'Video');
  assert.equal(mapped.channel, 'Instagram');
  assert.equal(mapped.date, '2026-11-18');
  assert.equal(mapped.time, '09:30');
  assert.equal(mapped.status, 'Scheduled');
  assert.equal(mapped.campaignId, 'cmp-1');
  assert.equal(mapped.contentAssetId, 'ast-1');
  assert.equal(mapped.isDemo, false);
});

test('parseLocalDate and formatLocalDate handle valid dates, leap years, and invalid inputs without UTC shift', () => {
  const valid = parseLocalDate('2024-02-29');
  assert.ok(valid);
  assert.equal(formatLocalDate(valid), '2024-02-29');

  const normal = parseLocalDate('2026-11-15');
  assert.ok(normal);
  assert.equal(normal.getFullYear(), 2026);
  assert.equal(normal.getMonth(), 10);
  assert.equal(normal.getDate(), 15);
  assert.equal(formatLocalDate(normal), '2026-11-15');

  assert.equal(parseLocalDate('2025-02-29'), null);
  assert.equal(parseLocalDate('2026-13-01'), null);
  assert.equal(parseLocalDate('2026-11-31'), null);
  assert.equal(parseLocalDate('not-a-date'), null);
});

test('getMonthGridDays and getWeekDays generate full calendar grids spanning boundaries', () => {
  const anchor = parseLocalDate('2026-11-15')!;
  const monthDays = getMonthGridDays(anchor);
  assert.equal(monthDays.length % 7, 0);
  assert.equal(formatLocalDate(monthDays[0]), '2026-11-01');
  assert.equal(formatLocalDate(monthDays[monthDays.length - 1]), '2026-12-05');

  const weekDays = getWeekDays(parseLocalDate('2026-11-04')!);
  assert.equal(weekDays.length, 7);
  assert.equal(formatLocalDate(weekDays[0]), '2026-11-01');
  assert.equal(formatLocalDate(weekDays[6]), '2026-11-07');
});

test('validateCalendarEventInput validates required fields, time format, and linked workspace records', () => {
  const baseInput: CalendarEventFormInput = {
    title: 'Launch Post',
    description: 'Details',
    type: 'Social Post',
    channel: 'Instagram',
    date: '2026-11-20',
    time: '14:00',
    status: 'Scheduled',
    campaignId: 'cmp-valid',
    contentAssetId: 'ast-valid',
  };

  const validCampaigns = new Set(['cmp-valid']);
  const validAssets = new Set(['ast-valid']);

  assert.deepEqual(
    validateCalendarEventInput(baseInput, validCampaigns, validAssets),
    {}
  );

  const emptyTitleErrors = validateCalendarEventInput({ ...baseInput, title: '   ' });
  assert.ok(emptyTitleErrors.title);

  const invalidDateErrors = validateCalendarEventInput({ ...baseInput, date: '2025-02-29' });
  assert.ok(invalidDateErrors.date);

  const invalidTimeErrors = validateCalendarEventInput({ ...baseInput, time: '25:99' });
  assert.ok(invalidTimeErrors.time);

  const crossWorkspaceCampaign = validateCalendarEventInput(
    { ...baseInput, campaignId: 'cmp-other-ws' },
    validCampaigns,
    validAssets
  );
  assert.equal(
    crossWorkspaceCampaign.links,
    'Selected campaign does not belong to the active workspace.'
  );

  const crossWorkspaceAsset = validateCalendarEventInput(
    { ...baseInput, contentAssetId: 'ast-other-ws' },
    validCampaigns,
    validAssets
  );
  assert.equal(
    crossWorkspaceAsset.links,
    'Selected content asset does not belong to the active workspace.'
  );
});

test('filterAndSortCalendarEvents and groupEventsByDate filter accurately and sort chronologically', () => {
  const sampleEvents: CalendarEvent[] = [
    {
      id: '3',
      workspaceId: 'ws-1',
      createdBy: 'u-1',
      title: 'Evening Email Blast',
      description: 'Newsletter send',
      type: 'Email',
      channel: 'Email',
      date: '2026-11-20',
      time: '18:00',
      status: 'Scheduled',
      campaignId: null,
      contentAssetId: null,
    },
    {
      id: '1',
      workspaceId: 'ws-1',
      createdBy: 'u-1',
      title: 'Morning Reel',
      description: 'Product teaser',
      type: 'Video',
      channel: 'Instagram',
      date: '2026-11-18',
      time: '09:00',
      status: 'Draft',
      campaignId: 'cmp-1',
      contentAssetId: null,
    },
    {
      id: '2',
      workspaceId: 'ws-1',
      createdBy: 'u-1',
      title: 'Unscheduled-Time Post',
      description: 'No exact time set',
      type: 'Social Post',
      channel: 'Instagram',
      date: '2026-11-18',
      time: '',
      status: 'Scheduled',
      campaignId: null,
      contentAssetId: null,
    },
    {
      id: '4',
      workspaceId: 'ws-1',
      createdBy: 'u-1',
      title: 'Afternoon Reel',
      description: 'Follow-up teaser',
      type: 'Video',
      channel: 'Instagram',
      date: '2026-11-18',
      time: '14:30',
      status: 'Scheduled',
      campaignId: null,
      contentAssetId: null,
    },
  ];

  const allSorted = filterAndSortCalendarEvents(sampleEvents, {
    search: '',
    channelFilter: 'All',
    typeFilter: 'All',
    statusFilter: 'All',
  });
  assert.deepEqual(
    allSorted.map((e) => e.id),
    ['1', '4', '2', '3']
  );

  const filtered = filterAndSortCalendarEvents(sampleEvents, {
    search: 'teaser',
    channelFilter: 'Instagram',
    typeFilter: 'Video',
    statusFilter: 'Scheduled',
  });
  assert.deepEqual(
    filtered.map((e) => e.id),
    ['4']
  );

  const grouped = groupEventsByDate(allSorted);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].date, '2026-11-18');
  assert.deepEqual(
    grouped[0].events.map((e) => e.id),
    ['1', '4', '2']
  );
  assert.equal(grouped[1].date, '2026-11-20');
  assert.deepEqual(
    grouped[1].events.map((e) => e.id),
    ['3']
  );
});
