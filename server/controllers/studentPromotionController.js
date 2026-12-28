/**
 * ==========================================================
 * controllers/studentPromotionController.js
 * ----------------------------------------------------------
 * Move students to another term (year + semester) in one step,
 * without re-uploading anyone.
 *
 *   POST /api/students/promote
 *   {
 *     from:       { year, semester },   the term they are in now
 *     to:         { year, semester },   where they are going
 *     graduate:   true,                 (only from Year 3 Semester 2) deactivate instead
 *     studentIds: [ ... ]               ONLY these students move
 *   }
 *
 * Deferred or repeating students are simply left out of
 * studentIds, so they stay exactly where they are.
 *
 * Safe to repeat: only students who are STILL in the "from" term
 * are changed, so a double click or a stale screen can never push
 * anyone twice. The same call with from/to swapped is the undo.
 * Result slips are untouched (they carry their own year/semester).
 * ==========================================================
 */

const mongoose = require("mongoose");
const Student = require("../models/Student");
const asyncHandler = require("../middleware/asyncHandler");
const AppError = require("../utils/AppError");
const createAudit = require("../utils/createAudit");

const validTerm = (t) =>
  t &&
  [1, 2, 3].includes(Number(t.year)) &&
  [1, 2].includes(Number(t.semester));

const label = (t) => `Year ${Number(t.year)} Semester ${Number(t.semester)}`;

const promoteStudents = asyncHandler(async (req, res) => {
  const { from, to, graduate, studentIds } = req.body;

  if (!validTerm(from)) {
    throw new AppError("Choose the term the students are in now.", 400);
  }

  const ids = (Array.isArray(studentIds) ? studentIds : []).filter((id) =>
    mongoose.isValidObjectId(id)
  );

  if (ids.length === 0) {
    throw new AppError("Select at least one student to move.", 400);
  }
  if (ids.length > 5000) {
    throw new AppError("Too many students in one request.", 400);
  }

  const fromTerm = { year: Number(from.year), semester: Number(from.semester) };
  let update;
  let destination;

  if (graduate) {
    // Only the very last term can graduate
    if (fromTerm.year !== 3 || fromTerm.semester !== 2) {
      throw new AppError("Only Year 3 Semester 2 students can be graduated.", 400);
    }
    update = { $set: { isActive: false } };
    destination = "graduated (portal access switched off)";
  } else {
    if (!validTerm(to)) {
      throw new AppError("Choose the term to move the students to.", 400);
    }
    const toTerm = { year: Number(to.year), semester: Number(to.semester) };
    if (toTerm.year === fromTerm.year && toTerm.semester === fromTerm.semester) {
      throw new AppError("The new term is the same as the current term.", 400);
    }
    update = { $set: { year: toTerm.year, semester: toTerm.semester } };
    destination = label(toTerm);
  }

  // Only students still in the "from" term are touched
  const result = await Student.updateMany(
    { _id: { $in: ids }, year: fromTerm.year, semester: fromTerm.semester, isDeleted: false },
    update
  );

  const moved = result.modifiedCount ?? result.nModified ?? 0;

  if (moved > 0) {
    createAudit({
      admin: req.user._id,
      action: graduate ? "STUDENTS_GRADUATED" : "STUDENTS_PROMOTED",
      description: `Moved ${moved} student${moved === 1 ? "" : "s"} from ${label(fromTerm)} to ${destination}`,
    }).catch(() => {});
  }

  res.status(200).json({
    success: true,
    data: { moved, requested: ids.length, skipped: ids.length - moved },
  });
});

module.exports = { promoteStudents };