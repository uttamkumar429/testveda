const mongoose = require("mongoose");

const User = require("../models/User");
const Profile = require("../models/Profile");
const TestSnapshot = require("../models/TestSnapshot");
const ExamAttempt = require("../models/ExamAttempt");
const ApiError = require("../utils/ApiError");

let MistakeRecord = null;
try {
  MistakeRecord = require("../models/MistakeRecord");
} catch (_) {
  MistakeRecord = null;
}

const AVAILABLE_EXAM_TYPES = [
  "MIX_TEST",
  "SECTIONAL",
  "WEEKLY_TEST",
  "PRE_BOARD",
  "DAILY_QUIZ",
  "GENERAL",
];

const MOCK_TEST_TYPES = [
  "FULL_LENGTH",
  "HALF_LENGTH",
  "SECTIONAL",
];

const computeStudyStreak = (dates = []) => {
  if (!dates.length) return 0;

  // Convert to unique local-ish IST day strings (YYYY-MM-DD)
  const daySet = new Set(
    dates
      .filter(Boolean)
      .map((d) => {
        const dt = new Date(new Date(d).getTime() + 5.5 * 60 * 60 * 1000);
        return dt.toISOString().slice(0, 10);
      })
  );

  const nowIst = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const todayStr = nowIst.toISOString().slice(0, 10);
  const yesterdayStr = new Date(nowIst.getTime() - 86400000)
    .toISOString()
    .slice(0, 10);

  // Streak is active if practiced today or yesterday
  let cursorTime = null;
  if (daySet.has(todayStr)) {
    cursorTime = nowIst.getTime();
  } else if (daySet.has(yesterdayStr)) {
    cursorTime = nowIst.getTime() - 86400000;
  } else {
    return 0;
  }

  let streak = 0;
  while (true) {
    const key = new Date(cursorTime).toISOString().slice(0, 10);
    if (!daySet.has(key)) break;
    streak += 1;
    cursorTime -= 86400000;
  }
  return streak;
};

const getDashboard = async (studentId) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(400, "Invalid student ID.");
  }

  const studentObjectId = new mongoose.Types.ObjectId(studentId);
  const now = new Date();

  // 1. Student & Exam Preference
  const [student, profile] = await Promise.all([
    User.findById(studentObjectId)
      .select("fullName email profilePhoto profileCompleted")
      .lean(),
    Profile.findOne({ userId: studentObjectId })
      .select("preferredExam profilePhoto")
      .lean(),
  ]);

  if (!student) {
    throw new ApiError(404, "Student not found.");
  }

  const preferredExam = String(profile?.preferredExam || "").trim();
  const examFilter = preferredExam
    ? {
        targetExam: new RegExp(
          `^${preferredExam.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          "i"
        ),
      }
    : { targetExam: "__NO_EXAM_PREFERENCE_SET__" };

  // 2. Submitted attempts (for stats, subject strength, streak, recent results)
  const allSubmittedAttempts = await ExamAttempt.find({
    student: studentObjectId,
    status: "SUBMITTED",
  })
    .select(
      "_id testSnapshot obtainedMarks totalMarks percentage submittedAt"
    )
    .populate({
      path: "testSnapshot",
      select: "title subject targetExam",
    })
    .sort({ submittedAt: -1 })
    .limit(100)
    .lean();

  const submittedSnapshotIds = allSubmittedAttempts
    .map((attempt) => attempt.testSnapshot?._id)
    .filter(Boolean);

  // Filter analytics to preferredExam when matching attempts exist; otherwise use all attempts
  const prefLower = preferredExam.toLowerCase();
  const examMatchedAttempts = preferredExam
    ? allSubmittedAttempts.filter(
        (a) =>
          String(a.testSnapshot?.targetExam || "")
            .trim()
            .toLowerCase() === prefLower
      )
    : allSubmittedAttempts;

  const analyticsAttempts =
    examMatchedAttempts.length > 0 ? examMatchedAttempts : allSubmittedAttempts;

  // 3. Scheduled (Available) Exams & Live Mocks strictly scoped to preferredExam
  const upcomingQuery = {
    startTime: { $gt: now },
    mockType: { $in: AVAILABLE_EXAM_TYPES },
    ...examFilter,
  };

  const activeQuery = {
    startTime: { $lte: now },
    endTime: { $gte: now },
    mockType: { $in: AVAILABLE_EXAM_TYPES },
    ...examFilter,
  };

  const liveMocksQuery = {
    startTime: { $lte: now },
    endTime: { $gte: now },
    ...examFilter,
    $or: [
      { mockType: { $in: MOCK_TEST_TYPES } },
      { mockType: { $exists: false } },
      { mockType: "" },
    ],
  };

  if (submittedSnapshotIds.length > 0) {
    upcomingQuery._id = { $nin: submittedSnapshotIds };
    activeQuery._id = { $nin: submittedSnapshotIds };
    liveMocksQuery._id = { $nin: submittedSnapshotIds };
  }

  const [
    upcoming,
    active,
    upcomingCount,
    activeCount,
    mockTestsCount,
    nextMockDoc,
    pendingMistakes,
  ] = await Promise.all([
    TestSnapshot.find(upcomingQuery)
      .select(
        "_id title subject targetExam mockType duration totalMarks totalQuestions startTime endTime isPaid price"
      )
      .sort({ startTime: 1 })
      .limit(5)
      .lean(),

    TestSnapshot.find(activeQuery)
      .select(
        "_id title subject targetExam mockType duration totalMarks totalQuestions startTime endTime isPaid price"
      )
      .sort({ startTime: 1 })
      .limit(5)
      .lean(),

    TestSnapshot.countDocuments(upcomingQuery),

    TestSnapshot.countDocuments(activeQuery),

    TestSnapshot.countDocuments(liveMocksQuery),

    TestSnapshot.findOne(liveMocksQuery)
      .select(
        "_id title subject targetExam mockType duration totalMarks totalQuestions startTime endTime isPaid price"
      )
      .sort({ publishedAt: -1, startTime: -1 })
      .lean(),

    MistakeRecord
      ? MistakeRecord.countDocuments({
          student: studentObjectId,
          status: "ACTIVE",
        }).catch(() => 0)
      : Promise.resolve(0),
  ]);

  // 4. Compute Clean Analytics (Average, Best, Streak, Subject Strength)
  const completedCount = analyticsAttempts.length;
  let scoreSum = 0;
  let bestScore = 0;
  const subjectBuckets = new Map();

  analyticsAttempts.forEach((att) => {
    const pct = Number(att.percentage || 0);
    scoreSum += pct;
    if (pct > bestScore) bestScore = pct;

    const subj = String(att.testSnapshot?.subject || "General").trim();
    if (!subjectBuckets.has(subj)) {
      subjectBuckets.set(subj, { sum: 0, count: 0 });
    }
    const bucket = subjectBuckets.get(subj);
    bucket.sum += pct;
    bucket.count += 1;
  });

  const averageScore =
    completedCount > 0 ? Number((scoreSum / completedCount).toFixed(2)) : 0;
  bestScore = Number(bestScore.toFixed(2));

  const studyStreak = computeStudyStreak(
    allSubmittedAttempts.map((a) => a.submittedAt)
  );

  const subjectStrength = Array.from(subjectBuckets.entries())
    .map(([subject, b]) => ({
      subject,
      avgScore: Number((b.sum / b.count).toFixed(1)),
      attempts: b.count,
    }))
    .sort((a, b) => a.avgScore - b.avgScore)
    .slice(0, 5);

  // 5. Next Recommended Test (Active scheduled exam first, else next unattempted Mock Test)
  let nextRecommendedTest = null;
  if (active.length > 0) {
    nextRecommendedTest = {
      ...active[0],
      status: "ACTIVE",
      isScheduled: true,
    };
  } else if (nextMockDoc) {
    nextRecommendedTest = {
      ...nextMockDoc,
      status: "ACTIVE",
      isScheduled: false,
    };
  }

  // 6. Recent Results & Performance Trend
  const recentResults = analyticsAttempts.slice(0, 5).map((attempt) => ({
    attemptId: attempt._id,
    examTitle: attempt.testSnapshot?.title || "Unknown Exam",
    subject: attempt.testSnapshot?.subject || "Unknown Subject",
    obtainedMarks: attempt.obtainedMarks || 0,
    totalMarks: attempt.totalMarks || 0,
    percentage: attempt.percentage || 0,
    submittedAt: attempt.submittedAt,
  }));

  const performance = analyticsAttempts
    .slice(0, 6)
    .reverse()
    .map((attempt) => ({
      exam:
        attempt.testSnapshot?.subject ||
        attempt.testSnapshot?.title ||
        "Exam",
      score: Number(attempt.percentage || 0),
    }));

  return {
    student: {
      ...student,
      profilePhoto: profile?.profilePhoto || student?.profilePhoto || "",
      preferredExam,
    },
    stats: {
      availableExams: upcomingCount + activeCount,
      activeExams: activeCount,
      mockTestsCount,
      completedExams: completedCount,
      averageScore,
      bestScore,
      studyStreak,
      pendingMistakes: Number(pendingMistakes || 0),
    },
    nextRecommendedTest,
    subjectStrength,
    upcoming,
    active,
    recentResults,
    performance,
  };
};

module.exports = {
  getDashboard,
};
