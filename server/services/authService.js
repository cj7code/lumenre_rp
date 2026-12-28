/**
 * ==========================================================
 * services/authService.js
 * ----------------------------------------------------------
 * Authentication business logic for the whole platform.
 *
 * Students  -> Student ID + Full Name (no password)
 * Admins    -> Email + Password
 * ==========================================================
 */

const bcrypt = require("bcryptjs");
const Student = require("../models/Student");
const Admin = require("../models/Admin");
const AppError = require("../utils/AppError");
const generateToken = require("../utils/generateToken");

// "  mary   BANDA " -> "mary banda"
const normaliseName = (value) =>
  String(value || "")
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/**
 * Student Login (same rule as the original Lumenre portal):
 * Student ID + Full Name must both match a student record.
 *
 * Improvements that do not change the flow:
 *  - Student ID is trimmed/uppercased, full name ignores case and
 *    extra spaces, so "mary  banda" matches "Mary Banda".
 *  - Deleted students cannot log in.
 *  - Deactivated students get a clear message instead of access.
 */
const studentLogin = async (studentId, fullName) => {
  const id = String(studentId || "").trim().toUpperCase();
  const name = normaliseName(fullName);

  if (!id || !name) {
    throw new AppError("Student ID and full name are required", 400);
  }

  const student = await Student.findOne({ studentId: id });

  if (!student || student.isDeleted || normaliseName(student.fullName) !== name) {
    throw new AppError("Invalid student credentials", 401);
  }

  if (!student.isActive) {
    throw new AppError(
      "Your portal access has been deactivated. Contact your administrator.",
      403
    );
  }

  const token = generateToken(student._id, "student");
  return { student, token };
};

/**
 * Admin Login: Email + Password
 */
const adminLogin = async (email, password) => {
  const admin = await Admin.findOne({
    email: String(email || "").trim().toLowerCase(),
  });

  if (!admin) throw new AppError("Invalid login details", 401);

  const passwordMatch = await bcrypt.compare(String(password || ""), admin.password);
  if (!passwordMatch) throw new AppError("Invalid login details", 401);

  const token = generateToken(admin._id, admin.role);
  return { admin, token };
};

module.exports = { studentLogin, adminLogin, normaliseName };
