
/**
 * ==========================================================
 * FILE: src/components/InactivityLogout.jsx
 * ==========================================================
 *
 * PURPOSE
 * Automatically signs out authenticated users after a period
 * of inactivity.
 *
 * DEFAULT SETTINGS
 * - Inactivity timeout: 15 minutes
 * - Warning before logout: 1 minute
 *
 * BEHAVIOUR
 * - Student logout: redirects to /
 * - Administrator logout: redirects to /admin/login
 * - User activity resets the inactivity timer
 * - "Stay signed in" dismisses the warning and resets the timer
 * - Unauthenticated visitors are not affected
 * ==========================================================
 */

import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

import { StudentAuthContext } from "../context/StudentAuthContext";
import { AdminAuthContext } from "../context/AdminAuthContext";

// Adjust these values to change the timeout.
const INACTIVITY_LIMIT = 5 * 60 * 1000;
const WARNING_PERIOD = 60 * 1000;

const ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
  "click",
];

export default function InactivityLogout() {
  const { pathname } = useLocation();

  const {
    studentToken,
    logoutStudent,
  } = useContext(StudentAuthContext);

  const {
    adminToken,
    logoutAdmin,
  } = useContext(AdminAuthContext);

  const [showWarning, setShowWarning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(
    WARNING_PERIOD / 1000
  );

  const inactivityTimer = useRef(null);
  const warningTimer = useRef(null);
  const countdownTimer = useRef(null);
  const logoutStarted = useRef(false);

  const isAdminRoute = pathname.startsWith("/admin");

  // Only monitor the account associated with the current area.
  const isAuthenticated = isAdminRoute
    ? Boolean(adminToken)
    : Boolean(studentToken);

  /**
   * Clear all scheduled timers.
   */
  const clearTimers = useCallback(() => {
    window.clearTimeout(inactivityTimer.current);
    window.clearTimeout(warningTimer.current);
    window.clearInterval(countdownTimer.current);
  }, []);

  /**
   * Sign out the active account and redirect to its login page
   * or the public landing page.
   */
  const performLogout = useCallback(() => {
    if (logoutStarted.current) return;

    logoutStarted.current = true;
    clearTimers();

    if (isAdminRoute) {
      logoutAdmin();
      window.location.replace("/admin/login");
      return;
    }

    logoutStudent();
    window.location.replace("/");
  }, [
    isAdminRoute,
    logoutAdmin,
    logoutStudent,
    clearTimers,
  ]);

  /**
   * Start the inactivity timer and schedule the warning.
   */
  const startTimers = useCallback(() => {
    clearTimers();

    setShowWarning(false);
    setSecondsRemaining(WARNING_PERIOD / 1000);

    if (!isAuthenticated || logoutStarted.current) return;

    // Show the warning one minute before automatic logout.
    warningTimer.current = window.setTimeout(() => {
      setShowWarning(true);
      setSecondsRemaining(WARNING_PERIOD / 1000);

      // Update the warning countdown every second.
      countdownTimer.current = window.setInterval(() => {
        setSecondsRemaining((previous) => {
          if (previous <= 1) {
            window.clearInterval(countdownTimer.current);
            return 0;
          }

          return previous - 1;
        });
      }, 1000);
    }, INACTIVITY_LIMIT - WARNING_PERIOD);

    // Sign out when the full inactivity period expires.
    inactivityTimer.current = window.setTimeout(() => {
      performLogout();
    }, INACTIVITY_LIMIT);
  }, [isAuthenticated, clearTimers, performLogout]);

  /**
   * Restart the inactivity period when the user interacts
   * with the application.
   */
  useEffect(() => {
    logoutStarted.current = false;
    startTimers();

    if (!isAuthenticated) {
      return () => clearTimers();
    }

    const handleActivity = () => {
      startTimers();
    };

    ACTIVITY_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, handleActivity, {
        passive: true,
      });
    });

    // Treat returning to the browser tab as activity.
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        startTimers();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      ACTIVITY_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, handleActivity);
      });

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      clearTimers();
    };
  }, [
    isAuthenticated,
    pathname,
    startTimers,
    clearTimers,
  ]);

  /**
   * Keep the user signed in and restart the inactivity period.
   */
  const handleStaySignedIn = () => {
    startTimers();
  };

  // Do not display anything when no warning is required.
  if (!showWarning || !isAuthenticated) {
    return null;
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="inactivity-warning-title"
      aria-describedby="inactivity-warning-description"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-2xl">
          ⏱
        </div>

        <h2
          id="inactivity-warning-title"
          className="mb-2 text-xl font-bold text-slate-900"
        >
          Are you still there?
        </h2>

        <p
          id="inactivity-warning-description"
          className="mb-4 text-sm leading-6 text-slate-600"
        >
          You will be automatically signed out due to inactivity.
          Select the button below to continue your session.
        </p>

        <p
          className="mb-5 text-sm font-semibold text-amber-700"
          aria-live="polite"
        >
          Automatic logout in {Math.floor(secondsRemaining / 60)}:
          {String(secondsRemaining % 60).padStart(2, "0")}
        </p>

        <button
          type="button"
          onClick={handleStaySignedIn}
          className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Stay signed in
        </button>
      </div>
    </div>
  );
}