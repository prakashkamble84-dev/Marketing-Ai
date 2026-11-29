import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  applyMarkAllAsRead,
  applyMarkAsRead,
  assertValidUuid,
  computeUnreadCount,
  createDebouncedNotifier,
  filterNotificationsForRecipient,
  formatRelativeNotificationTime,
  getNotificationTargetRoute,
  isValidUuid,
  mapDbRowToNotification,
} from './notificationUtils';
import { AppNotification, NotificationDbRow } from '../types/notification';

test('mapDbRowToNotification maps snake_case row to AppNotification with isDemo=false', () => {
  const row: NotificationDbRow = {
    id: 'notif-1',
    workspace_id: 'ws-1',
    recipient_id: 'usr-1',
    actor_id: 'usr-2',
    type: 'campaign',
    title: 'Campaign status updated',
    message: 'Campaign "Q4 Launch" is now Active.',
    entity_type: 'campaign',
    entity_id: 'cmp-1',
    is_read: false,
    read_at: null,
    created_at: '2026-11-28T10:00:00.000Z',
    updated_at: '2026-11-28T10:00:00.000Z',
  };

  const mapped = mapDbRowToNotification(row);
  assert.equal(mapped.id, 'notif-1');
  assert.equal(mapped.workspaceId, 'ws-1');
  assert.equal(mapped.recipientId, 'usr-1');
  assert.equal(mapped.actorId, 'usr-2');
  assert.equal(mapped.type, 'campaign');
  assert.equal(mapped.entityType, 'campaign');
  assert.equal(mapped.entityId, 'cmp-1');
  assert.equal(mapped.isRead, false);
  assert.equal(mapped.isDemo, false);
});

test('filterNotificationsForRecipient enforces recipient and workspace isolation', () => {
  const records: AppNotification[] = [
    {
      id: 'n-own-ws',
      workspaceId: 'ws-1',
      recipientId: 'usr-1',
      actorId: 'usr-2',
      type: 'calendar',
      title: 'Content scheduled',
      message: 'Post scheduled.',
      entityType: 'calendar_event',
      entityId: 'evt-1',
      isRead: false,
      readAt: null,
      createdAt: '2026-11-28T12:00:00.000Z',
    },
    {
      id: 'n-other-user',
      workspaceId: 'ws-1',
      recipientId: 'usr-2',
      actorId: 'usr-1',
      type: 'campaign',
      title: 'Other user notification',
      message: 'Should never be visible to usr-1.',
      entityType: 'campaign',
      entityId: 'cmp-1',
      isRead: false,
      readAt: null,
      createdAt: '2026-11-28T13:00:00.000Z',
    },
    {
      id: 'n-other-ws-campaign',
      workspaceId: 'ws-2',
      recipientId: 'usr-1',
      actorId: 'usr-3',
      type: 'campaign',
      title: 'Other workspace campaign',
      message: 'Scoped to inactive workspace.',
      entityType: 'campaign',
      entityId: 'cmp-2',
      isRead: false,
      readAt: null,
      createdAt: '2026-11-28T14:00:00.000Z',
    },
    {
      id: 'n-invite-other-ws',
      workspaceId: 'ws-2',
      recipientId: 'usr-1',
      actorId: 'usr-3',
      type: 'invitation',
      title: 'Workspace invitation received',
      message: 'Invited to Workspace 2.',
      entityType: 'invitation',
      entityId: 'inv-2',
      isRead: false,
      readAt: null,
      createdAt: '2026-11-28T15:00:00.000Z',
    },
  ];

  const visible = filterNotificationsForRecipient(records, 'usr-1', 'ws-1');
  assert.deepEqual(
    visible.map((n) => n.id),
    ['n-invite-other-ws', 'n-own-ws']
  );

  const noWsVisible = filterNotificationsForRecipient(records, 'usr-1', null);
  assert.deepEqual(
    noWsVisible.map((n) => n.id),
    ['n-invite-other-ws']
  );
});

test('applyMarkAllAsRead is strictly scoped to intended workspace and recipient', () => {
  const initial: AppNotification[] = [
    {
      id: 'n-1',
      workspaceId: 'ws-1',
      recipientId: 'usr-1',
      actorId: null,
      type: 'team',
      title: 'Role updated',
      message: 'Promoted to Admin.',
      entityType: 'member',
      entityId: 'm-1',
      isRead: false,
      readAt: null,
      createdAt: '2026-11-28T10:00:00.000Z',
    },
    {
      id: 'n-2',
      workspaceId: 'ws-1',
      recipientId: 'usr-1',
      actorId: null,
      type: 'campaign',
      title: 'Campaign launched',
      message: 'Launched.',
      entityType: 'campaign',
      entityId: 'c-1',
      isRead: false,
      readAt: null,
      createdAt: '2026-11-28T11:00:00.000Z',
    },
    {
      id: 'n-invite-ws2',
      workspaceId: 'ws-2',
      recipientId: 'usr-1',
      actorId: null,
      type: 'invitation',
      title: 'Invited to Workspace 2',
      message: 'Pending invite.',
      entityType: 'invitation',
      entityId: 'inv-2',
      isRead: false,
      readAt: null,
      createdAt: '2026-11-28T11:30:00.000Z',
    },
    {
      id: 'n-3',
      workspaceId: 'ws-1',
      recipientId: 'usr-other',
      actorId: null,
      type: 'campaign',
      title: 'Foreign notification',
      message: 'Untouched.',
      entityType: 'campaign',
      entityId: 'c-2',
      isRead: false,
      readAt: null,
      createdAt: '2026-11-28T12:00:00.000Z',
    },
  ];

  assert.equal(computeUnreadCount(initial), 4);

  const afterSingle = applyMarkAsRead(
    initial,
    'n-1',
    'usr-1',
    '2026-11-28T12:30:00.000Z'
  );
  assert.equal(afterSingle[0].isRead, true);
  assert.equal(afterSingle[1].isRead, false);

  // Attempting to mark another user's notification read does nothing
  const unchangedForeign = applyMarkAsRead(afterSingle, 'n-3', 'usr-1');
  assert.equal(unchangedForeign[3].isRead, false);

  // Marking all read in ws-1 must NOT mark ws-2 invitation or usr-other notifications
  const afterAllWs1 = applyMarkAllAsRead(
    unchangedForeign,
    'usr-1',
    'ws-1',
    '2026-11-28T13:00:00.000Z'
  );
  assert.equal(afterAllWs1[0].isRead, true);
  assert.equal(afterAllWs1[1].isRead, true);
  assert.equal(afterAllWs1[2].isRead, false);
  assert.equal(afterAllWs1[3].isRead, false);

  // Without an active workspace, only invitation notifications for that recipient are marked
  const afterAllNoWs = applyMarkAllAsRead(
    afterAllWs1,
    'usr-1',
    null,
    '2026-11-28T13:05:00.000Z'
  );
  assert.equal(afterAllNoWs[2].isRead, true);
  assert.equal(afterAllNoWs[3].isRead, false);
});

test('UUID validation and debounced Realtime notifier behave reliably', async () => {
  assert.equal(
    isValidUuid('11111111-1111-4111-8111-111111111111'),
    true
  );
  assert.equal(isValidUuid('not-a-uuid'), false);
  assert.throws(() => assertValidUuid('bad-id', 'workspace'));

  let calls = 0;
  const notifier = createDebouncedNotifier(() => {
    calls += 1;
  }, 30);

  notifier.trigger();
  notifier.trigger();
  notifier.trigger();

  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(calls, 1);

  notifier.trigger();
  notifier.cancel();
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(calls, 1);
});

test('getNotificationTargetRoute and formatRelativeNotificationTime return expected targets and labels', () => {
  assert.equal(getNotificationTargetRoute({ type: 'invitation' }), '/team');
  assert.equal(getNotificationTargetRoute({ type: 'team' }), '/team');
  assert.equal(getNotificationTargetRoute({ type: 'campaign' }), '/campaigns');
  assert.equal(getNotificationTargetRoute({ type: 'calendar' }), '/calendar');

  const now = new Date('2026-11-28T12:00:00.000Z');
  assert.equal(formatRelativeNotificationTime('2026-11-28T11:59:30.000Z', now), 'Just now');
  assert.equal(formatRelativeNotificationTime('2026-11-28T11:45:00.000Z', now), '15m ago');
  assert.equal(formatRelativeNotificationTime('2026-11-28T09:00:00.000Z', now), '3h ago');
  assert.equal(formatRelativeNotificationTime('2026-11-26T12:00:00.000Z', now), '2d ago');
});

test('[Static SQL Audit] Phase 4 migration fixes post-invite signup notifications, workspace-scoped deduplication, and server timestamp controls', () => {
  const sql = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'supabase/migrations/20261128070000_notification_reliability.sql'
    ),
    'utf8'
  );

  assert.match(sql, /create trigger trg_notify_pending_invitations_on_auth_user/i);
  assert.match(sql, /notifications_workspace_recipient_dedupe_uidx/i);
  assert.match(sql, /on conflict \(workspace_id, recipient_id, dedupe_key\)/i);
  assert.match(sql, /clock_timestamp\(\)/i);
  assert.match(sql, /grant select, update \(is_read\), delete on public\.notifications to authenticated;/i);
  assert.match(sql, /create or replace function public\.mark_workspace_notifications_read\(/i);
  assert.match(sql, /new\.created_at is distinct from old\.created_at/i);
});
