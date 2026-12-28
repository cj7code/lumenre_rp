/**
 * ==========================================================
 * routes/quiz/index.js
 * ----------------------------------------------------------
 * Quiz platform API, mounted at /api/quiz
 *
 *   /api/quiz/public/landing        (no login)
 *   /api/quiz/student/*             student home + course pages
 *   /api/quiz/courses, /topics      quiz subjects (admin manages)
 *   /api/quiz/quizzes/*             quizzes + questions + import
 *   /api/quiz/attempts/*            submit + review attempts
 *   /api/quiz/analytics/*           admin analytics + leaderboard
 *   /api/quiz/ai/generate-quiz      admin AI draft (needs API key)
 *   /api/quiz/notifications         student bell: new notes, videos, quizzes, results
 *   /api/quiz/videos                course videos: links or uploads
 *   /api/quiz/ai/import-questions   admin: Word questions -> draft with answers (needs API key)
 *
 * Auth is the platform-wide JWT (Student ID + Full Name login for
 * students, email + password for admins) from authMiddleware.
 * ==========================================================
 */

const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../../middleware/authMiddleware");
const asyncH = require("../../middleware/asyncHandler");

const course = require("../../controllers/quiz/courseController");
const quiz = require("../../controllers/quiz/quizController");
const imp = require("../../controllers/quiz/importController");
const attempt = require("../../controllers/quiz/attemptController");
const analytics = require("../../controllers/quiz/analyticsController");
const ai = require("../../controllers/quiz/aiController");
const student = require("../../controllers/quiz/studentController");
const pub = require("../../controllers/quiz/publicController");
const video = require("../../controllers/quiz/videoController");
const notif = require("../../controllers/quiz/notificationController");
const { singleVideo } = require("../../middleware/videoUpload");

const admin = [protect, authorize("admin")];

// ---- Public landing preview (counts and titles only) ----
router.get("/public/landing", asyncH(pub.landing));

// ---- Student home / course pages ----
router.get("/student/home", protect, authorize("student"), asyncH(student.home));
router.get("/student/courses/:id", protect, authorize("student"), asyncH(student.courseDetail));

// ---- Courses & topics ----
router.get("/courses", protect, asyncH(course.listCourses));
router.post("/courses", ...admin, asyncH(course.createCourse));
router.put("/courses/:id", ...admin, asyncH(course.updateCourse));
router.get("/courses/:id/usage", ...admin, asyncH(course.courseUsage));
router.delete("/courses/:id", ...admin, asyncH(course.deleteCourse));

router.get("/topics", protect, asyncH(course.listTopics));
router.post("/topics", ...admin, asyncH(course.createTopic));
router.put("/topics/:id", ...admin, asyncH(course.updateTopic));
router.delete("/topics/:id", ...admin, asyncH(course.deleteTopic));

// ---- Quizzes ----
router.get("/quizzes", protect, asyncH(quiz.listQuizzes));
// Paste-from-AI import (must be before '/:id' routes)
router.post("/quizzes/import/preview", ...admin, asyncH(imp.previewImport));
router.post("/quizzes/import", ...admin, asyncH(imp.importQuiz));
router.post("/quizzes", ...admin, asyncH(quiz.createQuiz));
router.get("/quizzes/:id", protect, asyncH(quiz.getQuiz));
router.put("/quizzes/:id", ...admin, asyncH(quiz.updateQuiz));
router.delete("/quizzes/:id", ...admin, asyncH(quiz.deleteQuiz));
router.patch("/quizzes/:id/publish", ...admin, asyncH(quiz.publishQuiz));
router.post("/quizzes/:quizId/grade", ...admin, asyncH(quiz.recordManualGrade));
router.post("/quizzes/:quizId/regrade", ...admin, asyncH(attempt.regradeQuiz));

// Questions (nested under a quiz)
router.get("/quizzes/:quizId/questions/admin", ...admin, asyncH(quiz.listQuestionsAdmin));
router.get("/quizzes/:quizId/questions", protect, authorize("student"), asyncH(quiz.listQuestionsForAttempt));
router.post("/quizzes/:quizId/questions", ...admin, asyncH(quiz.addQuestion));
router.post("/quizzes/:quizId/questions/bulk", ...admin, asyncH(quiz.bulkAddQuestions));
router.put("/quizzes/questions/:id", ...admin, asyncH(quiz.updateQuestion));
router.delete("/quizzes/questions/:id", ...admin, asyncH(quiz.deleteQuestion));

// ---- Attempts ----
router.post("/attempts/:quizId/submit", protect, authorize("student"), asyncH(attempt.submitAttempt));
router.get("/attempts/mine", protect, authorize("student"), asyncH(attempt.myAttempts));
router.get("/attempts/quiz/:quizId/all", ...admin, asyncH(attempt.quizAttempts));
router.patch("/attempts/:id/adjust", ...admin, asyncH(attempt.adjustAttempt));
router.get("/attempts/:id", protect, asyncH(attempt.getAttempt));

// ---- Analytics ----
router.get("/analytics/overview", ...admin, asyncH(analytics.overview));
router.get("/analytics/by-quiz", ...admin, asyncH(analytics.byQuiz));
router.get("/analytics/by-student", ...admin, asyncH(analytics.byStudent));
router.get("/analytics/leaderboard", protect, asyncH(analytics.leaderboard));

// ---- AI generation (admin) ----
router.post("/ai/generate-quiz", ...admin, asyncH(ai.generateQuiz));
router.post("/ai/import-questions", ...admin, asyncH(ai.importQuestions));

// ---- Student notifications (the bell) ----
router.get("/notifications", protect, authorize("student"), asyncH(notif.list));
router.post("/notifications/read", protect, authorize("student"), asyncH(notif.markRead));
// Sent on purpose by an admin (nothing is notified automatically)
router.post("/notifications", ...admin, asyncH(notif.create));
router.get("/notifications/sent", ...admin, asyncH(notif.sent));
router.delete("/notifications/:id", ...admin, asyncH(notif.remove));

// ---- Course videos (links or uploads) ----
router.get("/videos", protect, asyncH(video.listVideos));
router.post("/videos/upload", ...admin, singleVideo, asyncH(video.uploadFile));
router.post("/videos", ...admin, asyncH(video.createVideo));
router.patch("/videos/:id", ...admin, asyncH(video.updateVideo));
router.delete("/videos/:id", ...admin, asyncH(video.deleteVideo));

module.exports = router;