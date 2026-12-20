const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const controller = require("../controllers/notification.controller");

// ADMIN TARGETED BROADCAST
router.post(
  "/admin/broadcast",
  protect,
  authorize("admin", "superAdmin"),
  controller.adminBroadcast
);

// STUDENT NOTIFICATIONS
router.get(
  "/",
  protect,
  authorize("student"),
  controller.getStudentNotifications
);

router.get(
  "/unread-count",
  protect,
  authorize("student"),
  controller.getUnreadCount
);

router.patch(
  "/read-all",
  protect,
  authorize("student"),
  controller.markAllNotificationsAsRead
);

router.delete(
  "/clear-read",
  protect,
  authorize("student"),
  controller.clearReadNotifications
);

router.patch(
  "/:id/read",
  protect,
  authorize("student"),
  controller.markNotificationAsRead
);

router.delete(
  "/:id",
  protect,
  authorize("student"),
  controller.deleteNotification
);

module.exports = router;
