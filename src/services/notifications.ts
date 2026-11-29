import { supabase } from '../lib/supabase';
import { AppNotification, NotificationDbRow } from '../types/notification';
import {
  assertValidUuid,
  createDebouncedNotifier,
  filterNotificationsForRecipient,
  isValidUuid,
  mapDbRowToNotification,
} from '../utils/notificationUtils';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
}

const NOTIFICATION_SELECT_COLUMNS =
  'id, workspace_id, recipient_id, actor_id, type, title, message, entity_type, entity_id, is_read, read_at, created_at, updated_at';

function validateOptionalWorkspaceId(workspaceId: string | null): string | null {
  if (workspaceId === null) return null;
  return assertValidUuid(workspaceId, 'workspace');
}

export async function listNotifications(
  userId: string,
  workspaceId: string | null
): Promise<AppNotification[]> {
  const client = requireSupabase();
  const safeUserId = assertValidUuid(userId, 'recipient');
  const safeWorkspaceId = validateOptionalWorkspaceId(workspaceId);

  let query = client
    .from('notifications')
    .select(NOTIFICATION_SELECT_COLUMNS)
    .eq('recipient_id', safeUserId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (safeWorkspaceId) {
    query = query.or(`workspace_id.eq.${safeWorkspaceId},type.eq.invitation`);
  } else {
    query = query.eq('type', 'invitation');
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message || 'Failed to load notifications.');
  }

  const mapped = ((data as NotificationDbRow[]) || []).map(
    mapDbRowToNotification
  );

  return filterNotificationsForRecipient(mapped, safeUserId, safeWorkspaceId);
}

export async function getUnreadNotificationCount(
  userId: string,
  workspaceId: string | null
): Promise<number> {
  const client = requireSupabase();
  const safeUserId = assertValidUuid(userId, 'recipient');
  const safeWorkspaceId = validateOptionalWorkspaceId(workspaceId);

  let query = client
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', safeUserId)
    .eq('is_read', false);

  if (safeWorkspaceId) {
    query = query.or(`workspace_id.eq.${safeWorkspaceId},type.eq.invitation`);
  } else {
    query = query.eq('type', 'invitation');
  }

  const { count, error } = await query;
  if (error) {
    throw new Error(error.message || 'Failed to load unread notification count.');
  }

  return count ?? 0;
}

export async function markNotificationAsRead(
  notificationId: string,
  userId: string
): Promise<AppNotification> {
  const client = requireSupabase();
  const safeNotificationId = assertValidUuid(notificationId, 'notification');
  const safeUserId = assertValidUuid(userId, 'recipient');

  // Server trigger sets read_at authoritatively
  const { data, error } = await client
    .from('notifications')
    .update({
      is_read: true,
    })
    .eq('id', safeNotificationId)
    .eq('recipient_id', safeUserId)
    .select(NOTIFICATION_SELECT_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to mark notification as read.');
  }

  return mapDbRowToNotification(data as NotificationDbRow);
}

export async function markAllNotificationsAsRead(
  userId: string,
  workspaceId: string | null
): Promise<void> {
  const client = requireSupabase();
  const safeUserId = assertValidUuid(userId, 'recipient');
  const safeWorkspaceId = validateOptionalWorkspaceId(workspaceId);

  let query = client
    .from('notifications')
    .update({
      is_read: true,
    })
    .eq('recipient_id', safeUserId)
    .eq('is_read', false);

  if (safeWorkspaceId) {
    // Strictly scoped to the active workspace so invitations for other workspaces remain unread
    query = query.eq('workspace_id', safeWorkspaceId);
  } else {
    query = query.eq('type', 'invitation');
  }

  const { error } = await query;
  if (error) {
    throw new Error(error.message || 'Failed to mark all notifications as read.');
  }
}

export async function deleteNotification(
  notificationId: string,
  userId: string
): Promise<void> {
  const client = requireSupabase();
  const safeNotificationId = assertValidUuid(notificationId, 'notification');
  const safeUserId = assertValidUuid(userId, 'recipient');

  const { error } = await client
    .from('notifications')
    .delete()
    .eq('id', safeNotificationId)
    .eq('recipient_id', safeUserId);

  if (error) {
    throw new Error(error.message || 'Failed to delete notification.');
  }
}

export function subscribeToUserNotifications(
  userId: string,
  onChange: () => void,
  debounceMs = 350
): () => void {
  if (!supabase || !isValidUuid(userId)) return () => {};

  const client = supabase;
  const safeUserId = userId.trim();
  const debounced = createDebouncedNotifier(onChange, debounceMs);

  const channel = client
    .channel(`notifications:${safeUserId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `recipient_id=eq.${safeUserId}`,
      },
      () => {
        debounced.trigger();
      }
    )
    .subscribe();

  return () => {
    debounced.cancel();
    client.removeChannel(channel);
  };
}
