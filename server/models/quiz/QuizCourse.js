const mongoose = require("mongoose");

// Quiz-platform course (subject), e.g. "Medical-Surgical Nursing".
// Named QuizCourse to stay separate from Lumenre's academic Course model.
const quizCourseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("QuizCourse", quizCourseSchema);
