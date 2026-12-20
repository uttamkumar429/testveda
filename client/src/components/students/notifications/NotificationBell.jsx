import {
  Bell,
  BookOpen,
  CheckCheck,
  ClipboardCheck,
  Info,
  Loader2,
  Megaphone,
  Newspaper,
  Trophy,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../../redux/studentNotification/notificationThunk";
import {
  selectNotifications,
  selectNotificationUnreadCount,
  selectNotificationUpdating,
} from "../../../redux/studentNotification/notificationSelectors";

function NotificationBell() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const containerRef = useRef(null);
  const prevUnreadRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [dropdownTab, setDropdownTab] = useState("ALL"); // "ALL" | "UNREAD"

  const notifications = useSelector(selectNotifications);
  const unreadCount = useSelector(selectNotificationUnreadCount);
  const updating = useSelector(selectNotificationUpdating);

  // Initial load + 30-second live auto-polling
  useEffect(() => {
    dispatch(fetchUnreadCount());

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        dispatch(fetchUnreadCount());
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [dispatch]);

  // Live toast alert whenever new unread notification arrives
  useEffect(() => {
    if (prevUnreadRef.current !== null && unreadCount > prevUnreadRef.current) {
      const diff = unreadCount - prevUnreadRef.current;
      toast.info(
        diff === 1
          ? "You have 1 new notification!"
          : `You have ${diff} new notifications!`,
        {
          action: {
            label: "View",
            onClick: () => navigate("/student/notifications"),
          },
        }
      );
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount, navigate]);

  // Refresh count on window focus
  useEffect(() => {
    const handleFocus = () => dispatch(fetchUnreadCount());
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [dispatch]);

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    if (open) {
      document.addEventListener("keydown", handleEscape);
    }
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  const loadDropdownList = (tab = dropdownTab) => {
    dispatch(
      fetchNotifications({
        page: 1,
        limit: 6,
        unreadOnly: tab === "UNREAD",
      })
    );
  };

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      loadDropdownList(dropdownTab);
      dispatch(fetchUnreadCount());
    }
  };

  const handleTabSwitch = (nextTab) => {
    setDropdownTab(nextTab);
    loadDropdownList(nextTab);
  };

  const handleNotificationClick = async (notification) => {
    if (!notification?._id) return;

    try {
      if (!notification.isRead && !updating) {
        await dispatch(markNotificationAsRead(notification._id)).unwrap();
        dispatch(fetchUnreadCount());
      }

      setOpen(false);

      const actionUrl = notification.actionUrl;
      if (typeof actionUrl === "string" && actionUrl.startsWith("/")) {
        navigate(actionUrl);
        return;
      }
      navigate("/student/notifications");
    } catch (error) {
      toast.error(error || "Failed to open notification.");
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || updating) return;
    try {
      await dispatch(markAllNotificationsAsRead()).unwrap();
      dispatch(fetchUnreadCount());
      loadDropdownList(dropdownTab);
      toast.success("All notifications marked as read.");
    } catch (error) {
      toast.error(error || "Failed to mark notifications as read.");
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${
          unreadCount > 0 ? `, ${unreadCount} unread` : ""
        }`}
        aria-haspopup="true"
        aria-expanded={open}
        className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400"
      >
        <Bell size={21} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow-sm">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 z-50 mt-3 w-[390px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {/* Header */}
          <div className="border-b border-slate-200 px-4 py-3.5 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-800 dark:text-slate-100">
                  Notifications
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
                </p>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  disabled={updating}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                >
                  {updating ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <CheckCheck size={14} />
                  )}
                  Mark all read
                </button>
              )}
            </div>

            {/* Quick All | Unread pills */}
            <div className="mt-2.5 flex gap-1.5">
              {["ALL", "UNREAD"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => handleTabSwitch(tab)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    dropdownTab === tab
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {tab === "ALL" ? "All" : `Unread (${unreadCount})`}
                </button>
              ))}
            </div>
          </div>

          {/* Notification list */}
          <div className="max-h-[420px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                  <Bell size={22} />
                </div>
                <p className="mt-3 font-semibold text-slate-700 dark:text-slate-200">
                  No notifications
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  New mocks, study notes &amp; updates will appear here.
                </p>
              </div>
            ) : (
              notifications.map((notification) => (
                <NotificationDropdownItem
                  key={notification._id}
                  notification={notification}
                  disabled={updating}
                  onClick={() => handleNotificationClick(notification)}
                />
              ))
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-slate-200 p-3 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/student/notifications");
              }}
              className="flex w-full items-center justify-center rounded-xl bg-slate-50 px-4 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 dark:bg-slate-800 dark:text-blue-400"
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationDropdownItem({ notification, disabled, onClick }) {
  const isUnread = !notification.isRead;
  const priority = notification.priority || "NORMAL";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full gap-3 border-b border-slate-100 p-4 text-left transition last:border-b-0 dark:border-slate-800 ${
        isUnread
          ? "bg-blue-50/50 hover:bg-blue-50 dark:bg-blue-950/30"
          : "hover:bg-slate-50 dark:hover:bg-slate-800"
      } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
    >
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
          priority === "URGENT"
            ? "bg-red-100 text-red-600"
            : isUnread
              ? "bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"
              : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
        }`}
      >
        <NotificationIcon type={notification.type} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {priority === "URGENT" ? (
              <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                Urgent
              </span>
            ) : priority === "IMPORTANT" ? (
              <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                Important
              </span>
            ) : null}
            <p
              className={`line-clamp-1 text-sm ${
                isUnread
                  ? "font-bold text-slate-900 dark:text-slate-100"
                  : "font-semibold text-slate-700 dark:text-slate-300"
              }`}
            >
              {notification.title}
            </p>
          </div>
          {isUnread && (
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
          )}
        </div>

        <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
          {notification.message}
        </p>

        <p className="mt-1.5 text-[11px] text-slate-400">
          {formatDate(notification.createdAt)}
        </p>
      </div>
    </button>
  );
}

function NotificationIcon({ type }) {
  switch (type) {
    case "EXAM":
      return <ClipboardCheck size={17} />;
    case "RESULT":
      return <Trophy size={17} />;
    case "STUDY_MATERIAL":
      return <BookOpen size={17} />;
    case "CURRENT_AFFAIR":
      return <Newspaper size={17} />;
    case "ANNOUNCEMENT":
      return <Megaphone size={17} />;
    default:
      return <Info size={17} />;
  }
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default NotificationBell;
