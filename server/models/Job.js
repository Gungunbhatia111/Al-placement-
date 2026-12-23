const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    jobId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    mark: {
      type: String,
      default: "J",
      trim: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      default: "Pan India",
      trim: true,
    },
    workMode: {
      type: String,
      enum: ["Hybrid", "On-site", "Remote"],
      default: "On-site",
    },
    type: {
      type: String,
      enum: ["Full-time", "Internship"],
      default: "Full-time",
    },
    packageLpa: {
      type: String,
      default: "Competitive",
      trim: true,
    },
    experience: {
      type: String,
      default: "Freshers",
      trim: true,
    },
    deadline: {
      type: String,
      default: "Open",
      trim: true,
    },
    careerUrl: {
      type: String,
      default: "",
      trim: true,
    },
    skills: [{ type: String, trim: true }],
    preferredSkills: [{ type: String, trim: true }],
    summary: {
      type: String,
      default: "",
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Job", jobSchema);
