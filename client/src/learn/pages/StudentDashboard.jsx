
// client/src/pages/StudentDashboard.jsx
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, Navigate, useSearchParams } from 'react-router-dom';
import api, { portalApi } from '../api';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import ModuleList from '../components/ModuleList';
import { Collapse, Chevron } from '../components/Collapse';
import {
  PageHeader,
  PageSkeleton,
  ErrorState,
  ProgressBar,
  Section,
  EmptyState,
  accentFor,
  scoreTone,
  scoreText
} from '../components/ui';
import { BADGES, lastDays } from '../lib/gamify';

/* ---------- Compact dashboard statistic ---------- */
function Stat({ icon, tone, label, value, hint, to, flame }) {
  const inner = (
    <>
      <span className={`grid place-items-center w-8 h-8 rounded-lg shrink-0 ${tone}`}>
        <Icon
          name={icon}
          size={17}
          fill={flame ? 'currentColor' : 'none'}
          className={flame ? 'animate-flame' : ''}
        />
      </span>

      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-faint truncate">
          {label}
        </p>
        <p className="font-display text-xl leading-none font-extrabold text-ink mt-1">
          {value}
        </p>
        {hint && (
          <p className="text-[10px] text-muted mt-1 truncate">
            {hint}
          </p>
        )}
      </div>
    </>
  );

  const cls = 'card p-2.5 flex items-center gap-2.5 min-w-0';

  return to
    ? <LinkStat to={to} className={`${cls} card-hover`}>{inner}</LinkStat>
    : <div className={cls}>{inner}</div>;
}

function LinkStat({ to, className, children }) {
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
}

/* ---------- Compact course card ---------- */
function CourseAccordion({
  c,
  open,
  onToggle,
  forced,
  noteCount = 0,
  fileCount = 0,
  onOpen
}) {
  const a = accentFor(c.name);
  const modules = c.modules || [];
  const complete = c.progress === 100;

  const openCourse = () => onOpen(`/learn/courses/${c._id}`);

  const handleKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCourse();
    }
  };

  return (
    <div className="w-full max-w-[15rem] sm:w-[16rem] sm:max-w-none shrink-0">
      <article
        className={`group relative card overflow-hidden text-left transition-all duration-300 ease-smooth cursor-pointer ${
          open
            ? 'border-brand ring-2 ring-brand/15 shadow-lift'
            : 'hover:-translate-y-1 hover:shadow-lift hover:border-brand/40'
        }`}
        role="link"
        tabIndex={0}
        aria-label={`Open ${c.name}`}
        onClick={openCourse}
        onKeyDown={handleKeyDown}
        data-course-id={c._id}
      >
        {/* Compact course label */}
        <div className="px-3 py-1.5 text-[11px] font-bold text-muted bg-sand border-b border-line flex items-center justify-between">
          <span>Course</span>

          <span className="flex items-center gap-1.5">
            {complete && (
              <span className="text-good flex items-center gap-1">
                <Icon name="check" size={11} strokeWidth={3} />
                Completed
              </span>
            )}

            {!complete && c.completed === 0 && c.quizCount > 0 && (
              <span className="text-brand-strong">Start here</span>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggle();
              }}
              onKeyDown={(e) => e.stopPropagation()}
              aria-expanded={open}
              aria-label={open ? 'Hide course modules' : 'View course modules'}
              title={open ? 'Hide modules' : 'View modules'}
              className="grid place-items-center w-5 h-5 rounded-full hover:bg-brand-soft hover:text-brand-strong transition"
            >
              <Chevron open={open} />
            </button>
          </span>
        </div>

        {/* Course banner */}
        <div className={`relative h-20 bg-gradient-to-br ${a.grad} overflow-hidden`}>
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'radial-gradient(rgb(255 255 255 / .6) 1.2px, transparent 1.2px)',
              backgroundSize: '18px 18px'
            }}
          />

          <Icon
            name="bookOpen"
            size={70}
            strokeWidth={1.2}
            className="absolute -right-2 -bottom-3 text-white/25 transition-transform duration-500 ease-smooth group-hover:scale-110 group-hover:-rotate-6"
          />

          <span className="absolute left-3 bottom-2 grid place-items-center w-9 h-9 rounded-lg bg-white/90 text-slate-800 shadow-card">
            <Icon name="bookOpen" size={19} />
          </span>
        </div>

        {/* Course content */}
        <div className="p-3">
          <h3 className="font-display text-sm font-bold text-ink leading-snug line-clamp-2 min-h-[2.4rem]">
            {c.name}
          </h3>

          <ul className="mt-2.5 space-y-1.5 text-[11px] text-muted">
            <li className="flex items-center gap-2">
              <Icon name="layers" size={13} className="text-faint shrink-0" />
              <span>
                {modules.length} module{modules.length === 1 ? '' : 's'}
              </span>
            </li>

            <li className="flex items-center gap-2">
              <Icon name="quiz" size={13} className="text-faint shrink-0" />
              <span>
                {c.completed}/{c.quizCount} quizzes completed
              </span>
            </li>

            <li className="flex items-center gap-2">
              <Icon name="chart" size={13} className="text-faint shrink-0" />
              <span>
                Average score: {c.avgBest != null ? `${Math.round(c.avgBest)}%` : '—'}
              </span>
            </li>
          </ul>

          {/* Progress */}
          <div className="mt-2.5 pt-2.5 border-t border-line">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-semibold text-muted">
                Progress
              </span>
              <span className="text-[10px] font-bold text-brand-strong">
                {c.progress || 0}%
              </span>
            </div>

            <ProgressBar
              percent={c.progress || 0}
              tone={complete ? 'good' : 'brand'}
              height="h-1"
            />

            <div className="flex items-center justify-between mt-2 text-[10px] text-faint">
              <span className="flex items-center gap-1">
                <Icon name="note" size={11} />
                {noteCount} notes
              </span>

              <span className="flex items-center gap-1">
                <Icon name="slides" size={11} />
                {fileCount} files
              </span>
            </div>
          </div>
        </div>
      </article>

      {/* Expanded modules */}
      <Collapse open={open} id={`course-${c._id}`}>
        <div className="card mt-2 overflow-hidden border border-brand/20">
          {modules.length > 0 ? (
            <ModuleList
              modules={modules}
              defaultOpen={
                forced || modules.length === 1 ? 'all' : 'first'
              }
            />
          ) : (
            <p className="p-3 text-sm text-muted">
              No quizzes in this course yet.
            </p>
          )}
        </div>
      </Collapse>
    </div>
  );
}

/* ---------- Weekly activity ---------- */
function WeekCard({ days, streak, best, activeToday }) {
  const activeCount = days.filter((d) => d.active).length;

  return (
    <div className="card p-3.5 h-full">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[10px] font-semibold text-faint uppercase tracking-wide">
            Learning activity
          </p>
          <h3 className="font-display text-sm font-bold text-ink mt-0.5">
            This week
          </h3>
        </div>

        <span className="chip-mute text-[10px]">{activeCount}/7 days</span>
      </div>

      <div className="flex justify-between">
        {days.map((d, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <span
              className={`grid place-items-center w-7 h-7 rounded-full transition ${
                d.active
                  ? 'bg-warm-soft text-warm'
                  : d.today
                    ? 'border-2 border-dashed border-brand/60 text-brand'
                    : 'bg-sunk text-faint'
              }`}
            >
              {d.active
                ? <Icon name="flame" size={14} fill="currentColor" />
                : <span className="w-1.5 h-1.5 rounded-full bg-current opacity-50" />
              }
            </span>

            <span className={`text-[9px] font-semibold ${
              d.today ? 'text-brand-strong' : 'text-faint'
            }`}>
              {d.date.toLocaleDateString(undefined, {
                weekday: 'narrow'
              })}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2.5 mt-3 pt-2.5 border-t border-line">
        <span className="grid place-items-center w-8 h-8 rounded-lg bg-warm-soft text-warm shrink-0">
          <Icon name="flame" size={17} fill="currentColor" />
        </span>

        <div className="min-w-0">
          <p className="text-xs font-bold text-ink">
            {streak} day{streak === 1 ? '' : 's'} streak
          </p>
          <p className="text-[10px] text-faint">
            Longest: {best} day{best === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      <p className="text-[10px] text-muted mt-2">
        {streak > 0
          ? activeToday
            ? 'Your study streak is safe today. Keep going!'
            : 'Study today to keep your streak going.'
          : 'Finish a quiz today to start your streak.'
        }
      </p>
    </div>
  );
}

/* ---------- Compact achievements summary ---------- */
function BadgeGrid({ earned, expanded, onToggle }) {
  const have = new Set(earned);
  const earnedBadges = BADGES.filter((b) => have.has(b.name));
  const totalEarned = earnedBadges.length;

  return (
    <div className="card p-3.5 h-full">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold text-faint uppercase tracking-wide">
            Your progress
          </p>
          <h3 className="font-display text-sm font-bold text-ink mt-0.5">
            Achievements
          </h3>
        </div>

        <span className="chip-mute text-[10px] shrink-0">
          {totalEarned}/{BADGES.length} earned
        </span>
      </div>

      <div className="flex items-center gap-2 mt-3 min-h-8">
        {earnedBadges.length > 0 ? (
          <>
            {earnedBadges.slice(0, 5).map((b) => (
              <span
                key={b.name}
                title={b.hint}
                className="grid place-items-center w-8 h-8 rounded-full bg-gold-soft text-gold shrink-0"
              >
                <Icon name={b.icon} size={15} />
              </span>
            ))}

            {totalEarned > 5 && (
              <span className="text-[10px] font-semibold text-muted">
                +{totalEarned - 5} more
              </span>
            )}
          </>
        ) : (
          <p className="text-xs text-muted">
            Complete quizzes and learning activities to earn badges.
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls="student-achievements"
        className="mt-3 pt-2.5 border-t border-line w-full flex items-center justify-between text-xs font-semibold text-brand-strong hover:text-brand transition"
      >
        <span>
          {expanded ? 'Hide achievements' : 'View all achievements'}
        </span>
        <Chevron open={expanded} />
      </button>
    </div>
  );
}

/* ---------- Full-width achievements panel ---------- */
function AchievementsPanel({ earned, open, onClose }) {
  const have = new Set(earned);
  const totalEarned = BADGES.filter((b) => have.has(b.name)).length;

  return (
    <Collapse open={open} id="student-achievements">
      <div className="card p-4 sm:p-5 border border-brand/20 shadow-card">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <p className="font-display text-sm sm:text-base font-bold text-ink">
              All achievements
            </p>
            <p className="text-xs text-muted mt-1">
              Unlock badges as you progress through your learning.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="chip-mute text-[10px]">
              {totalEarned}/{BADGES.length} earned
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close achievements"
              title="Close achievements"
              className="grid place-items-center w-8 h-8 rounded-lg hover:bg-sunk text-muted hover:text-ink transition"
            >
              <Icon name="x" size={17} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
          {BADGES.map((b) => {
            const on = have.has(b.name);

            return (
              <div
                key={b.name}
                title={b.hint}
                className={`rounded-xl p-3 text-center border ${
                  on
                    ? 'bg-gold-soft border-gold/20'
                    : 'bg-sunk/70 border-line'
                }`}
              >
                <span
                  className={`mx-auto grid place-items-center w-10 h-10 rounded-full mb-2 ${
                    on
                      ? 'bg-gold text-brand-fg shadow-card'
                      : 'bg-line text-faint'
                  }`}
                >
                  <Icon name={on ? b.icon : 'lock'} size={18} />
                </span>

                <p className={`text-xs font-bold leading-tight ${
                  on ? 'text-ink' : 'text-muted'
                }`}>
                  {b.short}
                </p>

                <p className="text-[10px] text-faint mt-1.5 leading-snug">
                  {on ? 'Unlocked' : b.hint}
                </p>

                {on && (
                  <span className="inline-flex items-center gap-1 mt-2 text-[9px] font-bold text-good">
                    <Icon name="check-circle" size={11} />
                    Earned
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end mt-4 pt-3 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-brand-strong hover:text-brand transition"
          >
            Hide achievements
          </button>
        </div>
      </div>
    </Collapse>
  );
}

/* ---------- Recent results ---------- */
function Recent({ recent }) {
  return (
    <div className="card overflow-hidden h-full min-w-0">
      <div className="p-3.5 pb-2">
        <p className="text-[10px] font-semibold text-faint uppercase tracking-wide">
          Assessment history
        </p>
        <h3 className="font-display text-sm font-bold text-ink mt-0.5">
          Recent results
        </h3>
      </div>

      {recent.length === 0 ? (
        <p className="px-3.5 pb-3.5 text-xs text-muted">
          No attempts yet. Your results will appear here.
        </p>
      ) : (
        <div className="pb-1">
          {recent.slice(0, 4).map((a) => {
            const tone = scoreTone(a.percentage);

            return (
              <Link
                to={`/learn/results/${a._id}`}
                key={a._id}
                className="flex items-start gap-2.5 px-3.5 py-2.5 hover:bg-sunk/60 transition min-w-0"
              >
                <span
                  className={`grid place-items-center w-9 h-9 min-w-[2.25rem] rounded-lg text-[10px] font-extrabold shrink-0 ${
                    {
                      good: 'bg-good-soft text-good',
                      warm: 'bg-warm-soft text-warm',
                      bad: 'bg-bad-soft text-bad'
                    }[tone]
                  }`}
                >
                  {Math.round(a.percentage)}%
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink whitespace-normal break-words leading-snug">
                    {a.quiz?.title || 'Quiz'}
                  </p>

                  <p className="text-[10px] text-faint whitespace-normal break-words leading-snug mt-1">
                    {a.quiz?.course?.name || 'Course'} · {new Date(
                      a.submittedAt || a.createdAt
                    ).toLocaleDateString(undefined, {
                      day: 'numeric',
                      month: 'short'
                    })}
                  </p>
                </div>

                <span
                  className={`text-[10px] font-bold shrink-0 pt-0.5 ${
                    a.passed ? scoreText.good : scoreText.bad
                  }`}
                >
                  {a.passed ? 'Passed' : 'Retry'}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- General notes ---------- */
function GeneralNotes({ notes }) {
  if (!notes.length) return null;

  return (
    <Section
      title="General notes"
      right={
        <Link
          to="/student/notes"
          className="text-xs font-semibold text-brand-strong hover:underline"
        >
          All notes
        </Link>
      }
    >
      <div className="card divide-y divide-line overflow-hidden">
        {notes.slice(0, 5).map((n) => (
          <Link
            key={n._id}
            to={`/student/notes/${n._id}`}
            className="flex items-center gap-3 px-4 py-3.5 hover:bg-sunk/60 transition-colors"
          >
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-violet-soft text-violet shrink-0">
              <Icon name="note" size={18} />
            </span>

            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink truncate">
                {n.title}
              </span>

              <span className="block text-xs text-faint truncate">
                {n.summary || 'Shared with all students'}
              </span>
            </span>

            {n.attachments?.length > 0 && (
              <span className="chip-mute">
                <Icon name="file" size={12} />
                {n.attachments.length}
              </span>
            )}
          </Link>
        ))}
      </div>
    </Section>
  );
}

/* ---------- Student dashboard ---------- */
export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [allNotes, setAllNotes] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [showAllBadges, setShowAllBadges] = useState(false);
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    if (user?.role === 'admin') return;

    portalApi.get('/notes')
      .then(({ data: d }) => setAllNotes(d.data || []))
      .catch(() => {});

    api.get('/student/home')
      .then(({ data }) => setData(data))
      .catch((err) => setError(
        err.response?.data?.message || 'Could not load your dashboard'
      ));
  }, [user?.role]);

  const days = useMemo(
    () => lastDays(data?.activity || [], 7),
    [data]
  );

  const q = (params.get('q') || '').trim();

  const shownCourses = useMemo(() => {
    const list = data?.courses || [];

    if (!q) return list;

    const t = q.toLowerCase();
    const hit = (x) => (x || '').toLowerCase().includes(t);

    return list
      .map((c) => {
        if (hit(c.name) || hit(c.description)) return c;

        const modules = (c.modules || [])
          .map((m) => {
            if (hit(m.name)) return m;

            return {
              ...m,
              quizzes: (m.quizzes || []).filter((qq) => hit(qq.title))
            };
          })
          .filter((m) => m.quizzes.length);

        return modules.length ? { ...c, modules } : null;
      })
      .filter(Boolean);
  }, [data, q]);

  if (user?.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (error) return <ErrorState message={error} />;
  if (!data) return <PageSkeleton />;

  const { stats, courses, recent } = data;

  // Count notes and files belonging to each course.
  const noteStats = {};

  allNotes.forEach((n) => {
    if (!n.course) return;

    const s = (
      noteStats[n.course._id] ||= {
        notes: 0,
        files: 0
      }
    );

    s.notes += 1;

    s.files += (n.attachments || [])
      .filter((a) => a.kind !== 'image').length;
  });

  // Notes that are not assigned to a particular course.
  const looseNotes = allNotes.filter((n) => !n.course);

  const subtitle = [
    data.user.program,
    data.user.batch
  ].filter(Boolean).join(' · ');

  const activeToday = days[days.length - 1]?.active;
  const streak = data.user.currentStreak;

  return (
    <div className="page space-y-6 sm:space-y-7">

      <PageHeader
        eyebrow="Learn"
        title="My courses"
        subtitle={
          subtitle
            ? `${subtitle}. Open a course for its notes, slides and quizzes.`
            : 'Open a course for its notes, slides and quizzes.'
        }
      />

      {/* Compact dashboard statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 stagger">
        <Stat
          icon="flame"
          flame={streak > 0}
          tone="bg-warm-soft text-warm"
          label="Day streak"
          value={streak}
          hint={streak ? `Best ${data.user.longestStreak}` : 'Start today'}
        />

        <Stat
          icon="target"
          tone="bg-good-soft text-good"
          label="Average score"
          value={stats.avgScore == null ? '—' : `${Math.round(stats.avgScore)}%`}
          hint={`${stats.totalAttempts} attempt${stats.totalAttempts === 1 ? '' : 's'}`}
        />

        <Stat
          icon="check"
          tone="bg-brand-soft text-brand-strong"
          label="Quizzes done"
          value={`${stats.quizzesCompleted}/${stats.quizzesAvailable}`}
          hint={
            stats.quizzesAvailable
              ? `${Math.round((stats.quizzesCompleted / stats.quizzesAvailable) * 100)}% complete`
              : 'None yet'
          }
        />

        <Stat
          icon="trophy"
          tone="bg-gold-soft text-gold"
          label="Class rank"
          value={`#${stats.rank}`}
          hint={`of ${stats.studentCount} students`}
          to="/learn/leaderboard"
        />
      </div>

      {/* Top dashboard: activity, results and achievements */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 items-start">
        <WeekCard
          days={days}
          streak={streak}
          best={data.user.longestStreak}
          activeToday={activeToday}
        />

        <Recent recent={recent || []} />

        <BadgeGrid
          earned={data.user.badges || []}
          expanded={showAllBadges}
          onToggle={() => setShowAllBadges((prev) => !prev)}
        />
      </div>

      {/* Full-width achievements panel.
          This is in normal document flow, so courses move down
          instead of being covered when achievements are expanded. */}
      <AchievementsPanel
        earned={data.user.badges || []}
        open={showAllBadges}
        onClose={() => setShowAllBadges(false)}
      />

      {/* Course catalogue */}
      <Section
        title={q ? `Results for “${q}”` : 'My courses'}
        right={
          courses.length > 0 && (
            <span className="text-xs text-faint">
              {q
                ? `${shownCourses.length} of ${courses.length}`
                : `${courses.length} course${courses.length === 1 ? '' : 's'}`
              }
            </span>
          )
        }
      >
        {courses.length === 0 ? (
          <EmptyState
            icon="book"
            title="No quizzes yet"
            body="Your instructor will publish quizzes here. Check back soon."
          />
        ) : shownCourses.length === 0 ? (
          <EmptyState
            icon="search"
            title="Nothing matches your search"
            body="Try a different word, or clear the search to see all your courses."
            action={
              <button
                className="btn-secondary btn-sm"
                onClick={() => setParams({}, { replace: true })}
              >
                Clear search
              </button>
            }
          />
        ) : (
          <div className="flex flex-wrap justify-center md:justify-start gap-3 sm:gap-4 items-start">
            {shownCourses.map((c) => (
              <CourseAccordion
                key={c._id}
                c={c}
                noteCount={noteStats[c._id]?.notes || 0}
                fileCount={noteStats[c._id]?.files || 0}
                forced={!!q}
                open={!!q || openId === c._id}
                onOpen={navigate}
                onToggle={() => setOpenId(
                  openId === c._id ? null : c._id
                )}
              />
            ))}
          </div>
        )}
      </Section>

      {/* General notes */}
      {!q && <GeneralNotes notes={looseNotes} />}

    </div>
  );
}
