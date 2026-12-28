const mongoose = require('mongoose');

// A video for a course (optionally for one unit/topic of it).
//   kind "link"   -> a YouTube / Vimeo / Google Drive / any https link
//   kind "upload" -> a video file stored on Cloudinary
const courseVideoSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'QuizCourse', required: true },
    topic: { type: mongoose.Schema.Types.ObjectId, ref: 'QuizTopic', default: null },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 600, default: '' },
    kind: { type: String, enum: ['link', 'upload'], required: true },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },   // uploads only (for deleting the file)
    size: { type: Number, default: 0 },
    batches: [{ type: String, trim: true }],
    isPublished: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CourseVideo', courseVideoSchema);