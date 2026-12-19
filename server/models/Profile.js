const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    profilePhoto: {
      type: String,
      default: "",
    },
    cloudinaryPublicId: {
       type: String,
       default: ""
    },
    
    dob: Date,

    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
    },

    state: String,

    district: String,

    education: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "",
    },

    preferredExam: {
      type: String,
      trim: true,
      maxlength: 150,
      index: true,
      default: "",
    },

    bio: {
      type: String,
      maxlength: 250,
      default: "",
    }
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Profile", profileSchema);