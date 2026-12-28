/**
 * ==========================================================
 * shell/StudentShell.jsx
 * ----------------------------------------------------------
 * The ONE student layout for the whole app:
 *   Home · Courses · Results · Leaderboard
 *
 * - Guards every student page (no session -> student login)
 * - Refreshes points / streak and re-checks the account on load
 * - Smooth, keyed page transition between routes
 * - The focused quiz-taking screen renders without chrome
 * ==========================================================
 */

import { useContext, useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams
} from "react-router-dom";

import { StudentAuthContext } from "../context/StudentAuthContext";
import { portalApi } from "../learn/api";
import { useAuth } from "../learn/context/AuthContext";
import { levelFor } from "../learn/lib/gamify";

import Logo from "../learn/components/Logo";
import Icon from "../learn/components/Icon";
import ThemeToggle from "../learn/components/ThemeToggle";
import NotificationBell from "../learn/components/NotificationBell";
import { SearchBox } from "../learn/components/TopNav";
import { initials } from "../learn/components/ui";

// "Courses" covers the course hub, each course page, quizzes and notes
const inCourses = (p) =>
  p === "/learn" ||
  /^\/learn\/(courses|quiz|results)/.test(p) ||
  p.startsWith("/student/notes");

const NAV = [
  { to: "/student", label: "Home", icon: "home", match: (p) => p === "/student" },
  { to: "/learn", label: "Courses", icon: "book", match: inCourses },
  { to: "/student/results", label: "Results", icon: "medal", match: (p) => p.startsWith("/student/results") },
  { to: "/learn/leaderboard", label: "Leaderboard", icon: "trophy", match: (p) => p.startsWith("/learn/leaderboard") },
];

function TopBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const [menu, setMenu] = useState(false);
  const ref = useRef(null);
  const lvl = levelFor(user?.points || 0);
  const q = params.get("q") || "";

  const onQuery = (v) => {
    if (pathname === "/learn") setParams(v ? { q: v } : {}, { replace: true });
    else navigate(v ? `/learn?q=${encodeURIComponent(v)}` : "/learn");
  };

  useEffect(() => { setMenu(false); }, [pathname]);

  useEffect(() => {
    if (!menu) return undefined;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setMenu(false); };
    const esc = (e) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  return (
    <header className="sticky top-0 z-40 nav-solid">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-4 lg:gap-6">
        <Link to="/student" className="shrink-0" aria-label="Lumenre home"><Logo /></Link>

        <nav className="hidden md:flex items-center gap-0.5" aria-label="Main">
          {NAV.map((n) => {
            const active = n.match(pathname);
            return (
              <Link
                key={n.to}
                to={n.to}
                aria-current={active ? "page" : undefined}
                className={`relative px-3 py-2 rounded-lg text-sm font-semibold transition-colors duration-200 ${active ? "text-brand-strong" : "text-muted hover:text-ink hover:bg-sunk/70"}`}
              >
                {n.label}
                <span className={`absolute left-3 right-3 -bottom-[13px] h-0.5 rounded-full bg-brand transition-all duration-300 ${active ? "opacity-100 scale-x-100" : "opacity-0 scale-x-50"}`} />
              </Link>
            );
          })}
        </nav>

        {pathname === "/learn"
          ? <SearchBox className="hidden md:block flex-1 max-w-md ml-auto" value={q} onChange={onQuery} placeholder="Search your courses and quizzes…" />
          : <span className="hidden md:block flex-1" />}

        <div className="flex items-center gap-1.5 sm:gap-2 ml-auto md:ml-0">
          {user?.currentStreak > 0 && (
            <span className="chip-warm hidden sm:inline-flex" title="Day streak">
              <Icon name="flame" size={13} fill="currentColor" />{user.currentStreak}
            </span>
          )}
          <span className="chip-gold hidden sm:inline-flex" title={`Level ${lvl.level}`}>
            <Icon name="star" size={13} fill="currentColor" />{user?.points || 0} XP
          </span>
          <NotificationBell />
          <ThemeToggle />

          <div className="relative" ref={ref}>
            <button
              onClick={() => setMenu((m) => !m)}
              aria-haspopup="menu"
              aria-expanded={menu}
              aria-label="Account menu"
              className="grid place-items-center w-9 h-9 rounded-full bg-brand text-brand-fg text-xs font-bold ring-2 ring-transparent hover:ring-brand/30 transition"
            >
              {initials(user?.name)}
            </button>
            {menu && (
              <div role="menu" className="absolute right-0 mt-2 w-64 card shadow-pop p-2 animate-pop origin-top-right">
                <div className="px-3 py-3">
                  <p className="font-semibold text-ink truncate">{user?.name}</p>
                  <p className="text-xs text-faint truncate">{[user?.studentId, user?.batch].filter(Boolean).join(" · ") || "Student"}</p>
                  <div className="mt-3 flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-ink">Level {lvl.level}</span>
                    <span className="text-faint">{lvl.intoLevel}/{lvl.span} XP</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-sunk mt-1.5 overflow-hidden">
                    <div className="h-full bg-brand rounded-full" style={{ width: `${lvl.percent}%` }} />
                  </div>
                </div>
                <button
                  onClick={() => { setMenu(false); logout(); }}
                  role="menuitem"
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-muted hover:text-bad hover:bg-bad-soft transition"
                >
                  <Icon name="out" size={17} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {pathname === "/learn" && (
        <div className="md:hidden px-4 pb-3 -mt-1">
          <SearchBox value={q} onChange={onQuery} placeholder="Search your courses and quizzes…" />
        </div>
      )}
    </header>
  );
}

function TabBar() {
  const { pathname } = useLocation();
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 flex bg-raised/90 backdrop-blur-md border-t border-line pb-[env(safe-area-inset-bottom)]" aria-label="Main">
      {NAV.map((n) => {
        const active = n.match(pathname);
        return (
          <Link
            key={n.to}
            to={n.to}
            aria-current={active ? "page" : undefined}
            className={`flex-1 min-w-0 flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition-colors ${active ? "text-brand" : "text-faint"}`}
          >
            <Icon name={n.icon} size={21} />
            <span className="truncate max-w-full px-1">{n.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export default function StudentShell() {
  const { student, updateStudent } = useContext(StudentAuthContext);
  const location = useLocation();

  // Refresh points / streak and confirm the account is still allowed in
  useEffect(() => {
    if (!student) return;
    portalApi
      .get("/auth/me")
      .then(({ data }) => updateStudent(data.data.student))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Every navigation starts at the top of the new page
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }, [location.pathname]);

  if (!student) {
    return <Navigate to="/student/login" replace state={{ from: location.pathname + location.search }} />;
  }

  // Focused quiz-taking screen: no navigation chrome
  if (location.pathname.startsWith("/learn/quiz/")) {
    return <div key={location.pathname} className="route-fade"><Outlet /></div>;
  }

  const isHome = location.pathname === "/student";

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      {/* The home page runs edge to edge down to its own footer; other pages keep a little room at the bottom */}
      <main className={isHome ? "flex-1" : "flex-1 pb-24 md:pb-10"}>
        <div key={location.pathname} className="route-fade">
          <Outlet />
        </div>
      </main>
      <TabBar />
    </div>
  );
}