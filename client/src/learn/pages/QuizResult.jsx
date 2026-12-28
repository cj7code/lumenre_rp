import { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import api from '../api';
import Icon from '../components/Icon';
import ProgressRing from '../components/ProgressRing';
import Confetti from '../components/Confetti';
import { PageSkeleton, ErrorState, Segmented, BackLink } from '../components/ui';

const TYPE_LABEL = {
  mcq: 'Multiple choice', multi_select: 'Select all that apply', true_false: 'True or false',
  fill_blank: 'Word completion', matching: 'Matching', essay: 'Essay',
};

const verdict = (pct, passed) => {
  if (pct === 100) return { title: 'Flawless!', body: 'A perfect score. That is exam-ready recall.' };
  if (passed && pct >= 80) return { title: 'Excellent work', body: 'You clearly know this material. Review the few misses below and it is locked in.' };
  if (passed) return { title: 'You passed', body: 'Solid result. Go through what you missed to push your score even higher.' };
  if (pct >= 40) return { title: 'So close', body: 'Read the explanations below, then retake — improvement shows up fast.' };
  return { title: 'Good start', body: 'Every attempt builds memory. Study the feedback below, then try again.' };
};

const fmtTime = (s) => (s == null ? null : s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

function OptionReview({ q, a }) {
  const picked = new Set(q.type === 'multi_select' ? a.response?.selectedKeys || [] : a.response?.selectedKey ? [a.response.selectedKey] : []);
  const correct = new Set(q.correctOptionKeys || []);
  return (
    <ul className="space-y-2 mt-4">
      {q.options?.map((o) => {
        const isCorrect = correct.has(o.key);
        const isPicked = picked.has(o.key);
        const cls = isCorrect ? 'border-good/50 bg-good-soft text-ink' : isPicked ? 'border-bad/50 bg-bad-soft text-ink' : 'border-line bg-surface text-muted';
        return (
          <li key={o.key} className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${cls}`}>
            <span className="shrink-0">
              {isCorrect ? <Icon name="checkCircle" size={18} className="text-good" /> : isPicked ? <Icon name="xCircle" size={18} className="text-bad" /> : <span className="block w-[18px] h-[18px] rounded-full border-2 border-line" />}
            </span>
            <span className="flex-1">{o.text}</span>
            {isPicked && <span className="text-[11px] font-semibold text-muted">Your answer</span>}
          </li>
        );
      })}
    </ul>
  );
}

function ReviewCard({ a, index }) {
  const q = a.question || {};
  const essay = a.isAutoGraded === false;
  const tone = essay ? 'info' : a.isCorrect ? 'good' : 'bad';
  const bar = { good: 'bg-good', bad: 'bg-bad', info: 'bg-info' }[tone];
  const chip = essay ? 'chip-info' : a.isCorrect ? 'chip-good' : 'chip-bad';
  const hasOptions = ['mcq', 'multi_select', 'true_false'].includes(q.type) && q.options?.length;
  const partial = !essay && !a.isCorrect && a.pointsAwarded > 0;

  return (
    <article className="card overflow-hidden flex animate-fade-up" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <span className={`w-1.5 shrink-0 ${bar}`} />
      <div className="p-5 min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="text-xs font-bold text-faint">Q{index + 1}</span>
          <span className="chip-mute">{TYPE_LABEL[a.type] || a.type}</span>
          <span className={`${chip} ml-auto`}>
            <Icon name={essay ? 'edit' : a.isCorrect ? 'check' : 'x'} size={13} strokeWidth={2.6} />
            {essay ? 'Self-review' : a.isCorrect ? 'Correct' : partial ? 'Partly correct' : 'Incorrect'}
            {!essay && <span className="opacity-75"> · {a.pointsAwarded}/{a.pointsPossible}</span>}
          </span>
        </div>

        <p className="font-semibold text-ink leading-snug whitespace-pre-line">{q.text}</p>

        {hasOptions && <OptionReview q={q} a={a} />}

        {q.type === 'essay' && a.response?.essayText && (
          <div className="well p-3.5 mt-4">
            <p className="eyebrow mb-1">Your answer</p>
            <p className="text-sm text-ink whitespace-pre-line">{a.response.essayText}</p>
          </div>
        )}

        <div className={`mt-4 rounded-xl px-4 py-3 flex gap-3 text-sm leading-relaxed ${essay ? 'bg-info-soft text-ink' : 'bg-sunk/70 text-ink'}`}>
          <Icon name={essay ? 'edit' : 'bulb'} size={18} className={`shrink-0 mt-0.5 ${essay ? 'text-info' : 'text-gold'}`} />
          <p className="whitespace-pre-line">{a.feedback}</p>
        </div>
      </div>
    </article>
  );
}

export default function QuizResult() {
  const { id } = useParams();
  const location = useLocation();
  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    setAttempt(null); setError('');
    api.get(`/attempts/${id}`).then(({ data }) => setAttempt(data.attempt)).catch(() => setError('Could not load this result.'));
  }, [id]);

  if (error) return <ErrorState message={error}><Link to="/learn" className="btn-secondary">Back to home</Link></ErrorState>;
  if (!attempt) return <PageSkeleton />;

  const justSubmitted = location.state?.justSubmitted;
  const pointsEarned = location.state?.pointsEarned;
  const streak = location.state?.streak;
  const answers = attempt.answers || [];
  const graded = answers.filter((a) => a.isAutoGraded !== false);
  const right = graded.filter((a) => a.isCorrect).length;
  const wrong = graded.length - right;
  const essays = answers.length - graded.length;
  const pct = Math.round(attempt.percentage || 0);
  const v = verdict(pct, attempt.passed);
  const time = fmtTime(attempt.timeTakenSeconds);

  const shown = answers.map((a, i) => ({ a, i })).filter(({ a }) => filter === 'all' || (filter === 'wrong' ? a.isAutoGraded !== false && !a.isCorrect : a.isAutoGraded !== false && a.isCorrect));
  const courseId = attempt.quiz?.course?._id || attempt.quiz?.course;

  return (
    <div className="page-narrow">
      {justSubmitted && attempt.passed && <Confetti />}

      <section className="hero p-6 sm:p-8 mb-6">
        <div className="relative flex flex-col sm:flex-row items-center gap-6 sm:gap-8 text-center sm:text-left">
          <ProgressRing percent={pct} size={132} stroke={11} tone="white" track="stroke-white/20">
            <div>
              <p className="font-display text-4xl font-extrabold leading-none">{pct}<span className="text-lg">%</span></p>
            </div>
          </ProgressRing>
          <div className="min-w-0">
            <p className="text-sm text-white/70 truncate">{attempt.quiz?.title}</p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight mt-0.5">{v.title}</h1>
            <p className="text-sm text-white/80 mt-1.5 max-w-md">{v.body}</p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-4">
              <span className="glass rounded-full px-3 py-1 text-xs font-semibold inline-flex items-center gap-1.5">
                <Icon name={attempt.passed ? 'checkCircle' : 'target'} size={14} /> {attempt.passed ? 'Passed' : `Pass mark ${attempt.quiz?.passPercentage ?? 50}%`}
              </span>
              <span className="glass rounded-full px-3 py-1 text-xs font-semibold">{attempt.score} / {attempt.maxScore} pts</span>
              {time && <span className="glass rounded-full px-3 py-1 text-xs font-semibold inline-flex items-center gap-1.5"><Icon name="clock" size={13} />{time}</span>}
            </div>
          </div>
        </div>
      </section>

      {justSubmitted && (
        <div className="grid grid-cols-2 gap-3 mb-6 animate-fade-up">
          <div className="card p-4 flex items-center gap-3">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-gold-soft text-gold"><Icon name="star" size={20} fill="currentColor" /></span>
            <div><p className="font-display text-xl font-bold text-ink leading-none">+{pointsEarned ?? 0} XP</p><p className="text-xs text-muted mt-1">Earned this attempt</p></div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-warm-soft text-warm"><Icon name="flame" size={20} fill="currentColor" /></span>
            <div><p className="font-display text-xl font-bold text-ink leading-none">{streak || 1}-day streak</p><p className="text-xs text-muted mt-1">{streak > 1 ? 'Keep the chain alive' : 'Come back tomorrow'}</p></div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3 mb-8">
        {[['Correct', right, 'text-good', 'checkCircle'], ['Incorrect', wrong, 'text-bad', 'xCircle'], ['Self-review', essays, 'text-info', 'edit']].map(([label, n, cls, icon]) => (
          <div key={label} className="card p-4 text-center">
            <Icon name={icon} size={20} className={`mx-auto mb-1 ${cls}`} />
            <p className="font-display text-2xl font-bold text-ink leading-none">{n}</p>
            <p className="text-xs text-muted mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="font-display text-lg font-bold text-ink">Review your answers</h2>
        <Segmented value={filter} onChange={setFilter} options={[
          { value: 'all', label: 'All', count: answers.length },
          { value: 'wrong', label: 'Incorrect', count: wrong },
          { value: 'right', label: 'Correct', count: right },
        ]} />
      </div>

      <div className="space-y-4">
        {shown.length === 0 && <div className="card p-8 text-center text-sm text-muted">{filter === 'wrong' ? 'No incorrect answers — brilliant!' : 'Nothing to show here.'}</div>}
        {shown.map(({ a, i }) => <ReviewCard key={i} a={a} index={i} />)}
      </div>

      <div className="flex flex-wrap gap-3 mt-8">
        {attempt.quiz?._id && attempt.quiz?.source !== 'google_form' && <Link to={`/learn/quiz/${attempt.quiz._id}`} className="btn-primary"><Icon name="retry" size={16} /> Retake quiz</Link>}
        {courseId && <Link to={`/learn/courses/${courseId}`} className="btn-secondary">Back to course</Link>}
        <Link to="/learn" className="btn-ghost">Home</Link>
      </div>
    </div>
  );
}
