const asyncHandler = require("../middleware/asyncHandler");
const { successResponse } = require("../utils/response");
const {
  createPaymentOrder,
  verifyPayment,
  createSeriesOrder,
  verifySeriesPayment,
  getPurchasedSeries,
  createSubscriptionOrder,
  verifySubscriptionPayment,
  getSubscriptionStatus,
  processRazorpayWebhook,
} = require("../services/payment.service");

exports.createOrder = asyncHandler(async (req, res) => {
  const result = await createPaymentOrder(
    req.user._id,
    req.body.snapshotId
  );

  return successResponse(
    res,
    200,
    result.alreadyPaid
      ? "Test is already purchased."
      : "Payment order created successfully.",
    result
  );
});

exports.verify = asyncHandler(async (req, res) => {
  const result = await verifyPayment(
    req.user._id,
    req.body.snapshotId,
    req.body.razorpay_order_id,
    req.body.razorpay_payment_id,
    req.body.razorpay_signature
  );

  return successResponse(
    res,
    200,
    "Payment verified successfully.",
    result
  );
});

exports.createSeriesOrder = asyncHandler(async (req, res) => {
  const result = await createSeriesOrder(
    req.user._id,
    req.body.testSeriesId
  );

  return successResponse(
    res,
    200,
    result.alreadyPaid
      ? "Test series is already purchased."
      : "Test series payment order created successfully.",
    result
  );
});

exports.verifySeries = asyncHandler(async (req, res) => {
  const result = await verifySeriesPayment(
    req.user._id,
    req.body.testSeriesId,
    req.body.razorpay_order_id,
    req.body.razorpay_payment_id,
    req.body.razorpay_signature
  );

  return successResponse(
    res,
    200,
    "Test series unlocked successfully.",
    result
  );
});

exports.getPurchasedSeries = asyncHandler(async (req, res) => {
  const result = await getPurchasedSeries(req.user._id);

  return successResponse(
    res,
    200,
    "Purchased test series fetched successfully.",
    result
  );
});

exports.createSubscriptionOrder = asyncHandler(async (req, res) => {
  const result = await createSubscriptionOrder(
    req.user._id,
    req.body?.plan || "PASS_6M"
  );

  return successResponse(
    res,
    200,
    "RankPe Pass order created successfully.",
    result
  );
});

exports.verifySubscription = asyncHandler(async (req, res) => {
  const result = await verifySubscriptionPayment(
    req.user._id,
    req.body.razorpay_order_id,
    req.body.razorpay_payment_id,
    req.body.razorpay_signature
  );

  return successResponse(
    res,
    200,
    "RankPe Pass activated successfully.",
    result
  );
});

exports.getSubscriptionStatus = asyncHandler(async (req, res) => {
  const result = await getSubscriptionStatus(req.user._id);

  return successResponse(
    res,
    200,
    "RankPe Pass status fetched successfully.",
    result
  );
});

exports.webhook = asyncHandler(async (req, res) => {
  const result = await processRazorpayWebhook(
    req.rawBody,
    req.headers["x-razorpay-signature"],
    req.headers["x-razorpay-event-id"],
    req.body?.event,
    req.body?.payload
  );

  return res.status(200).json({
    success: true,
    received: true,
    ...result,
  });
});
