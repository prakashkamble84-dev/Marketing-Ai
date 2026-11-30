import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Calendar,
  Check,
  CheckCheck,
  Mail,
  Megaphone,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DEMO_NOTIFICATIONS } from '../../data/notifications';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  subscribeToUserNotifications,
} from '../../services/notifications';
import { AppNotification, NotificationType } from '../../types/notification';
import { resolveModuleDataMode } from '../../utils/appMode';
import {
  applyMarkAllAsRead,
  applyMarkAsRead,
  computeUnreadCount,
  formatRelativeNotificationTime,
  getNotificationTargetRoute,
} from '../../utils/notificationUtils';
import { Badge, EmptyState, ErrorBanner, IconButton, LoadingState } from '../ui';

const FOCUS_REVALIDATE_COOLDOWN_MS = 5000;

function getTypeIcon(type: NotificationType) {
  switch (type) {
    case 'invitation':
      return Mail;
    case 'team':
      return Users;
    case 'campaign':
      return Megaphone;
    case 'calendar':
      return Calendar;
  }
}

export default function NotificationsPopover() {
  const navigate = useNavigate();
  const { user, appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';
  const isLiveAuthenticated = dataMode === 'live' && Boolean(user);

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    isDemoMode ? DEMO_NOTIFICATIONS : []
  );
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(
    dataMode === 'loading' || dataMode === 'live'
  );
  const [error, setError] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const requestSeqRef = useRef(0);
  const lastFetchedAtRef = useRef(0);

  const loadNotifications = useCallback(async () => {
    const reqId = ++requestSeqRef.current;

    if (dataMode === 'demo') {
      setNotifications(DEMO_NOTIFICATIONS);
      setWorkspaceId(null);
      setError('');
      setLoading(false);
      return;
    }

    if (dataMode === 'loading') {
      setNotifications([]);
      setWorkspaceId(null);
      setError('');
      setLoading(true);
      return;
    }

    if (dataMode === 'unauthenticated' || !user) {
      setNotifications([]);
      setWorkspaceId(null);
      setError(authError || 'Authentication required to load notifications.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const ctx = await fetchWorkspaceContext(user.id);
      const rows = await listNotifications(user.id, ctx.workspaceId);
      if (reqId !== requestSeqRef.current) return;
      setWorkspaceId(ctx.workspaceId);
      setNotifications(rows);
      lastFetchedAtRef.current = Date.now();
    } catch (err) {
      if (reqId !== requestSeqRef.current) return;
      setNotifications([]);
      setError(
        err instanceof Error ? err.message : 'Unable to load notifications.'
      );
    } finally {
      if (reqId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [authError, dataMode, user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!isLiveAuthenticated || !user) return;

    const unsubscribe = subscribeToUserNotifications(user.id, () => {
      loadNotifications();
    });

    const handleFocus = () => {
      if (Date.now() - lastFetchedAtRef.current < FOCUS_REVALIDATE_COOLDOWN_MS) {
        return;
      }
      loadNotifications();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleFocus);
    };
  }, [isLiveAuthenticated, user, loadNotifications]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isOpen]);

  const unreadCount = useMemo(
    () => computeUnreadCount(notifications),
    [notifications]
  );

  const handleToggleOpen = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen && isLiveAuthenticated) {
      loadNotifications();
    }
  };

  const handleMarkRead = async (item: AppNotification) => {
    if (item.isRead) return;

    if (dataMode !== 'demo') {
      if (!isLiveAuthenticated || !user) {
        setError('Authentication required to update notifications.');
        return;
      }
      setActionBusyId(item.id);
      setError('');
      try {
        const updated = await markNotificationAsRead(item.id, user.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === updated.id ? updated : n))
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to mark notification as read.'
        );
      } finally {
        setActionBusyId(null);
      }
      return;
    }

    setNotifications((prev) =>
      applyMarkAsRead(prev, item.id, item.recipientId)
    );
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;

    if (dataMode !== 'demo') {
      if (!isLiveAuthenticated || !user) {
        setError('Authentication required to update notifications.');
        return;
      }
      setMarkingAll(true);
      setError('');
      try {
        await markAllNotificationsAsRead(user.id, workspaceId);
        const nowIso = new Date().toISOString();
        setNotifications((prev) =>
          applyMarkAllAsRead(prev, user.id, workspaceId, nowIso)
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to mark all notifications as read.'
        );
      } finally {
        setMarkingAll(false);
      }
      return;
    }

    setNotifications((prev) =>
      applyMarkAllAsRead(prev, 'demo-user-1', null)
    );
  };

  const handleDelete = async (item: AppNotification) => {
    if (dataMode !== 'demo') {
      if (!isLiveAuthenticated || !user) {
        setError('Authentication required to delete notifications.');
        return;
      }
      setActionBusyId(item.id);
      setError('');
      try {
        await deleteNotification(item.id, user.id);
        setNotifications((prev) => prev.filter((n) => n.id !== item.id));
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to delete notification.'
        );
      } finally {
        setActionBusyId(null);
      }
      return;
    }

    setNotifications((prev) => prev.filter((n) => n.id !== item.id));
  };

  const handleOpenTarget = async (item: AppNotification) => {
    if (!item.isRead) {
      await handleMarkRead(item);
    }
    setIsOpen(false);
    navigate(getNotificationTargetRoute(item));
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        className="relative flex size-10 items-center justify-center rounded-lg text-[var(--ms-text-secondary)] transition-colors hover:bg-[var(--ms-surface-subtle)] hover:text-[var(--ms-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            data-testid="notifications-unread-badge"
            className="ms-tabular absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#C7A15A] px-1 text-[10px] font-bold text-[#171717]"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed right-4 top-16 z-50 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-[var(--ms-border)] bg-[var(--ms-surface)] shadow-[var(--ms-shadow-popover)] sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--ms-border)] px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-bold text-[var(--ms-text)]">
                Notifications
              </h2>
              <Badge variant={isDemoMode ? 'warning' : 'success'}>
                {isDemoMode ? 'Demo' : 'Supabase'}
              </Badge>
            </div>

            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAll}
                  onClick={handleMarkAllRead}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--ms-purple-text)] transition-colors hover:bg-[var(--ms-lavender-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] disabled:opacity-50"
                >
                  <CheckCheck size={13} aria-hidden="true" />
                  {markingAll ? 'Updating...' : 'Mark all read'}
                </button>
              )}
              <IconButton
                size="sm"
                onClick={loadNotifications}
                disabled={loading}
                aria-label="Refresh notifications"
              >
                <RefreshCw
                  size={14}
                  className={loading ? 'animate-spin' : ''}
                  aria-hidden="true"
                />
              </IconButton>
            </div>
          </div>

          {/* Error banner */}
          {error && (
            <div className="border-b border-[var(--ms-border)] p-3">
              <ErrorBanner
                message={error}
                onRetry={loadNotifications}
                className="py-2 text-xs"
              />
            </div>
          )}

          {/* Body */}
          <div className="max-h-96 divide-y divide-[var(--ms-border)] overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="p-4">
                <LoadingState rows={3} label="Loading notifications" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={Bell}
                  title={
                    error ? 'Unable to load notifications' : "You're all caught up"
                  }
                  description={
                    isDemoMode
                      ? 'Demo mode sample notifications were cleared for this session.'
                      : 'Workspace invitations, team updates, campaign changes, and scheduled content alerts appear here.'
                  }
                  className="border-0 py-8"
                />
              </div>
            ) : (
              notifications.map((item) => {
                const Icon = getTypeIcon(item.type);
                const isBusy = actionBusyId === item.id;

                return (
                  <div
                    key={item.id}
                    className={`flex gap-3 px-4 py-3 transition-colors ${
                      item.isRead
                        ? 'bg-[var(--ms-surface)]'
                        : 'bg-[var(--ms-canvas)]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${
                        item.isRead
                          ? 'bg-[var(--ms-surface-subtle)] text-[var(--ms-text-muted)]'
                          : 'bg-[#171717] text-[#C7A15A]'
                      }`}
                    >
                      <Icon size={15} aria-hidden="true" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => handleOpenTarget(item)}
                        className="w-full rounded text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--ms-text)]">
                            {item.title}
                          </span>
                          {!item.isRead && (
                            <span
                              aria-label="Unread"
                              className="mt-1 size-2 shrink-0 rounded-full bg-[#7655C9]"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-[var(--ms-text-secondary)]">
                          {item.message}
                        </p>
                      </button>

                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--ms-text-muted)]">
                        <span>{formatRelativeNotificationTime(item.createdAt)}</span>
                        <div className="flex items-center gap-2">
                          {!item.isRead && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleMarkRead(item)}
                              aria-label={`Mark "${item.title}" as read`}
                              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-[var(--ms-text-secondary)] hover:bg-[var(--ms-surface-subtle)] hover:text-[var(--ms-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] disabled:opacity-50"
                            >
                              <Check size={12} aria-hidden="true" />
                              Mark read
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(item)}
                            aria-label={`Delete "${item.title}"`}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-[var(--ms-text-muted)] hover:bg-[var(--ms-danger-surface)] hover:text-[var(--ms-danger-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ms-focus-ring)] disabled:opacity-50"
                          >
                            <Trash2 size={12} aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-[var(--ms-border)] bg-[var(--ms-surface-subtle)] px-4 py-2 text-[11px] text-[var(--ms-text-muted)]">
            In-app workspace notifications only. Email and push delivery require separate provider configuration.
          </div>
        </div>
      )}
    </div>
  );
}
