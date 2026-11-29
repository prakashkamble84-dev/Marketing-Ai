import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { navItems } from '../../config/navigation';
import * as Icons from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import WorkspaceSwitcher from './WorkspaceSwitcher';

export default function Sidebar() {
  const { user, isConfigured, signOut } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate('/signin', { replace: true });
    } catch {
      // Keep current view if signOut fails
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <aside className="hidden w-64 flex-col border-r border-slate-800 bg-[#171717] md:flex">
      <div className="flex h-16 items-center px-6">
        <span className="text-lg font-bold text-white">Marketing Studio AI</span>
      </div>

      <div className="px-4 pb-4">
        <WorkspaceSwitcher />
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-4">
        {navItems.map((group) => (
          <div key={group.group} className="mb-6">
            {group.group !== 'Main' && (
              <h3 className="mb-2 px-3 text-xs font-semibold uppercase text-slate-500">
                {group.group}
              </h3>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = (Icons as any)[item.icon];
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#C7A15A]/10 text-[#C7A15A]'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="size-4" />
                    {item.name}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-2 border-t border-slate-800 p-4">
        <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300">
          <Icons.User className="size-4 shrink-0 text-[#C7A15A]" />
          <span className="truncate text-xs">
            {user?.email || (isConfigured ? 'Not signed in' : 'Demo Session')}
          </span>
        </div>

        {isConfigured && user ? (
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <Icons.LogOut className="size-4" />
            {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        ) : (
          <Link
            to="/signin"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <Icons.LogIn className="size-4" />
            Sign in
          </Link>
        )}
      </div>
    </aside>
  );
}
