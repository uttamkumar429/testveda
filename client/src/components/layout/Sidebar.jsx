import { useEffect } from "react";
import {
  LayoutDashboard,
  Users,
  FileText,
  ClipboardList,
  Layers,
  History,
  Megaphone,
  Settings,
  LogOut,
  Newspaper,
  LifeBuoy,
  X,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logout } from "../../redux/auth/authSlice";

function Sidebar({ isOpen = false, onClose }) {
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
    onClose?.();
    navigate("/");
  };

  const menuItems = [
    {
      title: "Dashboard",
      icon: LayoutDashboard,
      path: "/admin/dashboard",
    },
    {
      title: "Students",
      icon: Users,
      path: "/admin/students",
    },
    {
      title: "Exams",
      icon: ClipboardList,
      path: "/admin/exams",
    },
    {
      title: "Tests",
      icon: ClipboardList,
      path: "/admin/tests",
    },
    {
      title: "Test Series",
      icon: Layers,
      path: "/admin/test-series",
    },
    {
      title: "PYQ",
      icon: History,
      path: "/admin/pyq",
    },
    {
      title: "Study Materials",
      icon: FileText,
      path: "/admin/study-materials",
    },
    {
      title: "Current Affairs",
      icon: Newspaper,
      path: "/admin/current-affairs",
    },
    {
      title: "Results",
      icon: FileText,
      path: "/admin/results",
    },
    {
      title: "Reports",
      icon: FileText,
      path: "/admin/reports",
    },
    {
      title: "Announcements",
      icon: Megaphone,
      path: "/admin/announcements",
    },
    {
      title: "Support Tickets",
      icon: LifeBuoy,
      path: "/admin/support",
    },
    {
      title: "Settings",
      icon: Settings,
      path: "/admin/settings",
    },
  ];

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
        aria-label="Admin Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col bg-slate-900 text-white shadow-xl transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:z-auto lg:translate-x-0 lg:shadow-none ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between border-b border-slate-700 p-5 lg:p-6">
          <div>
            <h1 className="text-2xl font-bold text-blue-400">
              TestVeda
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              Admin Panel
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin menu"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Menu */}
        <nav className="flex-1 overflow-y-auto p-4">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.title}
                to={item.path}
                onClick={() => onClose?.()}
                className={({ isActive }) =>
                  `mb-1.5 flex items-center gap-3 rounded-xl px-4 py-3 transition ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <Icon size={20} className="shrink-0" />
                <span className="truncate">{item.title}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="border-t border-slate-700 p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl bg-red-600 px-4 py-3 transition hover:bg-red-700"
          >
            <LogOut size={20} className="shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;