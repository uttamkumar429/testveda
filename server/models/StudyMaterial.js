const mongoose = require("mongoose");

const studyMaterialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },

    // Primary exam label (kept for backward compatibility)
    examCategory: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
      index: true,
    },

    // Multi-exam targeting (e.g. ["SSC - CGL", "BPSC (CCE / TRE)", "Railway - NTPC"])
    examCategories: {
      type: [String],
      default: [],
      index: true,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },

    chapter: {
      type: String,
      default: "",
      trim: true,
      maxlength: 150,
      index: true,
    },

    isPaid: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Primary Cloudinary reference (kept for backward compatibility)
    publicId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    resourceType: {
      type: String,
      enum: ["raw"],
      default: "raw",
    },

    originalName: {
      type: String,
      default: "",
      trim: true,
      maxlength: 255,
    },

    // Bilingual PDF variants (English & Hindi for the same note)
    englishPublicId: {
      type: String,
      default: "",
      trim: true,
    },

    englishOriginalName: {
      type: String,
      default: "",
      trim: true,
      maxlength: 255,
    },

    hindiPublicId: {
      type: String,
      default: "",
      trim: true,
    },

    hindiOriginalName: {
      type: String,
      default: "",
      trim: true,
      maxlength: 255,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

studyMaterialSchema.index({
  examCategories: 1,
  subject: 1,
  chapter: 1,
  createdAt: -1,
});

studyMaterialSchema.index({
  isPaid: 1,
  createdAt: -1,
});

module.exports = mongoose.model("StudyMaterial", studyMaterialSchema);
