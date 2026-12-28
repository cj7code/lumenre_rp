
/**
 * ==========================================================
 * FILE: src/learn/context/AuthContext.jsx
 * ==========================================================
 *
 * PURPOSE
 * Provides a shared useAuth() hook for the learning and quiz
 * screens, using the application's existing authentication
 * contexts.
 *
 * AUTHENTICATION
 * - Student: StudentAuthContext
 * - Administrator: AdminAuthContext
 *
 * LOGOUT BEHAVIOUR
 * - Student logout  -> Public landing page (/)
 * - Admin logout    -> Admin login page (/admin/login)
 * ==========================================================
 */

import { useCallback, useContext, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { StudentAuthContext } from "../../context/StudentAuthContext";
import { AdminAuthContext } from "../../context/AdminAuthContext";

/**
 * Convert the stored student object into the user structure
 * expected by the learning and quiz components.
 */
const shapeStudent = (student) => {
  if (!student) return null;

  return {
    id: student._id || student.id,
    _id: student._id || student.id,
    name: student.fullName,
    role: "student",
    studentId: student.studentId,
    program: student.programme,
    batch: student.batch,
    points: student.points || 0,
    badges: student.badges || [],
    currentStreak: student.currentStreak || 0,
    longestStreak: student.longestStreak || 0,
  };
};

/**
 * Convert the stored administrator object into the user
 * structure expected by the learning and quiz components.
 */
const shapeAdmin = (admin) => {
  if (!admin) return null;

  return {
    id: admin._id || admin.id,
    _id: admin._id || admin.id,
    name: admin.fullName,
    email: admin.email,
    role: "admin",
  };
};

/**
 * Shared authentication hook.
 */
export function useAuth() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const studentCtx = useContext(StudentAuthContext);
  const adminCtx = useContext(AdminAuthContext);

  // Determine which authentication context applies.
  const inAdmin = pathname.startsWith("/admin");

  // Return the authenticated user in a consistent structure.
  const user = useMemo(() => {
    return inAdmin
      ? shapeAdmin(adminCtx.admin)
      : shapeStudent(studentCtx.student);
  }, [inAdmin, adminCtx.admin, studentCtx.student]);

  /**
   * Refresh student information, such as points and streaks,
   * without requiring another login.
   */
  const setUser = useCallback(
    (freshStudent) => {
      if (!inAdmin && freshStudent) {
        studentCtx.updateStudent(freshStudent);
      }
    },
    [inAdmin, studentCtx.updateStudent]
  );

  /**
   * Log out the appropriate account.
   *
   * A full-page redirect is used for student logout so that
   * the public landing page loads with the cleared session.
   */
  const logout = useCallback(() => {
    if (inAdmin) {
      // Clear the administrator session.
      adminCtx.logoutAdmin();

      // Return the administrator to the admin login page.
      navigate("/admin/login", { replace: true });

      return;
    }

    // Clear the student session and stored credentials.
    studentCtx.logoutStudent();

    // Load the public landing page after logout.
    window.location.replace("/");
  }, [
    inAdmin,
    adminCtx.logoutAdmin,
    studentCtx.logoutStudent,
    navigate,
  ]);

  return {
    user,
    setUser,
    logout,
    loading: false,
  };
}
