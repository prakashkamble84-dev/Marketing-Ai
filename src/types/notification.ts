export const NOTIFICATION_TYPES = [
  'invitation',
  'team',
  'campaign',
  'calendar',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type NotificationEntityType =
  | 'invitation'
  | 'member'
  | 'campaign'
  | 'calendar_event';

export interface AppNotification {
  id: string;
  workspaceId: string | null;
  recipientId: string;
  actorId: string | null;
  type: NotificationType;
  title: string;
  message: string;
  entityType: NotificationEntityType | null;
  entityId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt?: string;
  isDemo?: boolean;
}

export interface NotificationDbRow {
  id: string;
  workspace_id: string;
  recipient_id: string;
  actor_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  entity_type: NotificationEntityType | null;
  entity_id: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}
