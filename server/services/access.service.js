const mongoose = require("mongoose");

const User = require("../models/User");
const Subscription = require("../models/Subscription");
const TestSnapshot = require("../models/TestSnapshot");
const TestPurchase = require("../models/TestPurchase");
const TestSeriesPurchase = require("../models/TestSeriesPurchase");
const ApiError = require("../utils/ApiError");

const TRIAL_DAYS = Math.max(0, Number(process.env.FREE_TRIAL_DAYS ?? 0));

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

const isBoardExamText = (text = "") => {
  const lower = String(text || "").toLowerCase();
  return (
    lower.includes("board") ||
    lower.includes("class 10") ||
    lower.includes("class 12") ||
    lower.includes("class 9") ||
    lower.includes("class 11") ||
    lower.includes("10th") ||
    lower.includes("12th") ||
    lower.includes("matric") ||
    lower.includes("inter") ||
    lower.includes("bseb") ||
    lower.includes("cbse") ||
    lower.includes("icse")
  );
};

const detectSnapshotCategory = async (snapshot) => {
  const directText = `${snapshot?.targetExam || ""} ${snapshot?.title || ""}`;
  if (isBoardExamText(directText)) {
    return "BOARD";
  }

  const TestSeries = getTestSeriesModel();
  if (TestSeries) {
    const candidateIds = [snapshot._id];
    if (snapshot.testId && mongoose.isValidObjectId(snapshot.testId)) {
      candidateIds.push(snapshot.testId);
    }

    const linkedSeries = await TestSeries.findOne({
      $or: [
        { "tests.snapshotId": { $in: candidateIds } },
        { tests: { $in: candidateIds } },
      ],
    })
      .select("examCategory title")
      .lean();

    if (
      linkedSeries &&
      isBoardExamText(`${linkedSeries.examCategory || ""} ${linkedSeries.title || ""}`)
    ) {
      return "BOARD";
    }
  }

  return "GOVT";
};

const getTrialStatus = async (studentId, now = new Date()) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(400, "Invalid student ID.");
  }

  const user = await User.findById(studentId).select("createdAt").lean();
  if (!user) {
    throw new ApiError(404, "Student not found.");
  }

  const trialStartDate = new Date(user.createdAt);
  const trialEndDate = addDays(trialStartDate, TRIAL_DAYS);
  const active = TRIAL_DAYS > 0 && now < trialEndDate;

  const remainingDays = active
    ? Math.max(0, Math.ceil((trialEndDate.getTime() - now.getTime()) / 86400000))
    : 0;

  return {
    active,
    trialStartDate,
    trialEndDate,
    remainingDays,
    configuredDays: TRIAL_DAYS,
  };
};

// Get active RankPe Pass (optionally scoped to BOARD or GOVT; legacy ALL unlocks both)
const getActiveSubscription = async (
  studentId,
  now = new Date(),
  requiredCategory = null
) => {
  if (!mongoose.isValidObjectId(studentId)) {
    return null;
  }

  const query = {
    student: studentId,
    status: "ACTIVE",
    startDate: { $lte: now },
    endDate: { $gte: now },
  };

  if (requiredCategory === "BOARD" || requiredCategory === "GOVT") {
    query.$or = [
      { category: requiredCategory },
      { category: "ALL" },
      { category: { $exists: false } },
    ];
  }

  const active = await Subscription.findOne(query)
    .sort({ endDate: -1 })
    .lean();

  if (!active && !requiredCategory) {
    await Subscription.updateMany(
      { student: studentId, status: "ACTIVE", endDate: { $lt: now } },
      { $set: { status: "EXPIRED" } }
    );
  }

  return active;
};

const getActivePassesByCategory = async (studentId, now = new Date()) => {
  if (!mongoose.isValidObjectId(studentId)) {
    return { BOARD: null, GOVT: null };
  }

  const activeList = await Subscription.find({
    student: studentId,
    status: "ACTIVE",
    startDate: { $lte: now },
    endDate: { $gte: now },
  })
    .sort({ endDate: -1 })
    .lean();

  const formatPass = (sub) =>
    sub
      ? {
          id: sub._id,
          category: sub.category || "ALL",
          plan: sub.plan,
          amount: sub.amount,
          currency: sub.currency,
          startDate: sub.startDate,
          endDate: sub.endDate,
          status: sub.status,
        }
      : null;

  const boardPass = activeList.find(
    (s) => !s.category || s.category === "ALL" || s.category === "BOARD"
  );
  const govtPass = activeList.find(
    (s) => !s.category || s.category === "ALL" || s.category === "GOVT"
  );

  return {
    BOARD: formatPass(boardPass),
    GOVT: formatPass(govtPass),
  };
};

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

const hasSeriesAccessForSnapshot = async (
  studentId,
  snapshot,
  now = new Date()
) => {
  const TestSeries = getTestSeriesModel();
  if (!TestSeries) return false;

  const purchasedSeriesIds = await getPurchasedSeriesIds(studentId, now);
  if (!purchasedSeriesIds.length) return false;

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

const getSeriesPlacementForSnapshot = async (snapshot) => {
  const TestSeries = getTestSeriesModel();
  if (!TestSeries) return null;

  const candidateIds = [snapshot._id];
  if (snapshot.test && mongoose.isValidObjectId(snapshot.test)) {
    candidateIds.push(snapshot.test);
  }
  if (snapshot.testId && mongoose.isValidObjectId(snapshot.testId)) {
    candidateIds.push(snapshot.testId);
  }

  const series = await TestSeries.findOne({
    isPublished: true,
    "tests.snapshotId": { $in: candidateIds },
  })
    .select("_id title examCategory isPaid tests")
    .lean();

  if (!series) return null;

  const sortedTests = [...(series.tests || [])].sort(
    (a, b) => (a.order || 0) - (b.order || 0)
  );
  const idx = sortedTests.findIndex((t) =>
    candidateIds.some((cid) => String(cid) === String(t.snapshotId))
  );

  return {
    seriesId: series._id,
    isSeriesPaid: Boolean(series.isPaid),
    isFirstDemo: idx === 0,
    order: idx >= 0 ? idx + 1 : 1,
  };
};

const hasPremiumAccess = async (studentId, snapshotId, now = new Date()) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(400, "Invalid student ID.");
  }
  if (!mongoose.isValidObjectId(snapshotId)) {
    throw new ApiError(400, "Invalid exam ID.");
  }

  const snapshot = await TestSnapshot.findById(snapshotId)
    .select("_id title targetExam isPaid price test testId")
    .lean();

  if (!snapshot) {
    throw new ApiError(404, "Test not found.");
  }

  const [requiredCategory, seriesPlacement] = await Promise.all([
    detectSnapshotCategory(snapshot),
    getSeriesPlacementForSnapshot(snapshot),
  ]);

  // Rule: Paid Test Series => Test #1 is FREE DEMO, Test #2+ requires Pass/Purchase
  const effectiveIsPaid = seriesPlacement
    ? seriesPlacement.isSeriesPaid
      ? !seriesPlacement.isFirstDemo
      : Boolean(snapshot.isPaid)
    : Boolean(snapshot.isPaid);

  // 1. Free Test or Paid Series Mock #1 Free Demo
  if (!effectiveIsPaid) {
    const [trial, subscription] = await Promise.all([
      getTrialStatus(studentId, now),
      getActiveSubscription(studentId, now, requiredCategory),
    ]);

    return {
      allowed: true,
      reason: "FREE",
      requiredCategory,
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
      requiredCategory,
      trial,
      subscription: null,
      seriesPurchase: false,
      individualPurchase: false,
    };
  }

  // 3. Matching Category RankPe Pass (BOARD pass for Board tests, GOVT pass for Govt tests)
  const subscription = await getActiveSubscription(
    studentId,
    now,
    requiredCategory
  );
  if (subscription) {
    return {
      allowed: true,
      reason: "RANKPE_PASS",
      requiredCategory,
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
      requiredCategory,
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
      requiredCategory,
      trial,
      subscription: null,
      seriesPurchase: false,
      individualPurchase: true,
    };
  }

  // 6. Locked
  return {
    allowed: false,
    reason: "PAYMENT_REQUIRED",
    requiredCategory,
    individualPrice: Number(snapshot.price || 0),
    trial,
    subscription: null,
    seriesPurchase: false,
    individualPurchase: false,
  };
};

const getStudentAccessStatus = async (studentId, now = new Date()) => {
  const [trial, subscription, activePasses, purchasedSeriesIds] =
    await Promise.all([
      getTrialStatus(studentId, now),
      getActiveSubscription(studentId, now),
      getActivePassesByCategory(studentId, now),
      getPurchasedSeriesIds(studentId, now),
    ]);

  return {
    trial,
    subscription: subscription
      ? {
          id: subscription._id,
          category: subscription.category || "ALL",
          plan: subscription.plan,
          amount: subscription.amount,
          currency: subscription.currency,
          startDate: subscription.startDate,
          endDate: subscription.endDate,
          status: subscription.status,
        }
      : null,
    activePasses,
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
  isBoardExamText,
  detectSnapshotCategory,
  getTrialStatus,
  getActiveSubscription,
  getActivePassesByCategory,
  hasIndividualPurchase,
  hasSeriesPurchase,
  getPurchasedSeriesIds,
  hasSeriesAccessForSnapshot,
  hasPremiumAccess,
  getStudentAccessStatus,
};
