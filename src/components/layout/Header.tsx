import { LogOut, Menu, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NotificationsPopover from './NotificationsPopover';

interface HeaderProps {
  onMenuClick: () => void;
  title: string;
}

export default function Header({ onMenuClick, title }: HeaderProps) {
  const { user, isConfigured, signOut } = useAuth();
  const navigate = useNavigate();

  const handleMobileSignOut = async () => {
    try {
      await signOut();
      navigate('/signin', { replace: true });
    } catch {
      // Ignore error
    }
  };

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-200 bg-[#F8F7F4]/95 px-4 backdrop-blur-sm md:px-8">
      <div className="flex items-center gap-4">
        <button onClick={onMenuClick} className="md:hidden" aria-label="Open navigation menu">
          <Menu className="size-6 text-slate-600" />
        </button>
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative hidden md:block">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input 
                type="text" 
                placeholder="Search..." 
                className="rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-4 text-sm focus:border-emerald-500 focus:outline-none"
            />
        </div>
        <NotificationsPopover />
        {isConfigured && user && (
          <button
            type="button"
            onClick={handleMobileSignOut}
            aria-label="Sign out"
            className="rounded-full p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          >
            <LogOut className="size-5" />
          </button>
        )}
        <div className="size-8 rounded-full bg-emerald-100 border border-emerald-200" />
      </div>
    </header>
  );
}
