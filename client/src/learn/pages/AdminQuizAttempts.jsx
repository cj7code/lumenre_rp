/**
 * ==========================================================
 * learn/pages/AdminQuizAttempts.jsx
 * route: /admin/quiz/quizzes/:id/attempts
 * ----------------------------------------------------------
 * See every student's attempt of a quiz, compare their answers
 * with the correct ones, and fix the marks by hand when the
 * system got something wrong (also lets you mark essays).
 *
 *   Mark correct / Mark wrong   one click
 *   Marks box                   any value up to the question's marks
 *   Re-grade all attempts       after correcting an answer in the quiz
 *
 * Marks set by hand are kept when attempts are re-graded.
 * ==========================================================
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api';
import Icon from '../components/Icon';
import { BackLink, Callout, EmptyState, PageHeader, Spinner, timeAgo } from '../components/ui';
import { useConfirm, useToast } from '../components/Feedback';

// Stored answer shapes: mcq / true-false { selectedKey }, multi-select { selectedKeys },
// fill-in { blankAnswers }, matching { matches: [{ promptKey, optionKey }] }, essay { essayText }
function studentAnswer(q, r) {
  if (!q) return '';
  const opt = (k) => q.options?.find((o) => o.key === k)?.text || (q.type === 'true_false' ? (k === 'a' ? 'True' : 'False') : k);
  if (q.type === 'mcq' || q.type === 'true_false') return r?.selectedKey ? opt(r.selectedKey) : 'No answer';
  if (q.type === 'multi_select') { const ks = r?.selectedKeys || []; return ks.length ? ks.map(opt).join(', ') : 'No answer'; }
  if (q.type === 'fill_blank') { const a = (r?.blankAnswers || []).filter((x) => String(x || '').trim()); return a.length ? a.join('  |  ') : 'No answer'; }
  if (q.type === 'matching') {
    const m = r?.matches || [];
    return m.length ? m.map((x) => `${q.matchingPrompts?.find((p) => p.key === x.promptKey)?.text || x.promptKey} → ${q.matchingOptions?.find((o) => o.key === x.optionKey)?.text || x.optionKey}`).join('\n') : 'No answer';
  }
  return String(r?.essayText || '').trim() || 'No answer';
}

function correctAnswer(q) {
  if (!q) return '';
  if (q.type === 'mcq' || q.type === 'true_false' || q.type === 'multi_select') {
    return (q.correctOptionKeys || []).map((k) => q.options?.find((o) => o.key === k)?.text || (q.type === 'true_false' ? (k === 'a' ? 'True' : 'False') : k)).join(', ');
  }
  if (q.type === 'fill_blank') return (q.blanks || []).map((b) => (b.acceptableAnswers || []).join(' / ')).join('  |  ');
  if (q.type === 'matching') return (q.correctMatches || []).map((m) => `${q.matchingPrompts?.find((x) => x.key === m.promptKey)?.text || m.promptKey} → ${q.matchingOptions?.find((x) => x.key === m.optionKey)?.text || m.optionKey}`).join('\n');
  return q.modelAnswer || '';
}

/* One attempt: answers, marks and the buttons to fix them */
function Marker({ attemptId, onSaved }) {
  const toast = useToast();
  const [attempt, setAttempt] = useState(null);
  const [marks, setMarks] = useState({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/attempts/${attemptId}`).then(({ data }) => {
      setAttempt(data.attempt);
      setMarks(Object.fromEntries(data.attempt.answers.map((a) => [a.question._id, a.pointsAwarded ?? 0])));
      setNote(data.attempt.adminNote || '');
    }).catch(() => toast.error('Could not load this attempt'));
  }, [attemptId]); // eslint-disable-line react-hooks/exhaustive-deps

  const answers = attempt?.answers || [];
  const total = useMemo(() => answers.reduce((s, a) => s + (Number(marks[a.question._id]) || 0), 0), [answers, marks]);
  const max = answers.reduce((s, a) => s + (a.pointsPossible || 0), 0);
  const pct = max ? Math.round((total / max) * 1000) / 10 : 0;

  if (!attempt) return <div className="p-6"><Spinner /></div>;

  const set = (id, v, possible) => setMarks((m) => ({ ...m, [id]: Math.min(Math.max(Number(v) || 0, 0), possible) }));

  const save = async () => {
    const changed = answers
      .filter((a) => Number(marks[a.question._id]) !== (a.pointsAwarded ?? 0))
      .map((a) => ({ question: a.question._id, pointsAwarded: Number(marks[a.question._id]) }));
    if (!changed.length && note === (attempt.adminNote || '')) return toast.info?.('Nothing to save') || toast.success('Nothing changed');
    setBusy(true);
    try {
      await api.patch(`/attempts/${attemptId}/adjust`, { answers: changed, note });
      toast.success('Marks updated. The student sees the new score.');
      onSaved();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not save the marks'); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-4 border-t border-line bg-sunk/40 p-4 sm:p-5">
      {answers.map((a, i) => {
        const q = a.question;
        const possible = a.pointsPossible || 0;
        const value = marks[q._id];
        const full = Number(value) >= possible;
        return (
          <div key={q._id} className="card p-4">
            <div className="flex flex-wrap items-start gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand-strong">{i + 1}</span>
              <div className="min-w-0 flex-1 basis-64">
                <p className="text-sm font-semibold leading-snug text-ink whitespace-pre-line">{q.text}</p>
                <p className="mt-1.5 text-xs font-semibold text-faint">Student answered</p>
                <p className="whitespace-pre-line rounded-lg bg-sunk px-3 py-2 text-sm text-ink">{studentAnswer(q, a.response)}</p>
                <p className="mt-2 text-xs font-semibold text-faint">{q.type === 'essay' ? 'Model answer' : 'Correct answer'}</p>
                <p className="whitespace-pre-line rounded-lg bg-good-soft px-3 py-2 text-sm text-ink">{correctAnswer(q) || '—'}</p>
              </div>
              <div className="w-full shrink-0 sm:w-44">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-faint">Marks</span>
                  {a.manualOverride && <span className="chip-brand !px-2 !py-0.5 !text-[10px]">Set by hand</span>}
                </div>
                <div className="flex items-center gap-2">
                  <input type="number" min="0" max={possible} step="0.5" value={value} onChange={(e) => set(q._id, e.target.value, possible)} className="input !py-2 text-center font-bold" aria-label={`Marks for question ${i + 1}`} />
                  <span className="shrink-0 text-sm text-muted">/ {possible}</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => set(q._id, possible, possible)} className={`btn-sm rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${full ? 'border-good bg-good-soft text-good' : 'border-line text-muted hover:text-ink'}`}>Correct</button>
                  <button type="button" onClick={() => set(q._id, 0, possible)} className={`btn-sm rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${Number(value) === 0 ? 'border-bad bg-bad-soft text-bad' : 'border-line text-muted hover:text-ink'}`}>Wrong</button>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block">
          <span className="field-label">Note (optional, for your records)</span>
          <input className="input" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Question 4 had two valid answers" />
        </label>
        <div className="flex items-center gap-4">
          <p className="text-sm text-muted">New score <strong className="text-lg text-ink">{Math.round(total * 100) / 100}/{max}</strong> <span className="font-semibold text-ink">({pct}%)</span></p>
          <button type="button" onClick={save} disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Save marks'}</button>
        </div>
      </div>
    </div>
  );
}

export default function AdminQuizAttempts() {
  const { id } = useParams();
  const toast = useToast();
  const confirm = useConfirm();
  const [quiz, setQuiz] = useState(null);
  const [attempts, setAttempts] = useState(null);
  const [open, setOpen] = useState(null);
  const [filter, setFilter] = useState('');
  const [regrading, setRegrading] = useState(false);

  const load = () =>
    api.get(`/attempts/quiz/${id}/all`).then(({ data }) => setAttempts(data.attempts)).catch(() => { setAttempts([]); toast.error('Could not load attempts'); });

  useEffect(() => {
    api.get(`/quizzes/${id}`).then(({ data }) => setQuiz(data.quiz)).catch(() => {});
    load();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const regrade = async () => {
    const ok = await confirm({
      title: 'Re-grade all attempts?',
      body: 'Every attempt is marked again against the quiz as it is now, for example after you corrected an answer. Marks you set by hand are kept.',
      confirmLabel: 'Re-grade attempts',
    });
    if (!ok) return;
    setRegrading(true);
    try {
      const { data } = await api.post(`/quizzes/${id}/regrade`, {});
      toast.success(data.changed ? `${data.changed} of ${data.attempts} attempts updated` : `Checked ${data.attempts} attempts. No scores needed changing`);
      setOpen(null);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not re-grade'); }
    finally { setRegrading(false); }
  };

  const shown = (attempts || []).filter((a) => !filter.trim() || `${a.student?.name || ''} ${a.student?.studentId || ''}`.toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <div className="page space-y-6">
      <PageHeader
        back={<BackLink to={`/admin/quiz/quizzes/${id}/build`}>Edit quiz</BackLink>}
        eyebrow="Marking"
        title="Attempts & marking"
        subtitle={quiz?.title}
        actions={<button type="button" onClick={regrade} disabled={regrading || !attempts?.length} className="btn-secondary"><Icon name="retry" size={16} /> {regrading ? 'Re-grading…' : 'Re-grade all attempts'}</button>}
      />

      <Callout tone="info">
        Open an attempt to compare the student&rsquo;s answers with the correct ones. Change the marks, or press <strong>Correct</strong> or <strong>Wrong</strong>, then save. You can also mark essays here. Full marks count as correct. Fixed an answer in the quiz? Use <strong>Re-grade all attempts</strong>.
      </Callout>

      {attempts === null ? <div className="skeleton h-40" /> : attempts.length === 0 ? (
        <EmptyState icon="quiz" title="No attempts yet" body="When students take this quiz, their attempts appear here." action={<Link to={`/admin/quiz/quizzes/${id}/build`} className="btn-secondary btn-sm">Back to quiz</Link>} />
      ) : (
        <>
          <input className="input max-w-sm" placeholder="Find a student…" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Find a student" />
          <ul className="card divide-y divide-line overflow-hidden">
            {shown.map((a) => {
              const isOpen = open === a._id;
              return (
                <li key={a._id}>
                  <button type="button" onClick={() => setOpen(isOpen ? null : a._id)} aria-expanded={isOpen} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5 text-left transition-colors hover:bg-sunk/50">
                    <span className="min-w-0 flex-1 basis-48">
                      <span className="block truncate text-sm font-semibold text-ink">{a.student?.name || 'Unknown student'}</span>
                      <span className="block truncate text-xs text-faint">{[a.student?.studentId, a.student?.batch, timeAgo(a.submittedAt || a.createdAt)].filter(Boolean).join(' · ')}</span>
                    </span>
                    {a.adjustedAt && <span className="chip-brand">Adjusted</span>}
                    <span className="text-sm text-muted">{a.score}/{a.maxScore}</span>
                    <span className={a.passed ? 'chip-good' : 'chip-warm'}>{Math.round(a.percentage || 0)}%</span>
                    <Icon name="chevR" size={16} className={`shrink-0 text-faint transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                  </button>
                  {isOpen && <Marker attemptId={a._id} onSaved={() => { load(); }} />}
                </li>
              );
            })}
            {shown.length === 0 && <li className="p-5 text-sm text-muted">No student matches “{filter}”.</li>}
          </ul>
        </>
      )}
    </div>
  );
}