/**
 * ==========================================================
 * Notifications (the student bell) - sent ON PURPOSE
 * ----------------------------------------------------------
 * Admins decide what students are notified about:
 *   - when publishing a note, video or quiz they are asked
 *     "Notify students?" and may say no
 *   - or they write an announcement
 * Nothing is sent automatically, so edits and tweaks stay quiet.
 *
 * The only automatic one is "Your results are ready", because
 * releasing results is itself the announcement.
 * ==========================================================
 */
const Notification = require('../../models/Notification');
const Note = require('../../models/Note');
const Quiz = require('../../models/quiz/Quiz');
const CourseVideo = require('../../models/quiz/CourseVideo');
const ResultSlip = require('../../models/ResultSlip');
const NotificationState = require('../../models/NotificationState');
const AppError = require('../../utils/AppError');

const DAYS = 30;
const MAX = 30;
const ms = (d) => new Date(d).getTime();

const forBatch = (user) => ({
  $or: [{ batches: { $size: 0 } }, { batches: { $exists: false } }, ...(user.batch ? [{ batches: user.batch }] : [])],
});

const cleanBatches = (l = []) => [...new Set((Array.isArray(l) ? l : []).map((b) => String(b).trim()).filter(Boolean))];
const internalLink = (l) => (typeof l === 'string' && /^\/(?!\/)[\w\-./?=&%#]*$/.test(l) ? l : '');

// ---------------------------------------------------------------- student
// GET /api/quiz/notifications
const list = async (req, res) => {
  const user = req.user;
  const since = new Date(Date.now() - DAYS * 24 * 3600 * 1000);

  const [sent, slips, state] = await Promise.all([
    Notification.find({ createdAt: { $gte: since }, ...forBatch(user) }).sort({ createdAt: -1 }).limit(MAX).lean(),
    ResultSlip.find({ student: user._id, released: true, updatedAt: { $gte: since } }).select('academicYear year semester updatedAt').sort({ updatedAt: -1 }).limit(10).lean(),
    NotificationState.findOne({ student: user._id }).lean(),
  ]);

  const items = sent.map((n) => ({ id: `n:${n._id}`, type: n.kind, title: n.title, body: n.body, link: n.link || '/student', at: n.createdAt }));
  slips.forEach((s) => {
    items.push({ id: `result:${s._id}:${ms(s.updatedAt)}`, type: 'result', title: 'Your results are ready', body: `Year ${s.year} · Semester ${s.semester} · ${s.academicYear}`, link: `/student/results?slip=${s._id}`, at: s.updatedAt });
  });

  items.sort((a, b) => ms(b.at) - ms(a.at));
  const readAt = state?.readAt ? ms(state.readAt) : 0;
  const readIds = new Set(state?.readIds || []);
  const out = items.slice(0, MAX).map((i) => ({ ...i, unread: ms(i.at) > readAt && !readIds.has(i.id) }));
  res.json({ items: out, unread: out.filter((i) => i.unread).length });
};

// POST /api/quiz/notifications/read   { id }  or  { all: true }
const markRead = async (req, res) => {
  const { id, all } = req.body || {};
  if (all) {
    await NotificationState.findOneAndUpdate({ student: req.user._id }, { $set: { readAt: new Date(), readIds: [] } }, { upsert: true });
  } else if (id) {
    await NotificationState.findOneAndUpdate({ student: req.user._id }, { $push: { readIds: { $each: [String(id)], $slice: -200 } } }, { upsert: true });
  }
  res.json({ success: true });
};

// ------------------------------------------------------------------ admin
// POST /api/quiz/notifications
//   { kind: 'note'|'video'|'quiz', refId, title? }          about something just published
//   { kind: 'announcement', title, message?, link?, batches? }
const create = async (req, res) => {
  const { kind, refId } = req.body;
  let data;

  if (kind === 'note') {
    const note = await Note.findById(refId).populate('course', 'name').lean();
    if (!note) throw new AppError('Note not found', 404);
    data = { title: req.body.title || 'New note', body: [note.title, note.course?.name].filter(Boolean).join(' · '), link: `/student/notes/${note._id}`, batches: note.batches };
  } else if (kind === 'video') {
    const v = await CourseVideo.findById(refId).populate('course', 'name').lean();
    if (!v) throw new AppError('Video not found', 404);
    data = { title: req.body.title || 'New video', body: [v.title, v.course?.name].filter(Boolean).join(' · '), link: `/learn/courses/${v.course?._id}?tab=videos`, batches: v.batches };
  } else if (kind === 'quiz') {
    const q = await Quiz.findById(refId).populate('course', 'name').lean();
    if (!q) throw new AppError('Quiz not found', 404);
    data = { title: req.body.title || 'Quiz available', body: [q.title, q.course?.name].filter(Boolean).join(' · '), link: `/learn/quiz/${q._id}`, batches: q.batches };
  } else if (kind === 'announcement') {
    const title = String(req.body.title || '').trim();
    if (!title) throw new AppError('Give the announcement a title.', 400);
    data = { title, body: String(req.body.message || '').trim().slice(0, 300), link: internalLink(req.body.link), batches: cleanBatches(req.body.batches) };
  } else {
    throw new AppError('Unknown notification type.', 400);
  }

  // Notifying twice in a row about the same thing replaces the earlier one
  if (refId) await Notification.deleteMany({ kind, refId, createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) } });

  const n = await Notification.create({ kind, refId: refId || null, ...data, batches: cleanBatches(data.batches), createdBy: req.user._id });
  res.status(201).json({ notification: n });
};

// GET /api/quiz/notifications/sent
const sent = async (req, res) => {
  res.json({ notifications: await Notification.find().sort({ createdAt: -1 }).limit(100).lean() });
};

// DELETE /api/quiz/notifications/:id   (disappears from students' bells)
const remove = async (req, res) => {
  const n = await Notification.findByIdAndDelete(req.params.id);
  if (!n) throw new AppError('Notification not found', 404);
  res.json({ success: true });
};

module.exports = { list, markRead, create, sent, remove };