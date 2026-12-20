const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const upload = require("../middleware/pdfUpload.middleware");
const controller = require("../controllers/studyMaterial.controller");

router.get(
  "/",
  protect,
  authorize("admin", "superAdmin"),
  controller.listAdmin
);

router.post(
  "/",
  protect,
  authorize("admin", "superAdmin"),
  upload.fields([
    { name: "englishFile", maxCount: 1 },
    { name: "hindiFile", maxCount: 1 },
    { name: "file", maxCount: 1 },
  ]),
  controller.create
);

router.delete(
  "/:id",
  protect,
  authorize("admin", "superAdmin"),
  controller.remove
);

module.exports = router;
