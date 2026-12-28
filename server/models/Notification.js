const mongoose = require('mongoose');

/**
 * A notification an admin chose to send. Nothing is notified automatically:
 * it is created when the admin answers "Notify students" when publishing, or
 * writes an announcement.
 */
const notificationSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['note', 'video', 'quiz', 'announcement'], required: true },
    refId: { type: mongoose.Schema.Types.ObjectId, default: null },   // the note / video / quiz it is about
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, trim: true, maxlength: 300, default: '' },
    link: { type: String, default: '' },                              // where it leads inside the app
    batches: [{ type: String, trim: true }],                          // empty = every student
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);