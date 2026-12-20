const ExamAttempt = require("../models/ExamAttempt");
const TestSnapshot = require("../models/TestSnapshot");
const ApiError = require("../utils/ApiError");
const PASS_PERCENTAGE = 33;

// =====================================
// EXAM STATISTICS
// =====================================

const getExamStatistics = async (snapshotId) => {

  // Snapshot Exists?
 const snapshot = await TestSnapshot.findById(snapshotId).lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

  // All Attempts
  const attempts = await ExamAttempt.find({
    testSnapshot: snapshotId,
  })
  .select(
    "status obtainedMarks percentage totalMarks timeTaken student"
  )
  .lean();
  const totalStudents = attempts.length;
  const submittedAttempts = attempts.filter(
    (a) => String(a.status || "").toUpperCase() === "SUBMITTED"
  );
  const submitted = submittedAttempts.length;
  const running = attempts.filter(
    (a) => String(a.status || "").toUpperCase().replace("-", "_") === "IN_PROGRESS"
  ).length;

  const scored = submittedAttempts;
  const obtainedMarks = scored.map((a) => Number(a.obtainedMarks ?? 0));
  const percentages = scored.map((a) => Number(a.percentage ?? 0));

  const averageMarks =
    scored.length > 0
      ? Number(
          (
            obtainedMarks.reduce((a, b) => a + b, 0) / scored.length
          ).toFixed(2)
        )
      : 0;

  const averagePercentage =
    scored.length > 0
      ? Number(
          (
            percentages.reduce((a, b) => a + b, 0) / scored.length
          ).toFixed(2)
        )
      : 0;

  const highestMarks =
    obtainedMarks.length > 0 ? Math.max(...obtainedMarks) : 0;

  const lowestMarks =
    obtainedMarks.length > 0 ? Math.min(...obtainedMarks) : 0;

  const passedCount = scored.filter(
    (a) => Number(a.percentage ?? 0) >= PASS_PERCENTAGE
  ).length;
  const failedCount = scored.length - passedCount;

  const passPercentage =
    scored.length > 0
      ? Number(((passedCount / scored.length) * 100).toFixed(2))
      : 0;

  const failPercentage =
    scored.length > 0
      ? Number(((failedCount / scored.length) * 100).toFixed(2))
      : 0;

  const scoreDistribution = {
    excellent: scored.filter((a) => Number(a.percentage ?? 0) >= 85).length,
    good: scored.filter((a) => Number(a.percentage ?? 0) >= 60 && Number(a.percentage ?? 0) < 85).length,
    average: scored.filter((a) => Number(a.percentage ?? 0) >= PASS_PERCENTAGE && Number(a.percentage ?? 0) < 60).length,
    belowPass: failedCount,
  };

  return {
    examTitle: snapshot.title,
    subject: snapshot.subject,
    targetExam: snapshot.targetExam || "",
    totalMarks: snapshot.totalMarks || 0,
    totalQuestions: snapshot.totalQuestions || 0,
    totalStudents,
    submitted,
    running,
    passedCount,
    failedCount,
    averageMarks,
    averagePercentage,
    highestMarks,
    lowestMarks,
    passPercentage,
    failPercentage,
    scoreDistribution,
  };

};


// =====================================
// TOP PERFORMERS
// =====================================

const getTopPerformers = async (snapshotId, limit) => {

  // Check Snapshot
const snapshot = await TestSnapshot.findById(snapshotId).lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

  // Load Top Students
const attempts = await ExamAttempt.find({
  testSnapshot: snapshotId,
  status: { $in: ["SUBMITTED", "submitted"] },
})
  .select(
    "student obtainedMarks totalMarks percentage timeTaken"
  )
  .populate({
    path: "student",
    select: "userId fullName email",
  })
  .sort({
    obtainedMarks: -1,
    timeTaken: 1,
  })
  .limit(limit)
  .lean();

  // Ranking
  return attempts.map((attempt, index) => ({

    rank: index + 1,

    studentId: attempt.student?._id,

    userId: attempt.student?.userId,

    fullName: attempt.student?.fullName,

    email: attempt.student?.email,

    obtainedMarks: attempt.obtainedMarks,

    totalMarks: attempt.totalMarks,

    percentage: attempt.percentage,

    timeTaken: attempt.timeTaken,

  }));

};
// =====================================
// WEAK STUDENTS
// =====================================

const getWeakStudents = async (snapshotId, limit) => {

const snapshot = await TestSnapshot.findById(snapshotId).lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

const attempts = await ExamAttempt.find({
  testSnapshot: snapshotId,
  status: { $in: ["SUBMITTED", "submitted"] },
  percentage: { $lt: PASS_PERCENTAGE },
})
  .select(
    "student obtainedMarks totalMarks percentage timeTaken"
  )
  .populate({
    path: "student",
    select: "userId fullName email",
  })
  .sort({
    percentage: 1,
    obtainedMarks: 1,
  })
  .limit(limit)
  .lean();
  return attempts.map((attempt, index) => ({

    rank: index + 1,

    studentId: attempt.student?._id,

    userId: attempt.student?.userId,

    fullName: attempt.student?.fullName,

    email: attempt.student?.email,

    obtainedMarks: attempt.obtainedMarks,

    totalMarks: attempt.totalMarks,

    percentage: attempt.percentage,

    timeTaken: attempt.timeTaken,

    status: "Fail",

  }));

};
module.exports = {
  getExamStatistics,
  getTopPerformers,
  getWeakStudents,
};