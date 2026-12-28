/**
 * ==========================================================
 * adminRoutes.js
 * ----------------------------------------------------------
 * Administrator authentication routes.
 *
 * Security fix: /register used to be open to anyone on the
 * internet. It is now only allowed when no admin exists yet
 * (first-time setup) or when an admin is logged in.
 * ==========================================================
 */

const express = require("express");
const router = express.Router();

const {
  registerAdmin,
  loginAdmin
} = require("../controllers/adminController");

const Admin = require("../models/Admin");
const asyncHandler = require("../middleware/asyncHandler");
const { protect, authorize } = require("../middleware/authMiddleware");

const registerGuard = asyncHandler(async (req, res, next) => {
  const adminCount = await Admin.estimatedDocumentCount();
  if (adminCount === 0) return next();           // first-time setup
  return protect(req, res, (err) => {
    if (err) return next(err);
    return authorize("admin")(req, res, next);
  });
});

router.post(
  "/register",
  registerGuard,
  registerAdmin
);

router.post(
  "/login",
  loginAdmin
);

module.exports = router;
