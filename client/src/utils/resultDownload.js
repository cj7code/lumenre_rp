/**
 * ==========================================================
 * utils/resultDownload.js
 * ----------------------------------------------------------
 * Generates consistent filenames for Lumenre result slips.
 * ==========================================================
 */


/**
 * Clean student name for use in a filename.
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


/**
 * Create Cloudinary download URL
 * with the desired filename.
 */
export const getCloudinaryDownloadUrl = (
  url,
  filename
) => {

  if(!url){

    return "";

  }


  return url.replace(

    "/image/upload/",

    `/image/upload/fl_attachment:${encodeURIComponent(
      filename.replace(".pdf", "")
    )}/`

  );

};