const mongoose = require('mongoose');

/*
  Supported types:
  - mcq            : single correct answer from options
  - multi_select   : multiple correct answers from options
  - true_false     : options are fixed True/False
  - fill_blank     : "word completion" — text has one or more ___ blanks,
                      each blank can accept multiple correct spellings/synonyms
  - matching       : matchingOptions pool is intentionally LARGER than matchingPrompts
                      (distractors), student maps each prompt to one option
  - essay          : not auto-graded. Admin supplies a model answer that the
                      student reviews immediately after submitting, for self-study.
*/

const optionSchema = new mongoose.Schema(
  { key: String, text: String },
  { _id: false }
);

const blankSchema = new mongoose.Schema(
  {
    acceptableAnswers: [{ type: String, trim: true }], // case-insensitive match
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  { promptKey: String, optionKey: String },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    type: {
      type: String,
      enum: ['mcq', 'multi_select', 'true_false', 'fill_blank', 'matching', 'essay'],
      required: true,
    },
    text: { type: String, required: true }, // for fill_blank use ___ to mark each blank
    order: { type: Number, default: 0 },
    points: { type: Number, default: 1 },
    explanation: { type: String, trim: true }, // shown as feedback regardless of type

    // mcq / multi_select / true_false
    options: [optionSchema],
    correctOptionKeys: [String],

    // fill_blank
    blanks: [blankSchema],

    // matching
    matchingPrompts: [optionSchema], // the fewer items (questions)
    matchingOptions: [optionSchema], // the larger pool (options), includes distractors
    correctMatches: [matchSchema],

    // essay
    modelAnswer: { type: String, trim: true },

    tags: [{ type: String, trim: true }], // e.g. NCLEX category, difficulty, etc.
  },
  { timestamps: true }
);

module.exports = mongoose.model('QuizQuestion', questionSchema);
