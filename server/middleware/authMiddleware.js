/**
 * ==========================================================
 * middleware/authMiddleware.js
 * ----------------------------------------------------------
 * Unified JWT protection for the whole platform (results
 * portal + quiz platform).
 *
 * Token format is unchanged from the original Lumenre portal:
 *   { id, role }  where role is "student" or "admin"
 * so sessions that already exist keep working.
 *
 * Improvement: the account is loaded on every request, so a
 * student who is deactivated or deleted loses access
 * immediately instead of keeping a valid token for 7 days.
 *
 * After protect(), req.user is the Student or Admin document
 * (it exposes .id, ._id and .role).
 * ==========================================================
 */

const jwt = require("jsonwebtoken");
const asyncHandler = require("./asyncHandler");
const AppError = require("../utils/AppError");
const Student = require("../models/Student");
const Admin = require("../models/Admin");

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer")) return header.split(" ")[1];
  return null;
};

const verifyAndLoad = async (token) => {
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new AppError("Invalid or expired token.", 401);
  }

  if (decoded.role === "student") {
    const student = await Student.findById(decoded.id);
    if (!student || student.isDeleted) {
      throw new AppError("Account not found. Please login again.", 401);
    }
    if (!student.isActive) {
      throw new AppError(
        "Your portal access has been deactivated. Contact your administrator.",
        403
      );
    }
    return student;
  }

  if (decoded.role === "admin") {
    const admin = await Admin.findById(decoded.id);
    if (!admin) throw new AppError("Account not found. Please login again.", 401);
    return admin;
  }

  throw new AppError("Invalid or expired token.", 401);
};

const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) throw new AppError("Not authorized. Please login.", 401);
  req.user = await verifyAndLoad(token);
  next();
});

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError("You are not allowed to access this resource.", 403);
    }
    next();
  };
};

// Convenience: protect + admin only / student only
const adminOnly = [protect, authorize("admin")];
const studentOnly = [protect, authorize("student")];

module.exports = { protect, authorize, adminOnly, studentOnly };
