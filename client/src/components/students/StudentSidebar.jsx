import { useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  LayoutDashboard,
  BookOpen,
  Award,
  FileCheck2,
  FileText,
  Trophy,
  History,
  CreditCard,
  User,
  Settings,
  LogOut,
  Layers,
  Newspaper,
  Medal,
  Bookmark,
  NotebookPen,
  LifeBuoy,
  X,
} from "lucide-react";

import { logout } from "../../redux/auth/authSlice";
import BrandLogo from "../common/BrandLogo";

const STUDENT_MENUS = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    path: "/student/dashboard",
  },
  {
    name: "Available Exams",
    icon: BookOpen,
    path: "/student/exams",
  },
  {
    name: "Mock Tests",
    icon: FileCheck2,
    path: "/student/mock-tests",
  },
  {
    name: "Test Series",
    icon: Award,
    path: "/student/test-series",
  },
  {
    name: "Chapter Tests",
    icon: Layers,
    path: "/student/chapter-tests",
  },
  {
    name: "Mistake Notebook",
    icon: NotebookPen,
    path: "/student/mistake-notebook",
  },
  {
    name: "Current Affairs",
    icon: Newspaper,
    path: "/student/current-affairs",
  },
  {
    name: "Leaderboard",
    icon: Medal,
    path: "/student/leaderboard",
  },
  {
    name: "Saved Questions",
    icon: Bookmark,
    path: "/student/bookmarks",
  },
  {
    name: "Study Material",
    icon: FileText,
    path: "/student/study-materials",
  },
  {
    name: "PYQ",
    icon: History,
    path: "/student/pyq",
  },
  {
    name: "Results",
    icon: Trophy,
    path: "/student/results/history",
  },
  {
    name: "Subscription",
    icon: CreditCard,
    path: "/student/subscription",
  },
  {
    name: "Profile",
    icon: User,
    path: "/student/profile",
  },
  {
    name: "Settings",
    icon: Settings,
    path: "/student/settings",
  },
  {
    name: "Help Centre",
    icon: LifeBuoy,
    path: "/student/help",
  },
];

function StudentSidebar({ isOpen = false, onClose }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  const handleLogout = () => {
    dispatch(logout());
    localStorage.clear();
    onClose?.();
    navigate("/", { replace: true });
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        aria-label="Student Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-200 ease-out lg:static lg:h-full lg:z-auto lg:translate-x-0 lg:shadow-sm dark:border-slate-800 dark:bg-slate-950 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between border-b border-slate-200 p-5 lg:p-6 dark:border-slate-800">
          <BrandLogo size="md" subtitle="Student Portal" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="mt-4 flex-1 overflow-y-auto px-3 pb-4">
          {STUDENT_MENUS.map((menu) => {
            const Icon = menu.icon;

            return (
              <NavLink
                key={menu.path}
                to={menu.path}
                onClick={() => onClose?.()}
                className={({ isActive }) =>
                  `mb-1.5 flex items-center gap-3 rounded-xl px-4 py-3 font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-blue-600 text-white shadow-md"
                      : "text-slate-700 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-blue-400"
                  }`
                }
              >
                <Icon size={20} className="shrink-0" />
                <span className="truncate">{menu.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <LogOut size={20} className="shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default StudentSidebar;