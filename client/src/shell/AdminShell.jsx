/**
 * ==========================================================
 * shell/AdminShell.jsx
 * ----------------------------------------------------------
 * The ONE administrator layout for the whole app. Results,
 * quizzes and notes live in a single grouped sidebar.
 *
 * - Guards every admin page (no session -> admin login)
 * - Responsive: fixed sidebar on desktop, slide-in drawer on mobile
 * - Smooth, keyed page transition between routes
 * ==========================================================
 */

import { useContext, useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";

import { AdminAuthContext } from "../context/AdminAuthContext";
import { useAuth } from "../learn/context/AuthContext";

import Logo from "../learn/components/Logo";
import Icon from "../learn/components/Icon";
import ThemeToggle from "../learn/components/ThemeToggle";
import { initials } from "../learn/components/ui";

const GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/admin", label: "Dashboard", icon: "home", match: (p) => p === "/admin" || p === "/admin/dashboard" },
    ],
  },
  {
    label: "Results",
    items: [
      { to: "/admin/upload", label: "Upload results", icon: "upload" },
      { to: "/admin/results", label: "Result slips", icon: "medal" },
      { to: "/admin/students", label: "Students", icon: "users" },
      { to: "/admin/promote", label: "Promote students", icon: "layers" },
      { to: "/admin/payments", label: "Payments", icon: "wallet" },
    ],
  },
  {
    label: "Quizzes",
    items: [
      { to: "/admin/quiz/courses", label: "Courses & topics", icon: "book" },
      { to: "/admin/quiz/quizzes", label: "Quizzes", icon: "quiz" },
      { to: "/admin/quiz/analytics", label: "Analytics", icon: "chart" },
    ],
  },
  {
    label: "Content",
    items: [
      { to: "/admin/notes", label: "Notes", icon: "note" },
      { to: "/admin/videos", label: "Videos", icon: "play" },
      { to: "/admin/notifications", label: "Notifications", icon: "sparkle" },
    ],
  },
  {
    label: "Activity",
    items: [
      { to: "/admin/student-activity", label: "Student activity", icon: "logs" },
      { to: "/admin/audit", label: "Audit logs", icon: "shield" },
    ],
  },
];

const isActive = (item, pathname) =>
  item.match ? item.match(pathname) : pathname === item.to || pathname.startsWith(`${item.to}/`);

function SideNav({ onNavigate }) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="h-16 shrink-0 px-5 flex items-center border-b border-line">
        <Link to="/admin" onClick={onNavigate} aria-label="Lumenre admin home"><Logo /></Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Admin">
        {GROUPS.map((g) => (
          <div key={g.label}>
            <p className="eyebrow px-3 mb-1.5">{g.label}</p>
            <div className="space-y-0.5">
              {g.items.map((item) => {
                const active = isActive(item, pathname);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200 ${active ? "bg-brand-soft text-brand-strong" : "text-muted hover:text-ink hover:bg-sunk/70"}`}
                  >
                    <Icon name={item.icon} size={18} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <span className="grid place-items-center w-9 h-9 rounded-full bg-brand text-brand-fg text-xs font-bold shrink-0">{initials(user?.name)}</span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink truncate">{user?.name || "Administrator"}</p>
            <p className="text-xs text-faint truncate">{user?.email || "Admin"}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="mt-1 w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-muted hover:text-bad hover:bg-bad-soft transition"
        >
          <Icon name="out" size={17} /> Sign out
        </button>
      </div>
    </div>
  );
}

export default function AdminShell() {
  const { adminToken } = useContext(AdminAuthContext);
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }, [pathname]);

  // Close the drawer with Escape
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  if (!adminToken) return <Navigate to="/admin/login" replace />;

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-64 bg-raised border-r border-line">
        <SideNav />
      </aside>

      {/* Mobile drawer */}
      <div className={`lg:hidden fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-ink/40 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        />
        <aside className={`absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-raised border-r border-line shadow-pop transition-transform duration-300 ease-smooth ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <SideNav onNavigate={() => setOpen(false)} />
        </aside>
      </div>

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 nav-solid h-14 flex items-center gap-3 px-4 sm:px-6">
          <button
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="lg:hidden grid place-items-center w-9 h-9 rounded-xl text-muted hover:text-ink hover:bg-sunk transition"
          >
            <Icon name="menu" size={20} />
          </button>
          <span className="lg:hidden"><Logo size={28} /></span>
          <span className="flex-1" />
          <ThemeToggle />
        </header>

        <main className="flex-1 admin-main">
          <div key={pathname} className="route-fade mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}