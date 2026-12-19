const Profile = require("../models/Profile");
const User = require("../models/User");
const validateProfile = require("../validators/profile.validator");

// ===============================
// GET PROFILE
// ===============================
exports.getProfile = async (req, res) => {
  try {
    let profile = await Profile.findOne({
      userId: req.user._id,
    });

    // Create empty profile if it doesn't exist
    if (!profile) {
      profile = await Profile.create({
        userId: req.user._id,
      });
    }

    res.status(200).json({
      success: true,
      data: {
        userId: req.user.userId,
        fullName: req.user.fullName,
        email: req.user.email,
        phone: req.user.phone,

        profilePhoto: profile.profilePhoto,

        schoolName: profile.schoolName,
        className: profile.className,
        section: profile.section,
        rollNumber: profile.rollNumber,

        dob: profile.dob,
        gender: profile.gender,

        state: profile.state,
        district: profile.district,
        education: profile.education || "",
        preferredExam: profile.preferredExam || "",

        bio: profile.bio,
      },
    });
  } catch (error) {
    console.error("Get Profile Error:", error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ===============================
// UPDATE PROFILE
// ===============================
exports.updateProfile = async (req, res) => {
  try {

    // Validate Request
    const errors = validateProfile(req.body);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        errors,
      });
    }

const {
  education,
  dob,
  gender,
  state,
  district,
  preferredExam,
  bio,
} = req.body;

const normalizedDob =
  dob && String(dob).trim() !== ""
    ? dob
    : undefined;

const normalizedGender =
  gender && String(gender).trim() !== ""
    ? gender
    : undefined;

    let profile = await Profile.findOne({
      userId: req.user._id,
    });

    // Create Profile if not exists
    if (!profile) {
      profile = await Profile.create({
        userId: req.user._id,
      });
    }

    // Update Profile
    Object.assign(profile, {
      education: String(education || "").trim(),
      dob: normalizedDob,
      gender: normalizedGender,
      state,
      district,
      preferredExam: String(preferredExam || "").trim(),
      bio,
    });

    await profile.save();

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        fullName: req.body.fullName,
        phone: req.body.phone,
      },
      { new: true }
    );
  res.status(200).json({
    success: true,
    message: "Profile Updated Successfully",
    data: {
      userId: req.user.userId,
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      phone: updatedUser.phone,

      profilePhoto: profile.profilePhoto,

      education: profile.education || "",

      dob: profile.dob,
      gender: profile.gender,

      state: profile.state,
      district: profile.district,
      preferredExam: profile.preferredExam || "",

      bio: profile.bio,
    },
  });
  } catch (error) {
    console.error("Update Profile Error:", error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};