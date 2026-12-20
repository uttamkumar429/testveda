const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const studentHubController = require("../controllers/studentHub.controller");

// Chapter Tests
router.get(
  "/chapters",
  protect,
  authorize("student", "admin", "superAdmin"),
  studentHubController.getChapters
);

router.get(
  "/chapters/questions",
  protect,
  authorize("student", "admin", "superAdmin"),
  studentHubController.getChapterPracticeQuestions
);

// Current Affairs
router.get(
  "/current-affairs",
  protect,
  authorize("student", "admin", "superAdmin"),
  studentHubController.getCurrentAffairs
);

router.post(
  "/current-affairs",
  protect,
  authorize("admin", "superAdmin"),
  studentHubController.createCurrentAffair
);

router.delete(
  "/current-affairs/:id",
  protect,
  authorize("admin", "superAdmin"),
  studentHubController.deleteCurrentAffair
);

// Leaderboard
router.get(
  "/leaderboard",
  protect,
  authorize("student", "admin", "superAdmin"),
  studentHubController.getLeaderboard
);

// Saved / Bookmarked Questions
router.get(
  "/bookmarks",
  protect,
  authorize("student"),
  studentHubController.getBookmarks
);

router.post(
  "/bookmarks/toggle",
  protect,
  authorize("student"),
  studentHubController.toggleBookmark
);

module.exports = router;
