
/**
 * ==========================================================
 * pages/StudentHome.jsx
 * ----------------------------------------------------------
 * The student home, built like the public landing page: one
 * long page you scroll down, section by section, with the
 * persistent navbar on top and a footer at the bottom.
 *
 *   Hero            greeting, level, the two main buttons
 *   Numbers         XP, quizzes done, streak, class rank
 *   Next step       one clear action + recent quiz scores
 *   Week & badges   study days against a goal (dark band)
 *   Explore         where everything lives
 *   Study tips      three habits for today
 *   Call to action  one last nudge, then the footer
 *
 * Courses, notes and videos stay in the Courses tab; anything
 * new arrives through the notification bell.
 * ==========================================================
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api from "../learn/api";
import { useAuth } from "../learn/context/AuthContext";
import { BADGES, greeting, lastDays, levelFor } from "../learn/lib/gamify";
import Icon from "../learn/components/Icon";
import Reveal from "../learn/components/Reveal";
import CountUp from "../learn/components/CountUp";
import ProgressRing from "../learn/components/ProgressRing";
import StudentFooter from "../learn/components/StudentFooter";
import { EcgLine } from "../learn/components/Art";
import { timeAgo } from "../learn/components/ui";

const W = "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8";
const WEEKLY_GOAL = 4;

const TIPS = [
  ["Teach it back", "Explain a concept out loud as if you were talking to a patient."],
  ["Test yourself first", "Recalling an answer teaches more than re-reading or highlighting."],
  ["Link drugs to patients", "For every drug, know why they need it and what you will watch for."],
  ["Little and often", "Short sessions every day beat one long cram the night before."],
  ["Protect your sleep", "Your brain files what you learned while you rest."],
  ["Learn from wrong answers", "Read the rationale and note what you will do differently."],
  ["Draw it", "A quick sketch of a pathway or cycle helps it stick."],
  ["Hardest first", "Start with the toughest topic while your mind is fresh."],
  ["Say the steps aloud", "Talk through a procedure as if you were doing it on the ward."],
  ["Group related ideas", "Signs, causes, nursing actions and rationale belong together."],
  ["Look back briefly", "Spend two minutes on yesterday's notes before something new."],
  ["Take short breaks", "Five minutes off every 25 keeps your focus sharp."],
  ["Ask why", "Ask “why?” three times about each nursing action."],
  ["Celebrate small wins", "Finish one quiz today. That is progress."],
];

const dayOfYear = () =>
  Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000
  );

function encouragement({ streak, toNext, level }) {
  if (streak >= 2) {
    return `You are on a ${streak}-day streak. Keep it going, one focused session at a time.`;
  }

  if (toNext > 0) {
    return `Just ${toNext} XP to reach Level ${level + 1}. Every question you answer builds your confidence.`;
  }

  return "Every question you answer builds your confidence. Let's make today count.";
}

function Starburst({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M24 3v11M24 34v11M3 24h11M34 24h11M9 9l8 8M31 31l8 8M39 9l-8 8M17 31l-8 8" />
    </svg>
  );
}

/* Hero artwork */
function HeroArt({ next, streak, points, level, done, total }) {
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="relative mx-auto grid aspect-square w-full max-w-[32rem] place-items-center">
      <div className="absolute inset-[3%] overflow-hidden rounded-full bg-gradient-to-br from-accent via-brand to-info shadow-pop">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(rgb(255 255 255 / .55) 1.2px, transparent 1.2px)",
            backgroundSize: "22px 22px",
          }}
        />
        <EcgLine
          className="absolute inset-x-0 bottom-[18%] h-24 w-full opacity-30"
          stroke="white"
        />
        <div className="absolute -bottom-1/4 -left-1/4 aspect-square w-3/4 rounded-full bg-black/10" />
      </div>

      <Starburst className="spin-slow absolute left-[8%] top-[4%] w-12 text-pop sm:w-14" />
      <span className="float-b absolute right-[3%] top-[16%] h-5 w-5 rotate-45 rounded-[4px] border-[3px] border-warm" />
      <span className="float-c absolute bottom-[8%] left-[10%] h-4 w-4 rounded-full bg-violet" />

      <div className="relative h-[22rem] w-full max-w-[24rem] select-none sm:h-[25rem]">
        <div
          className="float-a card absolute left-0 right-4 top-10 p-5 shadow-pop"
          style={{ "--r": "-1.5deg" }}
        >
          <p className="eyebrow mb-1.5">Your next step</p>
          <p className="font-display text-[15px] font-bold leading-snug text-ink break-words">
            {next ? next.title : "You are all caught up. Great work!"}
          </p>
          <p className="mt-1 text-xs text-faint whitespace-normal break-words">
            {next
              ? [next.courseName, `${next.questionCount} questions`]
                  .filter(Boolean)
                  .join(" · ")
              : "New quizzes will appear here."}
          </p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-sunk">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${Math.max(pct, 8)}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] font-semibold text-muted">
            {done} of {total} quizzes completed
          </p>
        </div>

        <div
          className="float-b card absolute -right-2 top-0 flex items-center gap-3 p-3 shadow-lift"
          style={{ "--r": "3deg" }}
        >
          <ProgressRing percent={pct} size={52} stroke={6} tone="good">
            <span className="text-[12px] font-extrabold text-ink">{pct}%</span>
          </ProgressRing>
          <div className="pr-1">
            <p className="text-xs font-bold leading-tight text-ink">Progress</p>
            <p className="text-[11px] text-faint">Quizzes done</p>
          </div>
        </div>

        <div
          className="float-c card absolute -left-3 bottom-14 flex items-center gap-3 px-3.5 py-3 shadow-lift"
          style={{ "--r": "-3deg" }}
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-warm-soft text-warm">
            <Icon name="flame" size={20} fill="currentColor" className="animate-flame" />
          </span>
          <div>
            <p className="font-display font-extrabold leading-none text-ink">
              {streak}-day streak
            </p>
            <p className="mt-1 text-[11px] text-faint">Keep it going</p>
          </div>
        </div>

        <div
          className="float-a card absolute bottom-4 right-0 flex items-center gap-3 px-3.5 py-3 shadow-lift"
          style={{ "--r": "2deg" }}
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold-soft text-gold">
            <Icon name="star" size={20} fill="currentColor" />
          </span>
          <div>
            <p className="font-display font-extrabold leading-none text-ink">
              {points} XP
            </p>
            <p className="mt-1 text-[11px] text-faint">Level {level}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* One clear next step */
function NextStep({ next, loading }) {
  if (loading) return <div className="skeleton h-36" />;

  if (!next) {
    return (
      <div className="card min-w-0 p-6">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-good-soft text-good">
            <Icon name="checkCircle" size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-bold text-ink">
              You&rsquo;re all caught up
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Brilliant work. Revisit a course&rsquo;s notes or videos to keep
              your knowledge fresh. New quizzes will show up here.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const retry = next.reason === "retry";

  const to =
    next.source === "google_form" && next.courseId
      ? `/learn/courses/${next.courseId}?tab=quizzes`
      : `/learn/quiz/${next.quizId}`;

  const meta = [
    next.courseName,
    `${next.questionCount} question${next.questionCount === 1 ? "" : "s"}`,
    next.timeLimitMinutes ? `${next.timeLimitMinutes} min` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      to={to}
      className="card card-hover group block min-w-0 p-6"
    >
      <div className="flex items-start gap-4 min-w-0">
        <span
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
            retry
              ? "bg-warm-soft text-warm"
              : "bg-brand-soft text-brand-strong"
          }`}
        >
          <Icon name={retry ? "retry" : "play"} size={22} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="eyebrow mb-1">
            {retry ? "Improve your score" : "Start something new"}
          </p>

          <p className="font-display text-xl font-bold leading-snug text-ink transition-colors group-hover:text-brand-strong whitespace-normal break-words">
            {next.title}
          </p>

          {/* Allow course name and quiz information to wrap on mobile. */}
          <p className="mt-1 text-xs text-faint whitespace-normal break-words leading-relaxed">
            {meta}
          </p>

          {retry && next.bestPercentage != null && (
            <p className="mt-2 text-sm text-muted">
              Your best so far is {Math.round(next.bestPercentage)}%. You can
              beat it.
            </p>
          )}
        </div>
      </div>

      <p className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-strong">
        {retry ? "Try again" : "Start quiz"}
        <Icon
          name="arrowR"
          size={15}
          className="transition-transform duration-300 group-hover:translate-x-1"
        />
      </p>
    </Link>
  );
}

const EXPLORE = [
  {
    to: "/learn",
    icon: "book",
    tone: "bg-brand-soft text-brand-strong",
    title: "Courses",
    text: "Notes, slides, videos and quizzes for every course, organised unit by unit.",
  },
  {
    to: "/student/results",
    icon: "medal",
    tone: "bg-good-soft text-good",
    title: "My results",
    text: "View, print and download your released result slips.",
  },
  {
    to: "/learn/leaderboard",
    icon: "trophy",
    tone: "bg-gold-soft text-gold",
    title: "Leaderboard",
    text: "See how you are doing and keep climbing with every quiz.",
  },
];

export default function StudentHome() {
  const { user } = useAuth();
  const [quiz, setQuiz] = useState(null);

  useEffect(() => {
    api
      .get("/student/home")
      .then(({ data }) => setQuiz(data))
      .catch(() => setQuiz(false));
  }, []);

  const firstName = (user?.name || "").split(" ")[0] || "there";
  const points = quiz?.user?.points ?? user?.points ?? 0;
  const streak = quiz?.user?.currentStreak ?? user?.currentStreak ?? 0;
  const lvl = levelFor(points);
  const toNext = lvl.span - lvl.intoLevel;
  const stats = quiz?.stats;
  const next = quiz?.upNext?.[0];
  const recent = (quiz?.recent || []).filter((a) => a.quiz).slice(0, 4);
  const done = stats?.quizzesCompleted ?? 0;
  const total = stats?.quizzesAvailable ?? 0;

  const days = lastDays(quiz?.activity || [], 7);
  const activeDays = days.filter((d) => d.active).length;
  const goalMet = activeDays >= WEEKLY_GOAL;
  const earned = new Set(quiz?.user?.badges || user?.badges || []);
  const nextBadge = BADGES.find((b) => !earned.has(b.name));

  const t = dayOfYear();
  const tips = [0, 1, 2].map((i) => TIPS[(t + i) % TIPS.length]);

  const numbers = [
    { label: "Total XP", node: <CountUp value={points} /> },
    { label: "Quizzes completed", node: <CountUp value={done} /> },
    { label: "Day streak", node: <CountUp value={streak} /> },
    { label: "Class rank", node: stats?.rank ? `#${stats.rank}` : "–" },
  ];

  return (
    <div className="min-w-0 overflow-x-clip">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-sand">
        <div
          className={`${W} grid min-w-0 items-center gap-10 py-10 sm:py-14 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:py-16`}
        >
          <div className="stagger min-w-0">
            <span className="chip-brand !px-3.5 !py-1.5 !text-[13px]">
              <Icon name="heart" size={14} fill="currentColor" /> Welcome back
            </span>

            <h1 className="mt-5 font-display text-[2.4rem] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink sm:text-5xl xl:text-[3.6rem]">
              {greeting()},{" "}
              <span className="bg-gradient-to-r from-brand via-info to-accent bg-clip-text text-transparent">
                {firstName}.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
              {encouragement({ streak, toNext, level: lvl.level })}
            </p>

            <div className="mt-6 flex max-w-sm items-center gap-3">
              <span className="shrink-0 text-sm font-bold text-ink">
                Level {lvl.level}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-sunk">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-700"
                  style={{ width: `${lvl.percent}%` }}
                />
              </div>
              <span className="shrink-0 text-sm font-semibold text-muted">
                {points} XP
              </span>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/learn" className="btn-primary btn-lg group !rounded-full">
                Open courses{" "}
                <Icon
                  name="arrowR"
                  size={18}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
              <Link
                to="/student/results"
                className="btn-secondary btn-lg !rounded-full"
              >
                View my results
              </Link>
            </div>
          </div>

          <HeroArt
            next={next}
            streak={streak}
            points={points}
            level={lvl.level}
            done={done}
            total={total}
          />
        </div>
      </section>

      {/* Numbers */}
      <section className="py-14 sm:py-20">
        <div className={`${W} grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4`}>
          {numbers.map((n, i) => (
            <Reveal
              key={n.label}
              delay={i * 80}
              className="text-center"
            >
              <p className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
                {quiz === null ? "…" : n.node}
              </p>
              <p className="mt-2 text-sm font-semibold text-muted">{n.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Next step and recent scores */}
      <section className="section-sand py-20 sm:py-24">
        <div className={`${W} grid min-w-0 gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16`}>
          <Reveal className="min-w-0">
            <p className="eyebrow mb-2">Keep going</p>
            <h2 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-4xl">
              Pick up where you left off
            </h2>
            <p className="mb-6 mt-4 max-w-md leading-relaxed text-muted">
              One clear thing to do next, chosen from your progress. A few
              focused minutes is all it takes.
            </p>
            <NextStep next={next} loading={quiz === null} />
          </Reveal>

          <Reveal delay={120} className="min-w-0">
            <p className="eyebrow mb-2">How it went</p>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Your recent scores
            </h2>

            <div className="card mt-5 min-w-0 overflow-hidden">
              {recent.length === 0 ? (
                <p className="p-6 text-sm leading-relaxed text-muted">
                  {quiz === null
                    ? "Loading…"
                    : "Take your first quiz and your scores will appear here, each with a full review of your answers."}
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {recent.map((a) => (
                    <li key={a._id} className="min-w-0">
                      <Link
                        to={`/learn/results/${a._id}`}
                        className="group flex min-w-0 items-start gap-3 px-3 py-4 transition-colors hover:bg-sunk/50 sm:items-center sm:gap-4 sm:px-5"
                      >
                        <span className="min-w-0 flex-1">
                          {/* Full quiz title: no truncation. */}
                          <span className="block whitespace-normal break-words font-semibold leading-snug text-ink transition-colors group-hover:text-brand-strong">
                            {a.quiz.title}
                          </span>

                          {/* Full course name and date: no truncation. */}
                          <span className="mt-1 block whitespace-normal break-words text-xs leading-snug text-faint">
                            {[
                              a.quiz.course?.name,
                              timeAgo(a.submittedAt || a.createdAt),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </span>

                        <span
                          className={`shrink-0 whitespace-nowrap ${
                            a.passed ? "chip-good" : "chip-warm"
                          }`}
                        >
                          {Math.round(a.percentage || 0)}%
                        </span>

                        <Icon
                          name="chevR"
                          size={16}
                          className="mt-1 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 sm:mt-0"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Week and badges */}
      <section className="band py-20 sm:py-24">
        <div className={`${W} grid gap-12 lg:grid-cols-2 lg:gap-16`}>
          <Reveal>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">
              Your week
            </p>
            <h2 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl">
              Small steps, every day
            </h2>

            <div className="mt-8 flex items-center justify-between gap-1.5 sm:justify-start sm:gap-3">
              {days.map((d, i) => (
                <div key={i} className="flex flex-col items-center gap-1.5">
                  <span
                    className={`grid h-11 w-11 place-items-center rounded-full transition-all ${
                      d.today
                        ? "ring-2 ring-white/50 ring-offset-2 ring-offset-transparent"
                        : ""
                    }`}
                    style={
                      d.active
                        ? { background: "#fff", color: "#0b3a8c" }
                        : { background: "rgb(255 255 255 / .1)" }
                    }
                    title={d.date.toLocaleDateString(undefined, {
                      weekday: "long",
                      day: "numeric",
                      month: "short",
                    })}
                  >
                    {d.active ? (
                      <Icon name="check" size={18} strokeWidth={3} />
                    ) : null}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      d.today ? "text-white" : "text-white/60"
                    }`}
                  >
                    {d.date.toLocaleDateString(undefined, {
                      weekday: "narrow",
                    })}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="mt-6 h-2 max-w-md overflow-hidden rounded-full"
              style={{ background: "rgb(255 255 255 / .15)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min(100, (activeDays / WEEKLY_GOAL) * 100)}%`,
                  background: "#fff",
                }}
              />
            </div>

            <p className="mt-3 max-w-md text-sm text-white/75">
              {goalMet
                ? `Weekly goal reached with ${activeDays} study days. Fantastic!`
                : activeDays === 0
                  ? `Goal: ${WEEKLY_GOAL} study days this week. A fresh start, and even five minutes counts.`
                  : `${activeDays} of ${WEEKLY_GOAL} study days this week. ${WEEKLY_GOAL - activeDays} more to reach your goal.`}
            </p>
          </Reveal>

          <Reveal delay={120}>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">
              Badges
            </p>
            <h2 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl">
              Celebrate your progress
            </h2>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {BADGES.map((b) => {
                const on = earned.has(b.name);

                return (
                  <div
                    key={b.name}
                    className={`glass-dark rounded-2xl p-4 text-center transition-opacity ${
                      on ? "" : "opacity-55"
                    }`}
                    title={b.hint}
                  >
                    <span
                      className={`mx-auto grid h-11 w-11 place-items-center rounded-xl ${
                        on
                          ? "bg-white/15 text-pop"
                          : "bg-white/10 text-white/60"
                      }`}
                    >
                      <Icon name={b.icon} size={22} />
                    </span>
                    <p className="mt-2.5 text-xs font-semibold leading-tight">
                      {b.short}
                    </p>
                  </div>
                );
              })}
            </div>

            <p className="mt-5 max-w-md text-sm text-white/75">
              {nextBadge ? (
                <>
                  Next badge:{" "}
                  <strong className="text-white">{nextBadge.short}</strong>.{" "}
                  {nextBadge.hint}.
                </>
              ) : (
                "You have earned every badge. Outstanding!"
              )}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Explore */}
      <section className="py-20 sm:py-24">
        <div className={W}>
          <Reveal className="max-w-2xl">
            <p className="eyebrow mb-2">Explore</p>
            <h2 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-4xl">
              Everything you need, in one place
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {EXPLORE.map((e, i) => (
              <Reveal key={e.to} delay={i * 90}>
                <Link to={e.to} className="card card-hover group block h-full p-6">
                  <span
                    className={`grid h-12 w-12 place-items-center rounded-2xl ${e.tone}`}
                  >
                    <Icon name={e.icon} size={24} />
                  </span>
                  <h3 className="mt-5 font-display text-lg font-bold text-ink">
                    {e.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {e.text}
                  </p>
                  <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-strong">
                    Open{" "}
                    <Icon
                      name="arrowR"
                      size={15}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Study tips */}
      <section className="section-sand py-20 sm:py-24">
        <div className={W}>
          <Reveal className="max-w-2xl">
            <p className="eyebrow mb-2">Study smarter</p>
            <h2 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-4xl">
              Three habits for today
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {tips.map(([title, body], i) => (
              <Reveal key={title} delay={i * 90}>
                <div className="card h-full p-6">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
                      <Icon name="bulb" size={22} />
                    </span>
                    <span className="font-display text-5xl font-extrabold text-line">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display font-bold text-ink">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="py-20 sm:py-24">
        <div className={W}>
          <Reveal>
            <div className="hero p-8 text-center sm:p-14">
              <EcgLine
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full opacity-[.14]"
                stroke="white"
              />
              <Starburst className="spin-slow absolute left-6 top-6 w-10 text-pop opacity-80" />

              <h2 className="relative mx-auto max-w-2xl font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Ready to make today count?
              </h2>

              <p className="relative mx-auto mt-4 max-w-lg text-white/80">
                {next
                  ? "Your next quiz is ready whenever you are. A few focused minutes is all it takes."
                  : "Open a course and keep building your confidence, one topic at a time."}
              </p>

              <Link
                to={
                  next
                    ? next.source === "google_form" && next.courseId
                      ? `/learn/courses/${next.courseId}?tab=quizzes`
                      : `/learn/quiz/${next.quizId}`
                    : "/learn"
                }
                className="group relative mt-8 inline-flex items-center gap-2.5 rounded-full py-4 pl-7 pr-6 font-bold shadow-lift transition-transform duration-300 hover:-translate-y-0.5"
                style={{ background: "#fff", color: "#0f172a" }}
              >
                {next ? "Start your next quiz" : "Open courses"}
                <Icon
                  name="arrowR"
                  size={18}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <StudentFooter />
    </div>
  );
}
