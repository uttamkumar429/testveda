const asyncHandler = require("../middleware/asyncHandler");

const {
  successResponse,
} = require("../utils/response");

const {
  getAllAdminResults: getAllAdminResultsService,
  getStudentReport: getStudentReportService,
  generateStudentReportPDF,
  exportExamCSV: exportExamCSVService,
  exportExamExcel: exportExamExcelService,
} = require("../services/adminReport.service");

// =====================================
// STUDENT REPORT
// =====================================

exports.getStudentReport = asyncHandler(async (req, res) => {

  const report = await getStudentReportService(
    req.params.attemptId
  );

  return successResponse(
    res,
    200,
    "Student report fetched successfully.",
    report
  );

});
// =====================================
// DOWNLOAD PDF
// =====================================

exports.downloadStudentReportPDF =
asyncHandler(async (req, res) => {

  await generateStudentReportPDF(
    req.params.attemptId,
    res
  );

});
// =====================================
// EXPORT CSV
// =====================================

exports.exportExamCSV =
asyncHandler(async (req, res) => {

  await exportExamCSVService(
    req.params.snapshotId,
    res
  );

});
// =====================================
// EXPORT EXCEL
// =====================================

exports.exportExamExcel =
asyncHandler(async (req, res) => {

  await exportExamExcelService(
    req.params.snapshotId,
    res
  );

});
// =====================================
// ALL ADMIN RESULTS (PAGINATED)
// =====================================

exports.getAllAdminResults = asyncHandler(async (req, res) => {
  const data = await getAllAdminResultsService({
    snapshotId: req.query.snapshotId,
    targetExam: req.query.targetExam,
    resultStatus: req.query.resultStatus,
    search: req.query.search,
    sort: req.query.sort,
    page: req.query.page,
    limit: req.query.limit,
  });

  return successResponse(
    res,
    200,
    "Admin results fetched successfully.",
    data
  );
});
