const Notification = require("../models/Notification");
const User = require("../models/User");
const Profile = require("../models/Profile");
const NotificationPreference = require("../models/NotificationPreference");
const ApiError = require("../utils/ApiError");

const ALLOWED_TYPES = [
  "EXAM",
  "RESULT",
  "ANNOUNCEMENT",
  "STUDY_MATERIAL",
  "CURRENT_AFFAIR",
  "SYSTEM",
];

const ALLOWED_PRIORITIES = ["NORMAL", "IMPORTANT", "URGENT"];

const PREFERENCE_MAP = {
  EXAM: "examNotifications",
  RESULT: "resultNotifications",
  ANNOUNCEMENT: "announcementNotifications",
};

const escapeRegex = (val = "") =>
  String(val).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validateStudent = async (studentId) => {
  if (!studentId) {
    throw new ApiError(401, "Student authentication is required.");
  }

  const student = await User.findById(studentId)
    .select("_id role isBlocked")
    .lean();

  if (!student) {
    throw new ApiError(404, "Student account not found.");
  }

  if (student.role !== "student") {
    throw new ApiError(403, "Only students can receive student notifications.");
  }

  if (student.isBlocked) {
    throw new ApiError(403, "Your account is blocked.");
  }

  return student;
};

const isNotificationAllowed = async (studentId, type) => {
  const preferenceField = PREFERENCE_MAP[type];
  if (!preferenceField) return true;

  const preferences = await NotificationPreference.findOne({
    student: studentId,
  })
    .select(preferenceField)
    .lean();

  if (!preferences) return true;
  return preferences[preferenceField] !== false;
};

const createNotification = async ({
  studentId,
  type,
  priority = "NORMAL",
  targetExam = "",
  title,
  message,
  relatedId = null,
  relatedModel = null,
  actionUrl = null,
  expiresAt = null,
  dedupeKey = null,
}) => {
  await validateStudent(studentId);

  if (!ALLOWED_TYPES.includes(type)) {
    throw new ApiError(400, "Invalid notification type.");
  }

  const safePriority = ALLOWED_PRIORITIES.includes(priority)
    ? priority
    : "NORMAL";

  if (typeof title !== "string" || title.trim() === "") {
    throw new ApiError(400, "Notification title is required.");
  }

  if (typeof message !== "string" || message.trim() === "") {
    throw new ApiError(400, "Notification message is required.");
  }

  const allowed = await isNotificationAllowed(studentId, type);
  if (!allowed) return null;

  let finalDedupeKey = dedupeKey;
  if (!finalDedupeKey && relatedId && relatedModel) {
    finalDedupeKey = `${type}:${relatedModel}:${relatedId}`;
  }

  const notificationData = {
    student: studentId,
    type,
    priority: safePriority,
    targetExam: String(targetExam || "").trim().slice(0, 120),
    title: title.trim().slice(0, 200),
    message: message.trim().slice(0, 1000),
    relatedId,
    relatedModel,
    actionUrl: actionUrl ? String(actionUrl).trim().slice(0, 500) : null,
    expiresAt,
  };

  if (finalDedupeKey) {
    notificationData.dedupeKey = finalDedupeKey;
  }

  if (!finalDedupeKey) {
    return Notification.create(notificationData);
  }

  const notification = await Notification.findOneAndUpdate(
    { student: studentId, dedupeKey: finalDedupeKey },
    { $setOnInsert: notificationData },
    {
      returnDocument: "after",
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  ).lean();

  return notification;
};

const createNotifications = async ({
  studentIds,
  type,
  priority = "NORMAL",
  targetExam = "",
  title,
  message,
  relatedId = null,
  relatedModel = null,
  actionUrl = null,
  expiresAt = null,
  dedupeKey = null,
}) => {
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    return [];
  }

  const uniqueStudentIds = [
    ...new Set(studentIds.map((id) => id.toString())),
  ];

  const notifications = [];
  for (const studentId of uniqueStudentIds) {
    try {
      const notification = await createNotification({
        studentId,
        type,
        priority,
        targetExam,
        title,
        message,
        relatedId,
        relatedModel,
        actionUrl,
        expiresAt,
        dedupeKey,
      });
      if (notification) notifications.push(notification);
    } catch (err) {
      // Skip individual blocked/invalid users during bulk sends
    }
  }

  return notifications;
};

// =====================================
// EXAM-TARGETED AUTO / BROADCAST NOTIFY
// =====================================
const notifyStudentsByExams = async ({
  examCategories = ["ALL"],
  type = "ANNOUNCEMENT",
  priority = "NORMAL",
  title,
  message,
  relatedId = null,
  relatedModel = null,
  actionUrl = null,
  dedupeKey = null,
}) => {
  const cleanCategories = Array.isArray(examCategories)
    ? examCategories.map((c) => String(c || "").trim()).filter(Boolean)
    : [];

  const sendToAll =
    cleanCategories.length === 0 || cleanCategories.includes("ALL");

  let targetStudentIds = [];

  if (sendToAll) {
    const students = await User.find({
      role: "student",
      isBlocked: { $ne: true },
    })
      .select("_id")
      .lean();
    targetStudentIds = students.map((s) => s._id);
  } else {
    const regexList = cleanCategories.map(
      (cat) => new RegExp(`^${escapeRegex(cat)}$`, "i")
    );
    const profiles = await Profile.find({
      preferredExam: { $in: regexList },
    })
      .select("userId")
      .lean();

    const userIds = profiles.map((p) => p.userId).filter(Boolean);
    if (userIds.length > 0) {
      const activeStudents = await User.find({
        _id: { $in: userIds },
        role: "student",
        isBlocked: { $ne: true },
      })
        .select("_id")
        .lean();
      targetStudentIds = activeStudents.map((s) => s._id);
    }
  }

  if (targetStudentIds.length === 0) {
    return { recipientCount: 0 };
  }

  const targetExamLabel = sendToAll
    ? "All Exams"
    : cleanCategories.length === 1
      ? cleanCategories[0]
      : `${cleanCategories[0]} +${cleanCategories.length - 1}`;

  const created = await createNotifications({
    studentIds: targetStudentIds,
    type,
    priority,
    targetExam: targetExamLabel,
    title,
    message,
    relatedId,
    relatedModel,
    actionUrl,
    dedupeKey,
  });

  return { recipientCount: created.length };
};

// =====================================
// GET STUDENT NOTIFICATIONS (With Type & Unread Filter)
// =====================================
const getStudentNotifications = async (
  studentId,
  { page = 1, limit = 10, unreadOnly = false, type = "" } = {}
) => {
  await validateStudent(studentId);

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (safePage - 1) * safeLimit;

  const query = {
    student: studentId,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  };

  if (unreadOnly === true) {
    query.isRead = false;
  }

  const normalizedType = String(type || "").trim().toUpperCase();
  if (normalizedType && normalizedType !== "ALL") {
    if (normalizedType === "EXAMS_RESULTS") {
      query.type = { $in: ["EXAM", "RESULT"] };
    } else if (ALLOWED_TYPES.includes(normalizedType)) {
      query.type = normalizedType;
    }
  }

  const [notifications, total] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    Notification.countDocuments(query),
  ]);

  return {
    notifications,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

const getUnreadCount = async (studentId) => {
  await validateStudent(studentId);

  return Notification.countDocuments({
    student: studentId,
    isRead: false,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  });
};

const markNotificationAsRead = async (studentId, notificationId) => {
  await validateStudent(studentId);

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, student: studentId },
    { $set: { isRead: true } },
    { returnDocument: "after" }
  ).lean();

  if (!notification) {
    throw new ApiError(404, "Notification not found.");
  }

  return notification;
};

const markAllNotificationsAsRead = async (studentId) => {
  await validateStudent(studentId);

  const result = await Notification.updateMany(
    { student: studentId, isRead: false },
    { $set: { isRead: true } }
  );

  return { modifiedCount: result.modifiedCount };
};

const deleteNotification = async (studentId, notificationId) => {
  await validateStudent(studentId);

  const deleted = await Notification.findOneAndDelete({
    _id: notificationId,
    student: studentId,
  }).lean();

  if (!deleted) {
    throw new ApiError(404, "Notification not found.");
  }

  return { deletedId: notificationId };
};

const clearReadNotifications = async (studentId) => {
  await validateStudent(studentId);

  const result = await Notification.deleteMany({
    student: studentId,
    isRead: true,
  });

  return { deletedCount: result.deletedCount };
};

module.exports = {
  createNotification,
  createNotifications,
  notifyStudentsByExams,
  getStudentNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearReadNotifications,
};
