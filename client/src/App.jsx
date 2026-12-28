/**
 * ==========================================================
 * App.jsx
 * ----------------------------------------------------------
 * One application, one theme, two shells.
 *
 * Public
 *   /                       Landing page (signed-in users are sent to their home)
 *   /student/login          Student login (Student ID + Full Name)
 *   /admin/login            Administrator login
 *
 * Student shell  (Home · Results · Quizzes · Notes · Leaderboard)
 *   /student                Home
 *   /student/results        Results
 *   /student/notes[/:id]    Notes
 *   /learn                  Quizzes
 *   /learn/courses/:id      Course
 *   /learn/quiz/:id         Take a quiz
 *   /learn/results/:id      Quiz result
 *   /learn/leaderboard      Leaderboard
 *
 * Admin shell  (one sidebar for results, quizzes and notes)
 *   /admin                  Dashboard
 *   /admin/upload ...       Results tools (incl. /admin/promote)
 *   /admin/quiz/*           Quiz tools
 *   /admin/notes[/...]      Notes
 *   /admin/videos           Course videos
 *   /admin/notifications    Announcements and sent notifications
 * ==========================================================
 */

import { useContext } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { StudentAuthContext } from "./context/StudentAuthContext";
import { AdminAuthContext } from "./context/AdminAuthContext";
import QuizScope from "./learn/components/QuizScope";
import StudentShell from "./shell/StudentShell";
import AdminShell from "./shell/AdminShell";

// ---- Public ----
import StudentLogin from "./pages/StudentLogin";
import AdminLogin from "./pages/AdminLogin";
import Landing from "./learn/pages/Landing";

// ---- Student ----
import StudentHome from "./pages/StudentHome";
import StudentResults from "./pages/StudentResults";
import StudentNotes from "./notes/StudentNotes";
import StudentNoteView from "./notes/StudentNoteView";
import LearnHome from "./learn/pages/StudentDashboard";
import StudentCourse from "./learn/pages/StudentCourse";
import QuizAttempt from "./learn/pages/QuizAttempt";
import QuizResult from "./learn/pages/QuizResult";
import Leaderboard from "./learn/pages/Leaderboard";

// ---- Admin: results portal ----
import AdminHome from "./pages/AdminHome";
import AuditLogs from "./pages/AuditLogs";
import StudentActivity from "./pages/StudentActivity";
import UploadResultSlip from "./pages/UploadResultSlip";
import AdminResults from "./pages/AdminResults";
import ResultSlips from "./pages/ResultSlips";
import Students from "./pages/Students";
import PromoteStudents from "./pages/PromoteStudents";
import Payments from "./pages/Payments";

// ---- Admin: quizzes ----
import AdminCourses from "./learn/pages/AdminCourses";
import AdminQuizzes from "./learn/pages/AdminQuizzes";
import AdminQuizView from "./learn/pages/AdminQuizView";
import AdminQuizBuilder from "./learn/pages/AdminQuizBuilder";
import AdminAIQuiz from "./learn/pages/AdminAIQuiz";
import AdminPasteQuiz from "./learn/pages/AdminPasteQuiz";
import AdminQuizGrades from "./learn/pages/AdminQuizGrades";
import AdminQuizAttempts from "./learn/pages/AdminQuizAttempts";
import AdminAnalytics from "./learn/pages/AdminAnalytics";

// ---- Admin: notes ----
import AdminNotes from "./notes/AdminNotes";
import AdminNoteEditor from "./notes/AdminNoteEditor";
import AdminVideos from "./learn/pages/AdminVideos";
import AdminNotifications from "./learn/pages/AdminNotifications";

/**
 * "/" is the public landing page. Anyone already signed in goes straight
 * to their own home instead (student -> /student, admin -> /admin).
 */
function LandingGate() {

  const { student } = useContext(StudentAuthContext);
  const { adminToken } = useContext(AdminAuthContext);

  if (student) return <Navigate to="/student" replace />;
  if (adminToken) return <Navigate to="/admin" replace />;

  return <Landing />;

}

function App() {

  return (

    <BrowserRouter>

      <QuizScope>

        <Routes>

          {/* Public */}

          <Route path="/" element={<LandingGate />} />

          <Route path="/student/login" element={<StudentLogin />} />

          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Old public-preview address now lands on the same page */}

          <Route path="/learn/welcome" element={<Navigate to="/" replace />} />

          {/* Student shell */}

          <Route element={<StudentShell />}>

            <Route path="/student" element={<StudentHome />} />

            <Route path="/student/dashboard" element={<Navigate to="/student" replace />} />

            <Route path="/student/results" element={<StudentResults />} />

            <Route path="/student/notes" element={<StudentNotes />} />

            <Route path="/student/notes/:id" element={<StudentNoteView />} />

            <Route path="/learn" element={<LearnHome />} />

            <Route path="/learn/courses/:id" element={<StudentCourse />} />

            <Route path="/learn/quiz/:id" element={<QuizAttempt />} />

            <Route path="/learn/results/:id" element={<QuizResult />} />

            <Route path="/learn/leaderboard" element={<Leaderboard />} />

          </Route>

          {/* Admin shell */}

          <Route path="/admin" element={<AdminShell />}>

            <Route index element={<AdminHome />} />

            <Route path="dashboard" element={<AdminHome />} />

            {/* Results */}
            <Route path="upload" element={<UploadResultSlip />} />

            <Route path="results" element={<AdminResults />} />

            <Route path="result-slips" element={<ResultSlips />} />

            <Route path="students" element={<Students />} />

            <Route path="promote" element={<PromoteStudents />} />

            <Route path="payments" element={<Payments />} />

            {/* Quizzes */}
            <Route path="quiz" element={<Navigate to="/admin" replace />} />

            <Route path="quiz/courses" element={<AdminCourses />} />

            <Route path="quiz/quizzes" element={<AdminQuizzes />} />

            <Route path="quiz/quizzes/paste" element={<AdminPasteQuiz />} />

            <Route path="quiz/quizzes/ai" element={<AdminAIQuiz />} />

            <Route path="quiz/quizzes/:id/view" element={<AdminQuizView />} />

            <Route path="quiz/quizzes/:id/build" element={<AdminQuizBuilder />} />

            <Route path="quiz/quizzes/:id/grades" element={<AdminQuizGrades />} />

            <Route path="quiz/quizzes/:id/attempts" element={<AdminQuizAttempts />} />

            <Route path="quiz/analytics" element={<AdminAnalytics />} />

            {/* Notes */}
            <Route path="notes" element={<AdminNotes />} />

            <Route path="notes/new" element={<AdminNoteEditor />} />

            <Route path="notes/:id/edit" element={<AdminNoteEditor />} />

            {/* Course videos */}
            <Route path="videos" element={<AdminVideos />} />

            {/* Notifications sent to students */}
            <Route path="notifications" element={<AdminNotifications />} />

            {/* Activity */}
            <Route path="audit" element={<AuditLogs />} />

            <Route path="student-activity" element={<StudentActivity />} />

          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>

      </QuizScope>

    </BrowserRouter>

  );

}

export default App;