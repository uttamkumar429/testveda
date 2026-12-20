const express = require("express");

const router = express.Router();

const authController = require("../controllers/auth.controller");
const otpController = require("../controllers/otp.controller");
const {
  loginLimiter,
} = require("../middleware/rateLimiter.middleware");

const {
  protect,
} = require("../middleware/auth.middleware");

const authorize =
  require("../middleware/role.middleware");

// Test Route
if (process.env.NODE_ENV !== "production") {
  router.get("/test", (req, res) => {
    res.json({
      message: "Auth Route Working",
    });
  });
}

// Register
router.post("/register", authController.register);

// =====================================
// VERIFY STUDENT MOBILE OTP
// =====================================
router.post(
  "/verify-otp",
  loginLimiter,
  otpController.verifyStudentOtp
);

// =====================================
// FORGOT PASSWORD VIA MSG91 OTP
// =====================================
router.post(
  "/forgot-password/check",
  loginLimiter,
  otpController.checkResetPhone
);

router.post(
  "/reset-password",
  loginLimiter,
  otpController.resetPasswordWithOtp
);

router.post(
  "/login",
  loginLimiter,
  authController.login
);

// =====================================
// CHANGE PASSWORD
// STUDENT, ADMIN & SUPER ADMIN
// =====================================
router.post(
  "/change-password",
  protect,
  authorize("student", "admin", "superAdmin"),
  loginLimiter,
  authController.changePassword
);

router.post(
  "/admin/login",
  loginLimiter,
  authController.adminLogin
);

// =====================================
// GOOGLE 1-CLICK LOGIN / SIGNUP
// =====================================
router.post(
  "/google",
  loginLimiter,
  authController.googleAuth
);

module.exports = router;