const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const excelUpload = require("../middleware/excelUpload.middleware");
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

router.get(
  "/current-affairs/bulk/template",
  protect,
  authorize("admin", "superAdmin"),
  studentHubController.downloadCurrentAffairsTemplate
);

router.post(
  "/current-affairs/bulk/import",
  protect,
  authorize("admin", "superAdmin"),
  excelUpload.single("file"),
  studentHubController.bulkImportCurrentAffairs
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

// Auto Mistake Notebook
router.get(
  "/mistakes",
  protect,
  authorize("student"),
  studentHubController.getMistakes
);

router.post(
  "/mistakes/log",
  protect,
  authorize("student"),
  studentHubController.logMistakeAttempt
);

router.post(
  "/mistakes/review",
  protect,
  authorize("student"),
  studentHubController.submitMistakeReview
);

router.post(
  "/mistakes/:questionId/toggle",
  protect,
  authorize("student"),
  studentHubController.toggleMistakeStatus
);

module.exports = router;
