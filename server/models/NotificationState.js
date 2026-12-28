const mongoose = require('mongoose');

// What a student has already read. The notifications themselves are built from
// the content (notes, videos, quizzes, released results); only this is stored.
const notificationStateSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, unique: true },
    readAt: { type: Date, default: null },     // everything before this is read
    readIds: [{ type: String }],               // individually opened items
  },
  { timestamps: true }
);

module.exports = mongoose.model('NotificationState', notificationStateSchema);