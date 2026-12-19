import { Menu } from "lucide-react";
import NotificationBell from "./notifications/NotificationBell";

function StudentTopbar({ onMenuClick }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-100/95 px-4 py-3 backdrop-blur transition-colors duration-200 sm:px-6 lg:px-8 lg:py-4 dark:border-slate-800 dark:bg-slate-950/95">
      <div className="flex items-center justify-between gap-3 lg:justify-end">
        <div className="flex items-center gap-3 lg:hidden">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Menu size={20} />
          </button>

          <div>
            <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
              TestVeda
            </span>
          </div>
        </div>

        <NotificationBell />
      </div>
    </header>
  );
}

export default StudentTopbar;