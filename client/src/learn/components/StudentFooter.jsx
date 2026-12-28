import { Link } from 'react-router-dom';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';

/**
 * Footer for the student home. Mirrors the public landing page's footer,
 * with links to the student areas and Sign out.
 * The bottom padding clears the phone tab bar.
 */
const COLUMNS = [
  {
    title: 'Learn',
    links: [
      { to: '/learn', label: 'Courses' },
      { to: '/learn/leaderboard', label: 'Leaderboard' },
    ],
  },
  {
    title: 'My progress',
    links: [
      { to: '/student/results', label: 'My results' },
      { to: '/student', label: 'Home' },
    ],
  },
];

export default function StudentFooter() {
  const { logout } = useAuth();

  return (
    <footer className="section-sand border-t border-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-28 md:pb-10">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo size={30} />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              Notes, videos, quizzes and results in one place, so you can focus on becoming a confident nurse.
            </p>
          </div>

          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="eyebrow mb-3">{c.title}</p>
              <ul className="space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.to}><Link to={l.to} className="text-sm font-medium text-muted transition-colors hover:text-brand-strong">{l.label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <p className="eyebrow mb-3">Need help?</p>
            <p className="text-sm leading-relaxed text-muted">Questions about your account, courses or results? Contact your program administrator.</p>
            <button type="button" onClick={logout} className="mt-4 text-sm font-semibold text-muted transition-colors hover:text-bad">Sign out</button>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-faint">&copy; {new Date().getFullYear()} Lumenre. All rights reserved.</p>
          <p className="max-w-md text-xs text-faint sm:text-right">Sample questions are for practice and are not a substitute for clinical guidelines.</p>
        </div>
      </div>
    </footer>
  );
}