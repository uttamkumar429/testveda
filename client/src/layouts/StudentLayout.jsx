import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  History,
  Trophy,
} from "lucide-react";

import StudentSidebar from "../components/students/StudentSidebar";
import StudentTopbar from "../components/students/StudentTopbar";

const MOBILE_BOTTOM_NAV = [
  { name: "Home", icon: LayoutDashboard, path: "/student/dashboard" },
  { name: "Exams", icon: BookOpen, path: "/student/exams" },
  { name: "Materials", icon: FileText, path: "/student/study-materials" },
  { name: "PYQ", icon: History, path: "/student/pyq" },
  { name: "Results", icon: Trophy, path: "/student/results/history" },
];

function StudentLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Hide navigation chrome during an active CBT exam attempt for a distraction-free experience
  const isActiveExamRoute =
    /^\/student\/exam\/[^/]+$/.test(location.pathname) &&
    location.pathname !== "/student/exam/instructions";

  // Close mobile drawer whenever route changes
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  if (isActiveExamRoute) {
    return (
      <div className="min-h-screen bg-slate-100 transition-colors duration-200 dark:bg-slate-950">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100 transition-colors duration-200 dark:bg-slate-950">
      {/* ================================= */}
      {/* SIDEBAR (Drawer on mobile, Sticky on desktop) */}
      {/* ================================= */}

      <StudentSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* ================================= */}
      {/* MAIN CONTENT */}
      {/* ================================= */}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <StudentTopbar onMenuClick={() => setSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 pb-24 transition-colors duration-200 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 dark:bg-slate-950">
          <Outlet />
        </main>

        {/* ================================= */}
        {/* MOBILE BOTTOM NAVIGATION */}
        {/* ================================= */}

        <nav
          aria-label="Mobile Navigation"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-950/95"
        >
          <div className="grid grid-cols-5">
            {MOBILE_BOTTOM_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
                      isActive
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    }`
                  }
                >
                  <Icon size={20} />
                  <span className="truncate">{item.name}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}

export default StudentLayout;