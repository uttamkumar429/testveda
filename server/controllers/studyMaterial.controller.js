const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../utils/ApiError");
const { successResponse } = require("../utils/response");
const studyMaterialService = require("../services/studyMaterial.service");

exports.listAdmin = asyncHandler(async (req, res) => {
  const result = await studyMaterialService.getAdminStudyMaterials({
    page: req.query.page,
    limit: req.query.limit,
    search: req.query.search,
    subject: req.query.subject,
    examCategory: req.query.examCategory,
    isPaid:
      req.query.isPaid === undefined ? undefined : req.query.isPaid === "true",
  });

  return successResponse(
    res,
    200,
    "Study materials fetched successfully.",
    result
  );
});

exports.create = asyncHandler(async (req, res) => {
  const englishFile =
    req.files?.englishFile?.[0] || req.files?.file?.[0] || req.file || null;
  const hindiFile = req.files?.hindiFile?.[0] || null;

  if (!englishFile && !hindiFile) {
    throw new ApiError(
      400,
      "Please select at least one PDF file (English and/or Hindi)."
    );
  }

  let parsedCategories = [];
  if (req.body.examCategories) {
    if (Array.isArray(req.body.examCategories)) {
      parsedCategories = req.body.examCategories;
    } else if (typeof req.body.examCategories === "string") {
      try {
        const json = JSON.parse(req.body.examCategories);
        parsedCategories = Array.isArray(json) ? json : [req.body.examCategories];
      } catch {
        parsedCategories = req.body.examCategories
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }
  }

  const result = await studyMaterialService.createStudyMaterial({
    title: req.body.title,
    description: req.body.description,
    examCategory: req.body.examCategory,
    examCategories: parsedCategories,
    subject: req.body.subject,
    chapter: req.body.chapter,
    isPaid: req.body.isPaid,
    englishFile,
    hindiFile,
    createdBy: req.user._id,
  });

  return successResponse(
    res,
    201,
    "Study material uploaded successfully.",
    result
  );
});

exports.remove = asyncHandler(async (req, res) => {
  const result = await studyMaterialService.deleteStudyMaterial(req.params.id);

  return successResponse(
    res,
    200,
    "Study material deleted successfully.",
    result
  );
});

exports.listStudent = asyncHandler(async (req, res) => {
  const result = await studyMaterialService.getStudentStudyMaterials(
    req.user._id,
    {
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
      subject: req.query.subject,
    }
  );

  return successResponse(
    res,
    200,
    "Study materials fetched successfully.",
    result
  );
});

exports.getStudentOne = asyncHandler(async (req, res) => {
  const result = await studyMaterialService.getStudentStudyMaterial(
    req.user._id,
    req.params.id,
    req.query.lang
  );

  return successResponse(
    res,
    200,
    "Study material fetched successfully.",
    result
  );
});
