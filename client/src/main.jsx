/**
 * ==========================================================
 * main.jsx
 * ----------------------------------------------------------
 * Application entry point.
 * ==========================================================
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App.jsx";

import "./index.css";                     // Tailwind

import { StudentAuthProvider } from "./context/StudentAuthContext";
import { AdminAuthProvider } from "./context/AdminAuthContext";
import { ThemeProvider } from "./learn/context/ThemeContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <StudentAuthProvider>
        <AdminAuthProvider>
          <App />
        </AdminAuthProvider>
      </StudentAuthProvider>
    </ThemeProvider>
  </StrictMode>
);