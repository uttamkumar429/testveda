const mongoose = require("mongoose");
const PDFDocument = require("pdfkit");
const ExcelJS = require("exceljs");

const { getAttemptDetails } = require("./adminExam.service");
const TestSnapshot = require("../models/TestSnapshot");
const ExamAttempt = require("../models/ExamAttempt");
const ApiError = require("../utils/ApiError");

const EXPORT_STATUS = "SUBMITTED";
const PASS_PERCENTAGE = 33;
const EXCEL_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const assertObjectId = (value, fieldName) => {
  if (!mongoose.isValidObjectId(value)) {
    throw new ApiError(400, `Invalid ${fieldName}.`);
  }
};

const safeFilenamePart = (value) =>
  String(value || "")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "report";

/**
 * Excel/CSV formula injection protection.
 * Any user-controlled text beginning with a formula prefix is exported
 * as literal text rather than an executable spreadsheet formula.
 */
const safeSpreadsheetText = (value) => {
  if (value === null || value === undefined) return "";

  const text = String(value);
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
};

const escapeCsv = (value) => {
  const text = safeSpreadsheetText(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const formatIsoDate = (value) =>
  value instanceof Date
    ? value.toISOString()
    : value
      ? new Date(value).toISOString()
      : "";

const getStudentReport = async (attemptId) => {
  assertObjectId(attemptId, "attempt ID");

  const attempt = await ExamAttempt.findById(attemptId)
    .select("testSnapshot")
    .lean();

  if (!attempt) {
    throw new ApiError(404, "Exam attempt not found.");
  }

  return getAttemptDetails(
    attempt.testSnapshot.toString(),
    attemptId
  );
};

const generateStudentReportPDF = async (attemptId, res) => {
  const report = await getStudentReport(attemptId);

  const doc = new PDFDocument({
    margin: 50,
    size: "A4",
    info: {
      Title: "Student Examination Report",
      Author: "AbhyasVeda",
    },
  });

  res.status(200);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="student-report-${safeFilenamePart(attemptId)}.pdf"`
  );
  res.setHeader("Cache-Control", "private, no-store");

  doc.on("error", (error) => {
    if (!res.headersSent) {
      res.destroy(error);
    } else {
      res.destroy();
    }
  });

  doc.pipe(res);

  doc.fontSize(22).text("AbhyasVeda â€” Online Examination Portal", { align: "center" });
  doc.moveDown();
  doc.fontSize(16).text("Student Examination Report", { align: "center" });
  doc.moveDown(2);

  doc.fontSize(14).text("Student Details");
  doc.moveDown(0.5);
  doc.fontSize(12);
  doc.text(`Name : ${safeSpreadsheetText(report.student?.fullName)}`);
  doc.text(`User ID : ${safeSpreadsheetText(report.student?.userId)}`);
  doc.text(`Email : ${safeSpreadsheetText(report.student?.email)}`);
  doc.moveDown();

  doc.fontSize(14).text("Exam Details");
  doc.moveDown(0.5);
  doc.fontSize(12);
  doc.text(`Exam : ${safeSpreadsheetText(report.exam?.title)}`);
  doc.text(`Subject : ${safeSpreadsheetText(report.exam?.subject)}`);
  doc.moveDown();

  doc.fontSize(14).text("Summary");
  doc.moveDown(0.5);
  doc.fontSize(12);
  doc.text(
    `Marks : ${report.summary?.obtainedMarks ?? 0}/${report.summary?.totalMarks ?? 0}`
  );
  doc.text(`Percentage : ${report.summary?.percentage ?? 0}%`);
  doc.text(`Status : ${safeSpreadsheetText(report.summary?.status)}`);
  doc.text(`Time Taken : ${report.summary?.timeTaken ?? 0} Minutes`);
  doc.moveDown(2);

  doc.fontSize(16).text("Question Report");
  doc.moveDown();

  for (const [index, question] of (report.questions || []).entries()) {
    if (doc.y > 720) doc.addPage();

    doc
      .fontSize(13)
      .text(`${index + 1}. ${question.question || ""}`);

    doc.moveDown(0.3);
    doc.fontSize(11);
    doc.text(`Student Answer : ${question.selectedAnswer || "-"}`);
    doc.text(`Correct Answer : ${question.correctAnswer || "-"}`);
    doc.text(`Marks Awarded : ${question.marksAwarded ?? 0}`);
    doc.moveDown();
  }

  doc.end();
};

const getExamExportData = async (snapshotId) => {
  assertObjectId(snapshotId, "snapshot ID");

  const snapshot = await TestSnapshot.findById(snapshotId)
    .select("_id title subject")
    .lean();

  if (!snapshot) {
    throw new ApiError(404, "Test snapshot not found.");
  }

  const attempts = await ExamAttempt.find({
    testSnapshot: snapshotId,
    status: EXPORT_STATUS,
  })
    .select(
      "student obtainedMarks totalMarks percentage timeTaken submittedAt"
    )
    .populate({
      path: "student",
      select: "userId fullName email",
    })
    .sort({ obtainedMarks: -1, submittedAt: 1, _id: 1 })
    .lean();

  return { snapshot, attempts };
};

const toExportRow = (attempt) => ({
  userId: safeSpreadsheetText(attempt.student?.userId),
  fullName: safeSpreadsheetText(attempt.student?.fullName),
  email: safeSpreadsheetText(attempt.student?.email),
  marks: Number(attempt.obtainedMarks ?? 0),
  totalMarks: Number(attempt.totalMarks ?? 0),
  percentage: Number(attempt.percentage ?? 0),
  status:
    Number(attempt.percentage ?? 0) >= PASS_PERCENTAGE ? "Pass" : "Fail",
  timeTaken: Number(attempt.timeTaken ?? 0),
  submittedAt: formatIsoDate(attempt.submittedAt),
});

const exportExamCSV = async (snapshotId, res) => {
  const { snapshot, attempts } = await getExamExportData(snapshotId);

  const filename = `exam-${safeFilenamePart(snapshot._id)}.csv`;

  res.status(200);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename}"`
  );
  res.setHeader("Cache-Control", "private, no-store");

  // UTF-8 BOM helps Excel correctly detect Unicode CSV files.
  res.write("\uFEFF");

  const headers = [
    "Student ID",
    "Student Name",
    "Email",
    "Marks",
    "Total Marks",
    "Percentage",
    "Status",
    "Time Taken",
    "Submitted At",
  ];

  res.write(`${headers.map(escapeCsv).join(",")}\r\n`);

  for (const attempt of attempts) {
    const row = toExportRow(attempt);
    const values = [
      row.userId,
      row.fullName,
      row.email,
      row.marks,
      row.totalMarks,
      row.percentage,
      row.status,
      row.timeTaken,
      row.submittedAt,
    ];

    res.write(`${values.map(escapeCsv).join(",")}\r\n`);
  }

  res.end();
};

const exportExamExcel = async (snapshotId, res) => {
  assertObjectId(snapshotId, "snapshot ID");

  const snapshot = await TestSnapshot.findById(snapshotId)
    .select("_id title subject")
    .lean();

  if (!snapshot) {
    throw new ApiError(404, "Test snapshot not found.");
  }

  const filename = `exam-${safeFilenamePart(snapshot._id)}.xlsx`;

  res.status(200);
  res.setHeader("Content-Type", EXCEL_CONTENT_TYPE);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename}"`
  );
  res.setHeader("Cache-Control", "private, no-store");

  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream: res,
    useStyles: true,
    useSharedStrings: true,
  });

  workbook.creator = "AbhyasVeda";
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet("Exam Results");

  worksheet.columns = [
    { header: "Student ID", key: "userId", width: 18 },
    { header: "Student Name", key: "fullName", width: 25 },
    { header: "Email", key: "email", width: 30 },
    { header: "Marks", key: "marks", width: 12 },
    { header: "Total Marks", key: "totalMarks", width: 15 },
    { header: "Percentage", key: "percentage", width: 15 },
    { header: "Status", key: "status", width: 12 },
    { header: "Time Taken", key: "timeTaken", width: 15 },
    { header: "Submitted At", key: "submittedAt", width: 30 },
  ];

  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.alignment = { horizontal: "center", vertical: "middle" };
  headerRow.commit();

  const cursor = ExamAttempt.find({
    testSnapshot: snapshotId,
    status: EXPORT_STATUS,
  })
    .select(
      "student obtainedMarks totalMarks percentage timeTaken submittedAt"
    )
    .populate({
      path: "student",
      select: "userId fullName email",
    })
    .sort({ obtainedMarks: -1, submittedAt: 1, _id: 1 })
    .lean()
    .cursor();

  try {
    for await (const attempt of cursor) {
      worksheet.addRow(toExportRow(attempt)).commit();
    }

    worksheet.commit();
    await workbook.commit();
  } catch (error) {
    cursor.close?.().catch(() => {});
    if (!res.destroyed) res.destroy(error);
    throw error;
  }
};


const getAllAdminResults = async ({
  snapshotId = "",
  targetExam = "",
  resultStatus = "ALL",
  search = "",
  sort = "latest",
  page = 1,
  limit = 20,
} = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));

  const query = {
    status: { $in: ["SUBMITTED", "submitted"] },
  };

  if (snapshotId && mongoose.isValidObjectId(snapshotId)) {
    query.testSnapshot = new mongoose.Types.ObjectId(snapshotId);
  }

  const allAttempts = await ExamAttempt.find(query)
    .select(
      "_id student testSnapshot obtainedMarks totalMarks percentage timeTaken submittedAt createdAt"
    )
    .populate({
      path: "student",
      select: "userId fullName email phone",
    })
    .populate({
      path: "testSnapshot",
      select: "_id title subject targetExam totalMarks totalQuestions duration",
    })
    .sort({ submittedAt: -1, createdAt: -1 })
    .lean();

  const normalizedTarget = String(targetExam || "").trim().toLowerCase();
  const normalizedSearch = String(search || "").trim().toLowerCase();
  const normalizedStatus = String(resultStatus || "ALL").toUpperCase();

  let filtered = allAttempts
    .filter((a) => Boolean(a.testSnapshot))
    .map((a) => {
      const pct = Number(a.percentage ?? 0);
      const passed = pct >= PASS_PERCENTAGE;
      return {
        attemptId: a._id,
        studentId: a.student?._id || null,
        userId: a.student?.userId || "",
        fullName: a.student?.fullName || "Unknown Student",
        email: a.student?.email || "",
        phone: a.student?.phone || "",
        snapshotId: a.testSnapshot?._id || null,
        examTitle: a.testSnapshot?.title || "Untitled Exam",
        subject: a.testSnapshot?.subject || "",
        targetExam: a.testSnapshot?.targetExam || "",
        obtainedMarks: Number(a.obtainedMarks ?? 0),
        totalMarks: Number(a.totalMarks ?? a.testSnapshot?.totalMarks ?? 0),
        percentage: Number(pct.toFixed(2)),
        passed,
        status: passed ? "Pass" : "Fail",
        timeTaken: Number(a.timeTaken ?? 0),
        submittedAt: a.submittedAt || a.createdAt,
      };
    });

  if (normalizedTarget) {
    filtered = filtered.filter(
      (r) => String(r.targetExam || "").trim().toLowerCase() === normalizedTarget
    );
  }

  if (normalizedStatus === "PASS") {
    filtered = filtered.filter((r) => r.passed);
  } else if (normalizedStatus === "FAIL") {
    filtered = filtered.filter((r) => !r.passed);
  }

  if (normalizedSearch) {
    filtered = filtered.filter((r) =>
      `${r.fullName} ${r.email} ${r.userId} ${r.examTitle} ${r.subject} ${r.targetExam}`
        .toLowerCase()
        .includes(normalizedSearch)
    );
  }

  // Summary KPIs on filtered results
  const totalResults = filtered.length;
  const uniqueStudents = new Set(
    filtered.map((r) => String(r.studentId || r.email || r.attemptId))
  ).size;
  const passedCount = filtered.filter((r) => r.passed).length;
  const failedCount = totalResults - passedCount;
  const averagePercentage =
    totalResults > 0
      ? Number(
          (
            filtered.reduce((acc, r) => acc + r.percentage, 0) / totalResults
          ).toFixed(2)
        )
      : 0;
  const passRate =
    totalResults > 0
      ? Number(((passedCount / totalResults) * 100).toFixed(2))
      : 0;
  const highestPercentage =
    totalResults > 0 ? Math.max(...filtered.map((r) => r.percentage)) : 0;

  // Top 3 performers & weak students (< PASS_PERCENTAGE)
  const topPerformers = [...filtered]
    .sort((a, b) => {
      if (b.percentage !== a.percentage) return b.percentage - a.percentage;
      if (b.obtainedMarks !== a.obtainedMarks) return b.obtainedMarks - a.obtainedMarks;
      return a.timeTaken - b.timeTaken;
    })
    .slice(0, 3)
    .map((r, idx) => ({ ...r, rank: idx + 1 }));

  const weakStudents = [...filtered]
    .filter((r) => !r.passed)
    .sort((a, b) => a.percentage - b.percentage)
    .slice(0, 10);

  // Sort for table display
  if (sort === "highest") {
    filtered.sort((a, b) => {
      if (b.percentage !== a.percentage) return b.percentage - a.percentage;
      return b.obtainedMarks - a.obtainedMarks;
    });
  } else if (sort === "lowest") {
    filtered.sort((a, b) => {
      if (a.percentage !== b.percentage) return a.percentage - b.percentage;
      return a.obtainedMarks - b.obtainedMarks;
    });
  } else {
    filtered.sort(
      (a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0)
    );
  }

  const totalPages = Math.max(1, Math.ceil(totalResults / safeLimit));
  const clampedPage = Math.min(safePage, totalPages);
  const start = (clampedPage - 1) * safeLimit;
  const results = filtered.slice(start, start + safeLimit);

  const targetExams = Array.from(
    new Set(
      allAttempts
        .map((a) => String(a.testSnapshot?.targetExam || "").trim())
        .filter(Boolean)
    )
  ).sort();

  return {
    summary: {
      totalResults,
      uniqueStudents,
      passedCount,
      failedCount,
      averagePercentage,
      passRate,
      highestPercentage,
    },
    topPerformers,
    weakStudents,
    targetExams,
    results,
    pagination: {
      page: clampedPage,
      limit: safeLimit,
      total: totalResults,
      totalPages,
    },
  };
};

module.exports = {
  getAllAdminResults,
  getStudentReport,
  generateStudentReportPDF,
  getExamExportData,
  exportExamCSV,
  exportExamExcel,
};

