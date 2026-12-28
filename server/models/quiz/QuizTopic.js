const mongoose = require("mongoose");

const quizTopicSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "QuizCourse", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("QuizTopic", quizTopicSchema);
