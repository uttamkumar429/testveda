const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: [
        "EXAM",
        "RESULT",
        "ANNOUNCEMENT",
        "STUDY_MATERIAL",
        "CURRENT_AFFAIR",
        "SYSTEM",
      ],
      required: true,
      index: true,
    },

    priority: {
      type: String,
      enum: ["NORMAL", "IMPORTANT", "URGENT"],
      default: "NORMAL",
      index: true,
    },

    targetExam: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },

    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    relatedModel: {
      type: String,
      enum: [
        "TestSnapshot",
        "ExamAttempt",
        "Announcement",
        "StudyMaterial",
        "CurrentAffair",
        "TestSeries",
        null,
      ],
      default: null,
    },

    dedupeKey: {
      type: String,
      trim: true,
      maxlength: 300,
    },

    actionUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },

    expiresAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ student: 1, createdAt: -1 });
notificationSchema.index({ student: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ student: 1, type: 1, createdAt: -1 });

notificationSchema.index(
  { student: 1, dedupeKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      dedupeKey: { $type: "string" },
    },
  }
);

module.exports = mongoose.model("Notification", notificationSchema);
