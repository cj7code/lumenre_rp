/**
 * ==========================================================
 * context/StudentAuthContext.jsx
 * ----------------------------------------------------------
 * Stores student authentication state.
 * ==========================================================
 */

import { createContext, useState } from "react";

export const StudentAuthContext = createContext();

const readStudent = () => {
  try {
    return JSON.parse(localStorage.getItem("student")) || null;
  } catch {
    return null;
  }
};

export const StudentAuthProvider = ({ children }) => {

  const [student, setStudent] = useState(readStudent);

  const [studentToken, setStudentToken] = useState(
    localStorage.getItem("studentToken") || null
  );

  const loginStudent = (studentData, token) => {

    setStudent(studentData);
    setStudentToken(token);

    localStorage.setItem(
      "student",
      JSON.stringify(studentData)
    );

    localStorage.setItem(
      "studentToken",
      token
    );

  };

  // Refresh the stored student (points, streak, ...) without logging in again
  const updateStudent = (fresh) => {

    setStudent((current) => {

      const merged = { ...(current || {}), ...fresh };

      localStorage.setItem(
        "student",
        JSON.stringify(merged)
      );

      return merged;

    });

  };

  const logoutStudent = () => {

    setStudent(null);
    setStudentToken(null);

    localStorage.removeItem("student");
    localStorage.removeItem("studentToken");

  };

  return (

    <StudentAuthContext.Provider
      value={{
        student,
        studentToken,
        loginStudent,
        updateStudent,
        logoutStudent
      }}
    >

      {children}

    </StudentAuthContext.Provider>

  );

};
