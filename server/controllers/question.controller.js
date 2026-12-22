const mongoose = require("mongoose");
const ExcelJS = require("exceljs");
const Question = require("../models/Question");

const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../utils/ApiError");

const {
  successResponse,
} = require("../utils/response");

const {
  createQuestion: createQuestionService,
  getAllQuestions: getAllQuestionsService,
  getQuestionMetadata: getQuestionMetadataService,
  getQuestionById: getQuestionByIdService,
  updateQuestion: updateQuestionService,
  deleteQuestion: deleteQuestionService,
} = require("../services/question.service");

// ======================================
// VALIDATE MONGODB OBJECT ID
// ======================================

const validateQuestionId = (id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(
      400,
      "Invalid question ID."
    );
  }

  return id;
};

// ======================================
// CREATE QUESTION
// ======================================

exports.createQuestion = asyncHandler(
  async (req, res) => {
    const question =
      await createQuestionService({
        ...req.body,
        createdBy: req.user._id,
      });

    return successResponse(
      res,
      201,
      "Question created successfully.",
      question
    );
  }
);

// ======================================
// GET ALL QUESTIONS
// ======================================

exports.getAllQuestions = asyncHandler(
  async (req, res) => {
    const page =
      Number(req.query.page) || 1;

    const limit =
      Number(req.query.limit) || 10;

    const search =
      typeof req.query.search === "string"
        ? req.query.search
        : "";

    const targetExam =
      typeof req.query.targetExam === "string"
        ? req.query.targetExam
        : "";

    const subject =
      typeof req.query.subject === "string"
        ? req.query.subject
        : "";

    const chapter =
      typeof req.query.chapter === "string"
        ? req.query.chapter
        : "";

    const difficulty =
      typeof req.query.difficulty === "string"
        ? req.query.difficulty
        : "";

    const sortBy =
      typeof req.query.sortBy === "string"
        ? req.query.sortBy
        : "createdAt";

    const order =
      req.query.order === "asc"
        ? "asc"
        : "desc";

    const result =
      await getAllQuestionsService(
        page,
        limit,
        search,
        targetExam,
        subject,
        chapter,
        difficulty,
        sortBy,
        order
      );

    return successResponse(
      res,
      200,
      "Questions fetched successfully.",
      result
    );
  }
);
// ======================================
// GET QUESTION FILTER METADATA
// ======================================

exports.getQuestionMetadata = asyncHandler(
  async (req, res) => {
    const metadata =
      await getQuestionMetadataService();

    return successResponse(
      res,
      200,
      "Question metadata fetched successfully.",
      metadata
    );
  }
);

// ======================================
// GET QUESTION BY ID
// ======================================

exports.getQuestionById = asyncHandler(
  async (req, res) => {
    const questionId =
      validateQuestionId(
        req.params.id
      );

    const question =
      await getQuestionByIdService(
        questionId
      );

    if (!question) {
      throw new ApiError(
        404,
        "Question not found."
      );
    }

    return successResponse(
      res,
      200,
      "Question fetched successfully.",
      question
    );
  }
);

// ======================================
// UPDATE QUESTION
// ======================================

exports.updateQuestion = asyncHandler(
  async (req, res) => {
    const questionId =
      validateQuestionId(
        req.params.id
      );

    const question =
      await updateQuestionService(
        questionId,
        req.body
      );

    if (!question) {
      throw new ApiError(
        404,
        "Question not found."
      );
    }

    return successResponse(
      res,
      200,
      "Question updated successfully.",
      question
    );
  }
);

// ======================================
// DELETE QUESTION
// ======================================

exports.deleteQuestion = asyncHandler(
  async (req, res) => {
    const questionId =
      validateQuestionId(
        req.params.id
      );

    const question =
      await deleteQuestionService(
        questionId
      );

    if (!question) {
      throw new ApiError(
        404,
        "Question not found."
      );
    }

    return successResponse(
      res,
      200,
      "Question deleted successfully."
    );
  }
);

// ======================================
// DOWNLOAD BULK IMPORT EXCEL TEMPLATE
// ======================================

exports.downloadBulkTemplate = asyncHandler(async (req, res) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Questions");

  sheet.columns = [
    { header: "targetExam", key: "targetExam", width: 24 },
    { header: "subject", key: "subject", width: 16 },
    { header: "chapter", key: "chapter", width: 20 },
    { header: "difficulty", key: "difficulty", width: 12 },
    { header: "question", key: "question", width: 42 },
    { header: "optionA", key: "optionA", width: 18 },
    { header: "optionB", key: "optionB", width: 18 },
    { header: "optionC", key: "optionC", width: 18 },
    { header: "optionD", key: "optionD", width: 18 },
    { header: "correctAnswer", key: "correctAnswer", width: 15 },
    { header: "marks", key: "marks", width: 10 },
    { header: "negativeMarks", key: "negativeMarks", width: 15 },
    { header: "explanation", key: "explanation", width: 32 },
    { header: "questionHindi", key: "questionHindi", width: 42 },
    { header: "optionAHindi", key: "optionAHindi", width: 18 },
    { header: "optionBHindi", key: "optionBHindi", width: 18 },
    { header: "optionCHindi", key: "optionCHindi", width: 18 },
    { header: "optionDHindi", key: "optionDHindi", width: 18 },
    { header: "explanationHindi", key: "explanationHindi", width: 32 },
  ];

  sheet.getRow(1).font = { bold: true };

  sheet.addRow({
    targetExam: "Class 10th (Board Exam)",
    subject: "Physics",
    chapter: "Magnetism",
    difficulty: "Medium",
    question: "What is the SI unit of magnetic field?",
    optionA: "Tesla",
    optionB: "Weber",
    optionC: "Henry",
    optionD: "Volt",
    correctAnswer: "A",
    marks: 4,
    negativeMarks: 1,
    explanation: "The SI unit of magnetic field is Tesla.",
    questionHindi: "à¤šà¥à¤‚à¤¬à¤•à¥€à¤¯ à¤•à¥à¤·à¥‡à¤¤à¥à¤° à¤•à¥€ SI à¤‡à¤•à¤¾à¤ˆ à¤•à¥à¤¯à¤¾ à¤¹à¥ˆ?",
    optionAHindi: "à¤Ÿà¥‡à¤¸à¥à¤²à¤¾",
    optionBHindi: "à¤µà¥‡à¤¬à¤°",
    optionCHindi: "à¤¹à¥‡à¤¨à¤°à¥€",
    optionDHindi: "à¤µà¥‹à¤²à¥à¤Ÿ",
    explanationHindi: "à¤šà¥à¤‚à¤¬à¤•à¥€à¤¯ à¤•à¥à¤·à¥‡à¤¤à¥à¤° à¤•à¥€ SI à¤‡à¤•à¤¾à¤ˆ à¤Ÿà¥‡à¤¸à¥à¤²à¤¾ à¤¹à¥ˆà¥¤",
  });

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="AbhyasVeda-questions-template.xlsx"'
  );

  await workbook.xlsx.write(res);
  res.end();
});

// ======================================
// BULK IMPORT QUESTIONS FROM EXCEL
// ======================================

const cellToText = (val) => {
  if (val === null || val === undefined) return "";
  if (typeof val === "object" && val.text !== undefined) {
    return String(val.text).trim();
  }
  if (typeof val === "object" && Array.isArray(val.richText)) {
    return val.richText.map((r) => r.text || "").join("").trim();
  }
  return String(val).trim();
};

exports.bulkImportQuestions = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, "Please upload an Excel (.xlsx) file.");
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(req.file.buffer);

  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.rowCount < 2) {
    throw new ApiError(400, "Excel sheet is empty or has no question rows.");
  }

  const headers = {};
  sheet.getRow(1).eachCell((cell, colNumber) => {
    const key = cellToText(cell.value).toLowerCase();
    if (key) headers[key] = colNumber;
  });

  const getField = (row, name) => {
    const col = headers[name.toLowerCase()];
    if (!col) return "";
    return cellToText(row.getCell(col).value);
  };

  const validDocs = [];
  const errors = [];

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
    const row = sheet.getRow(rowNumber);

    const targetExam = getField(row, "targetExam") || String(req.body?.targetExam || "").trim();
    const subject = getField(row, "subject");
    const chapter = getField(row, "chapter");
    const rawDifficulty = getField(row, "difficulty") || "Medium";
    const question = getField(row, "question");
    const optionA = getField(row, "optionA");
    const optionB = getField(row, "optionB");
    const optionC = getField(row, "optionC");
    const optionD = getField(row, "optionD");
    const correctAnswer = getField(row, "correctAnswer").toUpperCase();
    const rawMarks = getField(row, "marks");
    const rawNegative = getField(row, "negativeMarks");
    const explanation = getField(row, "explanation");

    // Fallback to English if Hindi columns were left empty so partial sheets still import cleanly
    const questionHindi = getField(row, "questionHindi") || question;
    const optionAHindi = getField(row, "optionAHindi") || optionA;
    const optionBHindi = getField(row, "optionBHindi") || optionB;
    const optionCHindi = getField(row, "optionCHindi") || optionC;
    const optionDHindi = getField(row, "optionDHindi") || optionD;
    const explanationHindi = getField(row, "explanationHindi") || explanation;

    // Skip completely empty trailing rows
    if (!subject && !chapter && !question && !optionA) {
      continue;
    }

    if (!subject || !chapter || !question || !optionA || !optionB || !optionC || !optionD) {
      errors.push({
        row: rowNumber,
        reason: "Missing required fields (subject, chapter, question, or options A-D).",
      });
      continue;
    }

    if (!["A", "B", "C", "D"].includes(correctAnswer)) {
      errors.push({
        row: rowNumber,
        reason: "correctAnswer must be A, B, C, or D.",
      });
      continue;
    }

    const difficultyMap = { easy: "Easy", medium: "Medium", hard: "Hard" };
    const difficulty = difficultyMap[rawDifficulty.toLowerCase()];
    if (!difficulty) {
      errors.push({
        row: rowNumber,
        reason: "difficulty must be Easy, Medium, or Hard.",
      });
      continue;
    }

    const marks = rawMarks === "" ? 1 : Number(rawMarks);
    const negativeMarks = rawNegative === "" ? 0 : Number(rawNegative);

    if (!Number.isFinite(marks) || marks < 1 || marks > 100) {
      errors.push({
        row: rowNumber,
        reason: "marks must be a number between 1 and 100.",
      });
      continue;
    }

    if (!Number.isFinite(negativeMarks) || negativeMarks < 0 || negativeMarks > 100) {
      errors.push({
        row: rowNumber,
        reason: "negativeMarks must be a number between 0 and 100.",
      });
      continue;
    }

    validDocs.push({
      targetExam,
      subject,
      chapter,
      difficulty,
      question,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer,
      explanation,
      questionHindi,
      optionAHindi,
      optionBHindi,
      optionCHindi,
      optionDHindi,
      explanationHindi,
      marks,
      negativeMarks,
      createdBy: req.user._id,
    });
  }

  let importedCount = 0;
  if (validDocs.length > 0) {
    const inserted = await Question.insertMany(validDocs, { ordered: false });
    importedCount = inserted.length;
  }

  return successResponse(
    res,
    201,
    `Imported ${importedCount} question(s).`,
    {
      importedCount,
      failedCount: errors.length,
      errors,
    }
  );
});

