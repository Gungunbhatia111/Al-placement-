require("dotenv").config();
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const resumeRoutes = require("./routes/resumeRoutes");
const interviewRoutes = require("./routes/interviewRoutes");
const chatRoutes = require("./routes/chatRoutes");
const jobRoutes = require("./routes/jobRoutes");

// Connect to MongoDB
connectDB();

const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL || "http://localhost:5173",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
];

const isAllowedDevOrigin = (origin) => {
  if (process.env.NODE_ENV !== "development") return false;
  return /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
};

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || isAllowedDevOrigin(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Basic security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// Lightweight in-memory rate limiter for auth and AI endpoints
const rateBuckets = new Map();
const createRateLimiter = (windowMs, maxRequests) => (req, res, next) => {
  const key = `${req.ip}:${req.baseUrl}`;
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }
  if (entry.count >= maxRequests) {
    return res.status(429).json({ message: "Too many requests. Please wait a moment and try again." });
  }
  entry.count += 1;
  return next();
};

const authLimiter = createRateLimiter(15 * 60 * 1000, 60);
const aiLimiter = createRateLimiter(5 * 60 * 1000, 40);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "Hi, I am Gungun. Server is running" });
});

// Routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/resumes", aiLimiter, resumeRoutes);
app.use("/api/interviews", aiLimiter, interviewRoutes);
app.use("/api/chat", aiLimiter, chatRoutes);
app.use("/api/jobs", jobRoutes);

// Serve built client in production if present
const clientDistPath = path.join(__dirname, "..", "client", "dist");
if (process.env.NODE_ENV === "production" && fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}


// Error handling (must be last)
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
