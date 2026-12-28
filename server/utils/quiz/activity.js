/**
 * Bridges the quiz platform's activity logging into the results
 * portal's existing logs, so admins have ONE place to look:
 *   - student actions  -> StudentActivity  ("Student Activity" page)
 *   - admin actions    -> AuditLog         ("Audit Logs" page)
 *
 * Fire-and-forget: never blocks or breaks a response.
 */
const StudentActivity = require("../../models/StudentActivity");
const AuditLog = require("../../models/AuditLog");

const LABELS = {
  QUIZ_STARTED: "Started a quiz",
  QUIZ_SUBMITTED: "Submitted a quiz",
  COURSE_VIEWED: "Opened a course",
  COURSE_CREATED: "Created quiz course",
  TOPIC_CREATED: "Created quiz topic",
  QUIZ_CREATED: "Created quiz",
  QUIZ_PUBLISHED: "Changed quiz publish status",
  QUIZ_IMPORTED_FROM_PASTE: "Imported quiz from pasted text",
  AI_QUIZ_GENERATED: "Generated quiz with AI",
  MANUAL_GRADE_RECORDED: "Recorded a manual quiz grade",
  NOTE_CREATED: "Created note",
  NOTE_UPDATED: "Updated note",
  NOTE_DELETED: "Deleted note",
  NOTE_PUBLISHED: "Changed note publish status",
  NOTE_VIEWED: "Opened a note",
};

const describe = (action, details = {}) => {
  const base = LABELS[action] || action;
  const extra = details.title || details.name || details.subject;
  return extra ? `${base}: ${extra}` : base;
};

const logActivity = (action, req, details = {}) => {
  const user = req.user;
  if (!user) return;
  const description = describe(action, details);

  const job =
    user.role === "admin"
      ? AuditLog.create({
          admin: user._id,
          action,
          description,
          targetId: details.quizId || details.courseId || details.topicId || undefined,
        })
      : StudentActivity.create({ student: user._id, action, description });

  job.catch((err) => console.error("Activity log failed:", err.message));
};

module.exports = { logActivity };
