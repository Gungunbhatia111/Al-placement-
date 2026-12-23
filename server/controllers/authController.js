const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || "fallback_secret_key_12345", {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// @route  POST /api/auth/signup
const signup = async (req, res, next) => {
  try {
    const { name, email, password, phone, college, branch, graduationYear, targetRole } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Full name is required" });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email address is required" });
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ message: "Please provide a valid email address" });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: "An account already exists with this email address" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone?.trim(),
      college: college?.trim(),
      branch: branch?.trim(),
      graduationYear: graduationYear ? Number(graduationYear) : undefined,
      targetRole: targetRole || "Software Engineer",
      authProvider: "local",
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      targetRole: user.targetRole,
      token: generateToken(user._id),
      message: "Placement profile created successfully",
    });
  } catch (error) {
    next(error);
  }
};

// @route  POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Both email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.password && (user.authProvider === "github" || user.authProvider === "google")) {
      const providerName = user.authProvider === "google" ? "Google" : "GitHub";
      return res.status(400).json({
        message: `This account was created with ${providerName}. Please log in using Continue with ${providerName}.`,
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      targetRole: user.targetRole,
      token: generateToken(user._id),
      message: "Authenticated successfully",
    });
  } catch (error) {
    next(error);
  }
};

// @route  GET /api/auth/me  (protected)
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate("resume");
    if (!user) {
      return res.status(404).json({ message: "User profile not found" });
    }
    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};

// @route  PUT /api/auth/me  (protected)
const updateMe = async (req, res, next) => {
  try {
    const allowedFields = [
      "name",
      "college",
      "branch",
      "graduationYear",
      "phone",
      "location",
      "title",
      "bio",
      "linkedin",
      "github",
      "portfolio",
      "skills",
      "targetCompanies",
      "degree",
      "targetRole",
      "preferredLocations",
      "leetcode",
      "hackerrank",
      "codechef",
      "geeksforgeeks",
      "applications",
      "interviewHistory",
      "weakAreas",
      "practiceStreak",
      "settings",
    ];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).populate("resume");

    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};

// @route  PUT /api/auth/change-password  (protected)
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters long" });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.password) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required" });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: "Incorrect current password" });
      }
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    next(error);
  }
};

// @route  POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: "No account found with this email address" });
    }

    const resetCode = crypto.randomInt(100000, 999999).toString();
    const hashedToken = crypto.createHash("sha256").update(resetCode).digest("hex");

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
    const isDev = process.env.NODE_ENV !== "production";

    if (!hasSmtp && !isDev) {
      return res.status(503).json({
        success: false,
        configured: false,
        message: "Email delivery infrastructure (SMTP) is not configured.",
      });
    }

    res.status(200).json({
      success: true,
      configured: hasSmtp,
      message: hasSmtp
        ? "Password reset code has been sent to your email."
        : "SMTP is not configured; use the development reset code below (expires in 15 minutes).",
      ...(isDev && !hasSmtp ? { devResetCode: resetCode } : {}),
    });
  } catch (error) {
    next(error);
  }
};

// @route  POST /api/auth/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const { email, resetCode, newPassword } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }
    if (!resetCode) {
      return res.status(400).json({ message: "Reset verification code is required" });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters long" });
    }

    const hashedToken = crypto.createHash("sha256").update(String(resetCode).trim()).digest("hex");

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select("+resetPasswordToken +resetPasswordExpires");

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset verification code" });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully! You can now log in with your new password.",
    });
  } catch (error) {
    next(error);
  }
};


// ─── GOOGLE OAUTH ───────────────────────────────────────────────────────────

// @route  GET /api/auth/google/config
const getGoogleConfig = async (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
  const isConfigured = Boolean(clientId && clientSecret);
  const serverUrl = `${req.protocol}://${req.get("host")}`;
  const callbackUrl = process.env.GOOGLE_CALLBACK_URL || `${serverUrl}/api/auth/google/callback`;

  res.status(200).json({
    configured: isConfigured,
    clientId: isConfigured ? clientId : null,
    callbackUrl,
    message: isConfigured
      ? "Google OAuth is active and ready"
      : "Google OAuth requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in server/.env",
  });
};

// @route  GET /api/auth/google (Initiates OAuth redirect)
const googleRedirect = async (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const from = req.query.from === "login" ? "login" : "signup";

  if (!clientId || !clientSecret) {
    return res.redirect(
      `${clientUrl}/${from}?error=${encodeURIComponent(
        "Google OAuth is not configured on the server. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to server/.env"
      )}`
    );
  }

  const serverUrl = `${req.protocol}://${req.get("host")}`;
  const callbackUrl = process.env.GOOGLE_CALLBACK_URL || `${serverUrl}/api/auth/google/callback`;

  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", clientId);
  googleAuthUrl.searchParams.set("redirect_uri", callbackUrl);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");
  googleAuthUrl.searchParams.set("access_type", "offline");
  googleAuthUrl.searchParams.set("prompt", "select_account");
  googleAuthUrl.searchParams.set("state", from);

  res.redirect(googleAuthUrl.toString());
};

// @route  GET /api/auth/google/callback (Handles OAuth return from Google)
const googleCallback = async (req, res) => {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const state = req.query.state === "login" ? "login" : "signup";

  try {
    const { code, error: googleError } = req.query;

    if (googleError) {
      return res.redirect(
        `${clientUrl}/${state}?error=${encodeURIComponent("Google authentication was cancelled or encountered an error.")}`
      );
    }

    if (!code) {
      return res.redirect(
        `${clientUrl}/${state}?error=${encodeURIComponent("Authorization code missing from Google callback.")}`
      );
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const serverUrl = `${req.protocol}://${req.get("host")}`;
    const callbackUrl = process.env.GOOGLE_CALLBACK_URL || `${serverUrl}/api/auth/google/callback`;

    if (!clientId || !clientSecret) {
      return res.redirect(
        `${clientUrl}/${state}?error=${encodeURIComponent(
          "Google OAuth credentials missing in server/.env"
        )}`
      );
    }

    // Exchange authorization code for tokens
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: callbackUrl,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      const errMsg = tokenData.error_description || tokenData.error || "Failed to exchange Google code";
      return res.redirect(`${clientUrl}/${state}?error=${encodeURIComponent(errMsg)}`);
    }

    // Fetch user profile from Google UserInfo
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const profileData = await profileResponse.json();

    if (!profileData || !profileData.email) {
      return res.redirect(
        `${clientUrl}/${state}?error=${encodeURIComponent("Could not retrieve email from Google profile.")}`
      );
    }

    const googleIdStr = String(profileData.sub);
    const candidateName = profileData.name || profileData.given_name || profileData.email.split("@")[0];
    const emailLower = profileData.email.toLowerCase();

    // Check if user already exists
    let user = await User.findOne({
      $or: [{ googleId: googleIdStr }, { email: emailLower }],
    });

    if (user) {
      if (!user.googleId) user.googleId = googleIdStr;
      if (!user.avatarUrl && profileData.picture) user.avatarUrl = profileData.picture;
      await user.save();
    } else {
      user = await User.create({
        name: candidateName,
        email: emailLower,
        googleId: googleIdStr,
        avatarUrl: profileData.picture,
        authProvider: "google",
        targetRole: "Software Engineer",
      });
    }

    const token = generateToken(user._id);
    return res.redirect(`${clientUrl}/${state}?token=${token}&provider=google`);
  } catch (error) {
    return res.redirect(
      `${clientUrl}/${state}?error=${encodeURIComponent(error.message || "Google OAuth error occurred")}`
    );
  }
};

// @route  POST /api/auth/google (Direct API endpoint supporting ID token or code)
const googleAuth = async (req, res, next) => {
  try {
    const { code, credential } = req.body;

    if (!code && !credential) {
      return res.status(400).json({ message: "Either code or credential (ID token) is required for Google auth" });
    }

    let profileData = null;

    if (credential) {
      // Decode and verify Google ID Token
      const tokenInfoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      const tokenInfo = await tokenInfoRes.json();
      if (!tokenInfoRes.ok || !tokenInfo.email) {
        return res.status(400).json({ message: tokenInfo.error_description || "Invalid Google ID token" });
      }
      profileData = {
        sub: tokenInfo.sub,
        email: tokenInfo.email,
        name: tokenInfo.name,
        picture: tokenInfo.picture,
      };
    } else if (code) {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
      const serverUrl = `${req.protocol}://${req.get("host")}`;
      const callbackUrl = process.env.GOOGLE_CALLBACK_URL || `${serverUrl}/api/auth/google/callback`;

      if (!clientId || !clientSecret) {
        return res.status(400).json({
          message: "Google OAuth credentials missing in server/.env",
        });
      }

      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: callbackUrl,
          grant_type: "authorization_code",
        }),
      });

      const tokenData = await tokenResponse.json();
      if (!tokenResponse.ok || !tokenData.access_token) {
        return res.status(400).json({
          message: tokenData.error_description || tokenData.error || "Failed to exchange Google code",
        });
      }

      const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      profileData = await profileResponse.json();
    }

    if (!profileData || !profileData.email) {
      return res.status(400).json({ message: "Could not retrieve user details from Google" });
    }

    const googleIdStr = String(profileData.sub);
    const candidateName = profileData.name || profileData.email.split("@")[0];
    const emailLower = profileData.email.toLowerCase();

    let user = await User.findOne({
      $or: [{ googleId: googleIdStr }, { email: emailLower }],
    });

    if (user) {
      if (!user.googleId) user.googleId = googleIdStr;
      if (!user.avatarUrl && profileData.picture) user.avatarUrl = profileData.picture;
      await user.save();
    } else {
      user = await User.create({
        name: candidateName,
        email: emailLower,
        googleId: googleIdStr,
        avatarUrl: profileData.picture,
        authProvider: "google",
        targetRole: "Software Engineer",
      });
    }

    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      targetRole: user.targetRole,
      avatarUrl: user.avatarUrl,
      token: generateToken(user._id),
      message: "Google authentication successful",
    });
  } catch (error) {
    next(error);
  }
};

// ─── GITHUB OAUTH ───────────────────────────────────────────────────────────

// @route  GET /api/auth/github/config
const getGithubConfig = async (req, res) => {
  const clientId = process.env.GITHUB_CLIENT_ID || "";
  const isConfigured = Boolean(clientId && process.env.GITHUB_CLIENT_SECRET);
  const serverUrl = `${req.protocol}://${req.get("host")}`;
  const callbackUrl = process.env.GITHUB_CALLBACK_URL || `${serverUrl}/api/auth/github/callback`;

  res.status(200).json({
    configured: isConfigured,
    clientId: isConfigured ? clientId : null,
    callbackUrl,
    redirectUri: callbackUrl,
    message: isConfigured
      ? "GitHub OAuth is active and ready"
      : "GitHub OAuth requires GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in server/.env",
  });
};

// @route  GET /api/auth/github (Initiates GitHub OAuth redirect)
const githubRedirect = async (req, res) => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const from = req.query.from === "login" ? "login" : "signup";

  if (!clientId || !clientSecret) {
    return res.redirect(
      `${clientUrl}/${from}?error=${encodeURIComponent(
        "GitHub OAuth is not configured on the server. Please add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to server/.env"
      )}`
    );
  }

  const serverUrl = `${req.protocol}://${req.get("host")}`;
  const callbackUrl = process.env.GITHUB_CALLBACK_URL || `${serverUrl}/api/auth/github/callback`;

  const githubAuthUrl = new URL("https://github.com/login/oauth/authorize");
  githubAuthUrl.searchParams.set("client_id", clientId);
  githubAuthUrl.searchParams.set("redirect_uri", callbackUrl);
  githubAuthUrl.searchParams.set("scope", "user:email");
  githubAuthUrl.searchParams.set("state", from);

  res.redirect(githubAuthUrl.toString());
};

// @route  GET /api/auth/github/callback (Handles GitHub OAuth callback redirect)
const githubCallback = async (req, res) => {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const state = req.query.state === "login" ? "login" : "signup";

  try {
    const { code, error: ghError } = req.query;

    if (ghError) {
      return res.redirect(
        `${clientUrl}/${state}?error=${encodeURIComponent("GitHub authentication was cancelled or encountered an error.")}`
      );
    }

    if (!code) {
      return res.redirect(
        `${clientUrl}/${state}?error=${encodeURIComponent("Authorization code missing from GitHub callback.")}`
      );
    }

    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;
    const serverUrl = `${req.protocol}://${req.get("host")}`;
    const callbackUrl = process.env.GITHUB_CALLBACK_URL || `${serverUrl}/api/auth/github/callback`;

    if (!clientId || !clientSecret) {
      return res.redirect(
        `${clientUrl}/${state}?error=${encodeURIComponent("GitHub OAuth credentials missing in server/.env")}`
      );
    }

    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: callbackUrl,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (tokenData.error || !tokenData.access_token) {
      return res.redirect(
        `${clientUrl}/${state}?error=${encodeURIComponent(
          tokenData.error_description || "Failed to exchange GitHub authorization code"
        )}`
      );
    }

    const accessToken = tokenData.access_token;

    // Fetch user profile from GitHub API
    const profileResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": "Placement-Cell-AI-App",
      },
    });

    const profileData = await profileResponse.json();

    if (!profileData || !profileData.id) {
      return res.redirect(
        `${clientUrl}/${state}?error=${encodeURIComponent("Could not retrieve GitHub profile data")}`
      );
    }

    // Fetch primary email if not visible in profile
    let userEmail = profileData.email;
    if (!userEmail) {
      const emailResponse = await fetch("https://api.github.com/user/emails", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "User-Agent": "Placement-Cell-AI-App",
        },
      });
      const emails = await emailResponse.json();
      if (Array.isArray(emails)) {
        const primary = emails.find((e) => e.primary && e.verified) || emails[0];
        if (primary) userEmail = primary.email;
      }
    }

    const githubIdStr = String(profileData.id);
    const candidateName = profileData.name || profileData.login || "GitHub Developer";
    const resolvedEmail = userEmail || `${profileData.login}@users.noreply.github.com`;

    let user = await User.findOne({
      $or: [{ githubId: githubIdStr }, { email: resolvedEmail.toLowerCase() }],
    });

    if (user) {
      if (!user.githubId) user.githubId = githubIdStr;
      if (!user.githubUsername) user.githubUsername = profileData.login;
      if (!user.avatarUrl && profileData.avatar_url) user.avatarUrl = profileData.avatar_url;
      if (!user.github) user.github = profileData.html_url || `https://github.com/${profileData.login}`;
      await user.save();
    } else {
      user = await User.create({
        name: candidateName,
        email: resolvedEmail.toLowerCase(),
        githubId: githubIdStr,
        githubUsername: profileData.login,
        avatarUrl: profileData.avatar_url,
        github: profileData.html_url || `https://github.com/${profileData.login}`,
        authProvider: "github",
        targetRole: "Software Engineer",
      });
    }

    const token = generateToken(user._id);
    return res.redirect(`${clientUrl}/${state}?token=${token}&provider=github`);
  } catch (error) {
    return res.redirect(
      `${clientUrl}/${state}?error=${encodeURIComponent(error.message || "GitHub OAuth error occurred")}`
    );
  }
};

// @route  POST /api/auth/github (Direct code exchange API)
const githubAuth = async (req, res, next) => {
  try {
    const { code, redirect_uri } = req.body;

    if (!code) {
      return res.status(400).json({ message: "Authorization code is required from GitHub" });
    }

    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return res.status(400).json({
        message:
          "GitHub OAuth is not configured on this server. Please provide GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in server/.env.",
      });
    }

    const serverUrl = `${req.protocol}://${req.get("host")}`;
    const defaultCallback = process.env.GITHUB_CALLBACK_URL || `${serverUrl}/api/auth/github/callback`;

    // 1. Exchange authorization code for access token
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirect_uri || defaultCallback,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (tokenData.error || !tokenData.access_token) {
      return res.status(400).json({
        message: tokenData.error_description || "Failed to exchange GitHub authorization code",
      });
    }

    const accessToken = tokenData.access_token;

    // 2. Fetch GitHub user profile
    const profileResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": "Placement-Cell-AI-App",
      },
    });

    const profileData = await profileResponse.json();

    if (!profileData || !profileData.id) {
      return res.status(400).json({ message: "Could not retrieve GitHub profile data" });
    }

    // 3. Fetch primary email from GitHub
    let userEmail = profileData.email;
    if (!userEmail) {
      const emailResponse = await fetch("https://api.github.com/user/emails", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "User-Agent": "Placement-Cell-AI-App",
        },
      });
      const emails = await emailResponse.json();
      if (Array.isArray(emails)) {
        const primary = emails.find((e) => e.primary && e.verified) || emails[0];
        if (primary) userEmail = primary.email;
      }
    }

    const githubIdStr = String(profileData.id);
    const candidateName = profileData.name || profileData.login || "GitHub Developer";
    const resolvedEmail = userEmail || `${profileData.login}@users.noreply.github.com`;

    // 4. Find or create user
    let user = await User.findOne({
      $or: [{ githubId: githubIdStr }, { email: resolvedEmail.toLowerCase() }],
    });

    if (user) {
      if (!user.githubId) user.githubId = githubIdStr;
      if (!user.githubUsername) user.githubUsername = profileData.login;
      if (!user.avatarUrl && profileData.avatar_url) user.avatarUrl = profileData.avatar_url;
      if (!user.github) user.github = profileData.html_url || `https://github.com/${profileData.login}`;
      await user.save();
    } else {
      user = await User.create({
        name: candidateName,
        email: resolvedEmail.toLowerCase(),
        githubId: githubIdStr,
        githubUsername: profileData.login,
        avatarUrl: profileData.avatar_url,
        github: profileData.html_url || `https://github.com/${profileData.login}`,
        authProvider: "github",
        targetRole: "Software Engineer",
      });
    }

    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      targetRole: user.targetRole,
      avatarUrl: user.avatarUrl,
      token: generateToken(user._id),
      message: "GitHub authentication successful",
    });
  } catch (error) {
    next(error);
  }
};

// @route  POST /api/auth/demo-oauth
const demoOAuth = async (req, res, next) => {
  try {
    const { provider = "google" } = req.body;
    const isGoogle = provider === "google";

    const timestamp = Date.now().toString().slice(-4);
    const mockId = isGoogle ? `google_demo_${Date.now()}` : `github_demo_${Date.now()}`;
    const mockEmail = isGoogle
      ? `candidate.google.${timestamp}@gmail.com`
      : `developer.github.${timestamp}@users.noreply.github.com`;
    const mockName = isGoogle ? "Campus Candidate (Google)" : "GitHub Developer Candidate";
    const mockAvatar = isGoogle
      ? "https://lh3.googleusercontent.com/a/default-user"
      : "https://avatars.githubusercontent.com/u/9919?v=4";

    const user = await User.create({
      name: mockName,
      email: mockEmail,
      googleId: isGoogle ? mockId : undefined,
      githubId: !isGoogle ? mockId : undefined,
      githubUsername: !isGoogle ? `github-candidate-${timestamp}` : undefined,
      avatarUrl: mockAvatar,
      authProvider: isGoogle ? "google" : "github",
      targetRole: "Software Engineer",
      college: "Indian Institute of Technology",
      branch: "Computer Science & Engineering",
    });

    const token = generateToken(user._id);

    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      targetRole: user.targetRole,
      avatarUrl: user.avatarUrl,
      token,
      message: `${isGoogle ? "Google" : "GitHub"} authentication successful`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};

