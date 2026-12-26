const mongoose = require("mongoose");
const ExamAttempt = require("../models/ExamAttempt");
const TestSnapshot = require("../models/TestSnapshot");
const Test = require("../models/Test");
const Profile = require("../models/Profile");

const escapeExamRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildExamPreferenceFilter = async (studentId) => {
  const profile = await Profile.findOne({ userId: studentId })
    .select("preferredExam")
    .lean();
  const preferredExam = String(profile?.preferredExam || "").trim();

  // Strictly show only tests matching the student's selected Exam Preference.
  // If no Exam Preference is set, return a filter that matches nothing.
  const examFilter = preferredExam
    ? {
        targetExam: new RegExp(`^${escapeExamRegex(preferredExam)}$`, "i"),
      }
    : {
        targetExam: "__NO_EXAM_PREFERENCE_SET__",
      };

  return { preferredExam, examFilter };
};
const {
  getStudentAccessStatus,
  hasPremiumAccess,
} = require("./access.service");
const StudentAnswer = require("../models/StudentAnswer");
const ApiError = require("../utils/ApiError");
const {
  SETTING_KEYS,
} = require("../config/constants");
const {
  getExamDeadline,
  getRemainingTimeSeconds,
} = require("../utils/examTime");
const {
  getNumberSetting,
} = require("./systemSetting.service");
const notificationService =
  require("./notification.service");
  // ==========================================
// STUDENT DASHBOARD
// ==========================================
const getDashboard = async (studentId) => {
  const now = new Date();

  // ------------------------------------------
  // FIND SUBMITTED ATTEMPTS
  // ------------------------------------------

  const submittedAttempts = await ExamAttempt.find({
    student: studentId,
    status: "SUBMITTED",
  })
    .select(
      "_id testSnapshot obtainedMarks totalMarks percentage submittedAt"
    )
    .populate({
      path: "testSnapshot",
      select: "title subject",
    })
    .sort({ submittedAt: -1 })
    .limit(10)
    .lean();

  const submittedSnapshotIds = submittedAttempts
    .map((attempt) => attempt.testSnapshot?._id)
    .filter(Boolean);

  // ------------------------------------------
  // UPCOMING EXAMS
  // ------------------------------------------

  const { examFilter } = await buildExamPreferenceFilter(studentId);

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

  const upcomingQuery = {
    startTime: { $gt: now },
    mockType: { $in: AVAILABLE_EXAM_TYPES },
    ...examFilter,
  };

  if (submittedSnapshotIds.length > 0) {
    upcomingQuery._id = {
      $nin: submittedSnapshotIds,
    };
  }

  // ------------------------------------------
  // ACTIVE EXAMS (Available Exams only)
  // ------------------------------------------

  const activeQuery = {
    startTime: { $lte: now },
    endTime: { $gte: now },
    mockType: { $in: AVAILABLE_EXAM_TYPES },
    ...examFilter,
  };

  if (submittedSnapshotIds.length > 0) {
    activeQuery._id = {
      $nin: submittedSnapshotIds,
    };
  }

  // ------------------------------------------
  // LIVE MOCK TESTS COUNT (Full / Half / Sectional)
  // ------------------------------------------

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
    liveMocksQuery._id = {
      $nin: submittedSnapshotIds,
    };
  }

  // ------------------------------------------
  // DASHBOARD DATA
  // ------------------------------------------

  const [
    upcoming,
    active,
    upcomingCount,
    activeCount,
    mockTestsCount,
    completedCount,
    averageScoreData,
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

    ExamAttempt.countDocuments({
      student: studentId,
      status: "SUBMITTED",
    }),

    ExamAttempt.aggregate([
      {
        $match: {
          student: new mongoose.Types.ObjectId(studentId),
          status: "SUBMITTED",
        },
      },
      {
        $group: {
          _id: null,
          averageScore: {
            $avg: "$percentage",
          },
        },
      },
    ]),
  ]);

  // ------------------------------------------
  // RECENT RESULTS
  // ------------------------------------------

  const recentResults = submittedAttempts
    .slice(0, 5)
    .map((attempt) => ({
      attemptId: attempt._id,

      examTitle:
        attempt.testSnapshot?.title ||
        "Unknown Exam",

      subject:
        attempt.testSnapshot?.subject ||
        "Unknown Subject",

      obtainedMarks:
        attempt.obtainedMarks || 0,

      totalMarks:
        attempt.totalMarks || 0,

      percentage:
        attempt.percentage || 0,

      submittedAt:
        attempt.submittedAt,
    }));

  // ------------------------------------------
  // PERFORMANCE
  // ------------------------------------------

  const performance = submittedAttempts
    .slice(0, 6)
    .reverse()
    .map((attempt) => ({
      exam:
        attempt.testSnapshot?.subject ||
        attempt.testSnapshot?.title ||
        "Exam",

      score:
        Number(attempt.percentage || 0),
    }));

  // ------------------------------------------
  // AVERAGE SCORE
  // ------------------------------------------

  const averageScore =
    averageScoreData.length > 0
      ? Number(
          Number(
            averageScoreData[0].averageScore || 0
          ).toFixed(2)
        )
      : 0;

  // ------------------------------------------
  // FINAL RESPONSE
  // ------------------------------------------

  return {
    stats: {
      availableExams:
        upcomingCount + activeCount,

      activeExams:
        activeCount,

      mockTestsCount,

      completedExams:
        completedCount,

      averageScore,
    },

    upcoming,

    active,

    recentResults,

    performance,
  };
};
/// ==========================================
// AVAILABLE EXAMS
// ==========================================

const getAvailableExams = async (studentId) => {
  // ----------------------------------------
  // 1. Validate Student ID
  // ----------------------------------------

  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(
      400,
      "Invalid student ID."
    );
  }

  const now = new Date();

  // ----------------------------------------
  // 2. Find Already Submitted Exams
  // ----------------------------------------

  const submittedAttempts =
    await ExamAttempt.find({
      student: studentId,
      status: "SUBMITTED",
    })
      .select("testSnapshot")
      .lean();

  const submittedSnapshotIds =
    submittedAttempts
      .map(
        (attempt) => attempt.testSnapshot
      )
      .filter(Boolean);

  // ----------------------------------------
  // 3. Build Available Exam Query
  // ----------------------------------------

  const { examFilter } = await buildExamPreferenceFilter(studentId);

  const query = {
    endTime: {
      $gte: now,
    },
    ...examFilter,
  };

  if (submittedSnapshotIds.length > 0) {
    query._id = {
      $nin: submittedSnapshotIds,
    };
  }

  // ----------------------------------------
  // 4. Fetch Available Exams
  // ----------------------------------------

  const exams =
    await TestSnapshot.find(query)
      .select(
        "_id title subject targetExam mockType duration totalMarks totalQuestions startTime endTime isPaid price"
      )
      .sort({
        startTime: 1,
      })
      .lean();

  // ----------------------------------------
  // 5. Add Exam Status
  // ----------------------------------------

const TestSeriesModel =
  mongoose.models.TestSeries || require("../models/TestSeries");

const [accessStatus, publishedSeries] = await Promise.all([
  getStudentAccessStatus(studentId),
  TestSeriesModel.find({ isPublished: true })
    .select("tests.snapshotId")
    .lean(),
]);

const seriesSnapshotSet = new Set();
for (const s of publishedSeries || []) {
  for (const t of s.tests || []) {
    if (t?.snapshotId) {
      seriesSnapshotSet.add(String(t.snapshotId));
    }
  }
}

const examsWithAccess = exams.map((exam) => {
  const inTestSeries = seriesSnapshotSet.has(String(exam._id));
  const isFree = !exam.isPaid;

  const isPurchased =
    isFree ||
    accessStatus.premiumAccess;

  return {
    ...exam,

    inTestSeries,

    status:
      exam.startTime <= now
        ? "ACTIVE"
        : "UPCOMING",

    isPurchased,

    accessStatus: isFree
      ? "FREE"
      : accessStatus.trial.active
        ? "TRIAL"
        : accessStatus.subscription
          ? "SUBSCRIPTION"
          : "SUBSCRIPTION_REQUIRED",

    trialActive: accessStatus.trial.active,

    trialEndDate: accessStatus.trial.trialEndDate,

    subscriptionActive:
      Boolean(accessStatus.subscription),

    subscriptionEndDate:
      accessStatus.subscription?.endDate || null,
  };
});

return examsWithAccess;
};
// ======================================
// START EXAM
// ======================================

const startExam = async (studentId, snapshotId) => {
  // --------------------------------------
  // 1. Validate IDs
  // --------------------------------------

  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(
      400,
      "Invalid student ID."
    );
  }

  if (!mongoose.isValidObjectId(snapshotId)) {
    throw new ApiError(
      400,
      "Invalid exam ID."
    );
  }

  // --------------------------------------
  // 2. Find Test Snapshot
  // --------------------------------------

  const snapshot =
    await TestSnapshot.findById(snapshotId)
      .select(
        "_id title subject startTime endTime duration totalQuestions totalMarks questions isPaid price materials"
      )
      .lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test not found."
    );
  }

  // --------------------------------------
  // 3. Validate Exam Configuration
  // --------------------------------------

  if (
    !snapshot.startTime ||
    !snapshot.endTime ||
    !snapshot.duration
  ) {
    throw new ApiError(
      500,
      "Exam schedule is not configured correctly."
    );
  }

  if (
    !Array.isArray(snapshot.questions) ||
    snapshot.questions.length === 0
  ) {
    throw new ApiError(
      400,
      "This exam has no questions."
    );
  }

  // Paid exams require a verified purchase before an attempt can begin.
if (snapshot.isPaid) {
  const access = await hasPremiumAccess(
    studentId,
    snapshot._id
  );

  if (!access.allowed) {
    throw new ApiError(
      403,
      "You do not have access to this paid exam."
    );
  }
}

  // --------------------------------------
  // 4. Validate Snapshot Time Configuration
  // --------------------------------------

  const startTime =
    new Date(snapshot.startTime);

  const endTime =
    new Date(snapshot.endTime);

  const durationMinutes =
    Number(snapshot.duration);

  if (
    !Number.isFinite(
      startTime.getTime()
    ) ||
    !Number.isFinite(
      endTime.getTime()
    ) ||
    !Number.isFinite(durationMinutes) ||
    durationMinutes <= 0
  ) {
    throw new ApiError(
      500,
      "Exam schedule is invalid."
    );
  }

  if (endTime <= startTime) {
    throw new ApiError(
      500,
      "Exam end time must be after start time."
    );
  }

  // --------------------------------------
  // 5. Find Existing Attempt
  // --------------------------------------

  const existingAttempt =
    await ExamAttempt.findOne({
      student: studentId,
      testSnapshot: snapshotId,
    });

  // --------------------------------------
  // 6. Handle Existing Attempt
  // --------------------------------------

  if (existingAttempt) {
    // ------------------------------------
    // Existing Running Attempt
    // ------------------------------------

    if (
      existingAttempt.status ===
      "IN-PROGRESS"
    ) {
      // ----------------------------------
      // Calculate Server-Side Deadline
      // ----------------------------------

      const deadline =
        getExamDeadline({
          startedAt:
            existingAttempt.startedAt,
          endTime:
            snapshot.endTime,
          durationMinutes:
            snapshot.duration,
        });

      if (!deadline) {
        throw new ApiError(
          500,
          "Unable to determine exam deadline."
        );
      }

      // ----------------------------------
      // Check Expiry
      // ----------------------------------

      const now = new Date();

      if (now >= deadline) {
        await submitExam(
          studentId,
          existingAttempt._id
        );

        throw new ApiError(
          409,
          "Exam time is over. Your exam has been submitted automatically."
        );
      }

      // ----------------------------------
      // Calculate Remaining Time
      // ----------------------------------

      const remainingTime =
        getRemainingTimeSeconds(
          deadline,
          now
        );

      // ----------------------------------
      // Resume Existing Attempt
      // ----------------------------------

      return {
        attemptId:
          existingAttempt._id,

        testSnapshotId:
          existingAttempt.testSnapshot,

        title:
          snapshot.title,

        subject:
          snapshot.subject,

        totalQuestions:
          existingAttempt.totalQuestions,

        totalMarks:
          existingAttempt.totalMarks,

        status:
          existingAttempt.status,

        startedAt:
          existingAttempt.startedAt,

        currentQuestionIndex:
          existingAttempt.currentQuestionIndex,

        remainingTime,
      };
    }

    // ------------------------------------
    // Existing Submitted Attempt
    // ------------------------------------

    if (
      existingAttempt.status ===
      "SUBMITTED"
    ) {
      throw new ApiError(
        409,
        "Exam already submitted."
      );
    }

    // ------------------------------------
    // Unexpected Attempt Status
    // ------------------------------------

    throw new ApiError(
      500,
      "Invalid exam attempt status."
    );
  }

  // --------------------------------------
  // 7. Validate Exam Window
  //    Only for a NEW attempt
  // --------------------------------------

  const now = new Date();

  // Exam has not started
  if (now < startTime) {
    throw new ApiError(
      400,
      "Exam has not started yet."
    );
  }

  // Scheduled exam window ended
  if (now >= endTime) {
    throw new ApiError(
      409,
      "Exam has already ended."
    );
  }

  // --------------------------------------
  // 8. Calculate New Attempt Deadline
  // --------------------------------------

  const startedAt = new Date();

  const deadline =
    getExamDeadline({
      startedAt,
      endTime:
        snapshot.endTime,
      durationMinutes:
        snapshot.duration,
    });

  if (!deadline) {
    throw new ApiError(
      500,
      "Unable to determine exam deadline."
    );
  }

  // --------------------------------------
  // 9. Calculate Initial Remaining Time
  // --------------------------------------

  const remainingTime =
    getRemainingTimeSeconds(
      deadline,
      startedAt
    );

  if (remainingTime <= 0) {
    throw new ApiError(
      409,
      "Exam time is over."
    );
  }

  // --------------------------------------
  // 10. Create New Exam Attempt
  // --------------------------------------

  let attempt;

  try {
    attempt =
      await ExamAttempt.create({
        student: studentId,

        testSnapshot:
          snapshotId,

        startedAt,

        status:
          "IN-PROGRESS",

        currentQuestionIndex: 0,

        visitedQuestions: [],

        reviewQuestions: [],

        totalQuestions:
          snapshot.totalQuestions ??
          snapshot.questions.length,

        totalMarks:
          snapshot.totalMarks ?? 0,
      });
  } catch (error) {
    // ------------------------------------
    // Duplicate Attempt Protection
    // ------------------------------------

    if (error?.code === 11000) {
      throw new ApiError(
        409,
        "An exam attempt already exists for this test."
      );
    }

    throw error;
  }

  // --------------------------------------
  // 11. Return Safe Attempt Data
  // --------------------------------------

  return {
    attemptId:
      attempt._id,

    testSnapshotId:
      attempt.testSnapshot,

    title:
      snapshot.title,

    subject:
      snapshot.subject,

    totalQuestions:
      attempt.totalQuestions,

    totalMarks:
      attempt.totalMarks,

    status:
      attempt.status,

    startedAt:
      attempt.startedAt,

    currentQuestionIndex:
      attempt.currentQuestionIndex,

    remainingTime,
  };
};
// ======================================
// CHECK EXAM EXPIRY
// ======================================

const checkExamExpiry = async (
  studentId,
  attempt,
  snapshot
) => {

  // --------------------------------------
  // 1. Validate Attempt
  // --------------------------------------

  if (!attempt) {
    throw new ApiError(
      404,
      "Exam attempt not found."
    );
  }

  // --------------------------------------
  // 2. Validate Snapshot
  // --------------------------------------

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

  // --------------------------------------
  // 3. Verify Ownership
  // --------------------------------------

  if (
    attempt.student.toString() !==
    studentId.toString()
  ) {
    throw new ApiError(
      403,
      "You are not allowed to access this exam."
    );
  }

  // --------------------------------------
  // 4. Already Submitted
  // --------------------------------------

  if (attempt.status === "SUBMITTED") {
    throw new ApiError(
      409,
      "Exam already submitted."
    );
  }

  // --------------------------------------
  // 5. Calculate Server-Side Deadline
  // --------------------------------------

  const deadline = getExamDeadline({
    startedAt: attempt.startedAt,
    endTime: snapshot.endTime,
    durationMinutes: snapshot.duration,
  });

  if (!deadline) {
    throw new ApiError(
      500,
      "Unable to determine exam deadline."
    );
  }

  // --------------------------------------
  // 6. Check Server Time
  // --------------------------------------

  if (new Date() < deadline) {
    return deadline;
  }

  // --------------------------------------
  // 7. Auto Submit
  // --------------------------------------

  await submitExam(
    studentId,
    attempt._id
  );

  // --------------------------------------
  // 8. Inform Caller
  // --------------------------------------

  throw new ApiError(
    409,
    "Exam time is over. Your exam has been submitted automatically."
  );
};



// =====================================
// GET EXAM QUESTIONS
// =====================================

const getExamQuestions = async (
  studentId,
  attemptId,
  language = "english"
) => {
  // -------------------------------------
  // 1. Find Exam Attempt
  // -------------------------------------

  const attempt = await ExamAttempt.findById(
    attemptId
  ).select(
    "student status testSnapshot startedAt currentQuestionIndex visitedQuestions reviewQuestions"
  );

  if (!attempt) {
    throw new ApiError(
      404,
      "Exam attempt not found."
    );
  }

  // -------------------------------------
  // 2. Verify Student Ownership
  // -------------------------------------

  if (
    attempt.student.toString() !==
    studentId.toString()
  ) {
    throw new ApiError(
      403,
      "You are not allowed to access this exam."
    );
  }

  // -------------------------------------
  // 3. Verify Attempt Status
  // -------------------------------------

  if (attempt.status === "SUBMITTED") {
    throw new ApiError(
      409,
      "Exam already submitted."
    );
  }

  if (attempt.status !== "IN-PROGRESS") {
    throw new ApiError(
      409,
      "Exam is not currently active."
    );
  }

  // -------------------------------------
  // 4. Load Test Snapshot
  // -------------------------------------

  const snapshot = await TestSnapshot.findById(
    attempt.testSnapshot
  )
    .select(
      "_id title subject duration totalQuestions totalMarks startTime endTime questions"
    )
    .lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

  // -------------------------------------
  // 5. Check Exam Expiry
  // -------------------------------------

  const deadline = await checkExamExpiry(
    studentId,
    attempt,
    snapshot
  );

  // -------------------------------------
  // 6. Calculate Remaining Time
  // -------------------------------------

  const remainingTime =
    getRemainingTimeSeconds(deadline);

  // -------------------------------------
  // 7. Load Saved Answers
  // -------------------------------------

  const savedAnswers =
    await StudentAnswer.find({
      attempt: attempt._id,
    })
      .select(
        "questionId selectedAnswer"
      )
      .lean();

  // -------------------------------------
  // 8. Build Selected Answers Map
  // -------------------------------------

const selectedAnswers = {};

for (const answer of savedAnswers) {
  if (
    answer.selectedAnswer !== null &&
    answer.selectedAnswer !== undefined
  ) {
    selectedAnswers[
      answer.questionId.toString()
    ] = answer.selectedAnswer;
  }
}
  // -------------------------------------
  // 9. Prepare Secure Questions
  // -------------------------------------
  // IMPORTANT:
  // Never return correctAnswer/isCorrect
  // to the student during the exam.

  const questions = snapshot.questions.map(
  (question) => ({
    questionId: question.questionId,

    subject: question.subject,

    chapter: question.chapter,

    difficulty: question.difficulty,

    // ENGLISH
    questionText: question.question,

    optionA: question.optionA,
    optionB: question.optionB,
    optionC: question.optionC,
    optionD: question.optionD,

    // HINDI
    questionHindi:
      question.questionHindi || "",

    optionAHindi:
      question.optionAHindi || "",

    optionBHindi:
      question.optionBHindi || "",

    optionCHindi:
      question.optionCHindi || "",

    optionDHindi:
      question.optionDHindi || "",

    questionImage:
      question.questionImage || null,

    marks: question.marks,
    negativeMarks: Number(question.negativeMarks || 0),
  })
);
  // -------------------------------------
  // 10. Return Exam Data
  // -------------------------------------

  return {
    attemptId: attempt._id,

    testSnapshotId: snapshot._id,

    title: snapshot.title,

    subject: snapshot.subject,

    questions,

    selectedAnswers,

    currentQuestionIndex:
      attempt.currentQuestionIndex,

    visitedQuestions:
      attempt.visitedQuestions,

    reviewQuestions:
      attempt.reviewQuestions,

    remainingTime,

    totalQuestions:
      snapshot.totalQuestions,

    totalMarks:
      snapshot.totalMarks,
  };
};


// ======================================
// SAVE ANSWER
// ======================================

const saveAnswer = async (
  studentId,
  attemptId,
  questionId,
  selectedAnswer,
  currentQuestionIndex,
  timeSpent = 0,
  confidence = "SURE"
) => {
  // --------------------------------------
  // 1. Find Exam Attempt
  // --------------------------------------

  const attempt = await ExamAttempt.findById(
    attemptId
  );

  if (!attempt) {
    throw new ApiError(
      404,
      "Exam attempt not found."
    );
  }

  // --------------------------------------
  // 2. Verify Student Ownership
  // --------------------------------------

  if (
    attempt.student.toString() !==
    studentId.toString()
  ) {
    throw new ApiError(
      403,
      "You are not allowed to access this exam."
    );
  }

  // --------------------------------------
  // 3. Check Submission Status
  // --------------------------------------

  if (attempt.status === "SUBMITTED") {
    throw new ApiError(
      409,
      "Exam already submitted."
    );
  }

  // --------------------------------------
  // 4. Load Test Snapshot
  // --------------------------------------

  const snapshot = await TestSnapshot.findById(
    attempt.testSnapshot
  ).lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

  // --------------------------------------
  // 5. Check Exam Expiry
  // --------------------------------------

  const deadline = getExamDeadline({
    startedAt: attempt.startedAt,
    endTime: snapshot.endTime,
    durationMinutes: snapshot.duration,
  });

  if (!deadline) {
    throw new ApiError(
      500,
      "Unable to determine exam deadline."
    );
  }

  if (new Date() >= deadline) {
    await submitExam(
      studentId,
      attempt._id
    );

    throw new ApiError(
      409,
      "Exam time is over. Your exam has been submitted automatically."
    );
  }

  // --------------------------------------
  // 6. Validate Question Index
  // --------------------------------------

  if (
    !Number.isInteger(currentQuestionIndex) ||
    currentQuestionIndex < 0 ||
    currentQuestionIndex >=
      snapshot.questions.length
  ) {
    throw new ApiError(
      400,
      "Invalid question index."
    );
  }

  // --------------------------------------
  // 7. Validate Question ID
  // --------------------------------------

  if (
    !mongoose.isValidObjectId(questionId)
  ) {
    throw new ApiError(
      400,
      "Invalid question ID."
    );
  }

  // --------------------------------------
  // 8. Validate Selected Answer
  // --------------------------------------

  if (
    selectedAnswer !== null &&
    !["A", "B", "C", "D"].includes(
      selectedAnswer
    )
  ) {
    throw new ApiError(
      400,
      "Invalid selected answer."
    );
  }

  // --------------------------------------
  // 9. Find Question in Snapshot
  // --------------------------------------

  const question = snapshot.questions.find(
    (item) =>
      item.questionId.toString() ===
      questionId.toString()
  );

  if (!question) {
    throw new ApiError(
      404,
      "Question not found in this exam."
    );
  }

// --------------------------------------
// 10. Calculate Answer Result
// --------------------------------------

const isAnswered =
  selectedAnswer !== null;

const isCorrect =
  isAnswered &&
  question.correctAnswer ===
    selectedAnswer;

const positiveMarks = Number(question.marks || 0);
const configuredNegativeMarks = Number(
  question.negativeMarks || 0
);

const marksAwarded = isCorrect
  ? positiveMarks
  : isAnswered && configuredNegativeMarks > 0
    ? -configuredNegativeMarks
    : 0;

const negativeMarksAwarded =
  !isCorrect && isAnswered
    ? configuredNegativeMarks
    : 0;

  // --------------------------------------
// 10.1 Validate Time Spent
// --------------------------------------

const safeTimeSpent = Math.max(
  0,
  Number(timeSpent) || 0
);

  // --------------------------------------
  // 10.2 Normalize Confidence & Track Option Changes
  // --------------------------------------

  const normalizedConfidence =
    confidence === "GUESS" ? "GUESS" : "SURE";

  const existingAnswer = await StudentAnswer.findOne({
    attempt: attempt._id,
    questionId,
  })
    .select("selectedAnswer initialSelectedAnswer answerChanges")
    .lean();

  let initialSelectedAnswer =
    existingAnswer?.initialSelectedAnswer || null;
  if (!initialSelectedAnswer && isAnswered) {
    initialSelectedAnswer = selectedAnswer;
  }

  const changedOption =
    Boolean(existingAnswer?.selectedAnswer) &&
    isAnswered &&
    existingAnswer.selectedAnswer !== selectedAnswer;

  // --------------------------------------
  // 11. Create / Update Student Answer
  // --------------------------------------

  const updatePayload = {
    $set: {
      selectedAnswer,
      initialSelectedAnswer,
      confidence: normalizedConfidence,
      correctAnswer:
        question.correctAnswer,
      isCorrect,
      marksAwarded,
      negativeMarksAwarded,
      answeredAt:
        selectedAnswer !== null
          ? new Date()
          : null,
    },
    $inc: {
      timeSpent: safeTimeSpent,
      ...(changedOption ? { answerChanges: 1 } : {}),
    },
  };

  const savedAnswer =
    await StudentAnswer.findOneAndUpdate(
      {
        attempt: attempt._id,
        questionId,
      },
      updatePayload,
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

  // --------------------------------------
  // 12. Update Exam Progress
  // --------------------------------------

  attempt.currentQuestionIndex =
    currentQuestionIndex;

  const alreadyVisited =
    attempt.visitedQuestions.some(
      (id) =>
        id.toString() ===
        questionId.toString()
    );

  if (!alreadyVisited) {
    attempt.visitedQuestions.push(
      questionId
    );
  }

  await attempt.save();

  // --------------------------------------
  // 13. Return Saved Answer
  // --------------------------------------

  return savedAnswer;
};

// ======================================
// RESUME EXAM
// ======================================

const resumeExam = async (studentId) => {
  // --------------------------------------
  // 1. Find Running Attempt
  // --------------------------------------

  const attempt = await ExamAttempt.findOne({
    student: studentId,
    status: "IN-PROGRESS",
  }).select(
    "student _id totalQuestions totalMarks status testSnapshot startedAt currentQuestionIndex visitedQuestions reviewQuestions"
  );

  if (!attempt) {
    throw new ApiError(
      404,
      "No running exam found."
    );
  }

  // --------------------------------------
  // 2. Load Test Snapshot
  // --------------------------------------

  const snapshot = await TestSnapshot.findById(
    attempt.testSnapshot
  )
    .select(
      "_id title subject duration totalQuestions totalMarks endTime"
    )
    .lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

  // --------------------------------------
  // 3. Check Exam Expiry
  // --------------------------------------

  const deadline = await checkExamExpiry(
    studentId,
    attempt,
    snapshot
  );

  // --------------------------------------
  // 4. Calculate Remaining Time
  // --------------------------------------

  const remainingTime =
    getRemainingTimeSeconds(deadline);

  // --------------------------------------
  // 5. Load Saved Answers
  // --------------------------------------

  const savedAnswers =
    await StudentAnswer.find({
      attempt: attempt._id,
    })
      .select(
        "questionId selectedAnswer"
      )
      .lean();

  // --------------------------------------
  // 6. Build Selected Answers Map
  // --------------------------------------

  const selectedAnswers = {};

  for (const answer of savedAnswers) {
    selectedAnswers[
      answer.questionId.toString()
    ] = answer.selectedAnswer;
  }

// --------------------------------------
// 7. Count Answered Questions
// --------------------------------------

const answeredQuestions =
  savedAnswers.filter(
    (answer) =>
      answer.selectedAnswer !== null &&
      answer.selectedAnswer !== undefined
  ).length;
  // --------------------------------------
  // 8. Return Resume State
  // --------------------------------------

  return {
    attemptId: attempt._id,

    testSnapshotId: snapshot._id,

    title: snapshot.title,

    subject: snapshot.subject,

    totalQuestions:
      attempt.totalQuestions,

    totalMarks:
      attempt.totalMarks,
    answeredQuestions,

    selectedAnswers,

    currentQuestionIndex:
      attempt.currentQuestionIndex,

    visitedQuestions:
      attempt.visitedQuestions,

    reviewQuestions:
      attempt.reviewQuestions,

    remainingTime,

    status: attempt.status,
  };
};

// ======================================
// UPDATE EXAM PROGRESS
// ======================================

const updateExamProgress = async (
  studentId,
  attemptId,
  {
    currentQuestionIndex,
    visitedQuestions = [],
    reviewQuestions = [],
  }
) => {

  // --------------------------------------
  // 1. Validate IDs
  // --------------------------------------

  if (!mongoose.isValidObjectId(studentId)) {
    throw new ApiError(
      400,
      "Invalid student ID."
    );
  }

  if (!mongoose.isValidObjectId(attemptId)) {
    throw new ApiError(
      400,
      "Invalid exam attempt ID."
    );
  }

  // --------------------------------------
  // 2. Validate Current Question Index
  // --------------------------------------

  if (
    !Number.isInteger(
      currentQuestionIndex
    ) ||
    currentQuestionIndex < 0
  ) {
    throw new ApiError(
      400,
      "Invalid current question index."
    );
  }

  // --------------------------------------
  // 3. Validate Arrays
  // --------------------------------------

  if (
    !Array.isArray(visitedQuestions) ||
    !Array.isArray(reviewQuestions)
  ) {
    throw new ApiError(
      400,
      "Visited and review questions must be arrays."
    );
  }

  // --------------------------------------
  // 4. Find Attempt
  // --------------------------------------

  const attempt =
    await ExamAttempt.findById(
      attemptId
    );

  if (!attempt) {
    throw new ApiError(
      404,
      "Exam attempt not found."
    );
  }

  // --------------------------------------
  // 5. Ownership Check
  // --------------------------------------

  if (
    attempt.student.toString() !==
    studentId.toString()
  ) {
    throw new ApiError(
      403,
      "You are not allowed to update this exam."
    );
  }

  // --------------------------------------
  // 6. Check Attempt Status
  // --------------------------------------

  if (
    attempt.status === "SUBMITTED"
  ) {
    throw new ApiError(
      409,
      "Exam already submitted."
    );
  }

  if (
    attempt.status !== "IN-PROGRESS"
  ) {
    throw new ApiError(
      409,
      "Exam is not currently active."
    );
  }

  // --------------------------------------
  // 7. Load Snapshot
  // --------------------------------------

  const snapshot =
    await TestSnapshot.findById(
      attempt.testSnapshot
    )
      .select(
        "questions totalQuestions"
      )
      .lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

  // --------------------------------------
  // 8. Validate Question Index
  // --------------------------------------

  if (
    currentQuestionIndex >=
    snapshot.questions.length
  ) {
    throw new ApiError(
      400,
      "Invalid current question index."
    );
  }

  // --------------------------------------
  // 9. Build Valid Question ID Set
  // --------------------------------------

  const validQuestionIds =
    new Set(
      snapshot.questions.map(
        (question) =>
          question.questionId.toString()
      )
    );

  // --------------------------------------
  // 10. Validate Visited Questions
  // --------------------------------------

  const normalizedVisitedQuestions =
    [
      ...new Set(visitedQuestions)
    ].map((id) => {

      if (
        !mongoose.isValidObjectId(id)
      ) {
        throw new ApiError(
          400,
          `Invalid visited question ID: ${id}`
        );
      }

      if (
        !validQuestionIds.has(
          id.toString()
        )
      ) {
        throw new ApiError(
          400,
          "Visited question does not belong to this exam."
        );
      }

      return id;
    });

  // --------------------------------------
  // 11. Validate Review Questions
  // --------------------------------------

  const normalizedReviewQuestions =
    [
      ...new Set(reviewQuestions)
    ].map((id) => {

      if (
        !mongoose.isValidObjectId(id)
      ) {
        throw new ApiError(
          400,
          `Invalid review question ID: ${id}`
        );
      }

      if (
        !validQuestionIds.has(
          id.toString()
        )
      ) {
        throw new ApiError(
          400,
          "Review question does not belong to this exam."
        );
      }

      return id;
    });

  // --------------------------------------
  // 12. Update Progress
  // --------------------------------------

  attempt.currentQuestionIndex =
    currentQuestionIndex;

  attempt.visitedQuestions =
    normalizedVisitedQuestions;

  attempt.reviewQuestions =
    normalizedReviewQuestions;

  await attempt.save();

  // --------------------------------------
  // 13. Return Safe Response
  // --------------------------------------

  return {
    attemptId: attempt._id,
    currentQuestionIndex:
      attempt.currentQuestionIndex,
    visitedQuestions:
      attempt.visitedQuestions,
    reviewQuestions:
      attempt.reviewQuestions,
  };
};

// ======================================
// SUBMIT EXAM
// ======================================

const submitExam = async (studentId, attemptId) => {
  // --------------------------------------
  // 1. Find Exam Attempt
  // --------------------------------------

  const attempt = await ExamAttempt.findById(attemptId);

  if (!attempt) {
    throw new ApiError(
      404,
      "Exam attempt not found."
    );
  }

  // --------------------------------------
  // 2. Verify Student Ownership
  // --------------------------------------

  if (
    attempt.student.toString() !==
    studentId.toString()
  ) {
    throw new ApiError(
      403,
      "You are not allowed to submit this exam."
    );
  }

// --------------------------------------
// 3. Check Submission Status
// --------------------------------------

if (attempt.status === "SUBMITTED") {
  throw new ApiError(
    409,
    "Exam already submitted."
  );
}

if (attempt.status !== "IN-PROGRESS") {
  throw new ApiError(
    409,
    "Exam is not currently active."
  );
}

  // --------------------------------------
  // 4. Load Test Snapshot
  // --------------------------------------

  const snapshot = await TestSnapshot.findById(
    attempt.testSnapshot
  )
    .select(
      "_id duration endTime totalQuestions totalMarks"
    )
    .lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

  // --------------------------------------
  // 5. Calculate Exam Deadline
  // --------------------------------------

  const deadline = getExamDeadline({
    startedAt: attempt.startedAt,
    endTime: snapshot.endTime,
    durationMinutes: snapshot.duration,
  });

  if (!deadline) {
    throw new ApiError(
      500,
      "Unable to determine exam deadline."
    );
  }

  // --------------------------------------
  // 6. Load Student Answers
  // --------------------------------------

  const answers = await StudentAnswer.find({
    attempt: attempt._id,
  })
    .select(
      "selectedAnswer isCorrect marksAwarded negativeMarksAwarded"
    )
    .lean();

  // --------------------------------------
  // 7. Calculate Exam Result
  // --------------------------------------

  let obtainedMarks = 0;
  let negativeMarksDeducted = 0;
  let correctAnswers = 0;
  let wrongAnswers = 0;

  for (const answer of answers) {
    obtainedMarks += Number(
      answer.marksAwarded || 0
    );

    negativeMarksDeducted += Number(
      answer.negativeMarksAwarded || 0
    );

    if (answer.isCorrect === true) {
      correctAnswers++;
    } else if (
      answer.selectedAnswer !== null &&
      answer.selectedAnswer !== undefined
    ) {
      wrongAnswers++;
    }
  }

  obtainedMarks = Number(obtainedMarks.toFixed(2));
  negativeMarksDeducted = Number(negativeMarksDeducted.toFixed(2));

  // --------------------------------------
  // 8. Calculate Question Statistics
  // --------------------------------------

  const totalQuestions =
    Number(snapshot.totalQuestions || 0);

  const totalMarks =
    Number(snapshot.totalMarks || 0);


  const answeredQuestions = answers.filter(
  (answer) =>
    ["A", "B", "C", "D"].includes(
      answer.selectedAnswer
    )
).length;

  const unansweredQuestions = Math.max(
    totalQuestions - answeredQuestions,
    0
  );

  // --------------------------------------
  // 9. Calculate Percentage
  // --------------------------------------

  const percentage =
    totalMarks > 0
      ? Number(
          (
            (obtainedMarks / totalMarks) *
            100
          ).toFixed(2)
        )
      : 0;

// --------------------------------------
// 10. Calculate Pass / Fail
// --------------------------------------

const passPercentage =
  await getNumberSetting(
    SETTING_KEYS.PASS_PERCENTAGE
  );

const isPassed =
  percentage >= passPercentage;
  // --------------------------------------
  // 11. Calculate Time Taken
  // --------------------------------------

  const submittedAt = new Date();

  const elapsedSeconds = Math.max(
    0,
    Math.floor(
      (
        submittedAt.getTime() -
        attempt.startedAt.getTime()
      ) / 1000
    )
  );

  const allowedDurationSeconds = Math.max(
    0,
    Math.floor(
      (
        deadline.getTime() -
        attempt.startedAt.getTime()
      ) / 1000
    )
  );

  const timeTaken = Math.min(
    elapsedSeconds,
    allowedDurationSeconds
  );
// --------------------------------------
// 12. Atomically Submit Exam
// --------------------------------------

const submittedAttempt =
  await ExamAttempt.findOneAndUpdate(
    {
      _id: attempt._id,
      status: "IN-PROGRESS",
    },
    {
      $set: {
        totalQuestions,
        totalMarks,
        correctAnswers,
        wrongAnswers,
        unansweredQuestions,
        obtainedMarks,
        negativeMarksDeducted,
        percentage,
        isPassed,
        timeTaken,
        submittedAt,
        status: "SUBMITTED",
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );


// --------------------------------------
// 13. Verify Submission
// --------------------------------------

if (!submittedAttempt) {
  throw new ApiError(
    409,
    "Exam has already been submitted."
  );
}

// --------------------------------------
// 14. Create Result Notification
// --------------------------------------

try {
  await notificationService.createNotification({
    studentId,

    type: "RESULT",

    title: "Result Declared",

    message: `Your result has been declared. You scored ${percentage}% and ${
      isPassed ? "passed" : "failed"
    } the exam.`,

    relatedId:
      submittedAttempt._id,

    relatedModel:
      "ExamAttempt",

    actionUrl:
      `/student/result/${submittedAttempt._id}`,
  });
} catch (notificationError) {
  // Result submission must not fail because
  // notification delivery failed.
  console.error(
    "Result Notification Error:",
    notificationError
  );
}
  // --------------------------------------
  // 15. Return Result
  // --------------------------------------

  return {

    attemptId: submittedAttempt._id,
    status: submittedAttempt.status,

    totalQuestions,
    answeredQuestions,

    correctAnswers,
    wrongAnswers,
    unansweredQuestions,

    obtainedMarks,
    negativeMarksDeducted,
    totalMarks,

    percentage,
    isPassed,

    timeTaken,
    submittedAt,
  };
};
// ======================================
// GET RESULT
// ======================================

const getResult = async (
  studentId,
  attemptId
) => {
  // --------------------------------------
  // 1. Find Exam Attempt
  // --------------------------------------

  const attempt =
    await ExamAttempt.findById(attemptId)
      .select(
        [
          "student",
          "testSnapshot",
          "status",
          "totalQuestions",
          "totalMarks",
          "correctAnswers",
          "wrongAnswers",
          "unansweredQuestions",
          "obtainedMarks",
          "negativeMarksDeducted",
          "percentage",
          "isPassed",
          "timeTaken",
          "submittedAt",
        ].join(" ")
      )
      .lean();

  if (!attempt) {
    throw new ApiError(
      404,
      "Exam attempt not found."
    );
  }

  // --------------------------------------
  // 2. Ownership / Security Check
  // --------------------------------------

  if (
    attempt.student.toString() !==
    studentId.toString()
  ) {
    throw new ApiError(
      403,
      "You are not allowed to view this result."
    );
  }

  // --------------------------------------
  // 3. Result Must Be Submitted
  // --------------------------------------

  if (attempt.status !== "SUBMITTED") {
    throw new ApiError(
      400,
      "Exam is not submitted yet."
    );
  }

  // --------------------------------------
  // 4. Load Test Snapshot
  // --------------------------------------

  const snapshot =
    await TestSnapshot.findById(
      attempt.testSnapshot
    )
      .select("_id testId title subject questions")
      .lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

  // --------------------------------------
  // 4.5 Calculate Rank & Percentile
  // --------------------------------------

  const submittedAttempts = await ExamAttempt.find({
    testSnapshot: attempt.testSnapshot,
    status: "SUBMITTED",
  })
    .select("_id obtainedMarks timeTaken submittedAt")
    .sort({
      obtainedMarks: -1,
      timeTaken: 1,
      submittedAt: 1,
      _id: 1,
    })
    .lean();

  const totalParticipants = submittedAttempts.length;
  const rankIndex = submittedAttempts.findIndex(
    (item) => item._id.toString() === attempt._id.toString()
  );
  const rank = rankIndex >= 0 ? rankIndex + 1 : 1;

  const currentScore = Number(attempt.obtainedMarks || 0);
  const countAtOrBelow = submittedAttempts.filter(
    (item) => Number(item.obtainedMarks || 0) <= currentScore
  ).length;

  const percentile =
    totalParticipants > 0
      ? Number(((countAtOrBelow / totalParticipants) * 100).toFixed(2))
      : 100;

  // --------------------------------------
  // 4.75 Compute "Why You Lost Marks" Radar
  // --------------------------------------

  const SILLY_THRESHOLD_SEC = 8;
  const TIME_SINK_THRESHOLD_SEC = 90;

  const attemptAnswers = await StudentAnswer.find({
    attempt: attempt._id,
  })
    .select(
      "questionId selectedAnswer initialSelectedAnswer answerChanges confidence isCorrect marksAwarded negativeMarksAwarded timeSpent"
    )
    .lean();

  const answerLookup = new Map();
  let hasTimingData = false;

  for (const ans of attemptAnswers) {
    answerLookup.set(ans.questionId.toString(), ans);
    if (Number(ans.timeSpent || 0) > 0) {
      hasTimingData = true;
    }
  }

  let sillyCount = 0;
  let sillyMarksLost = 0;

  let timeSinkCount = 0;
  let timeSinkMarksLost = 0;
  let timeSinkWastedSec = 0;

  let changedMindCount = 0;
  let changedMindMarksLost = 0;

  let conceptGapCount = 0;
  let conceptGapMarksLost = 0;

  let skippedCount = 0;
  let skippedMarksLost = 0;

  let totalMarksLost = 0;
  let recoverableMarks = 0;

  let correctTimeSum = 0;
  let correctTimeCount = 0;
  let wrongTimeSum = 0;
  let wrongTimeCount = 0;

  let totalGuesses = 0;
  let luckyCorrectCount = 0;
  let luckyMarksGained = 0;
  let wrongGuessCount = 0;
  let guessNegativeMarksLost = 0;
  const luckyGuessQuestions = [];

  const flaggedQuestions = [];
  const snapshotQuestions = Array.isArray(snapshot.questions)
    ? snapshot.questions
    : [];

  snapshotQuestions.forEach((q, idx) => {
    const qIdStr = q.questionId.toString();
    const ans = answerLookup.get(qIdStr);

    const selectedAnswer = ans?.selectedAnswer ?? null;
    const initialSelectedAnswer = ans?.initialSelectedAnswer ?? null;
    const answerChanges = Number(ans?.answerChanges || 0);
    const timeSpent = Number(ans?.timeSpent || 0);
    const isAnswered = selectedAnswer !== null && selectedAnswer !== undefined;
    const isCorrect = Boolean(ans?.isCorrect);

    const qMarks = Number(q.marks || 1);
    const negDeducted = Number(ans?.negativeMarksAwarded || 0);

    const confidence = ans?.confidence === "GUESS" ? "GUESS" : "SURE";

    if (isAnswered && confidence === "GUESS") {
      totalGuesses += 1;
    }

    if (isCorrect) {
      if (timeSpent > 0) {
        correctTimeSum += timeSpent;
        correctTimeCount += 1;
      }
      if (confidence === "GUESS") {
        const gained = Number(ans?.marksAwarded ?? qMarks);
        luckyCorrectCount += 1;
        luckyMarksGained = Number((luckyMarksGained + gained).toFixed(2));
        luckyGuessQuestions.push({
          questionId: q.questionId,
          questionNumber: idx + 1,
          subject: q.subject || snapshot.subject || "",
          chapter: q.chapter || "",
          question: q.question || "",
          questionHindi: q.questionHindi || "",
          selectedAnswer,
          correctAnswer: q.correctAnswer,
          marksAwarded: gained,
          timeSpent,
          explanation: q.explanation || "",
          explanationHindi: q.explanationHindi || "",
        });
      }
      return;
    }

    if (isAnswered && confidence === "GUESS") {
      wrongGuessCount += 1;
      guessNegativeMarksLost = Number(
        (guessNegativeMarksLost + negDeducted).toFixed(2)
      );
    }

    const marksLost = Number(
      (isAnswered ? qMarks + negDeducted : qMarks).toFixed(2)
    );
    totalMarksLost = Number((totalMarksLost + marksLost).toFixed(2));

    if (isAnswered && timeSpent > 0) {
      wrongTimeSum += timeSpent;
      wrongTimeCount += 1;
    }

    const tags = [];

    if (!isAnswered) {
      skippedCount += 1;
      skippedMarksLost = Number((skippedMarksLost + marksLost).toFixed(2));
      tags.push("skipped");
      if (timeSpent >= TIME_SINK_THRESHOLD_SEC) {
        timeSinkCount += 1;
        timeSinkMarksLost = Number((timeSinkMarksLost + marksLost).toFixed(2));
        timeSinkWastedSec += timeSpent;
        tags.push("time_sink");
      }
    } else {
      const isSilly = timeSpent > 0 && timeSpent < SILLY_THRESHOLD_SEC;
      const isTimeSink = timeSpent >= TIME_SINK_THRESHOLD_SEC;
      const isChangedMind =
        Boolean(initialSelectedAnswer) &&
        initialSelectedAnswer === q.correctAnswer &&
        selectedAnswer !== q.correctAnswer;

      if (isSilly) {
        sillyCount += 1;
        sillyMarksLost = Number((sillyMarksLost + marksLost).toFixed(2));
        tags.push("silly");
      }
      if (isTimeSink) {
        timeSinkCount += 1;
        timeSinkMarksLost = Number((timeSinkMarksLost + marksLost).toFixed(2));
        timeSinkWastedSec += timeSpent;
        tags.push("time_sink");
      }
      if (isChangedMind) {
        changedMindCount += 1;
        changedMindMarksLost = Number(
          (changedMindMarksLost + marksLost).toFixed(2)
        );
        tags.push("changed_mind");
      }

      if (isSilly || isTimeSink || isChangedMind) {
        recoverableMarks = Number((recoverableMarks + marksLost).toFixed(2));
      } else {
        conceptGapCount += 1;
        conceptGapMarksLost = Number(
          (conceptGapMarksLost + marksLost).toFixed(2)
        );
        tags.push("concept_gap");
      }
    }

    flaggedQuestions.push({
      questionId: q.questionId,
      questionNumber: idx + 1,
      subject: q.subject || snapshot.subject || "",
      chapter: q.chapter || "",
      difficulty: q.difficulty || "",
      question: q.question || "",
      questionHindi: q.questionHindi || "",
      options: [
        { value: "A", text: q.optionA || "", textHindi: q.optionAHindi || "" },
        { value: "B", text: q.optionB || "", textHindi: q.optionBHindi || "" },
        { value: "C", text: q.optionC || "", textHindi: q.optionCHindi || "" },
        { value: "D", text: q.optionD || "", textHindi: q.optionDHindi || "" },
      ],
      selectedAnswer,
      initialSelectedAnswer,
      correctAnswer: q.correctAnswer,
      answerChanges,
      timeSpent,
      marksLost,
      negativeMarksAwarded: negDeducted,
      explanation: q.explanation || "",
      explanationHindi: q.explanationHindi || "",
      confidence: ans?.confidence === "GUESS" ? "GUESS" : "SURE",
      status: isAnswered ? "wrong" : "skipped",
      tags,
    });
  });

  const maxMarksNum = Number(attempt.totalMarks || 0);
  const projectedScore = Number(
    Math.min(maxMarksNum, Number(attempt.obtainedMarks || 0) + recoverableMarks).toFixed(2)
  );
  const projectedPercentage =
    maxMarksNum > 0
      ? Number(((projectedScore / maxMarksNum) * 100).toFixed(2))
      : Number(attempt.percentage || 0);

  let insightHeadline =
    "Shandaar! Is test mein aapka ek bhi mark nahi kata.";
  if (flaggedQuestions.length > 0) {
    if (!hasTimingData) {
      insightHeadline =
        "Purane test mein timer save nahi tha — ab naye tests mein Silly Mistakes (< 8s), Time Sinks (90s+) aur Option Badla automatically track honge.";
    } else if (sillyCount > 0 && sillyCount >= changedMindCount && sillyCount >= timeSinkCount) {
      insightHeadline = `Aapne sirf jaldbaazi (< ${SILLY_THRESHOLD_SEC}s) mein ${sillyCount} sawal galat kiye (-${sillyMarksLost} marks). Thoda ruk kar padhte toh score ${projectedScore}/${maxMarksNum} hota!`;
    } else if (changedMindCount > 0 && changedMindCount >= timeSinkCount) {
      insightHeadline = `${changedMindCount} sawalon mein aapka pehla option SAHI tha, badal kar galat kar diya (-${changedMindMarksLost} marks). Apne first instinct par bharosa rakho!`;
    } else if (timeSinkCount > 0) {
      insightHeadline = `${timeSinkCount} sawalon par 90s+ lagaye aur phir bhi -${timeSinkMarksLost} marks kate. Lambe sawal skip karke baad mein attempt karna seekho.`;
    } else {
      insightHeadline = `Zero Silly Mistakes! Aapki speed aur focus accha hai — ab neeche diye ${conceptGapCount} Concept Gap sawalon ka revision karo.`;
    }
  }

  const netGuessRoi = Number(
    (luckyMarksGained - guessNegativeMarksLost).toFixed(2)
  );
  const confirmedScore = Number(
    Math.max(0, Number(attempt.obtainedMarks || 0) - luckyMarksGained).toFixed(2)
  );

  let guessVerdict = "Aapne is test mein koi 50-50 tukka tag nahi kiya.";
  if (totalGuesses > 0) {
    if (netGuessRoi < 0) {
      guessVerdict = `50-50 tukke se aapko net ${netGuessRoi} marks ka loss hua (${wrongGuessCount} galat). Negative marking mein unsure sawal skip karna behtar hai!`;
    } else if (luckyCorrectCount > 0) {
      guessVerdict = `Aapke ${luckyCorrectCount} sawal tukke se sahi huye (+${luckyMarksGained} marks, Net ROI: +${netGuessRoi}). In sawalon ka concept zaroor revise karein taaki asli exam mein pakka rahe!`;
    } else {
      guessVerdict = `Aapke ${totalGuesses} 50-50 guesses mein se ek bhi sahi nahi hua — in topics ka revision karein.`;
    }
  }

  const lossRadar = {
    hasTimingData,
    guessAnalytics: {
      totalGuesses,
      luckyCorrectCount,
      luckyMarksGained,
      wrongGuessCount,
      guessNegativeMarksLost,
      netGuessRoi,
      confirmedScore,
      verdict: guessVerdict,
      luckyGuessQuestions,
    },
    thresholds: {
      sillySec: SILLY_THRESHOLD_SEC,
      timeSinkSec: TIME_SINK_THRESHOLD_SEC,
    },
    summary: {
      sillyMistakes: {
        count: sillyCount,
        marksLost: sillyMarksLost,
      },
      timeSinks: {
        count: timeSinkCount,
        marksLost: timeSinkMarksLost,
        totalWastedSec: timeSinkWastedSec,
      },
      changedMind: {
        count: changedMindCount,
        marksLost: changedMindMarksLost,
      },
      conceptGaps: {
        count: conceptGapCount,
        marksLost: conceptGapMarksLost,
      },
      skipped: {
        count: skippedCount,
        marksLost: skippedMarksLost,
      },
      totalMarksLost,
      recoverableMarks,
      projectedScore,
      projectedPercentage,
      avgTimeCorrectSec:
        correctTimeCount > 0 ? Math.round(correctTimeSum / correctTimeCount) : 0,
      avgTimeWrongSec:
        wrongTimeCount > 0 ? Math.round(wrongTimeSum / wrongTimeCount) : 0,
    },
    insightHeadline,
    flaggedQuestions,
  };

  // --------------------------------------
  // 5. Return Finalized Result
  // --------------------------------------

    let resolvedTargetExam = "";
  if (snapshot.testId) {
    const testMeta = await Test.findById(snapshot.testId)
      .select("targetExam")
      .lean();
    if (
      testMeta?.targetExam &&
      String(testMeta.targetExam).toUpperCase() !== "ALL"
    ) {
      resolvedTargetExam = String(testMeta.targetExam).trim();
    }
  }
  if (!resolvedTargetExam) {
    const studentProfile = await Profile.findOne({ userId: studentId })
      .select("preferredExam")
      .lean();
    resolvedTargetExam = String(studentProfile?.preferredExam || "").trim();
  }

  return {
    attemptId: attempt._id,

    rank,

    totalParticipants,

    percentile,

    examTitle: snapshot.title,

    subject: snapshot.subject,

    targetExam: resolvedTargetExam,

    totalQuestions:
      attempt.totalQuestions,

    answeredQuestions: Math.max(
      0,
      attempt.totalQuestions -
        attempt.unansweredQuestions
    ),

    correctAnswers:
      attempt.correctAnswers,

    wrongAnswers:
      attempt.wrongAnswers,

    skippedAnswers:
      attempt.unansweredQuestions,

    obtainedMarks:
      attempt.obtainedMarks,

    negativeMarksDeducted:
      attempt.negativeMarksDeducted || 0,

    totalMarks:
      attempt.totalMarks,

    percentage:
      attempt.percentage,

    status:
      attempt.isPassed
        ? "Pass"
        : "Fail",

    timeTaken:
      attempt.timeTaken,

    submittedAt:
      attempt.submittedAt,

    lossRadar,
  };
};
// ======================================
// GET RESULT HISTORY
// ======================================
const getResultHistory = async (studentId) => {

  // Load Submitted Attempts
  const attempts = await ExamAttempt.find({
    student: studentId,
    status: "SUBMITTED",
  })
    .populate({
      path: "testSnapshot",
      select: "title subject",
    })
    .sort({ submittedAt: -1 })
    .lean();

  const results = attempts.map((attempt) => ({
    attemptId: attempt._id,
    examTitle: attempt.testSnapshot?.title || "Unknown Test",
    totalQuestions: attempt.totalQuestions,
    subject: attempt.testSnapshot?.subject || "Unknown Subject",
    obtainedMarks: attempt.obtainedMarks,
    totalMarks: attempt.totalMarks,
    percentage: attempt.percentage,
    
    status:
      attempt.isPassed
        ? "Pass"
        : "Fail",
    submittedAt: attempt.submittedAt,
  }));

  return results;
};

// ======================================================
// GET REVIEW ANSWERS
// ======================================================

const getReviewAnswers = async (
  studentId,
  attemptId
) => {
  // ----------------------------------
  // 1. Find Attempt
  // ----------------------------------

  const attempt =
    await ExamAttempt.findById(attemptId)
      .select(
        [
          "student",
          "testSnapshot",
          "status",
          "obtainedMarks",
          "totalMarks",
          "percentage",
          "isPassed",
          "totalQuestions",
          "submittedAt",
          "timeTaken",
        ].join(" ")
      )
      .lean();

  if (!attempt) {
    throw new ApiError(
      404,
      "Exam attempt not found."
    );
  }

  // ----------------------------------
  // 2. Verify Student Ownership
  // ----------------------------------

  if (
    attempt.student.toString() !==
    studentId.toString()
  ) {
    throw new ApiError(
      403,
      "You are not allowed to access this review."
    );
  }

  // ----------------------------------
  // 3. Review Available Only After Submission
  // ----------------------------------

  if (attempt.status !== "SUBMITTED") {
    throw new ApiError(
      400,
      "Please submit the exam first."
    );
  }

  // ----------------------------------
  // 4. Load Required Snapshot Data
  // ----------------------------------

  const snapshot =
    await TestSnapshot.findById(
      attempt.testSnapshot
    )
      .select(
        "title subject questions"
      )
      .lean();

  if (!snapshot) {
    throw new ApiError(
      404,
      "Test snapshot not found."
    );
  }

  // ----------------------------------
  // 5. Load Student Answers
  // ----------------------------------

  const answers =
    await StudentAnswer.find({
      attempt: attemptId,
    })
    .select(
      "questionId selectedAnswer isCorrect marksAwarded negativeMarksAwarded timeSpent"
    )
      .lean();

  // ----------------------------------
  // 6. Create O(1) Answer Lookup
  // ----------------------------------

  const answerMap = new Map();

  for (const answer of answers) {
    answerMap.set(
      answer.questionId.toString(),
      answer
    );
  }

// ----------------------------------
// 7. Build Review Questions
// ----------------------------------

const reviewQuestions =
  snapshot.questions.map(
    (question, index) => {
      const questionId =
        question.questionId.toString();

      const studentAnswer =
        answerMap.get(questionId);

      return {
        questionId:
          question.questionId,

        questionNumber:
          index + 1,

        subject:
          question.subject,

        chapter:
          question.chapter,

        difficulty:
          question.difficulty,

        // ==================================
        // ENGLISH + HINDI QUESTION
        // ==================================

        question:
          question.question,

        questionHindi:
          question.questionHindi || "",

        marks:
          question.marks,

        // ==================================
        // OPTIONS
        // ==================================

        options: [
          {
            value: "A",
            text: question.optionA,
            textHindi:
              question.optionAHindi || "",
          },
          {
            value: "B",
            text: question.optionB,
            textHindi:
              question.optionBHindi || "",
          },
          {
            value: "C",
            text: question.optionC,
            textHindi:
              question.optionCHindi || "",
          },
          {
            value: "D",
            text: question.optionD,
            textHindi:
              question.optionDHindi || "",
          },
        ],

        // ==================================
        // STUDENT ANSWER
        // ==================================

        selectedAnswer:
          studentAnswer?.selectedAnswer ??
          null,

        correctAnswer:
          question.correctAnswer,

        isCorrect:
          studentAnswer?.isCorrect ??
          false,

        marksAwarded:
          studentAnswer?.marksAwarded ??
          0,

        negativeMarksAwarded:
          studentAnswer?.negativeMarksAwarded ??
          0,

        timeSpent:
          studentAnswer?.timeSpent ??
          0,

        // ==================================
        // EXPLANATION
        // ==================================

        explanation:
          question.explanation || "",

        explanationHindi:
          question.explanationHindi || "",
      };
    }
  );
    const status =
      attempt.isPassed
        ? "Pass"
        : "Fail";


  // ----------------------------------
  // 8. Final Response
  // ----------------------------------

  return {
    attemptId: attempt._id,

    examTitle: snapshot.title,

    subject: snapshot.subject,

    obtainedMarks: attempt.obtainedMarks,

    negativeMarksDeducted: Number(
      attempt.negativeMarksDeducted || 0
    ),

    totalMarks: attempt.totalMarks,

    percentage: attempt.percentage,

    status,

    totalQuestions: attempt.totalQuestions,

    timeTaken: attempt.timeTaken,

    submittedAt: attempt.submittedAt,

    questions: reviewQuestions,
  };
};
module.exports = {
  getDashboard,
  getAvailableExams,
  startExam,
  getExamQuestions,
  saveAnswer,
  resumeExam,
  updateExamProgress,
  submitExam,
  getResult,
  getResultHistory,
  getReviewAnswers,
};
