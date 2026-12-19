const asyncHandler = require("../middleware/asyncHandler");

const {
  successResponse,
} = require("../utils/response");

const {
  getDashboard: getDashboardService,
  getAdmins: getAdminsService,
  createAdmin: createAdminService,
  deleteAdmin: deleteAdminService,
} = require("../services/admin.service");

// =========================================
// ADMIN DASHBOARD
// =========================================

exports.getDashboard = asyncHandler(async (req, res) => {
  const dashboard = await getDashboardService();

  return successResponse(
    res,
    200,
    "Dashboard data fetched successfully.",
    dashboard
  );
});

// =========================================
// LIST ADMINS
// =========================================

exports.getAdmins = asyncHandler(async (req, res) => {
  const admins = await getAdminsService();

  return successResponse(
    res,
    200,
    "Admin accounts fetched successfully.",
    admins
  );
});

// =========================================
// CREATE ADMIN
// =========================================

exports.createAdmin = asyncHandler(async (req, res) => {
  const admin = await createAdminService(req.body);

  return successResponse(
    res,
    201,
    "Admin account created successfully.",
    admin
  );
});

// =========================================
// DELETE ADMIN
// =========================================

exports.deleteAdmin = asyncHandler(async (req, res) => {
  await deleteAdminService(req.params.id, req.user._id);

  return successResponse(
    res,
    200,
    "Admin account removed successfully.",
    null
  );
});