const mongoose = require("mongoose");
const TestSeries = require("../models/TestSeries");
const TestSnapshot = require("../models/TestSnapshot");
const ExamAttempt = require("../models/ExamAttempt");
const TestPurchase = require("../models/TestPurchase");
const Subscription = require("../models/Subscription");
const Profile = require("../models/Profile");

const VALID_TEST_TYPES = [
  "Full Length",
  "Sectional",
  "Previous Year",
  "Mini Mock",
];
const VALID_LANGUAGES = ["Hindi & English", "English", "Hindi"];
const VALID_LEVELS = ["Beginner", "Exam Level", "Advanced"];

const computeExamStatus = (snap, now = new Date()) => {
  const start = snap?.startTime ? new Date(snap.startTime) : null;
  const end = snap?.endTime ? new Date(snap.endTime) : null;
  if (start && now < start) return "UPCOMING";
  if (end && now > end) return "EXPIRED";
  return "ACTIVE";
};

const sanitizeSeriesTests = (testsInput) => {
  if (!Array.isArray(testsInput)) return [];
  const seen = new Set();
  const clean = [];
  testsInput.forEach((item, idx) => {
    const sid = item?.snapshotId ? String(item.snapshotId) : "";
    if (!mongoose.Types.ObjectId.isValid(sid) || seen.has(sid)) return;
    seen.add(sid);
    clean.push({
      snapshotId: sid,
      order: Number(item.order) > 0 ? Number(item.order) : idx + 1,
      label: typeof item.label === "string" ? item.label.trim().slice(0, 120) : "",
      testType: VALID_TEST_TYPES.includes(item.testType)
        ? item.testType
        : "Full Length",
    });
  });
  return clean.sort((a, b) => a.order - b.order);
};

const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/test-series (Student / Admin — Strictly Scoped to Student Exam Preference)
exports.listPublishedSeries = async (req, res, next) => {
  try {
    const { examCategory = "", search = "" } = req.query;
    const isAdmin = req.user?.role === "admin";

    const profile = await Profile.findOne({ userId: req.user._id })
      .select("preferredExam")
      .lean();
    const preferredExam = String(profile?.preferredExam || "").trim();

    if (!isAdmin && !preferredExam) {
      return res.status(200).json({
        success: true,
        data: {
          items: [],
          categories: [],
          preferredExam: "",
        },
      });
    }

    const filter = { isPublished: true };
    if (!isAdmin) {
      filter.examCategory = new RegExp(`^${escapeRegex(preferredExam)}$`, "i");
    } else if (examCategory && examCategory !== "All" && examCategory !== "My Exam") {
      filter.examCategory = examCategory;
    }

    const seriesDocs = await TestSeries.find(filter)
      .populate({
        path: "tests.snapshotId",
        select:
          "title subject targetExam isPaid price duration totalMarks totalQuestions startTime endTime",
      })
      .sort({ createdAt: -1 })
      .lean();

    // Gather all snapshotIds referenced across series
    const allSnapshotIds = [];
    for (const s of seriesDocs) {
      for (const t of s.tests || []) {
        if (t.snapshotId?._id) allSnapshotIds.push(t.snapshotId._id);
      }
    }

    const [myAttempts, participantAgg] = await Promise.all([
      allSnapshotIds.length
        ? ExamAttempt.find({
            student: req.user._id,
            testSnapshot: { $in: allSnapshotIds },
            status: "SUBMITTED",
          })
            .select("testSnapshot percentage")
            .lean()
        : [],
      allSnapshotIds.length
        ? ExamAttempt.aggregate([
            {
              $match: {
                testSnapshot: { $in: allSnapshotIds },
                status: "SUBMITTED",
              },
            },
            {
              $group: {
                _id: "$testSnapshot",
                students: { $addToSet: "$student" },
              },
            },
          ])
        : [],
    ]);

    const attemptedSet = new Set(myAttempts.map((a) => String(a.testSnapshot)));
    const snapshotParticipants = new Map();
    for (const row of participantAgg) {
      snapshotParticipants.set(
        String(row._id),
        row.students.map((st) => String(st))
      );
    }

    let items = seriesDocs.map((s) => {
      const validTests = (s.tests || []).filter((t) => Boolean(t.snapshotId));
      const totalTests = validTests.length;
      const freeTestsCount = validTests.filter((t) => !t.snapshotId.isPaid).length;
      const fullLengthCount = validTests.filter(
        (t) => t.testType === "Full Length"
      ).length;
      const attemptedCount = validTests.filter((t) =>
        attemptedSet.has(String(t.snapshotId._id))
      ).length;

      const uniqueStudents = new Set();
      for (const t of validTests) {
        const list = snapshotParticipants.get(String(t.snapshotId._id)) || [];
        list.forEach((id) => uniqueStudents.add(id));
      }

      const progressPercent =
        totalTests > 0 ? Math.round((attemptedCount / totalTests) * 100) : 0;

      return {
        _id: s._id,
        title: s.title,
        examCategory: s.examCategory,
        description: s.description,
        language: s.language,
        level: s.level,
        badge: s.badge,
        totalTests,
        freeTestsCount,
        fullLengthCount,
        attemptedCount,
        progressPercent,
        totalParticipants: uniqueStudents.size,
        matchesPreference:
          Boolean(preferredExam) &&
          s.examCategory.toLowerCase() === preferredExam.toLowerCase(),
        createdAt: s.createdAt,
      };
    });

    if (examCategory === "My Exam" && preferredExam) {
      items = items.filter((i) => i.matchesPreference);
    }

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      items = items.filter((i) =>
        `${i.title} ${i.examCategory} ${i.description} ${i.badge}`
          .toLowerCase()
          .includes(q)
      );
    }

    // Prioritize matching preferred exam at the top
    items.sort((a, b) => {
      if (a.matchesPreference !== b.matchesPreference) {
        return a.matchesPreference ? -1 : 1;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const categories = Array.from(
      new Set(seriesDocs.map((s) => s.examCategory).filter(Boolean))
    );

    return res.status(200).json({
      success: true,
      data: {
        items,
        categories,
        preferredExam,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/test-series/:id (Student / Admin)
exports.getSeriesDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Test Series ID.",
      });
    }

    const series = await TestSeries.findOne({
      _id: id,
      isPublished: true,
    })
      .populate({
        path: "tests.snapshotId",
        select:
          "title subject targetExam isPaid price duration totalMarks totalQuestions startTime endTime publishedAt",
      })
      .lean();

    if (!series) {
      return res.status(404).json({
        success: false,
        message: "Test Series not found.",
      });
    }

    if (req.user?.role !== "admin") {
      const profile = await Profile.findOne({ userId: req.user._id })
        .select("preferredExam")
        .lean();
      const preferredExam = String(profile?.preferredExam || "").trim();
      if (
        !preferredExam ||
        String(series.examCategory || "").trim().toLowerCase() !==
          preferredExam.toLowerCase()
      ) {
        return res.status(403).json({
          success: false,
          message: preferredExam
            ? `This test series is for ${series.examCategory}, not ${preferredExam}. Update your Exam Preference in Profile to access it.`
            : "Please set your Exam Preference in Profile to access exam-specific test series.",
        });
      }
    }

    const validTests = (series.tests || [])
      .filter((t) => Boolean(t.snapshotId))
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    const snapshotIds = validTests.map((t) => t.snapshotId._id);
    const now = new Date();

    const [myAttempts, myPurchases, activeSub] = await Promise.all([
      snapshotIds.length
        ? ExamAttempt.find({
            student: req.user._id,
            testSnapshot: { $in: snapshotIds },
            status: "SUBMITTED",
          })
            .select("testSnapshot obtainedMarks totalMarks percentage submittedAt")
            .sort({ submittedAt: -1 })
            .lean()
        : [],
      snapshotIds.length
        ? TestPurchase.find({
            student: req.user._id,
            testSnapshot: { $in: snapshotIds },
            status: "PAID",
          })
            .select("testSnapshot")
            .lean()
        : [],
      Subscription.findOne({
        student: req.user._id,
        status: "ACTIVE",
        endDate: { $gt: now },
      })
        .select("_id")
        .lean(),
    ]);

    const attemptMap = new Map();
    for (const att of myAttempts) {
      const key = String(att.testSnapshot);
      if (!attemptMap.has(key)) {
        attemptMap.set(key, att);
      }
    }
    const purchasedSet = new Set(myPurchases.map((p) => String(p.testSnapshot)));
    const hasActiveSubscription = Boolean(activeSub);

    const tests = validTests.map((item, idx) => {
      const snap = item.snapshotId;
      const key = String(snap._id);
      const attempt = attemptMap.get(key) || null;
      const status = computeExamStatus(snap, now);
      const isPurchased =
        !snap.isPaid || hasActiveSubscription || purchasedSet.has(key);

      return {
        order: item.order || idx + 1,
        label: item.label || `Mock Test #${idx + 1}`,
        testType: item.testType || "Full Length",
        exam: {
          _id: snap._id,
          title: snap.title,
          subject: snap.subject,
          targetExam: snap.targetExam || "",
          isPaid: Boolean(snap.isPaid),
          price: snap.price || 0,
          duration: snap.duration || 0,
          totalMarks: snap.totalMarks || 0,
          totalQuestions: snap.totalQuestions || 0,
          startTime: snap.startTime,
          endTime: snap.endTime,
          status,
          isPurchased,
        },
        isAttempted: Boolean(attempt),
        attemptId: attempt?._id || null,
        obtainedMarks: attempt?.obtainedMarks ?? null,
        percentage: attempt?.percentage ?? null,
      };
    });

    const attemptedCount = tests.filter((t) => t.isAttempted).length;
    const freeTestsCount = tests.filter((t) => !t.exam.isPaid).length;

    return res.status(200).json({
      success: true,
      data: {
        _id: series._id,
        title: series.title,
        examCategory: series.examCategory,
        description: series.description,
        language: series.language,
        level: series.level,
        badge: series.badge,
        totalTests: tests.length,
        freeTestsCount,
        attemptedCount,
        progressPercent:
          tests.length > 0 ? Math.round((attemptedCount / tests.length) * 100) : 0,
        tests,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/test-series/admin/all (Admin / SuperAdmin)
exports.adminListSeries = async (req, res, next) => {
  try {
    const [seriesList, publishedSnapshots] = await Promise.all([
      TestSeries.find()
        .populate({
          path: "tests.snapshotId",
          select:
            "title subject targetExam isPaid price duration totalMarks totalQuestions",
        })
        .sort({ createdAt: -1 })
        .lean(),
      TestSnapshot.find()
        .select(
          "title subject targetExam isPaid price duration totalMarks totalQuestions publishedAt"
        )
        .sort({ publishedAt: -1 })
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        items: seriesList,
        availableSnapshots: publishedSnapshots,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/test-series/admin (Admin / SuperAdmin)
exports.adminCreateSeries = async (req, res, next) => {
  try {
    const {
      title,
      examCategory,
      description = "",
      language = "Hindi & English",
      level = "Exam Level",
      badge = "Exam Oriented",
      isPublished = true,
      tests = [],
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: "Test Series title is required.",
      });
    }
    if (!examCategory || !String(examCategory).trim()) {
      return res.status(400).json({
        success: false,
        message: "Exam category is required.",
      });
    }

    const cleanTests = sanitizeSeriesTests(tests);

    const created = await TestSeries.create({
      title: String(title).trim(),
      examCategory: String(examCategory).trim(),
      description: String(description).trim(),
      language: VALID_LANGUAGES.includes(language) ? language : "Hindi & English",
      level: VALID_LEVELS.includes(level) ? level : "Exam Level",
      badge: String(badge || "Exam Oriented").trim().slice(0, 40),
      isPublished: Boolean(isPublished),
      tests: cleanTests,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Test Series created successfully.",
      data: created,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/test-series/admin/:id (Admin / SuperAdmin)
exports.adminUpdateSeries = async (req, res, next) => {
  try {
    const { id } = req.params;
    const series = await TestSeries.findById(id);
    if (!series) {
      return res.status(404).json({
        success: false,
        message: "Test Series not found.",
      });
    }

    const {
      title,
      examCategory,
      description,
      language,
      level,
      badge,
      isPublished,
      tests,
    } = req.body || {};

    if (typeof title === "string" && title.trim()) {
      series.title = title.trim();
    }
    if (typeof examCategory === "string" && examCategory.trim()) {
      series.examCategory = examCategory.trim();
    }
    if (typeof description === "string") {
      series.description = description.trim();
    }
    if (VALID_LANGUAGES.includes(language)) {
      series.language = language;
    }
    if (VALID_LEVELS.includes(level)) {
      series.level = level;
    }
    if (typeof badge === "string") {
      series.badge = badge.trim().slice(0, 40) || "Exam Oriented";
    }
    if (typeof isPublished === "boolean") {
      series.isPublished = isPublished;
    }
    if (Array.isArray(tests)) {
      series.tests = sanitizeSeriesTests(tests);
    }

    await series.save();

    return res.status(200).json({
      success: true,
      message: "Test Series updated successfully.",
      data: series,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/test-series/admin/:id (Admin / SuperAdmin)
exports.adminDeleteSeries = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await TestSeries.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Test Series not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Test Series deleted successfully.",
    });
  } catch (err) {
    next(err);
  }
};
