const Attempt = require('../../models/quiz/QuizAttempt');
const Question = require('../../models/quiz/QuizQuestion');
const Quiz = require('../../models/quiz/Quiz');
const Student = require('../../models/Student');
const { gradeAnswer } = require('../../utils/quiz/grading');
const { studentQuiz, cleanTitle } = require('../../utils/quiz/publicQuiz');
const { logActivity } = require('../../utils/quiz/activity');
const { applyActivity } = require('../../utils/quiz/streak');
const { canAccessQuiz } = require('../../utils/quiz/access');
const { publicStudent } = require('./analyticsController');

// POST /api/attempts/:quizId/submit
// body: { startedAt, answers: [{questionId, response}] }
const submitAttempt = async (req, res) => {
  const { quizId } = req.params;
  const { startedAt, answers } = req.body;
  if (!Array.isArray(answers)) return res.status(400).json({ message: 'Answers are required' });

  const quiz = await Quiz.findById(quizId);
  if (!quiz || !quiz.isPublished || !canAccessQuiz(quiz, req.user)) {
    return res.status(404).json({ message: 'Quiz not available' });
  }

  const questionIds = answers.map((a) => a.questionId);
  const questions = await Question.find({ _id: { $in: questionIds } });
  const qMap = new Map(questions.map((q) => [String(q._id), q]));

  let score = 0;
  let maxScore = 0;
  const gradedAnswers = [];

  for (const a of answers) {
    const question = qMap.get(String(a.questionId));
    if (!question) continue;
    const result = gradeAnswer(question, a.response);
    score += result.pointsAwarded;
    maxScore += result.pointsPossible;
    gradedAnswers.push({
      question: question._id,
      type: question.type,
      response: a.response,
      ...result,
    });
  }

  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0;
  const passed = percentage >= (quiz.passPercentage || 50);
  const timeTakenSeconds = startedAt ? Math.round((Date.now() - new Date(startedAt).getTime()) / 1000) : undefined;

  const attempt = await Attempt.create({
    student: req.user._id,
    quiz: quiz._id,
    answers: gradedAnswers,
    score,
    maxScore,
    percentage,
    passed,
    startedAt,
    submittedAt: new Date(),
    timeTakenSeconds,
  });

  // Simple gamification: points + streak-style badges
  const pointsEarned = Math.round(score);
  const student = await Student.findById(req.user._id);
  student.points = (student.points || 0) + pointsEarned;
  if (percentage === 100 && !student.badges.includes('Perfect Score')) {
    student.badges.push('Perfect Score');
  }
  const attemptCount = await Attempt.countDocuments({ student: student._id });
  if (attemptCount === 1 && !student.badges.includes('First Quiz Completed')) {
    student.badges.push('First Quiz Completed');
  }
  const { streak } = applyActivity(student);
  if (streak >= 7 && !student.badges.includes('7-Day Streak')) student.badges.push('7-Day Streak');
  if (streak >= 30 && !student.badges.includes('30-Day Streak')) student.badges.push('30-Day Streak');
  await student.save();

  logActivity('QUIZ_SUBMITTED', req, { quizId: quiz._id, score, maxScore, percentage, passed });

  res.status(201).json({ attempt, pointsEarned, badges: student.badges, streak: student.currentStreak });
};

// Student's own history
const myAttempts = async (req, res) => {
  const attempts = await Attempt.find({ student: req.user._id })
    .populate({ path: 'quiz', select: 'title course topic', populate: [{ path: 'course', select: 'name' }, { path: 'topic', select: 'name' }] })
    .sort({ createdAt: -1 });
  const out = attempts.map((a) => {
    const o = a.toObject();
    if (o.quiz) o.quiz = { ...o.quiz, title: cleanTitle(o.quiz.title) };
    return o;
  });
  res.json({ attempts: out });
};

const getAttempt = async (req, res) => {
  const attempt = await Attempt.findById(req.params.id).populate('quiz').populate({ path: 'answers.question' });
  if (!attempt) return res.status(404).json({ message: 'Attempt not found' });
  if (req.user.role !== 'admin' && String(attempt.student) !== String(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }
  if (req.user.role !== 'admin') {
    const o = attempt.toObject();
    if (o.quiz) o.quiz = studentQuiz(o.quiz);
    return res.json({ attempt: o });
  }
  res.json({ attempt });
};

// Admin: all attempts for a quiz (grade book)
const quizAttempts = async (req, res) => {
  const attempts = await Attempt.find({ quiz: req.params.quizId })
    .populate('student', 'fullName studentId batch programme')
    .sort({ createdAt: -1 });
  res.json({
    attempts: attempts.map((a) => {
      const o = a.toObject();
      if (a.student && a.student.fullName !== undefined) o.student = publicStudent(a.student);
      return o;
    }),
  });
};

// ---------------------------------------------------------------------------
// Admin: fix marks when the system got something wrong
// ---------------------------------------------------------------------------
const round2 = (n) => Math.round(n * 100) / 100;

const recompute = (attempt, quiz) => {
  const score = attempt.answers.reduce((s, a) => s + (a.pointsAwarded || 0), 0);
  const maxScore = attempt.answers.reduce((s, a) => s + (a.pointsPossible || 0), 0);
  attempt.score = round2(score);
  attempt.maxScore = round2(maxScore);
  attempt.percentage = maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0;
  attempt.passed = attempt.percentage >= (quiz.passPercentage || 50);
};

// Keep the student's XP in step with the corrected score
const syncStudentPoints = async (studentId, oldScore, newScore) => {
  const delta = Math.round(newScore) - Math.round(oldScore);
  if (!delta) return;
  const s = await Student.findById(studentId);
  if (!s) return;
  s.points = Math.max(0, (s.points || 0) + delta);
  await s.save();
};

// PATCH /api/quiz/attempts/:id/adjust
// body: { answers: [{ question, pointsAwarded }], note }
// Sets the marks for the listed questions by hand (full marks counts as correct).
const adjustAttempt = async (req, res) => {
  const attempt = await Attempt.findById(req.params.id);
  if (!attempt) return res.status(404).json({ message: 'Attempt not found' });
  const quiz = await Quiz.findById(attempt.quiz).select('passPercentage');
  const before = attempt.score;

  const edits = new Map((req.body.answers || []).map((a) => [String(a.question), Number(a.pointsAwarded)]));
  attempt.answers.forEach((a) => {
    const value = edits.get(String(a.question));
    if (value === undefined || !Number.isFinite(value)) return;
    const pts = round2(Math.min(Math.max(value, 0), a.pointsPossible || 0));
    a.pointsAwarded = pts;
    a.isCorrect = pts >= (a.pointsPossible || 0);
    a.isAutoGraded = false;
    a.manualOverride = true;
  });

  recompute(attempt, quiz || {});
  if (typeof req.body.note === 'string') attempt.adminNote = req.body.note.slice(0, 500);
  attempt.adjustedAt = new Date();
  await attempt.save();
  await syncStudentPoints(attempt.student, before, attempt.score);

  logActivity('ATTEMPT_ADJUSTED', req, { quizId: attempt.quiz, from: before, to: attempt.score });
  res.json({ attempt });
};

// POST /api/quiz/quizzes/:quizId/regrade
// After correcting a question's answer or points, mark every existing attempt
// again against the current questions. Marks set by hand are kept.
const regradeQuiz = async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId).select('passPercentage');
  if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

  const questions = await Question.find({ quiz: quiz._id }).lean();
  const byId = new Map(questions.map((q) => [String(q._id), q]));
  const attempts = await Attempt.find({ quiz: quiz._id });

  let changed = 0;
  for (const attempt of attempts) {
    const before = attempt.score;
    attempt.answers.forEach((a) => {
      if (a.manualOverride || a.type === 'essay') return;
      const q = byId.get(String(a.question));
      if (!q) return;
      try {
        const r = gradeAnswer(q, a.response);
        a.isCorrect = r.isCorrect;
        a.pointsAwarded = r.pointsAwarded;
        a.pointsPossible = r.pointsPossible;
        a.feedback = r.feedback;
      } catch { /* leave this answer as it was */ }
    });
    recompute(attempt, quiz);
    if (attempt.isModified()) {
      await attempt.save();
      await syncStudentPoints(attempt.student, before, attempt.score);
      if (before !== attempt.score) changed += 1;
    }
  }

  logActivity('QUIZ_REGRADED', req, { quizId: quiz._id, attempts: attempts.length, changed });
  res.json({ attempts: attempts.length, changed });
};

module.exports = {
  adjustAttempt, regradeQuiz, submitAttempt, myAttempts, getAttempt, quizAttempts };