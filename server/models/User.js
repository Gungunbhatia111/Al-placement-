const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [
        function () {
          return !this.githubId && !this.googleId;
        },
        "Password is required",
      ],
      minlength: 6,
      select: false, // never return password by default in queries
    },
    githubId: {
      type: String,
      unique: true,
      sparse: true,
    },
    githubUsername: {
      type: String,
      trim: true,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    authProvider: {
      type: String,
      enum: ["local", "github", "google"],
      default: "local",
    },
    avatarUrl: {
      type: String,
      trim: true,
    },
    college: {
      type: String,
      trim: true,
    },
    branch: {
      type: String,
      trim: true,
    },
    graduationYear: {
      type: Number,
    },
    phone: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    title: {
      type: String,
      trim: true,
    },
    bio: {
      type: String,
      trim: true,
    },
    linkedin: {
      type: String,
      trim: true,
    },
    github: {
      type: String,
      trim: true,
    },
    portfolio: {
      type: String,
      trim: true,
    },
    skills: [
      {
        type: String,
        trim: true,
      },
    ],
    targetCompanies: [
      {
        type: String,
      },
    ],
    degree: {
      type: String,
      trim: true,
    },
    targetRole: {
      type: String,
      trim: true,
    },
    preferredLocations: [
      {
        type: String,
        trim: true,
      },
    ],
    leetcode: {
      type: String,
      trim: true,
    },
    hackerrank: {
      type: String,
      trim: true,
    },
    codechef: {
      type: String,
      trim: true,
    },
    geeksforgeeks: {
      type: String,
      trim: true,
    },
    applications: [
      {
        jobId: String,
        company: String,
        role: String,
        packageLpa: String,
        status: {
          type: String,
          enum: ["Saved", "Applied", "Assessment", "Interview", "Selected", "Rejected"],
          default: "Saved",
        },
        notes: String,
        deadline: String,
        interviewDate: Date,
        savedAt: { type: Date, default: Date.now },
      },
    ],
    interviewHistory: [
      {
        date: { type: Date, default: Date.now },
        jobTitle: String,
        company: String,
        totalQuestions: Number,
        answeredQuestions: Number,
        score: Number,
        durationSeconds: Number,
        weakTopics: [String],
      },
    ],
    weakAreas: [
      {
        topic: String,
        count: { type: Number, default: 1 },
        lastAttempted: { type: Date, default: Date.now },
      },
    ],
    practiceStreak: {
      type: Number,
      default: 0,
    },
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
    settings: {
      fontSize: { type: String, default: "normal" },
      reducedMotion: { type: Boolean, default: false },
      newJobs: { type: Boolean, default: true },
      interviewReminders: { type: Boolean, default: true },
      resumeTips: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: false },
      profileVisible: { type: Boolean, default: true },
      showLocation: { type: Boolean, default: true },
      showPackagePreference: { type: Boolean, default: false },
      shareDataUsage: { type: Boolean, default: true },
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
    },
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Resume",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
