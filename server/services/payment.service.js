const crypto = require("crypto");
const mongoose = require("mongoose");
const TestSnapshot = require("../models/TestSnapshot");
const TestPurchase = require("../models/TestPurchase");
const TestSeriesPurchase = require("../models/TestSeriesPurchase");
const Subscription = require("../models/Subscription");
const PaymentWebhookEvent = require("../models/PaymentWebhookEvent");
const ApiError = require("../utils/ApiError");
const {
  getStudentAccessStatus,
  getPurchasedSeriesIds,
} = require("./access.service");

const RAZORPAY_BASE_URL = "https://api.razorpay.com/v1";
const RAZORPAY_API_TIMEOUT_MS = Math.max(
  3000,
  Number(process.env.RAZORPAY_API_TIMEOUT_MS || 10000)
);
const ORDER_CREATION_LOCK_MS = 30000;

const getTestSeriesModel = () => {
  if (mongoose.models.TestSeries) {
    return mongoose.models.TestSeries;
  }
  try {
    return require("../models/TestSeries");
  } catch {
    throw new ApiError(500, "TestSeries model is not available.");
  }
};

const isMockMode = () =>
  String(process.env.PAYMENT_MODE || "razorpay").toLowerCase() === "mock";

const getRazorpayConfig = () => {
  if (isMockMode()) {
    if (process.env.NODE_ENV === "production") {
      throw new ApiError(
        500,
        "Mock payment mode is disabled in production."
      );
    }

    return {
      keyId: "mock_key",
      keySecret: "mock_secret",
    };
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new ApiError(503, "Payment service is not configured.");
  }

  return { keyId, keySecret };
};

const getWebhookSecret = () => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!secret) {
    throw new ApiError(503, "Payment webhook is not configured.");
  }

  return secret;
};

const toPaise = (amountRupees) => {
  const amount = Number(amountRupees);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError(400, "Invalid payment amount.");
  }

  const paise = Math.round(amount * 100);

  if (!Number.isSafeInteger(paise) || paise <= 0) {
    throw new ApiError(400, "Invalid payment amount.");
  }

  return paise;
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

const safeTimingCompare = (expected, actual) => {
  if (
    typeof expected !== "string" ||
    typeof actual !== "string" ||
    expected.length !== actual.length
  ) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(expected, "utf8"),
    Buffer.from(actual, "utf8")
  );
};

const razorpayRequest = async (method, path, body) => {
  const { keyId, keySecret } = getRazorpayConfig();
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    RAZORPAY_API_TIMEOUT_MS
  );

  try {
    let response;

    try {
      response = await fetch(`${RAZORPAY_BASE_URL}${path}`, {
        method,
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (error) {
      if (error?.name === "AbortError") {
        throw new ApiError(
          504,
          "Payment gateway request timed out. Please try again."
        );
      }

      throw new ApiError(
        502,
        "Unable to reach the payment gateway. Please try again."
      );
    }

    let data = null;

    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      throw new ApiError(
        502,
        data?.error?.description || "Payment gateway request failed."
      );
    }

    return data;
  } finally {
    clearTimeout(timeout);
  }
};

// Category-Scoped One-Time RankPe Pass plans (No monthly auto-debit)
const getPassPlans = () => {
  const currency = String(
    process.env.PASS_CURRENCY || process.env.SUBSCRIPTION_CURRENCY || "INR"
  ).toUpperCase();

  return {
    BOARD_6M: {
      code: "BOARD_6M",
      category: "BOARD",
      name: "Board Exam Pass (6 Months)",
      price: Number(process.env.BOARD_6M_PRICE || 99),
      days: Math.floor(Number(process.env.BOARD_6M_DAYS || 180)),
      currency,
      badge: "Board Special",
    },
    BOARD_1Y: {
      code: "BOARD_1Y",
      category: "BOARD",
      name: "Board Exam Pass (1 Year)",
      price: Number(process.env.BOARD_1Y_PRICE || 149),
      days: Math.floor(Number(process.env.BOARD_1Y_DAYS || 365)),
      currency,
      badge: "Best Value",
    },
    GOVT_6M: {
      code: "GOVT_6M",
      category: "GOVT",
      name: "Govt Exam Pass (6 Months)",
      price: Number(process.env.GOVT_6M_PRICE || process.env.PASS_6M_PRICE || 199),
      days: Math.floor(Number(process.env.GOVT_6M_DAYS || process.env.PASS_6M_DAYS || 180)),
      currency,
      badge: "Popular",
    },
    GOVT_1Y: {
      code: "GOVT_1Y",
      category: "GOVT",
      name: "Govt Exam Pass (1 Year)",
      price: Number(process.env.GOVT_1Y_PRICE || process.env.PASS_1Y_PRICE || 299),
      days: Math.floor(Number(process.env.GOVT_1Y_DAYS || process.env.PASS_1Y_DAYS || 365)),
      currency,
      badge: "Best Value",
    },
  };
};

const resolvePassPlan = (requestedPlan) => {
  const plans = getPassPlans();
  const normalized = String(requestedPlan || "BOARD_6M").toUpperCase();
  if (normalized === "PASS_6M") return plans.GOVT_6M;
  if (normalized === "PASS_1Y") return plans.GOVT_1Y;
  const selected = plans[normalized] || plans.BOARD_6M;

  if (
    !Number.isFinite(selected.price) ||
    selected.price <= 0 ||
    !Number.isFinite(selected.days) ||
    selected.days <= 0 ||
    !/^[A-Z]{3}$/.test(selected.currency)
  ) {
    throw new ApiError(500, "RankPe Pass configuration is invalid.");
  }

  return selected;
};

const getOrder = async (orderId) =>
  razorpayRequest("GET", `/orders/${encodeURIComponent(orderId)}`);

const getCapturedPaymentForOrder = async (
  orderId,
  expectedAmount,
  expectedCurrency
) => {
  const result = await razorpayRequest(
    "GET",
    `/orders/${encodeURIComponent(orderId)}/payments`
  );

  const expectedPaise = toPaise(expectedAmount);

  return (result?.items || []).find(
    (payment) =>
      payment?.status === "captured" &&
      payment?.order_id === orderId &&
      Number(payment?.amount) === expectedPaise &&
      payment?.currency === expectedCurrency
  );
};

// =========================================================
// 1. INDIVIDUAL MOCK TEST PURCHASE (ONE-TIME)
// =========================================================

const buildTestOrderResponse = (purchase, snapshot, keyId) => ({
  alreadyPaid: purchase.status === "PAID",
  keyId,
  orderId: purchase.razorpayOrderId,
  amount: toPaise(purchase.amount),
  currency: purchase.currency,
  testSnapshotId: snapshot._id,
  title: snapshot.title,
  mock: false,
});

const markTestPurchasePaid = async (purchase, razorpayPaymentId) => {
  if (purchase.status === "PAID") {
    return purchase;
  }

  return TestPurchase.findOneAndUpdate(
    { _id: purchase._id, status: { $ne: "PAID" } },
    {
      $set: {
        status: "PAID",
        razorpayPaymentId,
        failureReason: null,
        orderCreationLockUntil: null,
      },
    },
    { new: true }
  );
};

const createPaymentOrder = async (studentId, snapshotId) => {
  if (
    !mongoose.isValidObjectId(studentId) ||
    !mongoose.isValidObjectId(snapshotId)
  ) {
    throw new ApiError(400, "Invalid payment request.");
  }

  const snapshot = await TestSnapshot.findById(snapshotId)
    .select("_id title isPaid price startTime endTime")
    .lean();

  if (!snapshot) {
    throw new ApiError(404, "Test not found.");
  }

  if (!snapshot.isPaid) {
    throw new ApiError(400, "This test is free.");
  }

  const amountRupees = Number(snapshot.price);
  const amount = toPaise(amountRupees);

  let purchase = await TestPurchase.findOne({
    student: studentId,
    testSnapshot: snapshotId,
  });

  if (purchase?.status === "PAID") {
    return { alreadyPaid: true, testSnapshotId: snapshotId };
  }

  const { keyId } = getRazorpayConfig();

  if (isMockMode()) {
    if (purchase?.status === "CREATED" && purchase.razorpayOrderId) {
      return {
        alreadyPaid: false,
        mock: true,
        keyId,
        orderId: purchase.razorpayOrderId,
        amount,
        currency: "INR",
        testSnapshotId: snapshotId,
        title: snapshot.title,
      };
    }

    const mockOrderId = `mock_order_${Date.now()}_${crypto
      .randomBytes(4)
      .toString("hex")}`;

    if (!purchase) {
      purchase = await TestPurchase.create({
        student: studentId,
        testSnapshot: snapshotId,
        amount: amountRupees,
        currency: "INR",
        status: "CREATED",
        razorpayOrderId: mockOrderId,
      });
    } else {
      purchase.amount = amountRupees;
      purchase.currency = "INR";
      purchase.status = "CREATED";
      purchase.razorpayOrderId = mockOrderId;
      purchase.razorpayPaymentId = null;
      purchase.failureReason = null;
      await purchase.save();
    }

    return {
      alreadyPaid: false,
      mock: true,
      keyId,
      orderId: mockOrderId,
      amount,
      currency: "INR",
      testSnapshotId: snapshotId,
      title: snapshot.title,
    };
  }

  if (purchase?.razorpayOrderId) {
    const order = await getOrder(purchase.razorpayOrderId);

    if (order?.status === "paid") {
      const capturedPayment = await getCapturedPaymentForOrder(
        purchase.razorpayOrderId,
        purchase.amount,
        purchase.currency
      );

      if (capturedPayment) {
        const updated = await markTestPurchasePaid(
          purchase,
          capturedPayment.id
        );

        return {
          alreadyPaid: true,
          testSnapshotId: snapshotId,
          paymentId: updated?.razorpayPaymentId || capturedPayment.id,
        };
      }

      throw new ApiError(
        409,
        "Payment is captured by the gateway but is still being reconciled. Please try again shortly."
      );
    }

    return buildTestOrderResponse(purchase, snapshot, keyId);
  }

  const lockUntil = new Date(Date.now() + ORDER_CREATION_LOCK_MS);

  if (!purchase) {
    try {
      purchase = await TestPurchase.create({
        student: studentId,
        testSnapshot: snapshotId,
        amount: amountRupees,
        currency: "INR",
        status: "CREATED",
        razorpayOrderId: null,
        orderCreationLockUntil: lockUntil,
      });
    } catch (error) {
      if (error?.code !== 11000) throw error;

      purchase = await TestPurchase.findOne({
        student: studentId,
        testSnapshot: snapshotId,
      });

      if (purchase?.razorpayOrderId) {
        return buildTestOrderResponse(purchase, snapshot, keyId);
      }

      throw new ApiError(
        409,
        "Payment order is already being created. Please try again shortly."
      );
    }
  } else {
    const locked = await TestPurchase.findOneAndUpdate(
      {
        _id: purchase._id,
        $or: [
          { orderCreationLockUntil: null },
          { orderCreationLockUntil: { $lt: new Date() } },
        ],
        razorpayOrderId: null,
      },
      {
        $set: {
          orderCreationLockUntil: lockUntil,
          amount: amountRupees,
          currency: "INR",
          status: "CREATED",
          failureReason: null,
        },
      },
      { new: true }
    );

    if (!locked) {
      throw new ApiError(
        409,
        "Payment order is already being created. Please try again shortly."
      );
    }

    purchase = locked;
  }

  try {
    const receipt = `rankpe_t_${String(studentId).slice(-6)}_${String(
      snapshotId
    ).slice(-6)}_${Date.now()}`;

    const order = await razorpayRequest("POST", "/orders", {
      amount,
      currency: "INR",
      receipt: receipt.slice(0, 40),
      notes: {
        testSnapshotId: snapshotId.toString(),
        studentId: studentId.toString(),
        type: "TEST_PURCHASE",
      },
    });

    await TestPurchase.findByIdAndUpdate(purchase._id, {
      $set: {
        amount: amountRupees,
        currency: "INR",
        status: "CREATED",
        razorpayOrderId: order.id,
        razorpayPaymentId: null,
        failureReason: null,
        orderCreationLockUntil: null,
      },
    });

    return {
      alreadyPaid: false,
      mock: false,
      keyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      testSnapshotId: snapshotId,
      title: snapshot.title,
    };
  } catch (error) {
    await TestPurchase.findByIdAndUpdate(purchase._id, {
      $set: {
        status: "FAILED",
        orderCreationLockUntil: null,
        failureReason: error.message,
      },
    });

    throw error;
  }
};

const verifyPayment = async (
  studentId,
  snapshotId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
) => {
  if (
    !mongoose.isValidObjectId(studentId) ||
    !mongoose.isValidObjectId(snapshotId) ||
    !razorpayOrderId ||
    !razorpayPaymentId ||
    !razorpaySignature
  ) {
    throw new ApiError(400, "Invalid payment verification request.");
  }

  const purchase = await TestPurchase.findOne({
    student: studentId,
    testSnapshot: snapshotId,
    razorpayOrderId,
  });

  if (!purchase) {
    throw new ApiError(404, "Payment order not found.");
  }

  if (purchase.status === "PAID") {
    return {
      paid: true,
      testSnapshotId: snapshotId,
      paymentId: purchase.razorpayPaymentId,
    };
  }

  if (isMockMode()) {
    const updated = await markTestPurchasePaid(purchase, razorpayPaymentId);

    return {
      paid: true,
      mock: true,
      testSnapshotId: snapshotId,
      paymentId: updated.razorpayPaymentId,
    };
  }

  const { keySecret } = getRazorpayConfig();
  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${purchase.razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  if (!safeTimingCompare(expectedSignature, razorpaySignature)) {
    throw new ApiError(400, "Payment signature verification failed.");
  }

  const payment = await razorpayRequest(
    "GET",
    `/payments/${encodeURIComponent(razorpayPaymentId)}`
  );

  if (
    payment.order_id !== purchase.razorpayOrderId ||
    payment.status !== "captured" ||
    Number(payment.amount) !== toPaise(purchase.amount) ||
    payment.currency !== purchase.currency
  ) {
    throw new ApiError(
      400,
      "Payment has not been captured or does not match the order."
    );
  }

  const updated = await markTestPurchasePaid(purchase, razorpayPaymentId);

  return {
    paid: true,
    testSnapshotId: snapshotId,
    paymentId: updated?.razorpayPaymentId || razorpayPaymentId,
  };
};

const hasPaidForTest = async (studentId, snapshotId) => {
  if (
    !mongoose.isValidObjectId(studentId) ||
    !mongoose.isValidObjectId(snapshotId)
  ) {
    return false;
  }

  const purchase = await TestPurchase.findOne({
    student: studentId,
    testSnapshot: snapshotId,
    status: "PAID",
  })
    .select("_id")
    .lean();

  return Boolean(purchase);
};

// =========================================================
// 2. TEST SERIES BUNDLE PURCHASE (ONE-TIME)
// =========================================================

const markSeriesPurchasePaid = async (
  purchase,
  razorpayPaymentId,
  validityDays = 180
) => {
  if (purchase.status === "PAID") {
    return purchase;
  }

  const now = new Date();
  const validUntil =
    validityDays > 0 ? addDays(now, Math.floor(validityDays)) : null;

  return TestSeriesPurchase.findOneAndUpdate(
    { _id: purchase._id, status: { $ne: "PAID" } },
    {
      $set: {
        status: "PAID",
        razorpayPaymentId,
        paidAt: now,
        validUntil,
        failureReason: null,
        orderCreationLockUntil: null,
      },
    },
    { new: true }
  );
};

const createSeriesOrder = async (studentId, testSeriesId) => {
  if (
    !mongoose.isValidObjectId(studentId) ||
    !mongoose.isValidObjectId(testSeriesId)
  ) {
    throw new ApiError(400, "Invalid test series payment request.");
  }

  const TestSeries = getTestSeriesModel();
  const series = await TestSeries.findById(testSeriesId)
    .select("_id title isPaid price validityDays")
    .lean();

  if (!series) {
    throw new ApiError(404, "Test series not found.");
  }

  if (!series.isPaid || Number(series.price || 0) <= 0) {
    throw new ApiError(400, "This test series is free.");
  }

  const amountRupees = Number(series.price);
  const amount = toPaise(amountRupees);
  const validityDays = Math.max(0, Number(series.validityDays || 180));

  let purchase = await TestSeriesPurchase.findOne({
    student: studentId,
    testSeries: testSeriesId,
  });

  if (
    purchase?.status === "PAID" &&
    (!purchase.validUntil || purchase.validUntil >= new Date())
  ) {
    return {
      alreadyPaid: true,
      testSeriesId,
      validUntil: purchase.validUntil,
    };
  }

  const { keyId } = getRazorpayConfig();

  if (isMockMode()) {
    const mockOrderId = `mock_series_${Date.now()}_${crypto
      .randomBytes(4)
      .toString("hex")}`;

    purchase = await TestSeriesPurchase.findOneAndUpdate(
      { student: studentId, testSeries: testSeriesId },
      {
        $set: {
          amount: amountRupees,
          currency: "INR",
          status: "CREATED",
          razorpayOrderId: mockOrderId,
          razorpayPaymentId: null,
          failureReason: null,
        },
      },
      { new: true, upsert: true }
    );

    return {
      alreadyPaid: false,
      mock: true,
      keyId,
      orderId: mockOrderId,
      amount,
      currency: "INR",
      testSeriesId,
      title: series.title,
      validityDays,
    };
  }

  if (purchase?.razorpayOrderId && purchase.status === "CREATED") {
    const order = await getOrder(purchase.razorpayOrderId);

    if (order?.status === "paid") {
      const capturedPayment = await getCapturedPaymentForOrder(
        purchase.razorpayOrderId,
        purchase.amount,
        purchase.currency
      );

      if (capturedPayment) {
        const updated = await markSeriesPurchasePaid(
          purchase,
          capturedPayment.id,
          validityDays
        );

        return {
          alreadyPaid: true,
          testSeriesId,
          validUntil: updated?.validUntil || null,
          paymentId: updated?.razorpayPaymentId || capturedPayment.id,
        };
      }

      throw new ApiError(
        409,
        "Payment is captured by the gateway but is still being reconciled."
      );
    }

    return {
      alreadyPaid: false,
      mock: false,
      keyId,
      orderId: purchase.razorpayOrderId,
      amount: toPaise(purchase.amount),
      currency: purchase.currency,
      testSeriesId,
      title: series.title,
      validityDays,
    };
  }

  const lockUntil = new Date(Date.now() + ORDER_CREATION_LOCK_MS);

  if (!purchase) {
    purchase = await TestSeriesPurchase.create({
      student: studentId,
      testSeries: testSeriesId,
      amount: amountRupees,
      currency: "INR",
      status: "CREATED",
      orderCreationLockUntil: lockUntil,
    });
  } else {
    const locked = await TestSeriesPurchase.findOneAndUpdate(
      {
        _id: purchase._id,
        $or: [
          { orderCreationLockUntil: null },
          { orderCreationLockUntil: { $lt: new Date() } },
        ],
      },
      {
        $set: {
          amount: amountRupees,
          currency: "INR",
          status: "CREATED",
          razorpayOrderId: null,
          razorpayPaymentId: null,
          failureReason: null,
          orderCreationLockUntil: lockUntil,
        },
      },
      { new: true }
    );

    if (!locked) {
      throw new ApiError(
        409,
        "Test series payment order is already being created."
      );
    }

    purchase = locked;
  }

  try {
    const receipt = `rankpe_s_${String(studentId).slice(-6)}_${String(
      testSeriesId
    ).slice(-6)}_${Date.now()}`;

    const order = await razorpayRequest("POST", "/orders", {
      amount,
      currency: "INR",
      receipt: receipt.slice(0, 40),
      notes: {
        studentId: String(studentId),
        testSeriesId: String(testSeriesId),
        validityDays: String(validityDays),
        type: "SERIES_PURCHASE",
      },
    });

    await TestSeriesPurchase.findByIdAndUpdate(purchase._id, {
      $set: {
        razorpayOrderId: order.id,
        orderCreationLockUntil: null,
        failureReason: null,
      },
    });

    return {
      alreadyPaid: false,
      mock: false,
      keyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      testSeriesId,
      title: series.title,
      validityDays,
    };
  } catch (error) {
    await TestSeriesPurchase.findByIdAndUpdate(purchase._id, {
      $set: {
        status: "FAILED",
        orderCreationLockUntil: null,
        failureReason: error.message,
      },
    });

    throw error;
  }
};

const verifySeriesPayment = async (
  studentId,
  testSeriesId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
) => {
  if (
    !mongoose.isValidObjectId(studentId) ||
    !mongoose.isValidObjectId(testSeriesId) ||
    !razorpayOrderId ||
    !razorpayPaymentId ||
    !razorpaySignature
  ) {
    throw new ApiError(400, "Invalid test series verification request.");
  }

  const purchase = await TestSeriesPurchase.findOne({
    student: studentId,
    testSeries: testSeriesId,
    razorpayOrderId,
  });

  if (!purchase) {
    throw new ApiError(404, "Test series payment order not found.");
  }

  const TestSeries = getTestSeriesModel();
  const series = await TestSeries.findById(testSeriesId)
    .select("validityDays")
    .lean();
  const validityDays = Math.max(0, Number(series?.validityDays || 180));

  if (purchase.status === "PAID") {
    return {
      paid: true,
      testSeriesId,
      validUntil: purchase.validUntil,
      paymentId: purchase.razorpayPaymentId,
    };
  }

  if (isMockMode()) {
    const updated = await markSeriesPurchasePaid(
      purchase,
      razorpayPaymentId,
      validityDays
    );

    return {
      paid: true,
      mock: true,
      testSeriesId,
      validUntil: updated?.validUntil || null,
      paymentId: updated?.razorpayPaymentId || razorpayPaymentId,
    };
  }

  const { keySecret } = getRazorpayConfig();
  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${purchase.razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  if (!safeTimingCompare(expectedSignature, razorpaySignature)) {
    throw new ApiError(400, "Payment signature verification failed.");
  }

  const payment = await razorpayRequest(
    "GET",
    `/payments/${encodeURIComponent(razorpayPaymentId)}`
  );

  if (
    payment.order_id !== purchase.razorpayOrderId ||
    payment.status !== "captured" ||
    Number(payment.amount) !== toPaise(purchase.amount) ||
    payment.currency !== purchase.currency
  ) {
    throw new ApiError(
      400,
      "Payment has not been captured or does not match the order."
    );
  }

  const updated = await markSeriesPurchasePaid(
    purchase,
    razorpayPaymentId,
    validityDays
  );

  return {
    paid: true,
    testSeriesId,
    validUntil: updated?.validUntil || null,
    paymentId: updated?.razorpayPaymentId || razorpayPaymentId,
  };
};

const getPurchasedSeries = async (studentId) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(400, "Invalid student ID.");
  }

  const seriesIds = await getPurchasedSeriesIds(studentId);
  return { purchasedSeriesIds: seriesIds };
};

// =========================================================
// 3. RANKPE PASS (ONE-TIME 6M / 1Y — NO AUTO-DEBIT)
// =========================================================

const activateSubscription = async (
  subscription,
  razorpayPaymentId,
  durationDays
) => {
  if (
    subscription.status === "ACTIVE" &&
    subscription.razorpayPaymentId === razorpayPaymentId
  ) {
    return subscription;
  }

  if (subscription.status === "ACTIVE") {
    throw new ApiError(409, "RankPe Pass is already active.");
  }

  const startDate = new Date();
  const endDate = addDays(startDate, durationDays);

  const updated = await Subscription.findOneAndUpdate(
    { _id: subscription._id, status: { $ne: "ACTIVE" } },
    {
      $set: {
        status: "ACTIVE",
        startDate,
        endDate,
        razorpayPaymentId,
        activatedAt: startDate,
        pendingKey: null,
        failureReason: null,
        orderCreationLockUntil: null,
      },
    },
    { new: true }
  );

  if (!updated) {
    const current = await Subscription.findById(subscription._id);
    if (
      current?.status === "ACTIVE" &&
      current.razorpayPaymentId === razorpayPaymentId
    ) {
      return current;
    }

    throw new ApiError(409, "RankPe Pass could not be activated safely.");
  }

  return updated;
};

const createSubscriptionOrder = async (studentId, requestedPlan = "BOARD_6M") => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(400, "Invalid student ID.");
  }

  const planConfig = resolvePassPlan(requestedPlan);
  const { keyId } = getRazorpayConfig();
  const amount = toPaise(planConfig.price);
  const pendingKey = `${studentId}:${planConfig.code}`;

  const activePass = await Subscription.findOne({
    student: studentId,
    status: "ACTIVE",
    startDate: { $lte: new Date() },
    endDate: { $gte: new Date() },
    $or: [
      { category: planConfig.category },
      { category: "ALL" },
      { category: { $exists: false } },
    ],
  })
    .select("_id endDate plan category")
    .lean();

  if (activePass) {
    throw new ApiError(
      409,
      `You already have an active ${planConfig.category === "BOARD" ? "Board Exam" : "Govt Exam"} Pass.`
    );
  }

  let subscription = await Subscription.findOne({
    student: studentId,
    plan: planConfig.code,
    status: "PENDING",
  }).sort({ createdAt: -1 });

  if (isMockMode()) {
    const mockOrderId =
      subscription?.razorpayOrderId ||
      `mock_pass_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;

    if (!subscription) {
      subscription = await Subscription.create({
        student: studentId,
        category: planConfig.category,
        plan: planConfig.code,
        amount: planConfig.price,
        currency: planConfig.currency,
        status: "PENDING",
        razorpayOrderId: mockOrderId,
        pendingKey,
      });
    } else {
      subscription.amount = planConfig.price;
      subscription.currency = planConfig.currency;
      subscription.razorpayOrderId = mockOrderId;
      subscription.pendingKey = pendingKey;
      await subscription.save();
    }

    return {
      mock: true,
      subscriptionId: subscription._id,
      orderId: mockOrderId,
      amount,
      currency: planConfig.currency,
      keyId,
      plan: planConfig.code,
      planName: planConfig.name,
      durationDays: planConfig.days,
    };
  }

  if (subscription?.razorpayOrderId) {
    const order = await getOrder(subscription.razorpayOrderId);

    if (order?.status === "paid") {
      const capturedPayment = await getCapturedPaymentForOrder(
        subscription.razorpayOrderId,
        subscription.amount,
        subscription.currency
      );

      if (capturedPayment) {
        const activated = await activateSubscription(
          subscription,
          capturedPayment.id,
          planConfig.days
        );

        return {
          subscriptionId: activated._id,
          orderId: subscription.razorpayOrderId,
          amount,
          currency: planConfig.currency,
          keyId,
          plan: planConfig.code,
          planName: planConfig.name,
          durationDays: planConfig.days,
          reconciled: true,
          mock: false,
        };
      }

      throw new ApiError(
        409,
        "Payment is captured by the gateway but is still being reconciled."
      );
    }

    return {
      subscriptionId: subscription._id,
      orderId: subscription.razorpayOrderId,
      amount: toPaise(subscription.amount),
      currency: subscription.currency,
      keyId,
      plan: subscription.plan,
      planName: planConfig.name,
      durationDays: planConfig.days,
      mock: false,
    };
  }

  if (!subscription) {
    try {
      subscription = await Subscription.create({
        student: studentId,
        category: planConfig.category,
        plan: planConfig.code,
        amount: planConfig.price,
        currency: planConfig.currency,
        status: "PENDING",
        razorpayOrderId: null,
        pendingKey,
        orderCreationLockUntil: new Date(Date.now() + ORDER_CREATION_LOCK_MS),
      });
    } catch (error) {
      if (error?.code !== 11000) throw error;

      subscription = await Subscription.findOne({
        student: studentId,
        category: planConfig.category,
        plan: planConfig.code,
        status: "PENDING",
      }).sort({ createdAt: -1 });

      if (subscription?.razorpayOrderId) {
        return {
          subscriptionId: subscription._id,
          orderId: subscription.razorpayOrderId,
          amount: toPaise(subscription.amount),
          currency: subscription.currency,
          keyId,
          plan: subscription.plan,
          planName: planConfig.name,
          durationDays: planConfig.days,
          mock: false,
        };
      }

      throw new ApiError(
        409,
        "RankPe Pass order is already being created. Please try again shortly."
      );
    }
  } else {
    const locked = await Subscription.findOneAndUpdate(
      {
        _id: subscription._id,
        razorpayOrderId: null,
        $or: [
          { orderCreationLockUntil: null },
          { orderCreationLockUntil: { $lt: new Date() } },
        ],
      },
      {
        $set: {
          amount: planConfig.price,
          currency: planConfig.currency,
          orderCreationLockUntil: new Date(
            Date.now() + ORDER_CREATION_LOCK_MS
          ),
        },
      },
      { new: true }
    );

    if (!locked) {
      throw new ApiError(
        409,
        "RankPe Pass order is already being created. Please try again shortly."
      );
    }

    subscription = locked;
  }

  try {
    const receipt = `rankpe_p_${String(studentId).slice(-8)}_${Date.now()}`;

    const order = await razorpayRequest("POST", "/orders", {
      amount,
      currency: planConfig.currency,
      receipt: receipt.slice(0, 40),
      notes: {
        studentId: String(studentId),
        type: "RANKPE_PASS",
        plan: planConfig.code,
        subscriptionId: String(subscription._id),
      },
    });

    await Subscription.findByIdAndUpdate(subscription._id, {
      $set: {
        amount: planConfig.price,
        currency: planConfig.currency,
        status: "PENDING",
        razorpayOrderId: order.id,
        razorpayPaymentId: null,
        pendingKey,
        failureReason: null,
        orderCreationLockUntil: null,
      },
    });

    return {
      subscriptionId: subscription._id,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      plan: planConfig.code,
      planName: planConfig.name,
      durationDays: planConfig.days,
      mock: false,
    };
  } catch (error) {
    await Subscription.findByIdAndUpdate(subscription._id, {
      $set: {
        status: "FAILED",
        orderCreationLockUntil: null,
        failureReason: error.message,
        pendingKey: null,
      },
    });

    throw error;
  }
};

const verifySubscriptionPayment = async (
  studentId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
) => {
  if (
    !mongoose.isValidObjectId(studentId) ||
    !razorpayOrderId ||
    !razorpayPaymentId ||
    !razorpaySignature
  ) {
    throw new ApiError(
      400,
      "Invalid RankPe Pass payment verification request."
    );
  }

  const subscription = await Subscription.findOne({
    student: studentId,
    razorpayOrderId,
  });

  if (!subscription) {
    throw new ApiError(404, "RankPe Pass order not found.");
  }

  const planConfig = resolvePassPlan(subscription.plan);

  if (isMockMode()) {
    const activated = await activateSubscription(
      subscription,
      razorpayPaymentId || `mock_payment_${Date.now()}`,
      planConfig.days
    );

    return {
      mock: true,
      subscriptionId: activated._id,
      plan: activated.plan,
      amount: activated.amount,
      currency: activated.currency,
      status: activated.status,
      startDate: activated.startDate,
      endDate: activated.endDate,
    };
  }

  if (
    subscription.status === "ACTIVE" &&
    subscription.razorpayPaymentId === razorpayPaymentId
  ) {
    return {
      subscriptionId: subscription._id,
      plan: subscription.plan,
      status: subscription.status,
      startDate: subscription.startDate,
      endDate: subscription.endDate,
    };
  }

  const { keySecret } = getRazorpayConfig();
  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${subscription.razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  if (!safeTimingCompare(expectedSignature, razorpaySignature)) {
    throw new ApiError(400, "Payment signature verification failed.");
  }

  const payment = await razorpayRequest(
    "GET",
    `/payments/${encodeURIComponent(razorpayPaymentId)}`
  );

  if (
    payment.order_id !== subscription.razorpayOrderId ||
    payment.status !== "captured" ||
    Number(payment.amount) !== toPaise(subscription.amount) ||
    payment.currency !== subscription.currency
  ) {
    throw new ApiError(
      400,
      "Payment has not been captured or does not match the pass order."
    );
  }

  const activated = await activateSubscription(
    subscription,
    razorpayPaymentId,
    planConfig.days
  );

  return {
    subscriptionId: activated._id,
    plan: activated.plan,
    amount: activated.amount,
    currency: activated.currency,
    status: activated.status,
    startDate: activated.startDate,
    endDate: activated.endDate,
  };
};

const getSubscriptionStatus = async (studentId) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(400, "Invalid student ID.");
  }

  const access = await getStudentAccessStatus(studentId);
  const plans = getPassPlans();

  return {
    active: Boolean(access.subscription),
    premiumAccess: Boolean(access.premiumAccess),
    accessType: access.accessType,
    trial: access.trial,
    subscription: access.subscription,
    activePasses: access.activePasses,
    purchasedSeriesIds: access.purchasedSeriesIds,
    plan: {
      name: plans.BOARD_6M.name,
      code: plans.BOARD_6M.code,
      category: "BOARD",
      amount: plans.BOARD_6M.price,
      currency: plans.BOARD_6M.currency,
      durationDays: plans.BOARD_6M.days,
    },
    plans: Object.values(plans),
    plansByCategory: {
      BOARD: [plans.BOARD_6M, plans.BOARD_1Y],
      GOVT: [plans.GOVT_6M, plans.GOVT_1Y],
    },
  };
};

// =========================================================
// 4. RAZORPAY WEBHOOK (HANDLES TEST + SERIES + RANKPE PASS)
// =========================================================

const processCapturedPayment = async (payment) => {
  const orderId = payment?.order_id;

  if (!orderId || payment?.status !== "captured") {
    return { handled: false };
  }

  // A. Individual Test
  const testPurchase = await TestPurchase.findOne({
    razorpayOrderId: orderId,
  });

  if (testPurchase) {
    if (
      Number(payment.amount) !== toPaise(testPurchase.amount) ||
      payment.currency !== testPurchase.currency
    ) {
      throw new ApiError(
        400,
        "Webhook payment amount does not match the test purchase."
      );
    }

    await markTestPurchasePaid(testPurchase, payment.id);
    return { handled: true, type: "TEST_PURCHASE" };
  }

  // B. Test Series Bundle
  const seriesPurchase = await TestSeriesPurchase.findOne({
    razorpayOrderId: orderId,
  });

  if (seriesPurchase) {
    if (
      Number(payment.amount) !== toPaise(seriesPurchase.amount) ||
      payment.currency !== seriesPurchase.currency
    ) {
      throw new ApiError(
        400,
        "Webhook payment amount does not match the test series purchase."
      );
    }

    const validityDays = Math.max(
      0,
      Number(payment?.notes?.validityDays || 180)
    );
    await markSeriesPurchasePaid(seriesPurchase, payment.id, validityDays);
    return { handled: true, type: "SERIES_PURCHASE" };
  }

  // C. RankPe Pass
  const subscription = await Subscription.findOne({
    razorpayOrderId: orderId,
  });

  if (subscription) {
    if (
      Number(payment.amount) !== toPaise(subscription.amount) ||
      payment.currency !== subscription.currency
    ) {
      throw new ApiError(
        400,
        "Webhook payment amount does not match the RankPe Pass."
      );
    }

    const planConfig = resolvePassPlan(subscription.plan);
    await activateSubscription(subscription, payment.id, planConfig.days);
    return { handled: true, type: "RANKPE_PASS" };
  }

  return { handled: false };
};

const processFailedPayment = async (payment) => {
  const orderId = payment?.order_id;
  if (!orderId) {
    return { handled: false };
  }

  const reason =
    payment?.error_description ||
    payment?.error_reason ||
    "Payment failed.";

  const testPurchase = await TestPurchase.findOneAndUpdate(
    { razorpayOrderId: orderId, status: { $ne: "PAID" } },
    { $set: { status: "FAILED", failureReason: reason } },
    { new: true }
  );
  if (testPurchase) {
    return { handled: true, type: "TEST_PURCHASE" };
  }

  const seriesPurchase = await TestSeriesPurchase.findOneAndUpdate(
    { razorpayOrderId: orderId, status: { $ne: "PAID" } },
    { $set: { status: "FAILED", failureReason: reason } },
    { new: true }
  );
  if (seriesPurchase) {
    return { handled: true, type: "SERIES_PURCHASE" };
  }

  const subscription = await Subscription.findOneAndUpdate(
    { razorpayOrderId: orderId, status: { $ne: "ACTIVE" } },
    { $set: { status: "FAILED", pendingKey: null, failureReason: reason } },
    { new: true }
  );

  return subscription
    ? { handled: true, type: "RANKPE_PASS" }
    : { handled: false };
};

const processRazorpayWebhook = async (
  rawBody,
  signature,
  eventId,
  event,
  payload
) => {
  if (!Buffer.isBuffer(rawBody) || !rawBody.length) {
    throw new ApiError(400, "Invalid webhook payload.");
  }

  const webhookSecret = getWebhookSecret();
  const expectedSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  if (!safeTimingCompare(expectedSignature, signature)) {
    throw new ApiError(401, "Invalid payment webhook signature.");
  }

  if (!eventId) {
    throw new ApiError(400, "Missing payment webhook event ID.");
  }

  let eventRecord;

  try {
    eventRecord = await PaymentWebhookEvent.create({
      eventId,
      event,
      status: "PROCESSING",
    });
  } catch (error) {
    if (error?.code !== 11000) throw error;

    eventRecord = await PaymentWebhookEvent.findOne({ eventId });

    if (
      eventRecord?.status === "PROCESSED" ||
      eventRecord?.status === "PROCESSING"
    ) {
      return { duplicate: true };
    }

    eventRecord.status = "PROCESSING";
    eventRecord.lastError = null;
    await eventRecord.save();
  }

  try {
    let result = { handled: false };

    if (event === "payment.captured" || event === "order.paid") {
      const payment =
        payload?.payment?.entity ||
        payload?.order?.entity?.payments?.[0];

      result = await processCapturedPayment(payment);
    } else if (event === "payment.failed") {
      result = await processFailedPayment(payload?.payment?.entity);
    }

    eventRecord.status = "PROCESSED";
    eventRecord.processedAt = new Date();
    eventRecord.lastError = null;
    await eventRecord.save();

    return result;
  } catch (error) {
    eventRecord.status = "FAILED";
    eventRecord.lastError = String(error?.message || error);
    await eventRecord.save();
    throw error;
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  hasPaidForTest,
  createSeriesOrder,
  verifySeriesPayment,
  getPurchasedSeries,
  createSubscriptionOrder,
  verifySubscriptionPayment,
  getSubscriptionStatus,
  processRazorpayWebhook,
};
