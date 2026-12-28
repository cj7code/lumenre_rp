/**
 * ==========================================================
 * controllers/noteController.js
 * ----------------------------------------------------------
 * Notes: admins write them and attach files, students read them.
 * ==========================================================
 */
const Note = require("../models/Note");
const cloudinary = require("../config/cloudinary");
const asyncHandler = require("../middleware/asyncHandler");
const AppError = require("../utils/AppError");
const { uploadToCloudinary } = require("../middleware/noteUpload");
const { canAccessQuiz: canAccess } = require("../utils/quiz/access");
const { logActivity } = require("../utils/quiz/activity");
const Quiz = require("../models/quiz/Quiz");
const QuizQuestion = require("../models/quiz/QuizQuestion");
const QuizAttempt = require("../models/quiz/QuizAttempt");

const KINDS = ["image", "pdf", "slides", "doc"];

// Only files uploaded through our own Cloudinary account may be attached
const cleanAttachments = (list = []) =>
  (Array.isArray(list) ? list : [])
    .filter((a) => a && KINDS.includes(a.kind) && typeof a.url === "string" && a.url.startsWith("https://res.cloudinary.com/") && a.publicId && a.name)
    .map((a) => ({
      kind: a.kind,
      name: String(a.name).slice(0, 200),
      url: a.url,
      publicId: a.publicId,
      resourceType: a.resourceType === "raw" ? "raw" : "image",
      size: Number(a.size) || 0,
      mimeType: a.mimeType || "",
    }));

const cleanBatches = (list = []) => [...new Set((Array.isArray(list) ? list : []).map((b) => String(b).trim()).filter(Boolean))];

const destroyAssets = (attachments = []) =>
  Promise.allSettled(
    attachments.map((a) => cloudinary.uploader.destroy(a.publicId, { resource_type: a.resourceType || "image" }))
  );

// Student-safe shape (no admin internals)
const forStudent = (n, withBody = false) => ({
  _id: n._id,
  title: n.title,
  summary: n.summary,
  ...(withBody ? { body: n.body } : {}),
  course: n.course,
  topic: n.topic,
  menu: n.menu,
  attachments: (n.attachments || []).map((a) => ({ _id: a._id, kind: a.kind, name: a.name, url: a.url, size: a.size })),
  pinned: n.pinned,
  updatedAt: n.updatedAt,
  createdAt: n.createdAt,
});

// ---------------------------------------------------------- list
// GET /api/notes?course=&q=&status=(admin: published|draft)
const listNotes = asyncHandler(async (req, res) => {
  const { course, q, status } = req.query;
  const filter = {};
  if (course) filter.course = course;
  if (q) filter.title = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };

  if (req.user.role === "admin") {
    if (status === "published") filter.isPublished = true;
    if (status === "draft") filter.isPublished = false;
  } else {
    filter.isPublished = true;
    const batch = req.user.batch;
    filter.$or = [{ batches: { $size: 0 } }, ...(batch ? [{ batches: batch }] : [])];
  }

  const notes = await Note.find(filter)
    .sort({ pinned: -1, createdAt: 1 })
    .populate("course", "name")
    .populate("topic", "name")
    .lean();

  res.json({
    success: true,
    data: req.user.role === "admin"
      ? notes
      : notes.map((n) => forStudent(n)),
  });
});

// ---------------------------------------------------------- one
// GET /api/notes/:id
const getNote = asyncHandler(async (req, res) => {
  const note = await Note.findById(req.params.id).populate("course", "name").populate("topic", "name").lean();
  if (!note) throw new AppError("Note not found", 404);

  if (req.user.role === "admin") return res.json({ success: true, data: note });

  if (!note.isPublished || !canAccess(note, req.user)) throw new AppError("Note not found", 404);
  logActivity("NOTE_VIEWED", req, { title: note.title });

  // Review quizzes for this note's topic, shown at the end of the note
  let reviewQuizzes = [];
  if (note.topic) {
    const quizzes = await Quiz.find({
      topic: note.topic._id,
      isPublished: true,
      $or: [{ batches: { $size: 0 } }, { batches: { $exists: false } }, ...(req.user.batch ? [{ batches: req.user.batch }] : [])],
    })
      .select("title source googleFormUrl timeLimitMinutes passPercentage")
      .sort({ createdAt: 1 })
      .lean();

    if (quizzes.length) {
      const ids = quizzes.map((q) => q._id);
      const [counts, attempts] = await Promise.all([
        QuizQuestion.aggregate([{ $match: { quiz: { $in: ids } } }, { $group: { _id: "$quiz", n: { $sum: 1 } } }]),
        QuizAttempt.find({ student: req.user._id, quiz: { $in: ids } }).select("quiz percentage").lean(),
      ]);
      const countOf = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
      const best = {};
      attempts.forEach((a) => { best[String(a.quiz)] = Math.max(best[String(a.quiz)] || 0, Math.round(a.percentage || 0)); });
      reviewQuizzes = quizzes.map((q) => ({
        _id: q._id,
        title: q.title,
        external: q.source === "google_form",
        googleFormUrl: q.source === "google_form" ? q.googleFormUrl : undefined,
        questionCount: countOf[String(q._id)] || 0,
        timeLimitMinutes: q.timeLimitMinutes || 0,
        passPercentage: q.passPercentage,
        best: best[String(q._id)] ?? null,
      }));
    }
  }

  res.json({ success: true, data: { ...forStudent(note, true), reviewQuizzes } });
});

// ---------------------------------------------------------- create / update / delete (admin)
const readPayload = (b) => ({
  title: String(b.title || "").trim(),
  summary: String(b.summary || "").trim(),
  body: String(b.body || ""),
  course: b.course || null,
  topic: b.topic || null,
  menu: {
    showIntro: b.menu?.showIntro !== false,
    showFiles: b.menu?.showFiles !== false,
    showQuiz: b.menu?.showQuiz !== false,
    hidden: [...new Set((Array.isArray(b.menu?.hidden) ? b.menu.hidden : []).map((t) => String(t).trim()).filter(Boolean))],
  },
  attachments: cleanAttachments(b.attachments),
  batches: cleanBatches(b.batches),
  isPublished: !!b.isPublished,
  pinned: !!b.pinned,
});

const createNote = asyncHandler(async (req, res) => {
  const data = readPayload(req.body);
  if (!data.title) throw new AppError("A title is required", 400);
  const note = await Note.create({ ...data, createdBy: req.user._id });
  logActivity("NOTE_CREATED", req, { title: note.title });
  res.status(201).json({ success: true, data: note });
});

const updateNote = asyncHandler(async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) throw new AppError("Note not found", 404);

  const data = readPayload(req.body);
  if (!data.title) throw new AppError("A title is required", 400);

  // Files that were removed in the editor are deleted from Cloudinary
  const keep = new Set(data.attachments.map((a) => a.publicId));
  const removed = note.attachments.filter((a) => !keep.has(a.publicId));

  Object.assign(note, data);
  await note.save();
  if (removed.length) destroyAssets(removed);

  logActivity("NOTE_UPDATED", req, { title: note.title });
  res.json({ success: true, data: note });
});

const publishNote = asyncHandler(async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) throw new AppError("Note not found", 404);
  note.isPublished = !!req.body.isPublished;
  await note.save();
  logActivity("NOTE_PUBLISHED", req, { title: `${note.title} (${note.isPublished ? "published" : "unpublished"})` });
  res.json({ success: true, data: note });
});

const deleteNote = asyncHandler(async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) throw new AppError("Note not found", 404);
  await note.deleteOne();
  destroyAssets(note.attachments);
  logActivity("NOTE_DELETED", req, { title: note.title });
  res.json({ success: true });
});

// ---------------------------------------------------------- uploads (admin)
// POST /api/notes/upload  (multipart field "file")
const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError("No file received", 400);
  const attachment = await uploadToCloudinary(req.file);
  res.status(201).json({ success: true, data: attachment });
});

// POST /api/notes/upload/discard  { publicId, resourceType }
// Removes a file that was uploaded in the editor but never saved to a note
const discardUpload = asyncHandler(async (req, res) => {
  const { publicId, resourceType } = req.body;
  if (!publicId) throw new AppError("publicId is required", 400);
  const inUse = await Note.exists({ "attachments.publicId": publicId });
  if (!inUse) await destroyAssets([{ publicId, resourceType }]);
  res.json({ success: true });
});

// GET /api/notes/stats (admin)
const stats = asyncHandler(async (req, res) => {
  const [total, published] = await Promise.all([Note.countDocuments(), Note.countDocuments({ isPublished: true })]);
  res.json({ success: true, data: { total, published, drafts: total - published } });
});

module.exports = { listNotes, getNote, createNote, updateNote, publishNote, deleteNote, uploadFile, discardUpload, stats };