/**
 * Note file upload (memory -> Cloudinary).
 * Accepts images, PDF, PowerPoint and Word files up to 10 MB
 * (Cloudinary's free-plan per-file limit).
 */
const multer = require("multer");
const cloudinary = require("../config/cloudinary");
const AppError = require("../utils/AppError");

const TYPES = {
  "image/jpeg": { kind: "image", resourceType: "image" },
  "image/png": { kind: "image", resourceType: "image" },
  "image/webp": { kind: "image", resourceType: "image" },
  "image/gif": { kind: "image", resourceType: "image" },
  // PDFs are stored as "image" resources, same as the result slips
  "application/pdf": { kind: "pdf", resourceType: "image" },
  "application/vnd.ms-powerpoint": { kind: "slides", resourceType: "raw" },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": { kind: "slides", resourceType: "raw" },
  "application/msword": { kind: "doc", resourceType: "raw" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { kind: "doc", resourceType: "raw" },
};

const MAX_BYTES = 10 * 1024 * 1024;

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (req, file, cb) =>
    TYPES[file.mimetype]
      ? cb(null, true)
      : cb(new AppError("Unsupported file. Use an image, PDF, PowerPoint or Word file.", 400)),
});

const safeBase = (name) =>
  name
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "file";

const extOf = (name) => (name.match(/\.([a-zA-Z0-9]{1,5})$/) || [])[1]?.toLowerCase();

// Sends file.buffer to Cloudinary and resolves with an attachment object
const uploadToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const meta = TYPES[file.mimetype];
    const base = `${Date.now()}-${safeBase(file.originalname)}`;
    // raw resources keep the extension inside the public id so downloads open correctly
    const publicId = meta.resourceType === "raw" ? `${base}.${extOf(file.originalname) || "bin"}` : base;

    cloudinary.uploader
      .upload_stream(
        { folder: "lumenre/notes", resource_type: meta.resourceType, public_id: publicId },
        (error, result) => {
          if (error) return reject(new AppError(`Upload failed: ${error.message}`, 502));
          resolve({
            kind: meta.kind,
            name: file.originalname,
            url: result.secure_url,
            publicId: result.public_id,
            resourceType: meta.resourceType,
            size: file.size,
            mimeType: file.mimetype,
          });
        }
      )
      .end(file.buffer);
  });

// Express middleware: handles multer errors with friendly messages
const singleFile = (req, res, next) =>
  parser.single("file")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") return next(new AppError("File is too large (max 10 MB).", 400));
    return next(err instanceof AppError ? err : new AppError(err.message, 400));
  });

module.exports = { singleFile, uploadToCloudinary, MAX_BYTES };
