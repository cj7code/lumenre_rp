const Quiz = require('../../models/quiz/Quiz');
const Course = require('../../models/quiz/QuizCourse');
const Topic = require('../../models/quiz/QuizTopic');
const Attempt = require('../../models/quiz/QuizAttempt');
const Student = require('../../models/Student');
const Note = require('../../models/Note');
const { buildHome, buildCourse } = require('../../utils/quiz/studentStats');
const { cleanTitle } = require('../../utils/quiz/publicQuiz');
const { logActivity } = require('../../utils/quiz/activity');

// Only published quizzes that are open to everyone or to this student's batch
const visibleFilter = (user) => ({
  isPublished: true,
  $or: [{ batches: { $size: 0 } }, { batches: { $exists: false } }, ...(user.batch ? [{ batches: user.batch }] : [])],
});

// Published notes visible to this student (open to all, or to their batch)
const noteVisibleFilter = (user) => ({
  isPublished: true,
  $or: [{ batches: { $size: 0 } }, ...(user.batch ? [{ batches: user.batch }] : [])],
});

// GET /api/student/home
const home = async (req, res) => {
  const quizzes = await Quiz.find(visibleFilter(req.user))
    .select('title description course topic questionCount source googleFormUrl timeLimitMinutes passPercentage createdAt')
    .sort({ createdAt: -1 })
    .lean();

  // A course shows up if it has visible quizzes OR visible notes/slides,
  // so a course that only holds study material is still reachable.
  const noteCourseIds = (await Note.distinct('course', { ...noteVisibleFilter(req.user), course: { $ne: null } })).map(String);

  // A brand-new course that has no quizzes or notes yet is shown too, so students
  // see it the moment you create it. A course whose content is only drafts (or only
  // for another batch) stays hidden.
  const [everyCourse, quizCourses, noteCourses] = await Promise.all([
    Course.find().select('_id').lean(),
    Quiz.distinct('course'),
    Note.distinct('course', { course: { $ne: null } }),
  ]);
  const hasContent = new Set([...quizCourses, ...noteCourses].filter(Boolean).map(String));
  const emptyCourseIds = everyCourse.map((c) => String(c._id)).filter((id) => !hasContent.has(id));

  const courseIds = [...new Set([...quizzes.map((q) => String(q.course)), ...noteCourseIds, ...emptyCourseIds])];
  const [courses, topics, attempts, recent, higher, studentCount] = await Promise.all([
    Course.find({ _id: { $in: courseIds } }).sort({ name: 1 }).lean(),
    Topic.find({ course: { $in: courseIds } }).sort({ name: 1 }).lean(),
    Attempt.find({ student: req.user._id }).select('quiz percentage passed createdAt submittedAt').sort({ createdAt: -1 }).lean(),
    Attempt.find({ student: req.user._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('quiz percentage passed score maxScore submittedAt createdAt')
      .populate({ path: 'quiz', select: 'title course', populate: { path: 'course', select: 'name' } })
      .lean(),
    Student.countDocuments({ isDeleted: false, isActive: true, points: { $gt: req.user.points || 0 } }),
    Student.countDocuments({ isDeleted: false, isActive: true }),
  ]);

  const data = buildHome({ quizzes, courses, topics, attempts, rank: higher + 1, studentCount });
  const cleanRecent = recent.map((a) => (a.quiz ? { ...a, quiz: { ...a.quiz, title: cleanTitle(a.quiz.title) } } : a));
  res.json({
    ...data,
    recent: cleanRecent,
    // dates of recent attempts, used for the weekly activity strip
    activity: attempts.slice(0, 120).map((a) => a.submittedAt || a.createdAt),
    user: {
      name: req.user.fullName, program: req.user.programme, batch: req.user.batch,
      points: req.user.points || 0, badges: req.user.badges || [],
      currentStreak: req.user.currentStreak || 0, longestStreak: req.user.longestStreak || 0,
    },
  });
};

// GET /api/student/courses/:id
const courseDetail = async (req, res) => {
  const course = await Course.findById(req.params.id).lean();
  if (!course) return res.status(404).json({ message: 'Course not found' });

  const [quizzes, topics] = await Promise.all([
    Quiz.find({ ...visibleFilter(req.user), course: course._id })
      .select('title description course topic source googleFormUrl questionCount timeLimitMinutes passPercentage createdAt')
      .populate('topic', 'name').sort({ createdAt: -1 }).lean(),
    Topic.find({ course: course._id }).sort({ name: 1 }).lean(),
  ]);

  const attempts = await Attempt.find({ student: req.user._id, quiz: { $in: quizzes.map((q) => q._id) } })
    .select('quiz percentage passed createdAt submittedAt')
    .sort({ createdAt: -1 })
    .lean();

  logActivity('COURSE_VIEWED', req, { courseId: course._id, name: course.name });
  res.json(buildCourse({ course, topics, quizzes, attempts }));
};

module.exports = { home, courseDetail };