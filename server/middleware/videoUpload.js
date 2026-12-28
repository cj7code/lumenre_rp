/**
 * Video file upload (memory -> Cloudinary), up to 100 MB.
 * Large videos are better shared as a YouTube / Vimeo link; this is for
 * short clips and demonstrations.
 */
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const AppError = require('../utils/AppError');

const MAX_BYTES = 100 * 1024 * 1024;
const TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/ogg'];

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (req, file, cb) =>
    TYPES.includes(file.mimetype) ? cb(null, true) : cb(new AppError('Unsupported video. Use MP4, WebM or MOV.', 400)),
});

const singleVideo = (req, res, next) =>
  parser.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new AppError('Video is too large (max 100 MB). Share it as a YouTube or Vimeo link instead.', 400));
    return next(err instanceof AppError ? err : new AppError(err.message, 400));
  });

const safeBase = (name) => name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'video';

const uploadVideo = (file) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: 'lumenre/videos', resource_type: 'video', public_id: `${Date.now()}-${safeBase(file.originalname)}` },
        (error, result) => (error ? reject(new AppError(`Upload failed: ${error.message}`, 502)) : resolve({ url: result.secure_url, publicId: result.public_id, size: file.size }))
      )
      .end(file.buffer);
  });

module.exports = { singleVideo, uploadVideo };