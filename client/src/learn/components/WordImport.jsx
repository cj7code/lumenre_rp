import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import Icon from '../components/Icon';
import QuizPlacement from './QuizPlacement';
import { Callout, Field } from './ui';
import { useToast } from './Feedback';

/**
 * Import questions copied from Word.
 *
 *   1. Copy the questions from your Word file (answers optional)
 *   2. Paste them here
 *   3. The system structures every question, keeps your wording, uses the
 *      answers you included and works out the rest, then saves a DRAFT
 *   4. You review the answers in the quiz builder and publish
 */
const LIMIT = 60000;

export default function WordImport() {
  const navigate = useNavigate();
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [topics, setTopics] = useState([]);
  const [place, setPlace] = useState({ courseId: '', topicId: '' });
  const [incomplete, setIncomplete] = useState(false);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { api.get('/courses').then(({ data }) => setCourses(data.courses)); }, []);
  useEffect(() => {
    if (place.courseId) api.get(`/topics?course=${place.courseId}`).then(({ data }) => setTopics(data.topics));
    else setTopics([]);
  }, [place.courseId]);

  const ready = text.trim().length >= 20 && place.courseId && !incomplete && text.length <= LIMIT;

  const submit = async () => {
    setError(''); setBusy(true);
    try {
      const { data } = await api.post('/ai/import-questions', { text, title, courseId: place.courseId, topicId: place.topicId });
      toast.success(
        data.aiAnswered
          ? `${data.questions.length} questions imported. ${data.aiAnswered} answer${data.aiAnswered === 1 ? ' was' : 's were'} worked out for you. Please check them.`
          : `${data.questions.length} questions imported with your answers.`
      );
      navigate(`/admin/quiz/quizzes/${data.quiz._id}/build`, { state: { justImported: data.questions.length } });
    } catch (err) {
      setError(err.response?.data?.message || 'The import failed. Please try again.');
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-ink">How it works</h2>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            ['Copy', 'Select the questions in your Word file and copy them. Answers are optional.'],
            ['Paste', 'Paste them below. Wording is kept exactly as you wrote it.'],
            ['Review & publish', 'We add any missing answers and explanations. You check them, then publish.'],
          ].map(([t, b], i) => (
            <li key={t} className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-strong">{i + 1}</span>
              <span className="text-sm leading-relaxed text-muted"><strong className="text-ink">{t}.</strong> {b}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="card space-y-5 p-5 sm:p-6">
        <Field
          label="Questions copied from Word"
          hint="Multiple choice, true/false, fill-in-the-blank, matching or essay questions can be mixed. Include your answer key if you have one (for example “Answer: B”, or a list at the end). Anything without an answer is answered for you and marked for your review."
        >
          <textarea
            rows={14}
            className="input !text-sm"
            placeholder={'1. Which finding is most concerning in a client with heart failure?\nA. Weight gain of 1.5 kg in 24 hours\nB. Resting heart rate of 78/min\nC. Blood pressure of 118/76 mmHg\nAnswer: A\n\n2. Insulin lispro is a rapid-acting insulin. (True / False)\n...'}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        <p className={`-mt-2 text-xs ${text.length > LIMIT ? 'text-bad' : 'text-faint'}`}>{text.length.toLocaleString()} / {LIMIT.toLocaleString()} characters (about 60 questions at a time)</p>

        <Field label="Quiz title" hint="Optional. If you leave it empty, the title is taken from your text.">
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>

        <QuizPlacement
          courses={courses} topics={topics} courseId={place.courseId} topicId={place.topicId}
          onChange={({ courseId, topicId, incomplete: inc }) => { setPlace({ courseId, topicId }); setIncomplete(inc); }}
          onTopicAdded={(t) => setTopics((ts) => [...ts, t])}
        />

        {error && <Callout tone="bad">{error}</Callout>}

        <div className="flex flex-wrap items-center gap-3">
          <button onClick={submit} disabled={!ready || busy} className="btn-primary btn-lg">
            {busy
              ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Reading your questions. This can take a minute…</>
              : <><Icon name="wand" size={18} /> Read questions &amp; add answers</>}
          </button>
          {!place.courseId && <span className="text-xs text-faint">Choose a course first.</span>}
        </div>
        <p className="text-xs text-faint">Nothing is visible to students. The quiz is saved as a draft so you can check every answer before publishing.</p>
      </section>
    </div>
  );
}