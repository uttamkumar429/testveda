const mongoose = require("mongoose");

const testSeriesPurchaseSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    testSeries: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TestSeries",
      required: true,
      index: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
    },

    status: {
      type: String,
      enum: ["CREATED", "PAID", "FAILED"],
      default: "CREATED",
      index: true,
    },

    validUntil: {
      type: Date,
      default: null,
      index: true,
    },

    razorpayOrderId: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
      index: true,
    },

    razorpayPaymentId: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
      index: true,
    },

    failureReason: {
      type: String,
      default: null,
      maxlength: 500,
    },

    orderCreationLockUntil: {
      type: Date,
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

testSeriesPurchaseSchema.index(
  { student: 1, testSeries: 1 },
  { unique: true }
);

testSeriesPurchaseSchema.index({
  student: 1,
  status: 1,
  validUntil: -1,
});

module.exports = mongoose.model(
  "TestSeriesPurchase",
  testSeriesPurchaseSchema
);
