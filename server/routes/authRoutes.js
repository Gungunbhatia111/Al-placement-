const express = require("express");
const router = express.Router();
const {
  signup,
  login,
  getMe,
  updateMe,
  changePassword,
  forgotPassword,
  getGoogleConfig,
  googleRedirect,
  googleCallback,
  googleAuth,
  getGithubConfig,
  githubRedirect,
  githubCallback,
  githubAuth,
  demoOAuth,
  resetPassword,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

// Authentication & Registration
router.post("/signup", signup);
router.post("/login", login);
router.get("/me", protect, getMe);
router.put("/me", protect, updateMe);

// Password Management
router.put("/change-password", protect, changePassword);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);


// Google OAuth
router.get("/google/config", getGoogleConfig);
router.get("/google", googleRedirect);
router.get("/google/callback", googleCallback);
router.post("/google", googleAuth);

// GitHub OAuth
router.get("/github/config", getGithubConfig);
router.get("/github", githubRedirect);
router.get("/github/callback", githubCallback);
router.post("/github", githubAuth);

// Instant Dev/Demo OAuth
router.post("/demo-oauth", demoOAuth);

module.exports = router;

