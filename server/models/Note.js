const mongoose = require("mongoose");

/**
 * Study note written by an admin and read by students.
 * - body is Markdown (rendered safely on the client)
 * - attachments are files uploaded to Cloudinary (images, PDF, PowerPoint, Word)
 */
const attachmentSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["image", "pdf", "slides", "doc"], required: true },
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    resourceType: { type: String, enum: ["image", "raw"], default: "image" },
    size: { type: Number, default: 0 },
    mimeType: { type: String, default: "" },
  },
  { _id: true }
);

const noteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    summary: { type: String, trim: true, maxlength: 400, default: "" },
    body: { type: String, default: "", maxlength: 100000 },

    // Optional link to a quiz course (subject) so notes sit next to practice quizzes
    course: { type: mongoose.Schema.Types.ObjectId, ref: "QuizCourse", default: null },

    // Optional: the topic whose review quizzes are shown at the END of this note,
    // so students study first and then test themselves
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "QuizTopic", default: null },

    attachments: [attachmentSchema],

    // Empty = visible to every student; otherwise only students in these batches
    batches: [{ type: String, trim: true }],

    // What students see in the left menu of the reader
    menu: {
      showIntro: { type: Boolean, default: true },   // "Introduction" entry
      showFiles: { type: Boolean, default: true },   // "Slides & files" entry
      showQuiz: { type: Boolean, default: true },    // "Review quiz" entry
      // Section titles that are NOT listed on the left. Their content is shown
      // inside the section that comes before them.
      hidden: [{ type: String }],
    },

    isPublished: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: true }
);

noteSchema.index({ isPublished: 1, pinned: -1, updatedAt: -1 });

module.exports = mongoose.model("Note", noteSchema);