const Attempt = require('../../models/quiz/QuizAttempt');
const Student = require('../../models/Student');
const Quiz = require('../../models/quiz/Quiz');
const mongoose = require('mongoose');

// Shape a Student the way the quiz screens expect it
const publicStudent = (s) => ({
  _id: s._id, name: s.fullName, studentId: s.studentId, batch: s.batch, program: s.programme,
});

// High-level dashboard numbers for admin
const overview = async (req, res) => {
  const [studentCount, quizCount, attemptCount, agg] = await Promise.all([
    Student.countDocuments({ isDeleted: false }),
    Quiz.countDocuments(),
    Attempt.countDocuments(),
    Attempt.aggregate([
      { $group: { _id: null, avgPercentage: { $avg: '$percentage' }, passRate: { $avg: { $cond: ['$passed', 1, 0] } } } },
    ]),
  ]);

  res.json({
    studentCount,
    quizCount,
    attemptCount,
    avgPercentage: Math.round((agg[0]?.avgPercentage || 0) * 100) / 100,
    passRate: Math.round((agg[0]?.passRate || 0) * 10000) / 100,
  });
};

// Performance broken down per quiz — helps admin see which quizzes/topics are hardest
const byQuiz = async (req, res) => {
  const rows = await Attempt.aggregate([
    {
      $group: {
        _id: '$quiz',
        attempts: { $sum: 1 },
        avgPercentage: { $avg: '$percentage' },
        passRate: { $avg: { $cond: ['$passed', 1, 0] } },
      },
    },
    { $sort: { avgPercentage: 1 } },
  ]);

  const quizIds = rows.map((r) => r._id);
  const quizzes = await Quiz.find({ _id: { $in: quizIds } }).select('title course topic').populate('course', 'name').populate('topic', 'name');
  const quizMap = new Map(quizzes.map((q) => [String(q._id), q]));

  res.json({
    rows: rows.map((r) => ({
      quiz: quizMap.get(String(r._id)),
      attempts: r.attempts,
      avgPercentage: Math.round(r.avgPercentage * 100) / 100,
      passRate: Math.round(r.passRate * 10000) / 100,
    })),
  });
};

// Per-student performance — helps admin spot students who are struggling
const byStudent = async (req, res) => {
  const rows = await Attempt.aggregate([
    {
      $group: {
        _id: '$student',
        attempts: { $sum: 1 },
        avgPercentage: { $avg: '$percentage' },
        passRate: { $avg: { $cond: ['$passed', 1, 0] } },
      },
    },
    { $sort: { avgPercentage: 1 } },
  ]);

  const studentIds = rows.map((r) => r._id);
  const students = await Student.find({ _id: { $in: studentIds } }).select('fullName studentId batch programme');
  const sMap = new Map(students.map((s) => [String(s._id), publicStudent(s)]));

  res.json({
    rows: rows.map((r) => ({
      student: sMap.get(String(r._id)),
      attempts: r.attempts,
      avgPercentage: Math.round(r.avgPercentage * 100) / 100,
      passRate: Math.round(r.passRate * 10000) / 100,
    })),
  });
};

// Leaderboard (top points) — motivational, students can see this too
const leaderboard = async (req, res) => {
  const top = await Student.find({ isDeleted: false, isActive: true })
    .select('fullName points badges batch')
    .sort({ points: -1 })
    .limit(20);
  res.json({ leaderboard: top.map((s) => ({ _id: s._id, name: s.fullName, points: s.points || 0, badges: s.badges || [], batch: s.batch })) });
};

module.exports = { overview, byQuiz, byStudent, leaderboard, publicStudent };
