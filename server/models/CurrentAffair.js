const mongoose = require("mongoose");

const currentAffairSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: [
        "National",
        "International",
        "Bihar",
        "Economy",
        "Sports",
        "Science & Tech",
        "Polity",
        "Awards",
      ],
      default: "National",
      index: true,
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    quizQuestion: {
      type: String,
      trim: true,
      default: "",
    },
    quizOptions: {
      type: [String],
      default: [],
    },
    quizAnswerIndex: {
      type: Number,
      min: 0,
      max: 3,
      default: 0,
    },
    quizExplanation: {
      type: String,
      trim: true,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CurrentAffair", currentAffairSchema);
