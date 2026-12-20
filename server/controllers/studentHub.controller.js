const mongoose = require("mongoose");
const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../utils/ApiError");
const { successResponse } = require("../utils/response");

const Question = require("../models/Question");
const ExamAttempt = require("../models/ExamAttempt");
const TestSnapshot = require("../models/TestSnapshot");
const Profile = require("../models/Profile");
const User = require("../models/User");
const CurrentAffair = require("../models/CurrentAffair");
const { notifyStudentsByExams } = require("../services/notification.service");
const BookmarkedQuestion = require("../models/BookmarkedQuestion");

// =====================================
// 1. CHAPTER TESTS (TOPIC-WISE PRACTICE)
// =====================================

const escapeExamRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getStudentPreferredExam = async (studentId) => {
  const profile = await Profile.findOne({ userId: studentId })
    .select("preferredExam")
    .lean();
  return String(profile?.preferredExam || "").trim();
};

exports.getChapters = asyncHandler(async (req, res) => {
  const preferredExam = await getStudentPreferredExam(req.user._id);

  // Strict exam-preference filtering: if no exam preference is set, return empty
  if (!preferredExam) {
    return successResponse(res, 200, "Chapters fetched successfully.", {
      preferredExam: "",
      subjects: [],
      chapters: [],
    });
  }

  const examRegex = new RegExp(`^${escapeExamRegex(preferredExam)}$`, "i");

  const chapters = await Question.aggregate([
    {
      $match: {
        targetExam: examRegex,
      },
    },
    {
      $group: {
        _id: { subject: "$subject", chapter: "$chapter" },
        totalQuestions: { $sum: 1 },
        easyCount: {
          $sum: { $cond: [{ $eq: ["$difficulty", "Easy"] }, 1, 0] },
        },
        mediumCount: {
          $sum: { $cond: [{ $eq: ["$difficulty", "Medium"] }, 1, 0] },
        },
        hardCount: {
          $sum: { $cond: [{ $eq: ["$difficulty", "Hard"] }, 1, 0] },
        },
      },
    },
    {
      $project: {
        _id: 0,
        subject: "$_id.subject",
        chapter: "$_id.chapter",
        totalQuestions: 1,
        easyCount: 1,
        mediumCount: 1,
        hardCount: 1,
      },
    },
    { $sort: { subject: 1, chapter: 1 } },
  ]);

  const subjects = [...new Set(chapters.map((c) => c.subject).filter(Boolean))];

  return successResponse(res, 200, "Chapters fetched successfully.", {
    preferredExam,
    subjects,
    chapters,
  });
});

exports.getChapterPracticeQuestions = asyncHandler(async (req, res) => {
  const { subject, chapter, limit = 10 } = req.query;

  if (!subject || !chapter) {
    throw new ApiError(400, "Subject and chapter are required.");
  }

  const preferredExam = await getStudentPreferredExam(req.user._id);
  if (!preferredExam) {
    throw new ApiError(400, "Please set your Exam Preference in your Profile first.");
  }

  const examRegex = new RegExp(`^${escapeExamRegex(preferredExam)}$`, "i");
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));

  const questions = await Question.aggregate([
    {
      $match: {
        targetExam: examRegex,
        subject: String(subject).trim(),
        chapter: String(chapter).trim(),
      },
    },
    { $sample: { size: safeLimit } },
    {
      $project: {
        _id: 1,
        subject: 1,
        chapter: 1,
        difficulty: 1,
        question: 1,
        optionA: 1,
        optionB: 1,
        optionC: 1,
        optionD: 1,
        correctAnswer: 1,
        explanation: 1,
        questionHindi: 1,
        optionAHindi: 1,
        optionBHindi: 1,
        optionCHindi: 1,
        optionDHindi: 1,
        explanationHindi: 1,
        marks: 1,
        negativeMarks: 1,
      },
    },
  ]);

  // Also include user's bookmarked question IDs so UI shows bookmark state immediately
  const bookmarks = await BookmarkedQuestion.find({
    student: req.user._id,
  })
    .select("questionId")
    .lean();

  const bookmarkedIds = bookmarks.map((b) => b.questionId.toString());

  return successResponse(res, 200, "Practice questions fetched successfully.", {
    subject,
    chapter,
    total: questions.length,
    questions,
    bookmarkedIds,
  });
});

// =====================================
// 2. CURRENT AFFAIRS (Bilingual: English & Hindi)
// =====================================

exports.getCurrentAffairs = asyncHandler(async (req, res) => {
  const { category = "", search = "" } = req.query;

  const filter = {};
  if (category && category !== "All") {
    filter.category = category;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { title: regex },
      { summary: regex },
      { titleHindi: regex },
      { summaryHindi: regex },
    ];
  }

  const items = await CurrentAffair.find(filter)
    .sort({ date: -1, createdAt: -1 })
    .limit(100)
    .lean();

  return successResponse(res, 200, "Current affairs fetched successfully.", {
    items,
  });
});

exports.createCurrentAffair = asyncHandler(async (req, res) => {
  const {
    title = "",
    titleHindi = "",
    summary = "",
    summaryHindi = "",
    category = "National",
    date,
    quizQuestion = "",
    quizQuestionHindi = "",
    quizOptions = [],
    quizOptionsHindi = [],
    quizAnswerIndex = 0,
    quizExplanation = "",
    quizExplanationHindi = "",
  } = req.body;

  const cleanTitleEn = String(title || "").trim();
  const cleanTitleHi = String(titleHindi || "").trim();
  const cleanSummaryEn = String(summary || "").trim();
  const cleanSummaryHi = String(summaryHindi || "").trim();

  if ((!cleanTitleEn && !cleanTitleHi) || (!cleanSummaryEn && !cleanSummaryHi)) {
    throw new ApiError(
      400,
      "Title and summary are required (in English and/or Hindi)."
    );
  }

  const cleanedOptions = Array.isArray(quizOptions)
    ? quizOptions.map((o) => String(o || "").trim()).filter(Boolean)
    : [];

  const cleanedOptionsHi = Array.isArray(quizOptionsHindi)
    ? quizOptionsHindi.map((o) => String(o || "").trim()).filter(Boolean)
    : [];

  const doc = await CurrentAffair.create({
    title: cleanTitleEn || cleanTitleHi,
    titleHindi: cleanTitleHi,
    summary: cleanSummaryEn || cleanSummaryHi,
    summaryHindi: cleanSummaryHi,
    category,
    date: date ? new Date(date) : new Date(),
    quizQuestion: String(quizQuestion || "").trim(),
    quizQuestionHindi: String(quizQuestionHindi || "").trim(),
    quizOptions: cleanedOptions.length === 4 ? cleanedOptions : [],
    quizOptionsHindi: cleanedOptionsHi.length === 4 ? cleanedOptionsHi : [],
    quizAnswerIndex: Number(quizAnswerIndex) || 0,
    quizExplanation: String(quizExplanation || "").trim(),
    quizExplanationHindi: String(quizExplanationHindi || "").trim(),
    createdBy: req.user._id,
  });

  notifyStudentsByExams({
    examCategories: ["ALL"],
    type: "CURRENT_AFFAIR",
    priority: "NORMAL",
    title: `Current Affairs (${category}): ${doc.title}`,
    message: doc.titleHindi
      ? `${doc.titleHindi} — Read in English & हिंदी with Quick Quiz.`
      : "New daily current affairs digest published. Tap to read & practice quiz.",
    relatedId: doc._id,
    relatedModel: "CurrentAffair",
    actionUrl: "/student/current-affairs",
  }).catch((err) =>
    console.error("Current affair auto-notification failed:", err?.message || err)
  );

  return successResponse(res, 201, "Current affair published successfully.", doc);
});

exports.deleteCurrentAffair = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid current affair ID.");
  }

  const deleted = await CurrentAffair.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, "Current affair not found.");
  }

  return successResponse(res, 200, "Current affair deleted successfully.");
});

// =====================================
// 3. LIVE LEADERBOARD
// =====================================

exports.getLeaderboard = asyncHandler(async (req, res) => {
  const { snapshotId = "" } = req.query;
  const currentStudentId = req.user._id.toString();

  // List available published tests for filter dropdown
  const availableTests = await TestSnapshot.find({})
    .select("_id title subject totalMarks")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  let rankedRows = [];

  if (snapshotId && mongoose.isValidObjectId(snapshotId)) {
    const attempts = await ExamAttempt.find({
      testSnapshot: snapshotId,
      status: "SUBMITTED",
    })
      .select("student obtainedMarks totalMarks percentage timeTaken submittedAt")
      .sort({ obtainedMarks: -1, timeTaken: 1, submittedAt: 1 })
      .lean();

    const studentIds = attempts.map((a) => a.student);
    const [users, profiles] = await Promise.all([
      User.find({
        _id: { $in: studentIds },
        role: "student",
        isBlocked: { $ne: true },
      })
        .select("_id fullName")
        .lean(),
      Profile.find({ userId: { $in: studentIds } })
        .select("userId profilePhoto preferredExam")
        .lean(),
    ]);

    const userMap = new Map(users.map((u) => [u._id.toString(), u]));
    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

    // Exclude orphaned attempts from deleted/non-existent or blocked accounts
    rankedRows = attempts
      .filter((a) => userMap.has(a.student.toString()))
      .map((a, idx) => {
        const sid = a.student.toString();
        const u = userMap.get(sid);
        const p = profileMap.get(sid);
        return {
          rank: idx + 1,
          studentId: sid,
          fullName: u.fullName,
          profilePhoto: p?.profilePhoto || "",
          preferredExam: p?.preferredExam || "",
          testsTaken: 1,
          obtainedMarks: Number(a.obtainedMarks || 0),
          totalMarks: Number(a.totalMarks || 0),
          percentage: Number(Number(a.percentage || 0).toFixed(2)),
          timeTaken: Number(a.timeTaken || 0),
          isCurrentUser: sid === currentStudentId,
        };
      });
  } else {
    // Overall Leaderboard across all submitted exams
    const aggregated = await ExamAttempt.aggregate([
      { $match: { status: "SUBMITTED" } },
      {
        $group: {
          _id: "$student",
          testsTaken: { $sum: 1 },
          obtainedMarks: { $sum: "$obtainedMarks" },
          totalMarks: { $sum: "$totalMarks" },
          avgPercentage: { $avg: "$percentage" },
          timeTaken: { $sum: "$timeTaken" },
        },
      },
      {
        $sort: {
          avgPercentage: -1,
          testsTaken: -1,
          obtainedMarks: -1,
          timeTaken: 1,
        },
      },
    ]);

    const studentIds = aggregated.map((a) => a._id);
    const [users, profiles] = await Promise.all([
      User.find({
        _id: { $in: studentIds },
        role: "student",
        isBlocked: { $ne: true },
      })
        .select("_id fullName")
        .lean(),
      Profile.find({ userId: { $in: studentIds } })
        .select("userId profilePhoto preferredExam")
        .lean(),
    ]);

    const userMap = new Map(users.map((u) => [u._id.toString(), u]));
    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

    // Exclude orphaned attempts from deleted/non-existent or blocked accounts
    rankedRows = aggregated
      .filter((row) => userMap.has(row._id.toString()))
      .map((row, idx) => {
        const sid = row._id.toString();
        const u = userMap.get(sid);
        const p = profileMap.get(sid);
        return {
          rank: idx + 1,
          studentId: sid,
          fullName: u.fullName,
          profilePhoto: p?.profilePhoto || "",
          preferredExam: p?.preferredExam || "",
          testsTaken: row.testsTaken,
          obtainedMarks: Number(Number(row.obtainedMarks || 0).toFixed(2)),
          totalMarks: Number(Number(row.totalMarks || 0).toFixed(2)),
          percentage: Number(Number(row.avgPercentage || 0).toFixed(2)),
          timeTaken: Number(row.timeTaken || 0),
          isCurrentUser: sid === currentStudentId,
        };
      });
  }

  const currentUserEntry =
    rankedRows.find((r) => r.isCurrentUser) || null;

  return successResponse(res, 200, "Leaderboard fetched successfully.", {
    mode: snapshotId ? "test" : "overall",
    totalParticipants: rankedRows.length,
    leaderboard: rankedRows.slice(0, 30),
    currentUserEntry,
    availableTests,
  });
});

// =====================================
// 4. BOOKMARKED / SAVED QUESTIONS
// =====================================

exports.getBookmarks = asyncHandler(async (req, res) => {
  const bookmarks = await BookmarkedQuestion.find({
    student: req.user._id,
  })
    .populate({
      path: "questionId",
      select:
        "subject chapter difficulty question optionA optionB optionC optionD correctAnswer explanation questionHindi optionAHindi optionBHindi optionCHindi optionDHindi explanationHindi marks negativeMarks",
    })
    .sort({ createdAt: -1 })
    .lean();

  const items = bookmarks
    .filter((b) => b.questionId)
    .map((b) => ({
      bookmarkId: b._id,
      savedAt: b.createdAt,
      ...b.questionId,
    }));

  return successResponse(res, 200, "Saved questions fetched successfully.", {
    total: items.length,
    items,
  });
});

exports.toggleBookmark = asyncHandler(async (req, res) => {
  const { questionId } = req.body;
  if (!questionId || !mongoose.isValidObjectId(questionId)) {
    throw new ApiError(400, "Valid questionId is required.");
  }

  const existing = await BookmarkedQuestion.findOne({
    student: req.user._id,
    questionId,
  });

  if (existing) {
    await existing.deleteOne();
    return successResponse(res, 200, "Question removed from saved list.", {
      bookmarked: false,
      questionId,
    });
  }

  await BookmarkedQuestion.create({
    student: req.user._id,
    questionId,
  });

  return successResponse(res, 201, "Question saved for revision.", {
    bookmarked: true,
    questionId,
  });
});
