import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";

import BrandLogo from "../common/BrandLogo";
import NotificationBell from "./notifications/NotificationBell";
import { fetchProfile } from "../../redux/studentProfile/profileThunk";

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

function StudentTopbar({ onMenuClick }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const profile = useSelector((state) => state.studentProfile?.profile);
  const dashboardStudent = useSelector(
    (state) => state.studentDashboard?.student
  );
  const authUser = useSelector((state) => state.auth?.user);

  useEffect(() => {
    if (!profile) {
      dispatch(fetchProfile());
    }
  }, [dispatch, profile]);

  const fullName =
    profile?.fullName ||
    dashboardStudent?.fullName ||
    authUser?.fullName ||
    "Student";

  const avatarUrl =
    profile?.profilePhoto ||
    dashboardStudent?.profilePhoto ||
    authUser?.profilePhoto ||
    "";

  const initials = getInitials(fullName);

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
            <BrandLogo size="sm" />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <NotificationBell />

          <button
            type="button"
            onClick={() => navigate("/student/profile")}
            title={`View Profile (${fullName})`}
            aria-label="Open student profile"
            className="group inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white p-1 pr-3 shadow-xs transition hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-500/50"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="h-8 w-8 rounded-full object-cover ring-2 ring-blue-500/20"
              />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white shadow-xs">
                {initials}
              </span>
            )}
            <span className="hidden max-w-[120px] truncate text-xs font-semibold text-slate-700 group-hover:text-blue-700 dark:text-slate-200 sm:inline">
              {fullName.split(" ")[0]}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default StudentTopbar;
