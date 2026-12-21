const mongoose = require("mongoose");
const ExcelJS = require("exceljs");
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


const CURRENT_AFFAIR_CATEGORIES = [
  "National",
  "International",
  "Bihar",
  "Economy",
  "Sports",
  "Science & Tech",
  "Polity",
  "Awards",
];

const CATEGORY_ALIASES = {
  national: "National",
  india: "National",
  international: "International",
  world: "International",
  global: "International",
  bihar: "Bihar",
  "bihar special": "Bihar",
  economy: "Economy",
  economic: "Economy",
  finance: "Economy",
  banking: "Economy",
  sports: "Sports",
  sport: "Sports",
  "science & tech": "Science & Tech",
  "science and tech": "Science & Tech",
  "science & technology": "Science & Tech",
  "science and technology": "Science & Tech",
  science: "Science & Tech",
  tech: "Science & Tech",
  technology: "Science & Tech",
  polity: "Polity",
  politics: "Polity",
  constitution: "Polity",
  governance: "Polity",
  awards: "Awards",
  award: "Awards",
  honours: "Awards",
  honors: "Awards",
  "awards & honours": "Awards",
};

const CA_TEMPLATE_COLUMNS = [
  { header: "category", key: "category", width: 16 },
  { header: "date", key: "date", width: 14 },
  { header: "title", key: "title", width: 38 },
  { header: "titleHindi", key: "titleHindi", width: 38 },
  { header: "summary", key: "summary", width: 52 },
  { header: "summaryHindi", key: "summaryHindi", width: 52 },
  { header: "quizQuestion", key: "quizQuestion", width: 40 },
  { header: "optionA", key: "optionA", width: 22 },
  { header: "optionB", key: "optionB", width: 22 },
  { header: "optionC", key: "optionC", width: 22 },
  { header: "optionD", key: "optionD", width: 22 },
  { header: "quizExplanation", key: "quizExplanation", width: 38 },
  { header: "quizQuestionHindi", key: "quizQuestionHindi", width: 40 },
  { header: "optionAHindi", key: "optionAHindi", width: 22 },
  { header: "optionBHindi", key: "optionBHindi", width: 22 },
  { header: "optionCHindi", key: "optionCHindi", width: 22 },
  { header: "optionDHindi", key: "optionDHindi", width: 22 },
  { header: "quizExplanationHindi", key: "quizExplanationHindi", width: 38 },
  { header: "correctAnswer", key: "correctAnswer", width: 15 },
];

const normalizeCaHeader = (value = "") =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_\-]+/g, "");

const CA_HEADER_MAP = {
  category: "category",
  topic: "category",
  date: "date",
  title: "title",
  headline: "title",
  titleenglish: "title",
  headlineenglish: "title",
  titlehindi: "titleHindi",
  headlinehindi: "titleHindi",
  summary: "summary",
  keypoints: "summary",
  summaryenglish: "summary",
  summaryhindi: "summaryHindi",
  keypointshindi: "summaryHindi",
  quizquestion: "quizQuestion",
  question: "quizQuestion",
  quizquestionenglish: "quizQuestion",
  optiona: "optionA",
  opta: "optionA",
  optionb: "optionB",
  optb: "optionB",
  optionc: "optionC",
  optc: "optionC",
  optiond: "optionD",
  optd: "optionD",
  quizexplanation: "quizExplanation",
  explanation: "quizExplanation",
  quizquestionhindi: "quizQuestionHindi",
  questionhindi: "quizQuestionHindi",
  optionahindi: "optionAHindi",
  optahindi: "optionAHindi",
  optionbhindi: "optionBHindi",
  optbhindi: "optionBHindi",
  optionchindi: "optionCHindi",
  optchindi: "optionCHindi",
  optiondhindi: "optionDHindi",
  optdhindi: "optionDHindi",
  quizexplanationhindi: "quizExplanationHindi",
  explanationhindi: "quizExplanationHindi",
  correctanswer: "correctAnswer",
  correctoption: "correctAnswer",
  answer: "correctAnswer",
  quizanswerindex: "correctAnswer",
};

const extractCellValue = (cellValue) => {
  if (cellValue === null || cellValue === undefined) return "";
  if (cellValue instanceof Date) return cellValue;
  if (typeof cellValue === "object") {
    if (Array.isArray(cellValue.richText)) {
      return cellValue.richText.map((part) => part.text || "").join("").trim();
    }
    if (cellValue.result !== undefined) return extractCellValue(cellValue.result);
    if (cellValue.text !== undefined) return String(cellValue.text).trim();
    return "";
  }
  return String(cellValue).trim();
};

const parseCaDate = (raw) => {
  if (!raw) return new Date();
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;

  const str = String(raw).trim();
  if (!str) return new Date();

  // Excel serial date number
  if (/^\d{4,6}(\.\d+)?$/.test(str)) {
    const serial = Number(str);
    if (serial > 20000 && serial < 80000) {
      const utcMs = Math.round((serial - 25569) * 86400 * 1000);
      const dt = new Date(utcMs);
      if (!Number.isNaN(dt.getTime())) return dt;
    }
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{1,2})[\-/](\d{1,2})[\-/](\d{4})$/);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    const dt = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  // YYYY-MM-DD or ISO
  const ymdMatch = str.match(/^(\d{4})[\-/](\d{1,2})[\-/](\d{1,2})$/);
  if (ymdMatch) {
    const [, yyyy, mm, dd] = ymdMatch;
    const dt = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const parseAnswerIndex = (raw) => {
  if (raw === null || raw === undefined || String(raw).trim() === "") return 0;
  const val = String(raw).trim().toUpperCase().replace(/^OPTION\s*/, "");
  if (val === "A" || val === "0") return 0;
  if (val === "B" || val === "1") return 1;
  if (val === "C" || val === "2") return 2;
  if (val === "D" || val === "3") return 3;
  // Support 1-based numeric only when explicitly 4 (1/2/3 ambiguous with 0-based; treat "1"-"4" only via A-D or 0-3)
  if (val === "4") return 3;
  return null;
};

exports.downloadCurrentAffairsTemplate = asyncHandler(async (req, res) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TestVeda";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("CurrentAffairs", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.columns = CA_TEMPLATE_COLUMNS;

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1D4ED8" },
  };
  headerRow.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  headerRow.height = 28;

  const sampleRows = [
    {
      category: "National",
      date: new Date().toISOString().slice(0, 10),
      title: "RBI keeps Repo Rate unchanged at 6.5%",
      titleHindi: "RBI ने रेपो रेट को 6.5% पर अपरिवर्तित रखा",
      summary:
        "The Monetary Policy Committee (MPC) maintained the repo rate at 6.5% to balance inflation control and economic growth.",
      summaryHindi:
        "मौद्रिक नीति समिति (MPC) ने महंगाई नियंत्रण और आर्थिक वृद्धि में संतुलन बनाए रखने के लिए रेपो रेट को 6.5% पर बरकरार रखा।",
      quizQuestion: "Who chairs the Monetary Policy Committee (MPC) of India?",
      optionA: "RBI Governor",
      optionB: "Finance Minister",
      optionC: "Prime Minister",
      optionD: "SEBI Chairman",
      quizExplanation: "The RBI Governor is the ex-officio Chairperson of the 6-member MPC.",
      quizQuestionHindi: "भारत की मौद्रिक नीति समिति (MPC) की अध्यक्षता कौन करता है?",
      optionAHindi: "RBI गवर्नर",
      optionBHindi: "वित्त मंत्री",
      optionCHindi: "प्रधानमंत्री",
      optionDHindi: "SEBI अध्यक्ष",
      quizExplanationHindi: "RBI गवर्नर 6-सदस्यीय MPC के पदेन अध्यक्ष होते हैं।",
      correctAnswer: "A",
    },
    {
      category: "Bihar",
      date: new Date().toISOString().slice(0, 10),
      title: "Bihar launches new solar energy expansion drive",
      titleHindi: "बिहार में नई सौर ऊर्जा विस्तार योजना की शुरुआत",
      summary:
        "State government approved additional rooftop solar subsidies for schools and rural households across districts.",
      summaryHindi:
        "राज्य सरकार ने सभी जिलों के स्कूलों और ग्रामीण घरों के लिए अतिरिक्त रूफटॉप सोलर सब्सिडी को मंजूरी दी।",
      quizQuestion: "Which scheme promotes rooftop solar panels for Indian households?",
      optionA: "PM Surya Ghar",
      optionB: "PM Kisan",
      optionC: "PM Ujjwala",
      optionD: "PM Awaas",
      quizExplanation: "PM Surya Ghar: Muft Bijli Yojana supports rooftop solar installation.",
      quizQuestionHindi: "भारतीय घरों के लिए रूफटॉप सोलर पैनल को कौन सी योजना बढ़ावा देती है?",
      optionAHindi: "पीएम सूर्य घर",
      optionBHindi: "पीएम किसान",
      optionCHindi: "पीएम उज्ज्वला",
      optionDHindi: "पीएम आवास",
      quizExplanationHindi: "पीएम सूर्य घर: मुफ्त बिजली योजना रूफटॉप सोलर लगाने में सहायता देती है।",
      correctAnswer: "A",
    },
  ];

  sampleRows.forEach((row) => {
    const added = sheet.addRow(row);
    added.alignment = { vertical: "top", wrapText: true };
  });

  const infoSheet = workbook.addWorksheet("Instructions");
  infoSheet.columns = [
    { header: "Field", key: "field", width: 24 },
    { header: "Required?", key: "required", width: 18 },
    { header: "Notes / Accepted Values", key: "notes", width: 70 },
  ];
  infoSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  infoSheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F172A" },
  };
  infoSheet.addRows([
    {
      field: "category",
      required: "Optional",
      notes: `Default: National. Allowed: ${CURRENT_AFFAIR_CATEGORIES.join(", ")}`,
    },
    {
      field: "date",
      required: "Optional",
      notes: "Format: YYYY-MM-DD or DD-MM-YYYY. Default: Today.",
    },
    {
      field: "title / titleHindi",
      required: "At least one",
      notes: "Headline in English and/or Hindi. Fill both for bilingual display.",
    },
    {
      field: "summary / summaryHindi",
      required: "At least one",
      notes: "Summary / key exam points in English and/or Hindi.",
    },
    {
      field: "quizQuestion & optionA-D",
      required: "Optional",
      notes: "If filling English quiz options, provide all 4 (optionA to optionD).",
    },
    {
      field: "quizQuestionHindi & optionAHindi-DHindi",
      required: "Optional",
      notes: "If filling Hindi quiz options, provide all 4 (optionAHindi to optionDHindi).",
    },
    {
      field: "correctAnswer",
      required: "Optional",
      notes: "Applies to both languages. Accepted: A, B, C, D (or Option A/B/C/D). Default: A.",
    },
  ]);

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="testveda-current-affairs-template.xlsx"'
  );

  await workbook.xlsx.write(res);
  res.end();
});

exports.bulkImportCurrentAffairs = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, "Please upload an Excel (.xlsx) file.");
  }

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(req.file.buffer);
  } catch (err) {
    throw new ApiError(400, "Invalid Excel file. Please upload a valid .xlsx file.");
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new ApiError(400, "Excel file has no sheets.");
  }

  const headerRow = worksheet.getRow(1);
  const colToField = {};
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const normalized = normalizeCaHeader(extractCellValue(cell.value));
    if (CA_HEADER_MAP[normalized]) {
      colToField[colNumber] = CA_HEADER_MAP[normalized];
    }
  });

  const mappedFields = new Set(Object.values(colToField));
  if (
    (!mappedFields.has("title") && !mappedFields.has("titleHindi")) ||
    (!mappedFields.has("summary") && !mappedFields.has("summaryHindi"))
  ) {
    throw new ApiError(
      400,
      "Required columns missing. Please include title/titleHindi and summary/summaryHindi columns (use the downloadable template)."
    );
  }

  const docsToInsert = [];
  const errors = [];
  let totalRows = 0;
  let skippedRows = 0;

  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;

    const record = {};
    let hasAnyValue = false;

    Object.entries(colToField).forEach(([colNum, field]) => {
      const val = extractCellValue(row.getCell(Number(colNum)).value);
      record[field] = val;
      if (val !== "" && val !== null && val !== undefined) {
        hasAnyValue = true;
      }
    });

    if (!hasAnyValue) {
      skippedRows += 1;
      return;
    }

    totalRows += 1;

    const cleanTitleEn = String(record.title || "").trim();
    const cleanTitleHi = String(record.titleHindi || "").trim();
    const cleanSummaryEn = String(record.summary || "").trim();
    const cleanSummaryHi = String(record.summaryHindi || "").trim();

    if (!cleanTitleEn && !cleanTitleHi) {
      errors.push({ row: rowNumber, message: "Missing title and titleHindi." });
      return;
    }
    if (!cleanSummaryEn && !cleanSummaryHi) {
      errors.push({ row: rowNumber, message: "Missing summary and summaryHindi." });
      return;
    }

    const rawCat = String(record.category || "").trim();
    let resolvedCategory = "National";
    if (rawCat) {
      const alias = CATEGORY_ALIASES[rawCat.toLowerCase()];
      const exact = CURRENT_AFFAIR_CATEGORIES.find(
        (c) => c.toLowerCase() === rawCat.toLowerCase()
      );
      if (exact) {
        resolvedCategory = exact;
      } else if (alias) {
        resolvedCategory = alias;
      } else {
        errors.push({
          row: rowNumber,
          message: `Invalid category "${rawCat}". Use one of: ${CURRENT_AFFAIR_CATEGORIES.join(", ")}.`,
        });
        return;
      }
    }

    const parsedDate = parseCaDate(record.date);
    if (!parsedDate) {
      errors.push({
        row: rowNumber,
        message: `Invalid date "${record.date}". Use YYYY-MM-DD or DD-MM-YYYY.`,
      });
      return;
    }

    const quizOptions = [
      record.optionA,
      record.optionB,
      record.optionC,
      record.optionD,
    ]
      .map((s) => String(s || "").trim())
      .filter(Boolean);

    const quizOptionsHindi = [
      record.optionAHindi,
      record.optionBHindi,
      record.optionCHindi,
      record.optionDHindi,
    ]
      .map((s) => String(s || "").trim())
      .filter(Boolean);

    if (quizOptions.length > 0 && quizOptions.length !== 4) {
      errors.push({
        row: rowNumber,
        message: "English quiz requires all 4 options (optionA to optionD) or leave all empty.",
      });
      return;
    }

    if (quizOptionsHindi.length > 0 && quizOptionsHindi.length !== 4) {
      errors.push({
        row: rowNumber,
        message: "Hindi quiz requires all 4 options (optionAHindi to optionDHindi) or leave all empty.",
      });
      return;
    }

    const answerIndex = parseAnswerIndex(record.correctAnswer);
    if (answerIndex === null) {
      errors.push({
        row: rowNumber,
        message: `Invalid correctAnswer "${record.correctAnswer}". Use A, B, C, or D.`,
      });
      return;
    }

    docsToInsert.push({
      title: (cleanTitleEn || cleanTitleHi).slice(0, 250),
      titleHindi: cleanTitleHi.slice(0, 250),
      summary: (cleanSummaryEn || cleanSummaryHi).slice(0, 2500),
      summaryHindi: cleanSummaryHi.slice(0, 2500),
      category: resolvedCategory,
      date: parsedDate,
      quizQuestion: String(record.quizQuestion || "").trim(),
      quizQuestionHindi: String(record.quizQuestionHindi || "").trim(),
      quizOptions,
      quizOptionsHindi,
      quizAnswerIndex: answerIndex,
      quizExplanation: String(record.quizExplanation || "").trim(),
      quizExplanationHindi: String(record.quizExplanationHindi || "").trim(),
      createdBy: req.user._id,
    });
  });

  if (docsToInsert.length === 0) {
    throw new ApiError(
      400,
      errors.length > 0
        ? `No rows could be imported. First error (Row ${errors[0].row}): ${errors[0].message}`
        : "No valid current affairs rows found in the Excel file."
    );
  }

  const inserted = await CurrentAffair.insertMany(docsToInsert, {
    ordered: false,
  });

  const importedCount = inserted.length;

  notifyStudentsByExams({
    examCategories: ["ALL"],
    type: "CURRENT_AFFAIR",
    priority: "NORMAL",
    title:
      importedCount === 1
        ? `Current Affairs (${inserted[0].category}): ${inserted[0].title}`
        : `${importedCount} New Current Affairs Updates Published`,
    message:
      importedCount === 1
        ? inserted[0].titleHindi || "New current affairs update published. Tap to read."
        : "New daily bilingual current affairs & quizzes are live. Tap to read & practice.",
    relatedId: inserted[0]._id,
    relatedModel: "CurrentAffair",
    actionUrl: "/student/current-affairs",
  }).catch((err) =>
    console.error("Bulk current affair notification failed:", err?.message || err)
  );

  return successResponse(
    res,
    201,
    `${importedCount} current affair${importedCount === 1 ? "" : "s"} imported successfully.`,
    {
      totalRows,
      importedCount,
      failedCount: errors.length,
      skippedRows,
      errors: errors.slice(0, 25),
    }
  );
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
