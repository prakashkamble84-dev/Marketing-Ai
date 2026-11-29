import { AppNotification, NotificationDbRow } from '../types/notification';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function assertValidUuid(value: unknown, label: string): string {
  if (!isValidUuid(value)) {
    throw new Error(`Invalid ${label} identifier.`);
  }
  return value.trim();
}

export function mapDbRowToNotification(
  row: NotificationDbRow
): AppNotification {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    recipientId: row.recipient_id,
    actorId: row.actor_id ?? null,
    type: row.type,
    title: row.title,
    message: row.message,
    entityType: row.entity_type ?? null,
    entityId: row.entity_id ?? null,
    isRead: Boolean(row.is_read),
    readAt: row.read_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isDemo: false,
  };
}

export function computeUnreadCount(notifications: AppNotification[]): number {
  return notifications.reduce((count, item) => (item.isRead ? count : count + 1), 0);
}

export function filterNotificationsForRecipient(
  notifications: AppNotification[],
  recipientId: string,
  activeWorkspaceId: string | null
): AppNotification[] {
  return notifications
    .filter((item) => {
      if (item.recipientId !== recipientId) return false;
      if (item.type === 'invitation') return true;
      if (!activeWorkspaceId) return false;
      return item.workspaceId === activeWorkspaceId;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function applyMarkAsRead(
  notifications: AppNotification[],
  notificationId: string,
  recipientId: string,
  readAtIso: string = new Date().toISOString()
): AppNotification[] {
  return notifications.map((item) => {
    if (item.id !== notificationId || item.recipientId !== recipientId) {
      return item;
    }
    if (item.isRead) return item;
    return {
      ...item,
      isRead: true,
      readAt: readAtIso,
    };
  });
}

export function applyMarkAllAsRead(
  notifications: AppNotification[],
  recipientId: string,
  activeWorkspaceId: string | null,
  readAtIso: string = new Date().toISOString()
): AppNotification[] {
  return notifications.map((item) => {
    if (item.recipientId !== recipientId) return item;

    if (activeWorkspaceId) {
      // Strictly scope mark-all-read to the active workspace
      if (item.workspaceId !== activeWorkspaceId) {
        return item;
      }
    } else if (item.type !== 'invitation') {
      // Pre-onboarding state without an active workspace only marks incoming invitations
      return item;
    }

    if (item.isRead) return item;
    return {
      ...item,
      isRead: true,
      readAt: readAtIso,
    };
  });
}

export function createDebouncedNotifier(
  callback: () => void,
  delayMs = 350
): {
  trigger: () => void;
  cancel: () => void;
} {
  let timer: ReturnType<typeof setTimeout> | null = null;

  return {
    trigger() {
      if (timer !== null) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        timer = null;
        callback();
      }, delayMs);
    },
    cancel() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    },
  };
}

export function getNotificationTargetRoute(
  notification: Pick<AppNotification, 'type'>
): string {
  switch (notification.type) {
    case 'invitation':
    case 'team':
      return '/team';
    case 'campaign':
      return '/campaigns';
    case 'calendar':
      return '/calendar';
    default:
      return '/overview';
  }
}

export function formatRelativeNotificationTime(
  isoString: string,
  now: Date = new Date()
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Recently';

  const diffSeconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));
  if (diffSeconds < 60) return 'Just now';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return isoString.slice(0, 10);
}
