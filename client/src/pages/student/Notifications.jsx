import {
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  CheckCheck,
  ClipboardCheck,
  Info,
  Loader2,
  Megaphone,
  Newspaper,
  RefreshCw,
  Trash2,
  Trophy,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import notificationService from "../../services/notificationService";
import {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../redux/studentNotification/notificationThunk";
import {
  selectNotifications,
  selectNotificationLoading,
  selectNotificationError,
  selectNotificationPagination,
  selectNotificationUnreadCount,
  selectNotificationUpdating,
} from "../../redux/studentNotification/notificationSelectors";

const FILTER_TABS = [
  { key: "ALL", label: "All" },
  { key: "UNREAD", label: "Unread" },
  { key: "EXAMS_RESULTS", label: "Exams & Results" },
  { key: "STUDY_MATERIAL", label: "Study Notes" },
  { key: "CURRENT_AFFAIR", label: "Current Affairs" },
  { key: "ANNOUNCEMENT", label: "Announcements" },
];

function Notifications() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("ALL");
  const [busyAction, setBusyAction] = useState(false);

  const notifications = useSelector(selectNotifications);
  const loading = useSelector(selectNotificationLoading);
  const error = useSelector(selectNotificationError);
  const pagination = useSelector(selectNotificationPagination);
  const unreadCount = useSelector(selectNotificationUnreadCount);
  const updating = useSelector(selectNotificationUpdating);

  const loadList = (page = 1, tab = activeTab) => {
    dispatch(
      fetchNotifications({
        page,
        limit: 12,
        unreadOnly: tab === "UNREAD",
        type: tab === "ALL" || tab === "UNREAD" ? "" : tab,
      })
    );
  };

  useEffect(() => {
    loadList(1, activeTab);
    dispatch(fetchUnreadCount());
  }, [activeTab]);

  const hasNotifications = notifications.length > 0;
  const hasUnread = unreadCount > 0;

  const notificationCountLabel = useMemo(() => {
    if (unreadCount <= 0) return "All caught up — no unread notifications";
    if (unreadCount === 1) return "1 unread notification";
    return `${unreadCount} unread notifications`;
  }, [unreadCount]);

  const handleRefresh = () => {
    loadList(pagination.page || 1, activeTab);
    dispatch(fetchUnreadCount());
  };

  const handleMarkAsRead = async (notificationId) => {
    if (!notificationId || updating) return;
    try {
      await dispatch(markNotificationAsRead(notificationId)).unwrap();
      dispatch(fetchUnreadCount());
    } catch (err) {
      toast.error(err || "Failed to mark notification as read.");
    }
  };

  const handleOpenAction = async (notification) => {
    if (!notification?._id) return;
    if (!notification.isRead) {
      try {
        await dispatch(markNotificationAsRead(notification._id)).unwrap();
        dispatch(fetchUnreadCount());
      } catch {
        // continue navigating
      }
    }
    if (
      typeof notification.actionUrl === "string" &&
      notification.actionUrl.startsWith("/")
    ) {
      navigate(notification.actionUrl);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!hasUnread || updating) return;
    try {
      await dispatch(markAllNotificationsAsRead()).unwrap();
      loadList(pagination.page || 1, activeTab);
      dispatch(fetchUnreadCount());
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(err || "Failed to mark notifications as read.");
    }
  };

  const handleDeleteOne = async (notificationId) => {
    try {
      setBusyAction(true);
      await notificationService.deleteNotification(notificationId);
      loadList(pagination.page || 1, activeTab);
      dispatch(fetchUnreadCount());
      toast.success("Notification removed.");
    } catch {
      toast.error("Unable to delete notification.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleClearRead = async () => {
    try {
      setBusyAction(true);
      const res = await notificationService.clearReadNotifications();
      const count = res?.data?.deletedCount || 0;
      loadList(1, activeTab);
      toast.success(
        count > 0
          ? `Cleared ${count} read notification${count === 1 ? "" : "s"}.`
          : "No read notifications to clear."
      );
    } catch {
      toast.error("Unable to clear read notifications.");
    } finally {
      setBusyAction(false);
    }
  };

  const handlePageChange = (nextPage) => {
    if (loading || nextPage < 1 || nextPage > (pagination.totalPages || 1)) {
      return;
    }
    loadList(nextPage, activeTab);
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
              <Bell size={24} />
            </div>
            <h1 className="text-3xl font-bold text-slate-800">Notifications</h1>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            {notificationCountLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || updating}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleClearRead}
            disabled={busyAction || loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
          >
            <Trash2 size={16} />
            Clear Read
          </button>

          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={!hasUnread || updating}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {updating ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <CheckCheck size={16} />
            )}
            Mark all read
          </button>
        </div>
      </div>

      {/* CATEGORY FILTER TABS */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === tab.key
                ? "bg-blue-600 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.key === "UNREAD"
              ? `${tab.label} (${unreadCount})`
              : tab.label}
          </button>
        ))}
      </div>

      {/* ERROR */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-semibold text-red-700">
                Failed to load notifications
              </h2>
              <p className="mt-1 text-sm text-red-600">{error}</p>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              <RefreshCw size={16} />
              Retry
            </button>
          </div>
        </div>
      )}

      {/* LOADING */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex gap-4">
                <div className="h-11 w-11 rounded-xl bg-slate-200" />
                <div className="flex-1 space-y-3">
                  <div className="h-4 w-48 max-w-full rounded bg-slate-200" />
                  <div className="h-3 w-full rounded bg-slate-200" />
                  <div className="h-3 w-40 rounded bg-slate-200" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* EMPTY STATE */}
      {!loading && !error && !hasNotifications && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Bell size={30} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-700">
            No Notifications Found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Exam alerts, new study notes, daily current affairs, and
            announcements for your selected exam will appear here.
          </p>
        </div>
      )}

      {/* NOTIFICATION LIST */}
      {!loading && !error && hasNotifications && (
        <div className="space-y-3.5">
          {notifications.map((notification) => (
            <NotificationItem
              key={notification._id}
              notification={notification}
              updating={updating || busyAction}
              onMarkAsRead={handleMarkAsRead}
              onOpenAction={handleOpenAction}
              onDelete={handleDeleteOne}
            />
          ))}
        </div>
      )}

      {/* PAGINATION */}
      {!loading && hasNotifications && (pagination.totalPages || 0) > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">
            Page{" "}
            <span className="font-semibold text-slate-700">
              {pagination.page}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-700">
              {pagination.totalPages}
            </span>
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={loading || pagination.page <= 1}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={loading || pagination.page >= pagination.totalPages}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationItem({
  notification,
  updating,
  onMarkAsRead,
  onOpenAction,
  onDelete,
}) {
  const isUnread = !notification.isRead;
  const priority = notification.priority || "NORMAL";
  const hasAction =
    typeof notification.actionUrl === "string" &&
    notification.actionUrl.startsWith("/");

  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-xs transition ${
        priority === "URGENT"
          ? "border-red-200 bg-red-50/20"
          : isUnread
            ? "border-blue-200 bg-blue-50/30"
            : "border-slate-200"
      }`}
    >
      <div className="flex items-start gap-4">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            priority === "URGENT"
              ? "bg-red-100 text-red-600"
              : isUnread
                ? "bg-blue-100 text-blue-600"
                : "bg-slate-100 text-slate-500"
          }`}
        >
          <NotificationIcon type={notification.type} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-1.5 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {priority === "URGENT" ? (
                <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                  Urgent
                </span>
              ) : priority === "IMPORTANT" ? (
                <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                  Important
                </span>
              ) : null}

              <h3
                className={`font-bold ${
                  isUnread ? "text-slate-900" : "text-slate-700"
                }`}
              >
                {notification.title}
              </h3>

              {isUnread && <span className="h-2 w-2 rounded-full bg-blue-600" />}
            </div>

            <time
              dateTime={notification.createdAt}
              className="shrink-0 text-xs text-slate-400"
            >
              {formatNotificationDate(notification.createdAt)}
            </time>
          </div>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            {notification.message}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isUnread
                    ? "bg-blue-100 text-blue-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {isUnread ? "Unread" : "Read"}
              </span>
              {notification.targetExam ? (
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                  {notification.targetExam}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              {hasAction && (
                <button
                  type="button"
                  onClick={() => onOpenAction(notification)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-blue-700"
                >
                  Open Now
                  <ArrowRight size={14} />
                </button>
              )}

              {isUnread && (
                <button
                  type="button"
                  onClick={() => onMarkAsRead(notification._id)}
                  disabled={updating}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-50"
                >
                  <Check size={14} />
                  Mark read
                </button>
              )}

              <button
                type="button"
                onClick={() => onDelete(notification._id)}
                disabled={updating}
                title="Delete"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function NotificationIcon({ type }) {
  switch (type) {
    case "EXAM":
      return <ClipboardCheck size={21} />;
    case "RESULT":
      return <Trophy size={21} />;
    case "STUDY_MATERIAL":
      return <BookOpen size={21} />;
    case "CURRENT_AFFAIR":
      return <Newspaper size={21} />;
    case "ANNOUNCEMENT":
      return <Megaphone size={21} />;
    default:
      return <Info size={21} />;
  }
}

function formatNotificationDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default Notifications;
