import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAuth } from '../../context/AuthContext';
import { fetchWorkspaceContext } from '../../services/contentAssets';
import { listNotifications } from '../../services/notifications';
import { AppNotification } from '../../types/notification';
import { resolveModuleDataMode } from '../../utils/appMode';
import { formatRelativeNotificationTime } from '../../utils/notificationUtils';

const DEMO_ACTIVITY_ITEMS = [
  {
    id: 'demo-act-1',
    title: 'Summer campaign image generated',
    time: '2 mins ago',
  },
  {
    id: 'demo-act-2',
    title: 'Instagram post scheduled',
    time: '1 hour ago',
  },
];

export default function Layout() {
  const [, setMobileMenuOpen] = useState(false);
  const { user, appMode } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const [activity, setActivity] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(dataMode === 'loading' || dataMode === 'live');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (dataMode === 'demo') {
      setActivity([]);
      setLoading(false);
      setError(false);
      return;
    }

    if (dataMode === 'loading') {
      setActivity([]);
      setLoading(true);
      setError(false);
      return;
    }

    if (dataMode === 'unauthenticated' || !user) {
      setActivity([]);
      setLoading(false);
      setError(true);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(false);

    (async () => {
      try {
        const ctx = await fetchWorkspaceContext(user.id);
        const rows = await listNotifications(user.id, ctx.workspaceId);
        if (!cancelled) {
          setActivity(rows.slice(0, 5));
        }
      } catch {
        if (!cancelled) {
          setActivity([]);
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dataMode, user]);

  return (
    <div className="flex min-h-screen bg-[#F8F7F4]">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header onMenuClick={() => setMobileMenuOpen(true)} title="Overview" />
        <div className="flex flex-1 overflow-hidden">
          <main className="flex-1 overflow-y-auto p-4 md:p-8">
            <Outlet />
          </main>
          <aside className="hidden w-80 border-l border-slate-200 bg-white p-6 xl:block">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">Activity Feed</h2>
            {dataMode === 'demo' ? (
              <div className="space-y-4">
                {DEMO_ACTIVITY_ITEMS.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm text-slate-600"
                  >
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 text-xs text-slate-400">{item.time}</p>
                  </div>
                ))}
              </div>
            ) : loading ? (
              <div className="space-y-3">
                <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
              </div>
            ) : error ? (
              <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                Unable to load workspace activity right now.
              </p>
            ) : activity.length === 0 ? (
              <p className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs text-slate-500">
                No recent workspace activity yet.
              </p>
            ) : (
              <div className="space-y-3">
                {activity.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm text-slate-700"
                  >
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.message}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatRelativeNotificationTime(item.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
