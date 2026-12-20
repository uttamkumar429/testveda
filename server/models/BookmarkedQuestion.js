const mongoose = require("mongoose");

const bookmarkedQuestionSchema = new mongoose.Schema(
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
      index: true,
    },
  },
  { timestamps: true }
);

bookmarkedQuestionSchema.index(
  { student: 1, questionId: 1 },
  { unique: true }
);

module.exports = mongoose.model("BookmarkedQuestion", bookmarkedQuestionSchema);
