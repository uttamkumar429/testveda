const mongoose = require("mongoose");

const mistakeRecordSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
    },
    subject: {
      type: String,
      default: "General",
      trim: true,
      index: true,
    },
    chapter: {
      type: String,
      default: "General",
      trim: true,
    },
    difficulty: {
      type: String,
      default: "Medium",
      trim: true,
    },
    sourceType: {
      type: String,
      enum: ["MOCK_TEST", "CHAPTER_TEST", "PYQ"],
      default: "MOCK_TEST",
    },
    wrongCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    skippedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    correctStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ["ACTIVE", "MASTERED"],
      default: "ACTIVE",
      index: true,
    },
    lastSelectedAnswer: {
      type: String,
      enum: ["A", "B", "C", "D", null],
      default: null,
    },
    lastAttemptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ExamAttempt",
      default: null,
    },
    lastPracticedAt: {
      type: Date,
      default: Date.now,
    },
    masteredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

mistakeRecordSchema.index(
  { student: 1, questionId: 1 },
  { unique: true }
);

module.exports = mongoose.model("MistakeRecord", mistakeRecordSchema);
