const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'QuizCourse', required: true },
    topic: { type: mongoose.Schema.Types.ObjectId, ref: 'QuizTopic' }, // optional
    description: { type: String, trim: true }, // shown to students
    internalNotes: { type: String, trim: true }, // admin-only, never sent to students

    source: {
      type: String,
      enum: ['manual', 'ai_generated', 'google_form'],
      default: 'manual',
    },
    googleFormUrl: { type: String, trim: true }, // used only when source = google_form

    questionCount: { type: Number, default: 0 }, // batch size: 10, 20, 30, 50...
    timeLimitMinutes: { type: Number, default: 0 }, // 0 = untimed
    shuffleQuestions: { type: Boolean, default: true },
    shuffleOptions: { type: Boolean, default: true },
    passPercentage: { type: Number, default: 50 },

    batches: [{ type: String, trim: true }], // which student batches can access it, empty = all
    isPublished: { type: Boolean, default: false },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Quiz', quizSchema);
