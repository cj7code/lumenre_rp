const Quiz = require('../../models/quiz/Quiz');
const Course = require('../../models/quiz/QuizCourse');
const Topic = require('../../models/quiz/QuizTopic');
const Student = require('../../models/Student');
const { buildModules } = require('../../utils/quiz/studentStats');

/*
  GET /api/public/landing   (no login required)
  A safe, read-only preview of what the platform teaches, for the public landing page.
  Only published quizzes that are open to everyone (no batch restriction) are included,
  and only titles / counts are exposed — never questions or answers.
*/
const landing = async (req, res) => {
  const quizzes = await Quiz.find({
    isPublished: true,
    $or: [{ batches: { $size: 0 } }, { batches: { $exists: false } }],
  })
    .select('title course topic questionCount source timeLimitMinutes createdAt')
    .sort({ createdAt: 1 })
    .lean();

  const courseIds = [...new Set(quizzes.map((q) => String(q.course)))];
  const [courses, topics, learners] = await Promise.all([
    Course.find({ _id: { $in: courseIds } }).sort({ name: 1 }).lean(),
    Topic.find({ course: { $in: courseIds } }).sort({ name: 1 }).lean(),
    Student.countDocuments({ isDeleted: false, isActive: true }),
  ]);

  const none = new Map();
  const cards = courses.slice(0, 8).map((c) => {
    const qs = quizzes.filter((q) => String(q.course) === String(c._id));
    const modules = buildModules(qs, topics.filter((t) => String(t.course) === String(c._id)), none).map((m) => ({
      name: m.name,
      quizzes: m.quizzes.slice(0, 12).map((i) => ({
        title: i.title, questionCount: i.questionCount, timeLimitMinutes: i.timeLimitMinutes, external: i.source === 'google_form',
      })),
      total: m.total,
    }));
    return {
      _id: c._id, name: c.name, description: c.description || '',
      quizCount: qs.length, questionCount: qs.reduce((n, q) => n + (q.questionCount || 0), 0),
      modules,
    };
  });

  res.set('Cache-Control', 'public, max-age=60');
  res.json({
    stats: {
      courses: courses.length,
      quizzes: quizzes.length,
      questions: quizzes.reduce((n, q) => n + (q.questionCount || 0), 0),
      learners,
    },
    courses: cards,
  });
};

module.exports = { landing };
