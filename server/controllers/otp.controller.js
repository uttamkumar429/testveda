const bcrypt = require("bcrypt");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const {
  verifyMsg91AccessToken,
} = require("../services/msg91.service");

const validatePasswordStrength = (password) => {
  if (!password || password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must contain at least one special character.";
  }
  return null;
};

// ==========================================
// VERIFY STUDENT OTP
// ==========================================
exports.verifyStudentOtp = async (req, res) => {
  try {
    const { phone, accessToken } = req.body;

    if (!phone || !accessToken) {
      return res.status(400).json({
        success: false,
        message: "Phone number and access token are required.",
      });
    }

    if (
      typeof phone !== "string" ||
      typeof accessToken !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification data.",
      });
    }

    const normalizedPhone = phone.trim();

    const user = await User.findOne({
      phone: normalizedPhone,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked.",
      });
    }

    const verification = await verifyMsg91AccessToken(accessToken);

    if (!verification.success) {
      return res.status(401).json({
        success: false,
        message: "OTP verification failed.",
      });
    }

    user.isVerified = true;
    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: "Mobile number verified successfully.",
      token,
      user: {
        id: user._id,
        userId: user.userId,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error("Verify Student OTP Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================================
// CHECK PHONE FOR FORGOT PASSWORD
// ==========================================
exports.checkResetPhone = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone || typeof phone !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit mobile number.",
      });
    }

    const normalizedPhone = phone.trim();

    if (!/^[0-9]{10}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Mobile number must be 10 digits.",
      });
    }

    const user = await User.findOne({ phone: normalizedPhone }).select(
      "_id isBlocked"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this mobile number.",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Contact your administrator.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Account verified. You can proceed with OTP.",
    });
  } catch (error) {
    console.error("Check Reset Phone Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================================
// RESET PASSWORD WITH MSG91 OTP TOKEN
// ==========================================
exports.resetPasswordWithOtp = async (req, res) => {
  try {
    const { phone, accessToken, newPassword } = req.body;

    if (!phone || !accessToken || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Phone number, OTP verification token, and new password are required.",
      });
    }

    if (
      typeof phone !== "string" ||
      typeof accessToken !== "string" ||
      typeof newPassword !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid reset password data.",
      });
    }

    const normalizedPhone = phone.trim();

    if (!/^[0-9]{10}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Mobile number must be 10 digits.",
      });
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }

    const user = await User.findOne({ phone: normalizedPhone });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this mobile number.",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Contact your administrator.",
      });
    }

    const verification = await verifyMsg91AccessToken(accessToken);

    if (!verification.success) {
      return res.status(401).json({
        success: false,
        message: "OTP verification failed or expired. Please request a new OTP.",
      });
    }

    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
    user.password = await bcrypt.hash(newPassword, saltRounds);
    user.isVerified = true;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now login with your new password.",
    });
  } catch (error) {
    console.error("Reset Password OTP Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};