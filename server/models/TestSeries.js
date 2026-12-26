const mongoose = require("mongoose");

const seriesTestItemSchema = new mongoose.Schema(
  {
    snapshotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TestSnapshot",
      required: true,
    },
    order: {
      type: Number,
      default: 1,
      min: 1,
    },
    label: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    testType: {
      type: String,
      enum: ["Full Length", "Subject Wise", "Sectional", "Previous Year", "Mini Mock"],
      default: "Full Length",
    },
  },
  { _id: false }
);

const testSeriesSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Test Series title is required"],
      trim: true,
      maxlength: 160,
    },
    examCategory: {
      type: String,
      required: [true, "Exam category is required"],
      trim: true,
      maxlength: 150,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 800,
      default: "",
    },
    language: {
      type: String,
      enum: ["Hindi & English", "English", "Hindi"],
      default: "Hindi & English",
    },
    level: {
      type: String,
      enum: ["Beginner", "Exam Level", "Advanced"],
      default: "Exam Level",
    },
    badge: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "Exam Oriented",
    },
    isPaid: {
      type: Boolean,
      default: false,
      index: true,
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    validityDays: {
      type: Number,
      default: 180,
      min: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    tests: {
      type: [seriesTestItemSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

testSeriesSchema.index({ isPublished: 1, examCategory: 1, createdAt: -1 });
testSeriesSchema.index({ "tests.snapshotId": 1 });

module.exports = mongoose.model("TestSeries", testSeriesSchema);
