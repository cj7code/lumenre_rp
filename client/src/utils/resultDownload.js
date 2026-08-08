/**
 * ==========================================================
 * utils/resultDownload.js
 * ----------------------------------------------------------
 * Generates consistent filenames for Lumenre result slips.
 * ==========================================================
 */


/**
 * Generate a clean student name.
 *
 * Example:
 *
 * "Mary Phiri"
 *
 * becomes:
 *
 * "Mary-Phiri"
 */
export const cleanStudentName = (name) => {

  return (
    name
      ?.trim()
      .replace(/\s+/g, "-")
      .replace(/[^a-zA-Z0-9-]/g, "")
      ||
    "Student"
  );

};


/**
 * Generate result slip filename.
 *
 * Example:
 *
 * Mary-Phiri-2026-Year-1-Semester-1-Result.pdf
 */
export const getResultDownloadName = ({
  studentName,
  academicYear,
  year,
  semester
}) => {

  const cleanName =
    cleanStudentName(studentName);

  return (
    `${cleanName}-` +
    `${academicYear}-` +
    `Year-${year}-` +
    `Semester-${semester}-` +
    `Result.pdf`
  );

};