const bcrypt = require("bcrypt");
const ApiError = require("../utils/ApiError");
const generateUserId = require("../utils/generateUserId");
const User = require("../models/User");
const Question = require("../models/Question");
const Test = require("../models/Test");
const TestSnapshot = require("../models/TestSnapshot");
const ExamAttempt = require("../models/ExamAttempt");

const getDashboard = async () => {

  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const [

    // ==========================
    // USERS
    // ==========================

    totalStudents,

    activeStudents,

    blockedStudents,

    totalTeachers,

    // ==========================
    // QUESTIONS
    // ==========================

    totalQuestions,

    // ==========================
    // TESTS
    // ==========================

    totalTests,

    publishedTests,

    draftTests,

    archivedTests,

    completedTests,

    // ==========================
    // SNAPSHOTS
    // ==========================

    totalPublishedExams,

    // ==========================
    // ATTEMPTS
    // ==========================

    totalAttempts,

    todayAttempts,

    // ==========================
    // RECENT
    // ==========================

    recentTests,

    recentQuestions,

  ] = await Promise.all([

    // --------------------------------
    // Students
    // --------------------------------

    User.countDocuments({
      role: "student",
    }),

    User.countDocuments({
      role: "student",
      isBlocked: false,
    }),

    User.countDocuments({
      role: "student",
      isBlocked: true,
    }),

    User.countDocuments({
      role: {
        $in: [
          "teacher",
          "admin",
          "superAdmin",
        ],
      },
    }),

    // --------------------------------
    // Questions
    // --------------------------------

    Question.countDocuments(),

    // --------------------------------
    // Tests
    // --------------------------------

    Test.countDocuments(),

    Test.countDocuments({
      status: "published",
    }),

    Test.countDocuments({
      status: "draft",
    }),

    Test.countDocuments({
      status: "archived",
    }),

    Test.countDocuments({
      status: "completed",
    }),

    // --------------------------------
    // Published Exams
    // --------------------------------

    TestSnapshot.countDocuments(),

    // --------------------------------
    // Attempts
    // --------------------------------

    ExamAttempt.countDocuments(),

    ExamAttempt.countDocuments({
      createdAt: {
        $gte: today,
      },
    }),

    // --------------------------------
    // Recent Tests
    // --------------------------------

    Test.find()

      .select(
        "title subject duration status createdAt createdBy startTime"
      )

      .populate(
        "createdBy",
        "fullName"
      )

      .sort({
        createdAt: -1,
      })

      .limit(5)

      .lean(),

    // --------------------------------
    // Recent Questions
    // --------------------------------

    Question.find()

      .select(
        "question subject chapter difficulty marks createdAt"
      )

      .sort({
        createdAt: -1,
      })

      .limit(5)

      .lean(),

  ]);
    // ==========================================
  // ANALYTICS
  // ==========================================

  const [

    subjectAnalytics,

    monthlyAnalytics,

    difficultyAnalytics,

    questionSubjectAnalytics,

    testStatusAnalytics,

    upcomingTests,

    recentActivities,

  ] = await Promise.all([

    // ======================================
    // TEST SUBJECT ANALYTICS
    // ======================================

    Test.aggregate([
      {
        $group: {
          _id: "$subject",
          totalTests: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          subject: "$_id",
          totalTests: 1,
        },
      },
      {
        $sort: {
          totalTests: -1,
        },
      },
    ]),

    // ======================================
    // MONTHLY TEST ANALYTICS
    // ======================================

    Test.aggregate([
      {
        $group: {
          _id: {
            year: {
              $year: "$createdAt",
            },
            month: {
              $month: "$createdAt",
            },
          },
          totalTests: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          year: "$_id.year",
          month: "$_id.month",
          totalTests: 1,
        },
      },
      {
        $sort: {
          year: 1,
          month: 1,
        },
      },
    ]),

    // ======================================
    // QUESTION DIFFICULTY
    // ======================================

    Question.aggregate([
      {
        $group: {
          _id: "$difficulty",
          totalQuestions: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          difficulty: "$_id",
          totalQuestions: 1,
        },
      },
      {
        $sort: {
          totalQuestions: -1,
        },
      },
    ]),

    // ======================================
    // QUESTION SUBJECTS
    // ======================================

    Question.aggregate([
      {
        $group: {
          _id: "$subject",
          totalQuestions: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          subject: "$_id",
          totalQuestions: 1,
        },
      },
      {
        $sort: {
          totalQuestions: -1,
        },
      },
    ]),

    // ======================================
    // TEST STATUS
    // ======================================

    Test.aggregate([
      {
        $group: {
          _id: "$status",
          totalTests: {
            $sum: 1,
          },
        },
      },
      {
        $project: {
          _id: 0,
          status: "$_id",
          totalTests: 1,
        },
      },
      {
        $sort: {
          totalTests: -1,
        },
      },
    ]),

    // ======================================
    // UPCOMING TESTS
    // ======================================

    TestSnapshot.find({

      startTime: {
        $gte: new Date(),
      },

      endTime: {
        $gte: new Date(),
      },

    })

      .select(
        "title subject duration startTime"
      )

      .sort({
        startTime: 1,
      })

      .limit(5)

      .lean(),

    // ======================================
    // RECENT ACTIVITIES
    // ======================================

    ExamAttempt.find()

      .populate(
        "student",
        "fullName"
      )

      .populate(
        "testSnapshot",
        "title"
      )

      .sort({
        updatedAt: -1,
      })

      .limit(10)

      .lean(),

  ]);
    // ==========================================
  // FORMAT UPCOMING TESTS
  // ==========================================

  const formattedUpcomingTests = upcomingTests.map(
    (test) => ({
      id: test._id,
      title: test.title,
      subject: test.subject,
      duration: test.duration,
      startTime: test.startTime,
    })
  );

  // ==========================================
  // FORMAT RECENT ACTIVITIES
  // ==========================================

  const formattedActivities = recentActivities.map(
    (attempt) => ({

      id: attempt._id,

      type:
        attempt.status === "SUBMITTED"
          ? "submit"
          : "start",

      title:
        attempt.student?.fullName ||
        "Unknown Student",

      description:
        `${attempt.status === "SUBMITTED"
          ? "Submitted"
          : "Started"} ${attempt.testSnapshot?.title || "Exam"}`,

      time: attempt.updatedAt,

    })
  );

  // ==========================================
  // RETURN
  // ==========================================

  return {

    // -----------------------
    // Overview
    // -----------------------

    totalStudents,

    activeStudents,

    blockedStudents,

    totalTeachers,

    totalQuestions,

    totalTests,

    publishedTests,

    draftTests,

    archivedTests,

    completedTests,

    totalPublishedExams,

    totalAttempts,

    todayAttempts,

    // -----------------------
    // Recent
    // -----------------------

    recentTests,

    recentQuestions,

    upcomingTests:
      formattedUpcomingTests,

    recentActivities:
      formattedActivities,

    // -----------------------
    // Analytics
    // -----------------------

    analytics: {

      subjectAnalytics,

      monthlyAnalytics,

      difficultyAnalytics,

      questionSubjectAnalytics,

      testStatusAnalytics,

    },

  };

};

// ==========================================
// EXPORT
// ==========================================


const getAdmins = async () => {
  return User.find({
    role: { $in: ["admin", "superAdmin"] },
  })
    .select("_id userId fullName email phone role isVerified createdAt lastLogin")
    .sort({ createdAt: -1 })
    .lean();
};

const createAdmin = async ({ fullName, email, phone, password }) => {
  if (!fullName || !email || !phone || !password) {
    throw new ApiError(400, "Full name, email, phone, and password are required.");
  }

  const normalizedName = String(fullName).trim();
  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedPhone = String(phone).trim();
  const rawPassword = String(password);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new ApiError(400, "Please provide a valid email address.");
  }

  if (!/^[0-9]{10}$/.test(normalizedPhone)) {
    throw new ApiError(400, "Phone number must be 10 digits.");
  }

  if (
    rawPassword.length < 8 ||
    !/[A-Z]/.test(rawPassword) ||
    !/[a-z]/.test(rawPassword) ||
    !/[0-9]/.test(rawPassword) ||
    !/[^A-Za-z0-9]/.test(rawPassword)
  ) {
    throw new ApiError(
      400,
      "Password must be at least 8 characters and include uppercase, lowercase, number, and special character."
    );
  }

  const existing = await User.findOne({
    $or: [{ email: normalizedEmail }, { phone: normalizedPhone }],
  });

  if (existing) {
    throw new ApiError(409, "An account with this email or phone already exists.");
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
  const hashedPassword = await bcrypt.hash(rawPassword, saltRounds);

  const created = await User.create({
    userId: generateUserId(),
    fullName: normalizedName,
    email: normalizedEmail,
    phone: normalizedPhone,
    password: hashedPassword,
    role: "admin",
    isVerified: true,
  });

  return {
    _id: created._id,
    userId: created.userId,
    fullName: created.fullName,
    email: created.email,
    phone: created.phone,
    role: created.role,
    isVerified: created.isVerified,
    createdAt: created.createdAt,
  };
};

const deleteAdmin = async (targetAdminId, currentAdminId) => {
  if (!targetAdminId) {
    throw new ApiError(400, "Admin ID is required.");
  }

  if (String(targetAdminId) === String(currentAdminId)) {
    throw new ApiError(400, "You cannot remove your own currently logged-in admin account.");
  }

  const target = await User.findOne({
    _id: targetAdminId,
    role: { $in: ["admin", "superAdmin"] },
  });

  if (!target) {
    throw new ApiError(404, "Admin account not found.");
  }

  const totalAdmins = await User.countDocuments({
    role: { $in: ["admin", "superAdmin"] },
  });

  if (totalAdmins <= 1) {
    throw new ApiError(400, "At least one admin account must remain in the system.");
  }

  await User.deleteOne({ _id: target._id });
};

module.exports = {
  getDashboard,
  getAdmins,
  createAdmin,
  deleteAdmin,
};
