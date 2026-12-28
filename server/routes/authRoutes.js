/**
 * ==========================================================
 * File: routes/authRoutes.js
 * ==========================================================
 */

const express = require("express");
const router = express.Router();

const {
  studentLogin,
  adminLogin,
  me
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const rateLimit = require("../middleware/rateLimit");

// Student login has no password, so guessing must be slowed down
const studentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many login attempts. Please wait a few minutes and try again."
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many login attempts. Please wait a few minutes and try again."
});

router.post("/student/login", studentLimiter, studentLogin);

router.post("/admin/login", adminLimiter, adminLogin);

router.get("/me", protect, me);

module.exports = router;
