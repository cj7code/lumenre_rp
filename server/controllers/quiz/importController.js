const Quiz = require('../../models/quiz/Quiz');
const Question = require('../../models/quiz/QuizQuestion');
const { parseQuizText } = require('../../utils/quiz/quizImportParser');
const { logActivity } = require('../../utils/quiz/activity');

// POST /api/quizzes/import/preview  { text }
// Parses + validates only; nothing is saved.
const previewImport = async (req, res) => {
  try {
    const result = parseQuizText(req.body.text);
    res.json(result);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// POST /api/quizzes/import
// { text, title, courseId, topicId, timeLimitMinutes, passPercentage, batches, skipInvalid }
// Saves as an UNPUBLISHED draft. Admin reviews/edits, then publishes.
const importQuiz = async (req, res) => {
  const { text, title, courseId, topicId, timeLimitMinutes, passPercentage, batches, skipInvalid } = req.body;
  if (!courseId) return res.status(400).json({ message: 'Please choose a course.' });

  let parsed;
  try {
    parsed = parseQuizText(text);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  if (parsed.errors.length && !skipInvalid) {
    return res.status(400).json({ message: 'Some questions have problems. Fix them in the AI chat, or choose to skip invalid ones.', errors: parsed.errors });
  }
  if (parsed.questions.length === 0) {
    return res.status(400).json({ message: 'No valid questions to import.', errors: parsed.errors });
  }

  const quiz = await Quiz.create({
    title: title || parsed.title || 'Untitled quiz',
    course: courseId,
    topic: topicId || undefined,
    description: '',
    internalNotes: 'Imported from an AI chat. Review each question before publishing.',
    source: 'ai_generated',
    isPublished: false,
    timeLimitMinutes: Number(timeLimitMinutes) || 0,
    passPercentage: Number(passPercentage) || 50,
    batches: Array.isArray(batches) ? batches : [],
    createdBy: req.user._id,
  });

  const docs = parsed.questions.map(({ _sourceIndex, ...q }, i) => ({ ...q, quiz: quiz._id, order: i }));
  const created = await Question.insertMany(docs);
  quiz.questionCount = created.length;
  await quiz.save();

  logActivity('QUIZ_IMPORTED_FROM_PASTE', req, { quizId: quiz._id, imported: created.length, skipped: parsed.total - created.length });
  res.status(201).json({ quiz, imported: created.length, skipped: parsed.total - created.length, errors: parsed.errors });
};

module.exports = { previewImport, importQuiz };
