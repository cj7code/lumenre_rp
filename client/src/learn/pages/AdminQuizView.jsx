import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api';
import Icon from '../components/Icon';
import { BackLink, PageHeader, EmptyState, Spinner, ErrorState } from '../components/ui';

const TYPE_LABEL = {
  mcq: 'Multiple choice', multi_select: 'Multiple select', true_false: 'True / False',
  fill_blank: 'Word completion', matching: 'Matching', essay: 'Essay',
};
const LETTERS = 'ABCDEFGHIJ';

// Read-only rendering of one question, with the correct answer(s) marked.
function QuestionView({ q, index }) {
  const correct = new Set(q.correctOptionKeys || []);
  return (
    <article className="card p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="grid place-items-center w-8 h-8 rounded-lg bg-sunk text-sm font-bold text-muted shrink-0">{index + 1}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="chip-brand">{TYPE_LABEL[q.type] || q.type}</span>
            <span className="text-xs text-faint">{q.points || 1} pt{(q.points || 1) > 1 ? 's' : ''}</span>
          </div>
          <p className="font-semibold text-ink leading-snug whitespace-pre-line">{q.text}</p>

          {q.options?.length > 0 && (
            <ul className="mt-3 space-y-2">
              {q.options.map((o, i) => {
                const ok = correct.has(o.key);
                return (
                  <li key={o.key} className={`flex items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-sm ${ok ? 'border-good/50 bg-good-soft text-ink font-medium' : 'border-line bg-raised text-muted'}`}>
                    <span className={`grid place-items-center w-7 h-7 rounded-full text-xs font-bold shrink-0 ${ok ? 'bg-good text-brand-fg' : 'bg-sunk text-muted'}`}>
                      {ok ? <Icon name="check" size={14} strokeWidth={3} /> : LETTERS[i] || i + 1}
                    </span>
                    <span className="flex-1">{o.text}</span>
                    {ok && <span className="text-xs font-semibold text-good">Correct</span>}
                  </li>
                );
              })}
            </ul>
          )}

          {q.type === 'fill_blank' && (
            <p className="mt-3 text-sm rounded-lg bg-good-soft px-3 py-2 text-ink">
              <span className="text-good font-semibold">Accepted: </span>{q.blanks?.map((b) => b.acceptableAnswers?.join(' / ')).join('  |  ')}
            </p>
          )}

          {q.type === 'matching' && (
            <ul className="mt-3 space-y-1.5">
              {q.correctMatches?.map((m) => (
                <li key={m.promptKey} className="rounded-lg bg-good-soft px-3 py-2 text-sm text-ink flex items-center gap-2">
                  <span>{q.matchingPrompts?.find((p) => p.key === m.promptKey)?.text}</span>
                  <Icon name="arrowR" size={14} className="text-good shrink-0" />
                  <span className="font-medium">{q.matchingOptions?.find((o) => o.key === m.optionKey)?.text}</span>
                </li>
              ))}
            </ul>
          )}

          {q.type === 'essay' && (
            <p className="mt-3 text-sm rounded-lg bg-info-soft px-3 py-2 text-ink whitespace-pre-line"><span className="text-info font-semibold">Model answer: </span>{q.modelAnswer}</p>
          )}

          {q.explanation && (
            <div className="mt-3 rounded-xl bg-sunk/70 px-3.5 py-2.5 text-sm text-muted flex gap-2.5">
              <Icon name="bulb" size={16} className="text-gold shrink-0 mt-0.5" />
              <p><span className="font-semibold text-ink">Explanation: </span>{q.explanation}</p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default function AdminQuizView() {
  const { id } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setQuiz(null); setQuestions(null); setError('');
    api.get(`/quizzes/${id}`).then(({ data }) => setQuiz(data.quiz)).catch(() => setError('Could not load this quiz.'));
    api.get(`/quizzes/${id}/questions/admin`).then(({ data }) => setQuestions(data.questions)).catch(() => setError('Could not load this quiz.'));
  }, [id]);

  if (error) return <ErrorState message={error}><Link to="/admin/quiz/quizzes" className="btn-secondary">Back to quizzes</Link></ErrorState>;
  if (!quiz || !questions) return <div className="page"><Spinner /></div>;

  const totalPts = questions.reduce((n, q) => n + (q.points || 1), 0);

  return (
    <div className="page !max-w-4xl">
      <BackLink to="/admin/quiz/quizzes">Quizzes</BackLink>
      <PageHeader
        eyebrow={`${quiz.course?.name || 'Quiz'}${quiz.topic ? ` · ${quiz.topic.name}` : ''}`}
        title={quiz.title}
        subtitle={quiz.description}
        actions={<Link to={`/admin/quiz/quizzes/${id}/build`} className="btn-secondary"><Icon name="edit" size={16} /> Edit quiz</Link>}
      />

      <div className="flex flex-wrap items-center gap-2 -mt-3 mb-6 text-xs font-semibold">
        <span className={quiz.isPublished ? 'chip-good' : 'chip-warm'}>{quiz.isPublished ? 'Published' : 'Draft'}</span>
        <span className="chip-mute">{questions.length} question{questions.length === 1 ? '' : 's'}</span>
        <span className="chip-mute">{totalPts} point{totalPts === 1 ? '' : 's'}</span>
        <span className="chip-mute">{quiz.timeLimitMinutes ? `${quiz.timeLimitMinutes} min` : 'Untimed'}</span>
        <span className="chip-mute">Pass mark {quiz.passPercentage}%</span>
        {quiz.batches?.length > 0 && <span className="chip-mute">Batches: {quiz.batches.join(', ')}</span>}
      </div>

      {questions.length === 0
        ? <EmptyState icon="quiz" title="No questions yet" body="Open the editor to add questions to this quiz." action={<Link to={`/admin/quiz/quizzes/${id}/build`} className="btn-primary btn-sm">Add questions</Link>} />
        : <div className="space-y-4">{questions.map((q, i) => <QuestionView key={q._id} q={q} index={i} />)}</div>}
    </div>
  );
}
