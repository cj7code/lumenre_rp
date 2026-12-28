const Quiz = require('../../models/quiz/Quiz');
const Question = require('../../models/quiz/QuizQuestion');
const Attempt = require('../../models/quiz/QuizAttempt');
const { studentQuiz } = require('../../utils/quiz/publicQuiz');
const { logActivity } = require('../../utils/quiz/activity');
const { canAccessQuiz } = require('../../utils/quiz/access');

// ---- Admin: quiz CRUD ----

const createQuiz = async (req, res) => {
  const quiz = await Quiz.create({ ...req.body, createdBy: req.user._id, source: req.body.source || 'manual' });
  logActivity('QUIZ_CREATED', req, { quizId: quiz._id, title: quiz.title });
  res.status(201).json({ quiz });
};

const updateQuiz = async (req, res) => {
  const quiz = await Quiz.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ quiz });
};

const deleteQuiz = async (req, res) => {
  await Quiz.findByIdAndDelete(req.params.id);
  await Question.deleteMany({ quiz: req.params.id });
  res.json({ message: 'Quiz deleted' });
};

const publishQuiz = async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
  const count = await Question.countDocuments({ quiz: quiz._id });
  if (count === 0 && quiz.source !== 'google_form') {
    return res.status(400).json({ message: 'Add at least one question before publishing' });
  }
  quiz.isPublished = req.body.isPublished !== undefined ? req.body.isPublished : true;
  quiz.questionCount = count;
  await quiz.save();
  logActivity('QUIZ_PUBLISHED', req, { quizId: quiz._id, isPublished: quiz.isPublished });
  res.json({ quiz });
};

// Admin sees all quizzes; students see only published quizzes matching their batch
const listQuizzes = async (req, res) => {
  const filter = {};
  if (req.query.course) filter.course = req.query.course;
  if (req.query.topic) filter.topic = req.query.topic;

  if (req.user.role === 'student') {
    filter.isPublished = true;
    filter.$or = [
      { batches: { $size: 0 } },
      { batches: req.user.batch },
    ];
  }

  const quizzes = await Quiz.find(filter)
    .populate('course', 'name')
    .populate('topic', 'name')
    .sort({ createdAt: -1 });
  res.json({ quizzes: req.user.role === 'student' ? quizzes.map(studentQuiz) : quizzes });
};

const getQuiz = async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate('course', 'name').populate('topic', 'name');
  if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
  res.json({ quiz: req.user.role === 'student' ? studentQuiz(quiz) : quiz });
};

// ---- Admin: question bank management within a quiz ----

const addQuestion = async (req, res) => {
  const question = await Question.create({ ...req.body, quiz: req.params.quizId });
  await Quiz.findByIdAndUpdate(req.params.quizId, {
    $inc: { questionCount: 1 },
  });
  res.status(201).json({ question });
};

const bulkAddQuestions = async (req, res) => {
  const { questions } = req.body; // array, admin JSON upload or AI-generated
  const docs = questions.map((q) => ({ ...q, quiz: req.params.quizId }));
  const created = await Question.insertMany(docs);
  await Quiz.findByIdAndUpdate(req.params.quizId, { questionCount: created.length });
  res.status(201).json({ questions: created });
};

const updateQuestion = async (req, res) => {
  const question = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ question });
};

const deleteQuestion = async (req, res) => {
  const question = await Question.findByIdAndDelete(req.params.id);
  if (question) {
    const count = await Question.countDocuments({ quiz: question.quiz });
    await Quiz.findByIdAndUpdate(question.quiz, { questionCount: count });
  }
  res.json({ message: 'Question deleted' });
};

// Admin-facing: full questions incl. correct answers
const listQuestionsAdmin = async (req, res) => {
  const questions = await Question.find({ quiz: req.params.quizId }).sort({ order: 1, createdAt: 1 });
  res.json({ questions });
};

// Student-facing: strips correct answers before sending to the client
const listQuestionsForAttempt = async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz || !quiz.isPublished || !canAccessQuiz(quiz, req.user)) return res.status(404).json({ message: 'Quiz not available' });

  let questions = await Question.find({ quiz: req.params.quizId }).sort({ order: 1, createdAt: 1 });

  if (quiz.shuffleQuestions) questions = shuffle(questions);

  const safe = questions.map((q) => {
    const obj = q.toObject();
    delete obj.correctOptionKeys;
    delete obj.blanks; // acceptableAnswers hidden — student only sees blank count via text
    delete obj.correctMatches;
    delete obj.modelAnswer;
    delete obj.explanation;
    if (quiz.shuffleOptions && obj.options) obj.options = shuffle(obj.options);
    if (quiz.shuffleOptions && obj.matchingOptions) obj.matchingOptions = shuffle(obj.matchingOptions);
    return obj;
  });

  logActivity('QUIZ_STARTED', req, { quizId: quiz._id });
  res.json({ quiz: studentQuiz(quiz), questions: safe });
};

// ---- Google Form linked quizzes: admin manually enters a student's score ----
const recordManualGrade = async (req, res) => {
  const { studentId, score, maxScore } = req.body;
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz || quiz.source !== 'google_form') {
    return res.status(400).json({ message: 'This endpoint is only for Google Form quizzes' });
  }
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0;
  const attempt = await Attempt.findOneAndUpdate(
    { student: studentId, quiz: quiz._id },
    {
      student: studentId,
      quiz: quiz._id,
      score,
      maxScore,
      percentage,
      passed: percentage >= quiz.passPercentage,
      isManuallyGraded: true,
      submittedAt: new Date(),
      answers: [],
    },
    { upsert: true, new: true }
  );
  logActivity('MANUAL_GRADE_RECORDED', req, { quizId: quiz._id, studentId, score, maxScore });
  res.json({ attempt });
};

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

module.exports = {
  createQuiz, updateQuiz, deleteQuiz, publishQuiz, listQuizzes, getQuiz,
  addQuestion, bulkAddQuestions, updateQuestion, deleteQuestion,
  listQuestionsAdmin, listQuestionsForAttempt, recordManualGrade,
};
