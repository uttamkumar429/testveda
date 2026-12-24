const mongoose = require("mongoose");

const User = require("../models/User");
const Subscription = require("../models/Subscription");
const TestSnapshot = require("../models/TestSnapshot");
const TestPurchase = require("../models/TestPurchase");
const TestSeriesPurchase = require("../models/TestSeriesPurchase");
const ApiError = require("../utils/ApiError");

// Set FREE_TRIAL_DAYS=0 in production .env so free vs paid mock tests work cleanly.
const TRIAL_DAYS = Math.max(
  0,
  Number(process.env.FREE_TRIAL_DAYS ?? 0)
);

const getTestSeriesModel = () => {
  if (mongoose.models.TestSeries) {
    return mongoose.models.TestSeries;
  }
  try {
    return require("../models/TestSeries");
  } catch {
    return null;
  }
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

const getTrialStatus = async (studentId, now = new Date()) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(400, "Invalid student ID.");
  }

  const user = await User.findById(studentId)
    .select("createdAt")
    .lean();

  if (!user) {
    throw new ApiError(404, "Student not found.");
  }

  const trialStartDate = new Date(user.createdAt);
  const trialEndDate = addDays(trialStartDate, TRIAL_DAYS);
  const active = TRIAL_DAYS > 0 && now < trialEndDate;

  const remainingDays = active
    ? Math.max(
        0,
        Math.ceil((trialEndDate.getTime() - now.getTime()) / 86400000)
      )
    : 0;

  return {
    active,
    trialStartDate,
    trialEndDate,
    remainingDays,
    configuredDays: TRIAL_DAYS,
  };
};

// Active RankPe One-Time Pass (stored in Subscription collection)
const getActiveSubscription = async (studentId, now = new Date()) => {
  if (!mongoose.isValidObjectId(studentId)) {
    return null;
  }

  const active = await Subscription.findOne({
    student: studentId,
    status: "ACTIVE",
    startDate: { $lte: now },
    endDate: { $gte: now },
  })
    .sort({ endDate: -1 })
    .lean();

  if (!active) {
    await Subscription.updateMany(
      {
        student: studentId,
        status: "ACTIVE",
        endDate: { $lt: now },
      },
      { $set: { status: "EXPIRED" } }
    );
  }

  return active;
};

// Check individual mock test purchase
const hasIndividualPurchase = async (studentId, snapshotId) => {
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

// Check direct Test Series bundle purchase
const hasSeriesPurchase = async (
  studentId,
  testSeriesId,
  now = new Date()
) => {
  if (
    !mongoose.isValidObjectId(studentId) ||
    !mongoose.isValidObjectId(testSeriesId)
  ) {
    return false;
  }

  const purchase = await TestSeriesPurchase.findOne({
    student: studentId,
    testSeries: testSeriesId,
    status: "PAID",
    $or: [{ validUntil: null }, { validUntil: { $gte: now } }],
  })
    .select("_id")
    .lean();

  return Boolean(purchase);
};

// List all active purchased Test Series IDs for a student
const getPurchasedSeriesIds = async (studentId, now = new Date()) => {
  if (!mongoose.isValidObjectId(studentId)) {
    return [];
  }

  const purchases = await TestSeriesPurchase.find({
    student: studentId,
    status: "PAID",
    $or: [{ validUntil: null }, { validUntil: { $gte: now } }],
  })
    .select("testSeries")
    .lean();

  return purchases.map((p) => String(p.testSeries));
};

// Check if a test snapshot is unlocked via ANY purchased Test Series containing it
const hasSeriesAccessForSnapshot = async (
  studentId,
  snapshot,
  now = new Date()
) => {
  const TestSeries = getTestSeriesModel();
  if (!TestSeries) {
    return false;
  }

  const purchasedSeriesIds = await getPurchasedSeriesIds(studentId, now);
  if (!purchasedSeriesIds.length) {
    return false;
  }

  const candidateIds = [snapshot._id];
  if (snapshot.test && mongoose.isValidObjectId(snapshot.test)) {
    candidateIds.push(snapshot.test);
  }
  if (snapshot.testId && mongoose.isValidObjectId(snapshot.testId)) {
    candidateIds.push(snapshot.testId);
  }

  const matchingSeries = await TestSeries.findOne({
    _id: { $in: purchasedSeriesIds },
    $or: [
      { "tests.snapshotId": { $in: candidateIds } },
      { tests: { $in: candidateIds } },
      { "tests.test": { $in: candidateIds } },
      { "tests.testId": { $in: candidateIds } },
      { "tests.testSnapshot": { $in: candidateIds } },
      { testSnapshots: { $in: candidateIds } },
    ],
  })
    .select("_id")
    .lean();

  return Boolean(matchingSeries);
};

// 5-Step Access Waterfall: FREE -> TRIAL -> RANKPE_PASS -> SERIES_PURCHASE -> INDIVIDUAL_PURCHASE
const hasPremiumAccess = async (
  studentId,
  snapshotId,
  now = new Date()
) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(400, "Invalid student ID.");
  }

  if (!mongoose.isValidObjectId(snapshotId)) {
    throw new ApiError(400, "Invalid exam ID.");
  }

  const snapshot = await TestSnapshot.findById(snapshotId)
    .select("_id isPaid price test testId")
    .lean();

  if (!snapshot) {
    throw new ApiError(404, "Test not found.");
  }

  // 1. Free Test
  if (!snapshot.isPaid) {
    const [trial, subscription] = await Promise.all([
      getTrialStatus(studentId, now),
      getActiveSubscription(studentId, now),
    ]);

    return {
      allowed: true,
      reason: "FREE",
      trial,
      subscription,
      seriesPurchase: false,
      individualPurchase: false,
    };
  }

  // 2. Trial (only if FREE_TRIAL_DAYS > 0)
  const trial = await getTrialStatus(studentId, now);
  if (trial.active) {
    return {
      allowed: true,
      reason: "TRIAL",
      trial,
      subscription: null,
      seriesPurchase: false,
      individualPurchase: false,
    };
  }

  // 3. Active RankPe One-Time Pass (All-Access)
  const subscription = await getActiveSubscription(studentId, now);
  if (subscription) {
    return {
      allowed: true,
      reason: "RANKPE_PASS",
      trial,
      subscription,
      seriesPurchase: false,
      individualPurchase: false,
    };
  }

  // 4. Purchased Test Series Bundle containing this test
  const seriesPurchase = await hasSeriesAccessForSnapshot(
    studentId,
    snapshot,
    now
  );
  if (seriesPurchase) {
    return {
      allowed: true,
      reason: "SERIES_PURCHASE",
      trial,
      subscription: null,
      seriesPurchase: true,
      individualPurchase: false,
    };
  }

  // 5. Individual Mock Test Purchase
  const individualPurchase = await hasIndividualPurchase(
    studentId,
    snapshotId
  );
  if (individualPurchase) {
    return {
      allowed: true,
      reason: "INDIVIDUAL_PURCHASE",
      trial,
      subscription: null,
      seriesPurchase: false,
      individualPurchase: true,
    };
  }

  // 6. Locked — prompt One-Time unlock (Individual / Series / RankPe Pass)
  return {
    allowed: false,
    reason: "PAYMENT_REQUIRED",
    individualPrice: Number(snapshot.price || 0),
    trial,
    subscription: null,
    seriesPurchase: false,
    individualPurchase: false,
  };
};

const getStudentAccessStatus = async (studentId, now = new Date()) => {
  const [trial, subscription, purchasedSeriesIds] = await Promise.all([
    getTrialStatus(studentId, now),
    getActiveSubscription(studentId, now),
    getPurchasedSeriesIds(studentId, now),
  ]);

  return {
    trial,
    subscription: subscription
      ? {
          id: subscription._id,
          plan: subscription.plan,
          amount: subscription.amount,
          currency: subscription.currency,
          startDate: subscription.startDate,
          endDate: subscription.endDate,
          status: subscription.status,
        }
      : null,
    purchasedSeriesIds,
    premiumAccess: trial.active || Boolean(subscription),
    accessType: trial.active
      ? "TRIAL"
      : subscription
        ? "RANKPE_PASS"
        : purchasedSeriesIds.length > 0
          ? "SERIES_ONLY"
          : "FREE",
  };
};

module.exports = {
  TRIAL_DAYS,
  getTrialStatus,
  getActiveSubscription,
  hasIndividualPurchase,
  hasSeriesPurchase,
  getPurchasedSeriesIds,
  hasSeriesAccessForSnapshot,
  hasPremiumAccess,
  getStudentAccessStatus,
};
