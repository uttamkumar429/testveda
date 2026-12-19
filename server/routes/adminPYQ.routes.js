const express = require("express");
const multer = require("multer");

const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const controller = require("../controllers/pyq.controller");

// =====================================
// MULTER CONFIG
// =====================================

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB
  },
});

// =====================================
// ADMIN PYQ ROUTES
// =====================================

// Get all PYQs
router.get(
  "/",
  protect,
  authorize("admin", "superAdmin"),
  controller.listAdmin
);

// Create PYQ
router.post(
  "/",
  protect,
  authorize("admin", "superAdmin"),
  upload.single("file"),
  controller.create
);

// Update PYQ
router.put(
  "/:id",
  protect,
  authorize("admin", "superAdmin"),
  upload.single("file"),
  controller.update
);

// Delete PYQ
router.delete(
  "/:id",
  protect,
  authorize("admin", "superAdmin"),
  controller.remove
);

module.exports = router;