const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'QuizQuestion', required: true },
    type: String,
    // raw student response, shape depends on question type:
    // mcq/true_false: { selectedKey }
    // multi_select:   { selectedKeys: [] }
    // fill_blank:     { blankAnswers: [] }
    // matching:       { matches: [{promptKey, optionKey}] }
    // essay:          { essayText }
    response: mongoose.Schema.Types.Mixed,

    isAutoGraded: { type: Boolean, default: true },
    manualOverride: { type: Boolean, default: false }, // marks set by hand; never overwritten by re-grading
    isCorrect: { type: Boolean }, // undefined for essay
    pointsAwarded: { type: Number, default: 0 },
    pointsPossible: { type: Number, default: 0 },
    feedback: { type: String }, // explanation + (if wrong) the correct answer
  },
  { _id: false }
);

const attemptSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    answers: [answerSchema],

    score: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    adminNote: { type: String, default: '' },          // why the admin changed the marks
    adjustedAt: { type: Date },
    passed: { type: Boolean, default: false },

    startedAt: { type: Date, default: Date.now },
    submittedAt: { type: Date },
    timeTakenSeconds: { type: Number },

    // Used when a quiz's source is a Google Form: admin enters the score manually
    // so that ALL grades still live inside this app.
    isManuallyGraded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

attemptSchema.index({ student: 1, quiz: 1 });

module.exports = mongoose.model('QuizAttempt', attemptSchema);