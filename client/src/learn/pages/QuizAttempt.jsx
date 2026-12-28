import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api, { portalApi } from '../api';
import QuestionRenderer from '../components/QuestionRenderer';
import Icon from '../components/Icon';
import ThemeToggle from '../components/ThemeToggle';
import { Spinner, ErrorState } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useConfirm, useToast } from '../components/Feedback';

const TYPE_LABEL = {
  mcq: 'Multiple choice', multi_select: 'Select all that apply', true_false: 'True or false',
  fill_blank: 'Word completion', matching: 'Matching', essay: 'Essay',
};

const hasAnswer = (q, a) => {
  if (!a) return false;
  switch (q.type) {
    case 'mcq': case 'true_false': return !!a.selectedKey;
    case 'multi_select': return (a.selectedKeys || []).length > 0;
    case 'fill_blank': return (a.blankAnswers || []).some((x) => x && x.trim());
    case 'matching': return (a.matches || []).length > 0;
    case 'essay': return !!(a.essayText && a.essayText.trim());
    default: return false;
  }
};

export default function QuizAttempt() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false); // fades the quiz out before leaving
  const { setUser } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();

  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({}); // questionId -> response
  const [current, setCurrent] = useState(0);
  const [startedAt] = useState(new Date().toISOString());
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [flagged, setFlagged] = useState({});
  const [showMap, setShowMap] = useState(false);
  const stateRef = useRef({});
  stateRef.current = { answers, questions, submitting };

  useEffect(() => {
    api.get(`/quizzes/${id}/questions`)
      .then(({ data }) => {
        setQuiz(data.quiz);
        setQuestions(data.questions);
        if (data.quiz.timeLimitMinutes > 0) setSecondsLeft(data.quiz.timeLimitMinutes * 60);
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load this quiz'));
  }, [id]);

  const submit = useCallback(async () => {
    const { answers: ans, questions: qs, submitting: busy } = stateRef.current;
    if (busy) return;
    setSubmitting(true);
    try {
      const payload = { startedAt, answers: qs.map((q) => ({ questionId: q._id, response: ans[q._id] || {} })) };
      const { data } = await api.post(`/attempts/${id}/submit`, payload);
      // Keep sidebar points/streak in sync immediately.
      try {
        const me = await portalApi.get('/auth/me');
        setUser(me.data.data.student);
      } catch { /* non-fatal */ }
      navigate(`/learn/results/${data.attempt._id}`, { replace: true, state: { justSubmitted: true, pointsEarned: data.pointsEarned, streak: data.streak } });
    } catch (err) {
      setSubmitting(false);
      toast.error(err.response?.data?.message || 'Could not submit. Check your connection and try again.');
    }
  }, [id, navigate, setUser, startedAt, toast]);

  // countdown
  useEffect(() => {
    if (secondsLeft === null) return undefined;
    if (secondsLeft <= 0) { submit(); return undefined; }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, submit]);

  const q = questions[current];
  const go = useCallback((n) => setCurrent((c) => Math.min(Math.max(c + n, 0), Math.max(questions.length - 1, 0))), [questions.length]);

  // keyboard: ← → navigate, 1-9 / A-F choose an option
  useEffect(() => {
    const onKey = (e) => {
      if (!q || e.metaKey || e.ctrlKey || e.altKey) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) && e.target.type !== 'radio' && e.target.type !== 'checkbox') return;
      if (e.key === 'ArrowRight') { go(1); return; }
      if (e.key === 'ArrowLeft') { go(-1); return; }
      const idx = /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : 'abcdefghij'.indexOf(e.key.toLowerCase());
      if (idx < 0 || !q.options?.[idx]) return;
      const key = q.options[idx].key;
      if (q.type === 'mcq' || q.type === 'true_false') {
        setAnswers((p) => ({ ...p, [q._id]: { selectedKey: key } }));
      } else if (q.type === 'multi_select') {
        setAnswers((p) => {
          const sel = p[q._id]?.selectedKeys || [];
          return { ...p, [q._id]: { selectedKeys: sel.includes(key) ? sel.filter((k) => k !== key) : [...sel, key] } };
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, go]);

  const leave = async () => {
    const ok = await confirm({ title: 'Leave this quiz?', body: 'Your answers so far will not be saved.', confirmLabel: 'Leave quiz', danger: true });
    if (!ok) return;
    // fade the quiz out, then go back, so the screen change feels smooth
    setLeaving(true);
    setTimeout(() => (window.history.length > 1 ? navigate(-1) : navigate('/learn')), 280);
  };

  const finish = async () => {
    const unanswered = questions.filter((qq) => !hasAnswer(qq, answers[qq._id])).length;
    const ok = await confirm({
      title: 'Submit your answers?',
      body: unanswered
        ? `You have ${unanswered} unanswered question${unanswered > 1 ? 's' : ''}. They will be marked incorrect.`
        : 'You have answered every question. Ready to see how you did?',
      confirmLabel: 'Submit quiz', danger: unanswered > 0,
    });
    if (ok) submit();
  };

  if (error) return <ErrorState message={error} />;
  if (!quiz) return <div className="min-h-screen bg-canvas"><Spinner label="Loading quiz" /></div>;
  if (questions.length === 0) return <ErrorState message="This quiz has no questions yet." />;

  const answeredCount = questions.filter((qq) => hasAnswer(qq, answers[qq._id])).length;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const last = current === questions.length - 1;
  const urgent = secondsLeft !== null && secondsLeft < 60;
  const pct = (answeredCount / questions.length) * 100;

  return (
    <div className={`min-h-screen bg-canvas flex flex-col transition-all duration-300 ease-smooth ${leaving ? "opacity-0 translate-y-2 scale-[.985] pointer-events-none" : ""}`}>
      {/* Focus-mode header */}
      <header className="sticky top-0 z-30 bg-canvas/90 backdrop-blur-md border-b border-line">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
          <button onClick={leave} className="btn-ghost !p-2 -ml-2" aria-label="Leave quiz"><Icon name="x" size={20} /></button>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink truncate">{quiz.title}</p>
            <p className="text-[11px] text-faint">Question {current + 1} of {questions.length} · {answeredCount} answered</p>
          </div>
          {secondsLeft !== null && (
            <span className={`inline-flex items-center gap-1.5 font-mono text-sm font-semibold px-3 py-1.5 rounded-xl ${urgent ? 'bg-bad-soft text-bad animate-pulse' : 'bg-sunk text-ink'}`}>
              <Icon name="clock" size={15} /> {fmt(Math.max(secondsLeft, 0))}
            </span>
          )}
          <ThemeToggle />
        </div>
        <div className="h-1 bg-sunk"><div className="h-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} /></div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 sm:py-10">
        <div key={q._id} className="animate-fade-up">
          <div className="flex items-center justify-between mb-3">
            <span className="chip-brand">{TYPE_LABEL[q.type] || q.type}</span>
            <button
              onClick={() => setFlagged((f) => ({ ...f, [q._id]: !f[q._id] }))}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg transition ${flagged[q._id] ? 'bg-warm-soft text-warm' : 'text-faint hover:text-ink hover:bg-sunk'}`}
            >
              <Icon name="flag" size={14} fill={flagged[q._id] ? 'currentColor' : 'none'} /> {flagged[q._id] ? 'Flagged' : 'Flag for review'}
            </button>
          </div>

          {q.type !== 'fill_blank' && (
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink leading-snug mb-6 whitespace-pre-line">{q.text}</h2>
          )}
          {q.type === 'fill_blank' && <p className="text-sm text-muted mb-4">Complete the sentence by filling in the blanks.</p>}

          <QuestionRenderer question={q} value={answers[q._id]} onChange={(val) => setAnswers((prev) => ({ ...prev, [q._id]: val }))} />
        </div>
      </main>

      {/* Question map sheet */}
      {showMap && (
        <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center animate-fade-in" onClick={() => setShowMap(false)}>
          <div className="absolute inset-0 backdrop-blur-sm" style={{ background: 'rgb(var(--scrim) / .5)' }} />
          <div className="relative w-full sm:max-w-lg bg-raised border border-line rounded-t-3xl sm:rounded-3xl shadow-pop p-5 animate-sheet-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-ink">Question map</h3>
              <button className="btn-ghost !p-1.5" onClick={() => setShowMap(false)} aria-label="Close"><Icon name="x" size={18} /></button>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-[50vh] overflow-y-auto">
              {questions.map((qq, i) => {
                const done = hasAnswer(qq, answers[qq._id]);
                return (
                  <button key={qq._id} onClick={() => { setCurrent(i); setShowMap(false); }}
                    className={`relative aspect-square rounded-xl text-sm font-bold transition ${
                      i === current ? 'bg-brand text-brand-fg' : done ? 'bg-brand-soft text-brand-strong' : 'bg-sunk text-muted hover:text-ink'
                    }`}>
                    {i + 1}
                    {flagged[qq._id] && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-warm" />}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-4 text-[11px] text-faint mt-4">
              <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-brand-soft" /> Answered</span>
              <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-sunk" /> Unanswered</span>
              <span className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full bg-warm" /> Flagged</span>
            </div>
          </div>
        </div>
      )}

      {/* Sticky action bar */}
      <footer className="sticky bottom-0 z-30 bg-canvas/90 backdrop-blur-md border-t border-line pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <button disabled={current === 0} onClick={() => go(-1)} className="btn-secondary"><Icon name="arrowL" size={16} /><span className="hidden sm:inline">Previous</span></button>
          <button onClick={() => setShowMap(true)} className="btn-ghost flex-1 sm:flex-none sm:mx-auto">
            <Icon name="grid" size={16} /> {current + 1} / {questions.length}
          </button>
          {last ? (
            <button disabled={submitting} onClick={finish} className="btn-primary px-6">{submitting ? 'Submitting…' : 'Finish'}<Icon name="check" size={16} strokeWidth={2.6} /></button>
          ) : (
            <button onClick={() => go(1)} className="btn-primary px-6">Next<Icon name="arrowR" size={16} /></button>
          )}
        </div>
      </footer>
    </div>
  );
}