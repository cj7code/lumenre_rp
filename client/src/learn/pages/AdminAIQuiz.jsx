import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import QuizPlacement from '../components/QuizPlacement';
import Icon from '../components/Icon';
import QuestionMix, { DEFAULT_MIX, cleanMix, mixTotal } from '../components/QuestionMix';
import { PageHeader, BackLink, Field, Callout } from '../components/ui';

export default function AdminAIQuiz() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [topics, setTopics] = useState([]);
  const [form, setForm] = useState({ courseId: '', topicId: '', title: '', subject: '', difficulty: 'intermediate', mix: DEFAULT_MIX });
  const [loading, setLoading] = useState(false);
  const [placementIncomplete, setPlacementIncomplete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { api.get('/courses').then(({ data }) => setCourses(data.courses)); }, []);
  useEffect(() => {
    if (form.courseId) api.get(`/topics?course=${form.courseId}`).then(({ data }) => setTopics(data.topics));
    else setTopics([]);
  }, [form.courseId]);

  const submit = async (e) => {
    e.preventDefault();
    if (placementIncomplete) return setError('Pick a topic for this review quiz, or switch to a general quiz.');
    const questionMix = cleanMix(form.mix);
    if (!questionMix.length) return setError('Choose how many questions you want of at least one type.');
    setLoading(true); setError('');
    try {
      const { data } = await api.post('/ai/generate-quiz', { ...form, questionMix, count: mixTotal(questionMix) });
      navigate(`/admin/quiz/quizzes/${data.quiz._id}/build`, { state: { justImported: data.questions?.length } });
    } catch (err) {
      setError(err.response?.data?.message || 'Generation failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="page-narrow">
      <BackLink to="/admin/quiz/quizzes">Back to quizzes</BackLink>
      <PageHeader eyebrow="Create" title="Generate a quiz with AI" subtitle="Claude drafts the full quiz. You review every question and its answer before anything is visible to students." />
      {error && <Callout tone="bad" className="mb-5">{error}</Callout>}

      <form onSubmit={submit} className="card p-5 sm:p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <QuizPlacement className="sm:col-span-2" courses={courses} topics={topics} courseId={form.courseId} topicId={form.topicId} onChange={({ courseId, topicId, incomplete }) => { setForm((f) => ({ ...f, courseId, topicId })); setPlacementIncomplete(incomplete); }} onTopicAdded={(t) => setTopics((ts) => [...ts, t])} />
        </div>
        <Field label="What should the quiz cover?"><input className="input" placeholder="e.g. Nursing management of type 2 diabetes" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required /></Field>
        <Field label="Quiz title" hint="Optional. Defaults to the subject. This is what students will see."><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Difficulty"><select className="input sm:max-w-xs" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced (NCLEX-style)</option></select></Field>
        <QuestionMix value={form.mix} onChange={(mix) => setForm({ ...form, mix })} />
        <button disabled={loading || mixTotal(form.mix) === 0} className="btn-primary btn-lg w-full">
          {loading ? <><span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> Generating — this can take a minute…</> : <><Icon name="wand" size={18} /> Generate quiz draft</>}
        </button>
      </form>
    </div>
  );
}