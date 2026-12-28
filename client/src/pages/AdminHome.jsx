/**
 * ==========================================================
 * pages/AdminHome.jsx
 * ----------------------------------------------------------
 * The single administrator dashboard. Results, quizzes and
 * notes are summarised together, with one welcome.
 * ==========================================================
 */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api, { portalApi } from "../learn/api";
import { useAuth } from "../learn/context/AuthContext";
import Icon from "../learn/components/Icon";
import { Avatar, IconTile, PageHeader, ProgressBar, Section, StatTile, scoreTone, timeAgo } from "../learn/components/ui";

const ACTIONS = [
  { to: "/admin/upload", icon: "upload", tone: "good", title: "Upload results", body: "Add result slips and release them to students." },
  { to: "/admin/students", icon: "users", tone: "warm", title: "Manage students", body: "Add learners one by one or import many at once." },
  { to: "/admin/notes/new", icon: "note", tone: "violet", title: "Write a note", body: "Share notes, pictures, PDFs or PowerPoint slides." },
  { to: "/admin/quiz/quizzes/paste", icon: "paste", tone: "brand", title: "Paste a quiz", body: "Import questions from any AI chat, with a live preview." },
  { to: "/admin/quiz/quizzes/ai", icon: "wand", tone: "info", title: "Generate with AI", body: "Draft a full question set from a single topic." },
  { to: "/admin/quiz/courses", icon: "book", tone: "brand", title: "Courses & topics", body: "Organise how quizzes are grouped for students." },
];

export default function AdminHome() {
  const { user } = useAuth();
  const [slips, setSlips] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [notes, setNotes] = useState(null);
  const [byQuiz, setByQuiz] = useState([]);
  const [recent, setRecent] = useState([]);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    portalApi.get("/result-slips/dashboard").then(({ data }) => setSlips(data.data)).catch(() => setSlips({}));
    portalApi.get("/result-slips/recent").then(({ data }) => setRecent(data.data || [])).catch(() => {});
    portalApi.get("/notes/stats").then(({ data }) => setNotes(data.data)).catch(() => setNotes({}));
    portalApi.get("/student-activity").then(({ data }) => setLogs((data.data || []).slice(0, 6))).catch(() => {});
    api.get("/analytics/overview").then(({ data }) => setQuiz(data)).catch(() => setQuiz({}));
    api.get("/analytics/by-quiz").then(({ data }) => setByQuiz(data.rows || [])).catch(() => {});
  }, []);

  const v = (src, key, suffix = "") => (src && src[key] != null ? `${src[key]}${suffix}` : "—");
  const first = (user?.name || "").split(" ")[0] || "admin";

  return (
    <div className="page space-y-8">
      <PageHeader
        eyebrow="Admin"
        title={`Welcome back, ${first}`}
        subtitle="Results, quizzes and notes at a glance, and what needs your attention."
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4 -mt-2">
        <StatTile icon="users" tone="info" label="Students" value={v(slips, "totalStudents")} to="/admin/students" />
        <StatTile icon="medal" tone="good" label="Released results" value={v(slips, "releasedResults")} hint={slips?.pendingResults != null ? `${slips.pendingResults} locked` : undefined} to="/admin/results" />
        <StatTile icon="upload" tone="warm" label="Uploaded slips" value={v(slips, "uploadedResults")} to="/admin/upload" />
        <StatTile icon="quiz" tone="brand" label="Quizzes" value={v(quiz, "quizCount")} hint={quiz?.attemptCount != null ? `${quiz.attemptCount} attempts` : undefined} to="/admin/quiz/quizzes" />
        <StatTile icon="target" tone="violet" label="Quiz average" value={v(quiz, "avgPercentage", "%")} hint={quiz?.passRate != null ? `${quiz.passRate}% pass rate` : undefined} to="/admin/quiz/analytics" />
        <StatTile icon="note" tone="info" label="Notes" value={v(notes, "published")} hint={notes?.drafts ? `${notes.drafts} draft${notes.drafts === 1 ? "" : "s"}` : "published"} to="/admin/notes" />
      </div>

      <Section title="Quick actions">
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
          {ACTIONS.map((a) => (
            <Link key={a.to} to={a.to} className="card card-hover p-5 group flex items-start gap-4">
              <IconTile name={a.icon} tone={a.tone} size={44} />
              <div className="min-w-0">
                <p className="font-display font-bold text-ink flex items-center gap-1.5">
                  {a.title}
                  <Icon name="arrowR" size={15} className="text-faint group-hover:translate-x-1 group-hover:text-brand transition" />
                </p>
                <p className="text-sm text-muted mt-1 leading-relaxed">{a.body}</p>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <div className="grid lg:grid-cols-2 gap-6">
        <Section title="Recent result uploads" right={<Link to="/admin/results" className="text-xs font-semibold text-brand-strong hover:underline">Manage</Link>}>
          <div className="card divide-y divide-line overflow-hidden">
            {recent.length === 0 && <p className="p-5 text-sm text-muted">No recent uploads.</p>}
            {recent.slice(0, 6).map((r) => (
              <div key={r._id} className="flex items-center gap-3 px-4 py-3">
                <Avatar name={r.student?.fullName} size={34} tone="mute" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink truncate">{r.student?.fullName}</p>
                  <p className="text-xs text-faint truncate">{r.student?.studentId} · {r.academicYear} · Y{r.year} S{r.semester}</p>
                </div>
                <span className={r.released ? "chip-good" : "chip-warm"}>{r.released ? "Released" : "Locked"}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Quiz performance" right={<Link to="/admin/quiz/analytics" className="text-xs font-semibold text-brand-strong hover:underline">Full analytics</Link>}>
          <div className="card p-5 space-y-4">
            {byQuiz.length === 0 && <p className="text-sm text-muted">Scores appear here once students start taking quizzes.</p>}
            {byQuiz.slice(0, 6).map((r) => (
              <div key={r.quiz?._id}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-ink truncate pr-3">{r.quiz?.title}</span>
                  <span className="font-bold text-ink shrink-0">{Math.round(r.avgPercentage)}%</span>
                </div>
                <ProgressBar percent={r.avgPercentage} tone={scoreTone(r.avgPercentage)} />
              </div>
            ))}
          </div>
        </Section>
      </div>

      <Section title="Recent student activity" right={<Link to="/admin/student-activity" className="text-xs font-semibold text-brand-strong hover:underline">View all</Link>}>
        <div className="card divide-y divide-line overflow-hidden">
          {logs.length === 0 && <p className="p-5 text-sm text-muted">No activity yet.</p>}
          {logs.map((l) => (
            <div key={l._id} className="flex items-center gap-3 px-4 py-3">
              <Avatar name={l.student?.fullName} size={32} tone="mute" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink truncate">{l.student?.fullName || "Unknown"}</p>
                <p className="text-xs text-faint truncate">{l.description || l.action.replace(/_/g, " ").toLowerCase()}</p>
              </div>
              <span className="text-xs text-faint shrink-0">{timeAgo(l.createdAt)}</span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
