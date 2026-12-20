const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const testSeriesController = require("../controllers/testSeries.controller");

// Admin routes (must come before /:id)
router.get(
  "/admin/all",
  protect,
  authorize("admin", "superAdmin"),
  testSeriesController.adminListSeries
);

router.post(
  "/admin",
  protect,
  authorize("admin", "superAdmin"),
  testSeriesController.adminCreateSeries
);

router.patch(
  "/admin/:id",
  protect,
  authorize("admin", "superAdmin"),
  testSeriesController.adminUpdateSeries
);

router.delete(
  "/admin/:id",
  protect,
  authorize("admin", "superAdmin"),
  testSeriesController.adminDeleteSeries
);

// Student / shared read routes
router.get(
  "/",
  protect,
  authorize("student", "admin", "superAdmin"),
  testSeriesController.listPublishedSeries
);

router.get(
  "/:id",
  protect,
  authorize("student", "admin", "superAdmin"),
  testSeriesController.getSeriesDetail
);

module.exports = router;
