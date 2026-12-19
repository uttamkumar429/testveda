const express = require("express");

const router = express.Router();

const {
  getDashboard,
  getAdmins,
  createAdmin,
  deleteAdmin,
} = require("../controllers/admin.controller");

const {
  protect,
} = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");

/**
 * ===========================================
 * ADMIN DASHBOARD
 * ===========================================
 */

router.get(
  "/dashboard",
  protect,
  authorize("admin", "superAdmin"),
  getDashboard
);

/**
 * ===========================================
 * ADMIN TEAM MANAGEMENT
 * ===========================================
 */

router.get(
  "/admins",
  protect,
  authorize("admin", "superAdmin"),
  getAdmins
);

router.post(
  "/admins",
  protect,
  authorize("admin", "superAdmin"),
  createAdmin
);

router.delete(
  "/admins/:id",
  protect,
  authorize("admin", "superAdmin"),
  deleteAdmin
);

module.exports = router;