const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../utils/ApiError");
const { successResponse } = require("../utils/response");

const {
  getStudentNotifications: getStudentNotificationsService,
  getUnreadCount: getUnreadCountService,
  markNotificationAsRead: markNotificationAsReadService,
  markAllNotificationsAsRead: markAllNotificationsAsReadService,
  deleteNotification: deleteNotificationService,
  clearReadNotifications: clearReadNotificationsService,
  notifyStudentsByExams,
} = require("../services/notification.service");

exports.getStudentNotifications = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const unreadOnly = req.query.unreadOnly === "true";
  const type = String(req.query.type || "").trim();

  const result = await getStudentNotificationsService(req.user._id, {
    page,
    limit,
    unreadOnly,
    type,
  });

  return successResponse(
    res,
    200,
    "Notifications fetched successfully.",
    result
  );
});

exports.getUnreadCount = asyncHandler(async (req, res) => {
  const count = await getUnreadCountService(req.user._id);
  return successResponse(
    res,
    200,
    "Unread notification count fetched successfully.",
    { count }
  );
});

exports.markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await markNotificationAsReadService(
    req.user._id,
    req.params.id
  );
  return successResponse(
    res,
    200,
    "Notification marked as read.",
    notification
  );
});

exports.markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsAsReadService(req.user._id);
  return successResponse(
    res,
    200,
    "All notifications marked as read.",
    result
  );
});

exports.deleteNotification = asyncHandler(async (req, res) => {
  const result = await deleteNotificationService(req.user._id, req.params.id);
  return successResponse(res, 200, "Notification deleted.", result);
});

exports.clearReadNotifications = asyncHandler(async (req, res) => {
  const result = await clearReadNotificationsService(req.user._id);
  return successResponse(res, 200, "Read notifications cleared.", result);
});

// ======================================
// ADMIN TARGETED BROADCAST
// ======================================
exports.adminBroadcast = asyncHandler(async (req, res) => {
  const {
    title,
    message,
    type = "ANNOUNCEMENT",
    priority = "NORMAL",
    examCategories = ["ALL"],
    actionUrl = "",
  } = req.body;

  if (!title || !String(title).trim() || !message || !String(message).trim()) {
    throw new ApiError(400, "Title and message are required.");
  }

  const result = await notifyStudentsByExams({
    examCategories: Array.isArray(examCategories) ? examCategories : ["ALL"],
    type,
    priority,
    title: String(title).trim(),
    message: String(message).trim(),
    actionUrl: String(actionUrl || "").trim() || null,
  });

  return successResponse(
    res,
    201,
    `Notification sent to ${result.recipientCount} student${
      result.recipientCount === 1 ? "" : "s"
    }.`,
    result
  );
});
