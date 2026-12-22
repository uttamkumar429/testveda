const cloudinary = require("../config/cloudinary");
const Profile = require("../models/Profile");
const User = require("../models/User");

const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../utils/ApiError");
const { successResponse } = require("../utils/response");

exports.uploadProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, "Please select an image file to upload.");
  }

  const mimeType = req.file.mimetype || "image/jpeg";
  const base64Data = req.file.buffer.toString("base64");
  const dataUri = `data:${mimeType};base64,${base64Data}`;

  let photoUrl = "";
  let newPublicId = "";

  let profile = await Profile.findOne({ userId: req.user._id });
  const oldPublicId = profile?.cloudinaryPublicId?.trim() || "";

  const hasCloudinaryConfig = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

  if (hasCloudinaryConfig) {
    try {
      const uploadedImage = await cloudinary.uploader.upload(dataUri, {
        folder: "student-profile",
        transformation: [
          { width: 512, height: 512, crop: "limit", quality: "auto:good" },
        ],
      });
      photoUrl = uploadedImage.secure_url;
      newPublicId = uploadedImage.public_id || "";

      if (oldPublicId && oldPublicId !== newPublicId) {
        await cloudinary.uploader.destroy(oldPublicId).catch(() => {});
      }
    } catch (cloudErr) {
      console.error("Cloudinary upload failed, using safe fallback:", cloudErr.message);
    }
  }

  // Fallback to compact base64 Data URI if Cloudinary is unavailable or errored
  if (!photoUrl) {
    if (req.file.size > 600 * 1024) {
      throw new ApiError(
        400,
        "Image is too large for fallback storage. Please choose a smaller photo (under 500 KB)."
      );
    }
    photoUrl = dataUri;
    newPublicId = "";
  }

  if (!profile) {
    profile = await Profile.create({
      userId: req.user._id,
      profilePhoto: photoUrl,
      cloudinaryPublicId: newPublicId,
    });
  } else {
    profile.profilePhoto = photoUrl;
    profile.cloudinaryPublicId = newPublicId;
    await profile.save();
  }

  // Keep User.profilePhoto in sync so Dashboard & Topbar always see the latest photo
  await User.findByIdAndUpdate(req.user._id, {
    $set: { profilePhoto: photoUrl },
  }).catch(() => {});

  return successResponse(res, 200, "Profile photo uploaded successfully.", {
    profilePhoto: profile.profilePhoto,
  });
});
