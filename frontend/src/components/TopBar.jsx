import { useEffect, useRef } from 'react';
import { Bell, Menu, Search } from 'lucide-react';
import { getInitials } from '../utils/format';

export default function TopBar({
  user,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onGoToAccounts,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-20 bg-[#F6F7FB]/90 backdrop-blur-md border-b border-slate-200/60 px-4 sm:px-6 lg:px-8 py-3.5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
            className="lg:hidden p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search transactions, descriptions..."
              className="w-full bg-white border border-slate-200/80 rounded-xl pl-10 pr-14 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all"
            />
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-medium text-slate-400 bg-slate-100 rounded-md absolute right-2.5 top-1/2 -translate-y-1/2">
              ⌘ K
            </kbd>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onGoToAccounts}
            title="View account adjustments & activity"
            className="relative p-2.5 rounded-xl bg-white border border-slate-200/80 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" />
            <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-2 right-2" />
          </button>

          <div className="flex items-center gap-2.5 pl-1">
            <div className="w-9 h-9 rounded-full bg-[#EEF0FF] text-[#4F46E5] font-semibold text-sm flex items-center justify-center shrink-0">
              {getInitials(user?.name)}
            </div>
            <div className="hidden sm:block leading-tight">
              <p className="text-sm font-semibold text-slate-900">{user?.name || 'User'}</p>
              <p className="text-xs text-slate-500">Personal Account</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
