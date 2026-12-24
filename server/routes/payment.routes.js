const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const controller = require("../controllers/payment.controller");

// Razorpay server-to-server webhook
router.post("/webhook", controller.webhook);

// 1. Individual Mock Test (One-Time)
router.post("/order", protect, authorize("student"), controller.createOrder);
router.post("/verify", protect, authorize("student"), controller.verify);

// 2. Test Series Bundle (One-Time)
router.post(
  "/series/order",
  protect,
  authorize("student"),
  controller.createSeriesOrder
);
router.post(
  "/series/verify",
  protect,
  authorize("student"),
  controller.verifySeries
);
router.get(
  "/series/purchased",
  protect,
  authorize("student"),
  controller.getPurchasedSeries
);

// 3. RankPe Pass (One-Time 6M / 1Y — No Auto-Debit)
router.post(
  "/pass/order",
  protect,
  authorize("student"),
  controller.createSubscriptionOrder
);
router.post(
  "/pass/verify",
  protect,
  authorize("student"),
  controller.verifySubscription
);
router.get(
  "/pass/status",
  protect,
  authorize("student"),
  controller.getSubscriptionStatus
);

// Legacy aliases kept for full backward compatibility
router.post(
  "/subscription/order",
  protect,
  authorize("student"),
  controller.createSubscriptionOrder
);
router.post(
  "/subscription/verify",
  protect,
  authorize("student"),
  controller.verifySubscription
);
router.get(
  "/subscription/status",
  protect,
  authorize("student"),
  controller.getSubscriptionStatus
);

module.exports = router;
