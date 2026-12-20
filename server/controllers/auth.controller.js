const bcrypt = require("bcrypt");
const User = require("../models/User");

const {
  authenticateUser,
  changePassword:
    changePasswordService,
} = require("../services/auth.service");

const generateUserId = require("../utils/generateUserId");
const generateToken = require("../utils/generateToken");
const validateRegister = require("../validators/registerValidator");

// ===============================
// REGISTER
// ===============================
 // ===============================
// REGISTER
// ===============================
exports.register = async (req, res) => {
  try {
    const errors = validateRegister(req.body);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        errors,
      });
    }

    const {
      fullName,
      email,
      phone,
      password,
    } = req.body;

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    const existingUser = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { phone: normalizedPhone },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email or phone already registered.",
      });
    }

    const saltRounds =
      Number(process.env.BCRYPT_SALT_ROUNDS) || 12;

    const hashedPassword = await bcrypt.hash(
      password,
      saltRounds
    );

    const user = await User.create({
      userId: generateUserId(),
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password: hashedPassword,
      isVerified: false,
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful. Please verify your mobile number.",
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
    console.error("Register Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ===============================
// STUDENT LOGIN
// ===============================
exports.login = async (req, res) => {
  try {
  const {
    emailOrPhone,
    email,
    phone,
    password,
  } = req.body;

  const loginId = emailOrPhone || email || phone;

    // Required Validation
    if (!loginId || !password) {
      return res.status(400).json({
        success: false,
        message: "Email/Phone and Password are required.",
      });
    }

    // Prevent NoSQL Injection / Invalid Types
    if (
      typeof loginId !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid request data.",
      });
    }

    const authResult = await authenticateUser(loginId, password);

    if (!authResult.success) {
      return res.status(401).json({
        success: false,
        message: authResult.message,
      });
    }

    const user = authResult.user;

    // 🔐 Unverified student → OTP verification required
    if (user.role === "student" && !user.isVerified) {
      return res.status(200).json({
        success: true,
        verificationRequired: true,
        message: "Please verify your mobile number.",
        phone: user.phone,
      });
    }

    // ✅ Verified user → normal login
    const token = generateToken(user._id, user.role);

    await User.findByIdAndUpdate(user._id, {
      lastLogin: new Date(),
    });

    return res.status(200).json({
      success: true,
      message: "Login Successful",
      token,
      user: {
        id: user._id,
        userId: user.userId,
        fullName: user.fullName,
        role: user.role,
      },
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ===============================
// ADMIN LOGIN
// ===============================
exports.adminLogin = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    if (!emailOrPhone || !password) {
      return res.status(400).json({
        success: false,
        message: "Email/Phone and Password are required.",
      });
    }

    // Prevent NoSQL Injection / Invalid Types
    if (
      typeof emailOrPhone !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid request data.",
      });
    }

    const authResult = await authenticateUser(emailOrPhone, password);

    if (!authResult.success) {
      return res.status(401).json({
        success: false,
        message: authResult.message,
      });
    }

    const user = authResult.user;

    // Only Admin or Super Admin can login
    if (user.role !== "admin" && user.role !== "superAdmin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    const token = generateToken(user._id, user.role);

    user.lastLogin = new Date();
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Admin Login Successful",
      token,
      user: {
        id: user._id,
        userId: user.userId,
        fullName: user.fullName,
        role: user.role,
      },
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const validatePasswordStrength = (
  password
) => {
  if (password.length < 8) {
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

// =====================================
// CHANGE PASSWORD
// =====================================

exports.changePassword =
  async (req, res) => {
    try {
      const {
        currentPassword,
        newPassword,
      } = req.body;

      // ---------------------------------
      // Required validation
      // ---------------------------------

      if (
        !currentPassword ||
        !newPassword
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Current password and new password are required.",
        });
      }

      // ---------------------------------
      // Type validation
      // ---------------------------------

      if (
        typeof currentPassword !==
          "string" ||
        typeof newPassword !==
          "string"
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid password data.",
        });
      }

      // ---------------------------------
      // Password strength
      // ---------------------------------

      const passwordError =
        validatePasswordStrength(
          newPassword
        );

      if (passwordError) {
        return res.status(400).json({
          success: false,
          message: passwordError,
        });
      }

      // ---------------------------------
      // Change password
      // ---------------------------------

      const result =
        await changePasswordService(
          req.user._id,
          currentPassword,
          newPassword
        );

      if (!result.success) {
        return res.status(400).json({
          success: false,
          message: result.message,
        });
      }

      return res.status(200).json({
        success: true,
        message:
          "Password changed successfully.",
      });

    } catch (error) {
      console.error(
        "Change Password Error:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Internal Server Error",
      });
    }
  };


// ===============================
// GOOGLE 1-CLICK LOGIN / SIGNUP
// ===============================
exports.googleAuth = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential || typeof credential !== "string") {
      return res.status(400).json({
        success: false,
        message: "Google credential token is required.",
      });
    }

    // Verify Google ID Token with Google's official tokeninfo endpoint
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(
        credential
      )}`
    );

    if (!verifyRes.ok) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired Google token. Please try again.",
      });
    }

    const payload = await verifyRes.json();

    const expectedClientId = String(process.env.GOOGLE_CLIENT_ID || "").trim();
    if (expectedClientId && payload.aud !== expectedClientId) {
      return res.status(401).json({
        success: false,
        message: "Google token audience mismatch.",
      });
    }

    const emailVerified =
      payload.email_verified === true || payload.email_verified === "true";
    if (!payload.email || !emailVerified) {
      return res.status(401).json({
        success: false,
        message: "Google account email is not verified.",
      });
    }

    const normalizedEmail = String(payload.email).trim().toLowerCase();
    const googleId = String(payload.sub || "").trim();
    const fullName =
      String(payload.name || normalizedEmail.split("@")[0]).trim();
    const avatar = String(payload.picture || "").trim();

    let user = await User.findOne({
      $or: [
        ...(googleId ? [{ googleId }] : []),
        { email: normalizedEmail },
      ],
    });

    if (user) {
      if (user.isBlocked) {
        return res.status(403).json({
          success: false,
          message: "Your account has been blocked. Please contact support.",
        });
      }

      const updates = {
        lastLogin: new Date(),
        isVerified: true,
      };
      if (googleId && !user.googleId) updates.googleId = googleId;
      if (avatar && !user.avatar) updates.avatar = avatar;

      user = await User.findByIdAndUpdate(user._id, updates, { new: true });
    } else {
      const crypto = require("crypto");
      const randomPassword = crypto.randomBytes(24).toString("hex");
      const hashedPassword = await bcrypt.hash(
        randomPassword,
        Number(process.env.BCRYPT_SALT_ROUNDS) || 12
      );

      const newUserPayload = {
        userId: generateUserId(),
        fullName,
        email: normalizedEmail,
        password: hashedPassword,
        googleId,
        authProvider: "google",
        avatar,
        role: "student",
        isVerified: true,
        lastLogin: new Date(),
      };

      try {
        user = await User.create(newUserPayload);
      } catch (createErr) {
        // Auto-repair legacy non-sparse phone_1 unique index in MongoDB Atlas
        if (
          createErr?.code === 11000 &&
          String(createErr?.message || "").includes("phone_1")
        ) {
          await User.collection.dropIndex("phone_1").catch(() => {});
          await User.collection
            .createIndex({ phone: 1 }, { unique: true, sparse: true })
            .catch(() => {});
          user = await User.create(newUserPayload);
        } else {
          throw createErr;
        }
      }
    }

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: "Google Login Successful",
      token,
      user: {
        id: user._id,
        userId: user.userId,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Google Auth Error:", error?.message || error);
    return res.status(500).json({
      success: false,
      message: "Unable to sign in with Google right now. Please try again.",
    });
  }
};
