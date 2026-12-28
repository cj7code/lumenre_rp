/**
 * Course videos: admins add links or upload files, students watch them.
 */
const CourseVideo = require('../../models/quiz/CourseVideo');
const cloudinary = require('../../config/cloudinary');
const AppError = require('../../utils/AppError');
const { uploadVideo } = require('../../middleware/videoUpload');
const { logActivity } = require('../../utils/quiz/activity');

const cleanBatches = (l = []) => [...new Set((Array.isArray(l) ? l : []).map((b) => String(b).trim()).filter(Boolean))];

// GET /api/quiz/videos?course=&limit=
const listVideos = async (req, res) => {
  const filter = {};
  if (req.query.course) filter.course = req.query.course;
  if (req.user.role !== 'admin') {
    filter.isPublished = true;
    filter.$or = [{ batches: { $size: 0 } }, { batches: { $exists: false } }, ...(req.user.batch ? [{ batches: req.user.batch }] : [])];
  }
  let q = CourseVideo.find(filter).populate('course', 'name').populate('topic', 'name').sort({ createdAt: -1 });
  const limit = Math.min(Number(req.query.limit) || 0, 100);
  if (limit) q = q.limit(limit);
  res.json({ videos: await q.lean() });
};

// POST /api/quiz/videos   { course, topic, title, description, kind, url, publicId, size, batches, isPublished }
const createVideo = async (req, res) => {
  const b = req.body;
  if (!b.course) throw new AppError('Choose a course for this video.', 400);
  if (!String(b.title || '').trim()) throw new AppError('Give the video a title.', 400);

  if (b.kind === 'upload') {
    if (!String(b.url || '').startsWith('https://res.cloudinary.com/') || !b.publicId) throw new AppError('Upload the video file first.', 400);
  } else if (b.kind === 'link') {
    if (!/^https:\/\/[^\s]+$/i.test(String(b.url || ''))) throw new AppError('Paste a full link starting with https://', 400);
  } else {
    throw new AppError('Choose link or upload.', 400);
  }

  const video = await CourseVideo.create({
    course: b.course,
    topic: b.topic || null,
    title: String(b.title).trim(),
    description: String(b.description || '').trim(),
    kind: b.kind,
    url: b.url,
    publicId: b.kind === 'upload' ? b.publicId : '',
    size: Number(b.size) || 0,
    batches: cleanBatches(b.batches),
    isPublished: b.isPublished !== false,
    createdBy: req.user._id,
  });
  logActivity('VIDEO_ADDED', req, { title: video.title });
  res.status(201).json({ video });
};

// PATCH /api/quiz/videos/:id   (title, description, topic, isPublished)
const updateVideo = async (req, res) => {
  const video = await CourseVideo.findById(req.params.id);
  if (!video) throw new AppError('Video not found', 404);
  ['title', 'description', 'isPublished'].forEach((k) => { if (req.body[k] !== undefined) video[k] = req.body[k]; });
  if (req.body.topic !== undefined) video.topic = req.body.topic || null;
  await video.save();
  res.json({ video });
};

// DELETE /api/quiz/videos/:id
const deleteVideo = async (req, res) => {
  const video = await CourseVideo.findById(req.params.id);
  if (!video) throw new AppError('Video not found', 404);
  await video.deleteOne();
  if (video.kind === 'upload' && video.publicId) cloudinary.uploader.destroy(video.publicId, { resource_type: 'video' }).catch(() => {});
  logActivity('VIDEO_REMOVED', req, { title: video.title });
  res.json({ success: true });
};

// POST /api/quiz/videos/upload   (multipart "file")
const uploadFile = async (req, res) => {
  if (!req.file) throw new AppError('No video received', 400);
  res.status(201).json({ upload: await uploadVideo(req.file) });
};

module.exports = { listVideos, createVideo, updateVideo, deleteVideo, uploadFile };