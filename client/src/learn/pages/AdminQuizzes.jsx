import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import QuizPlacement from '../components/QuizPlacement';
import { useNotifyPrompt } from '../components/NotifyDialog';
import Icon from '../components/Icon';
import { PageHeader, Field, Segmented, EmptyState, Spinner, IconTile } from '../components/ui';
import { useConfirm, useToast } from '../components/Feedback';

const BLANK = {
  title: '', course: '', topic: '', description: '', source: 'manual',
  googleFormUrl: '', questionCount: 10, timeLimitMinutes: 0, passPercentage: 50, batches: '',
};

export default function AdminQuizzes() {
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [quizzes, setQuizzes] = useState(null);
  const [courses, setCourses] = useState([]);
  const [topics, setTopics] = useState([]);
  const [form, setForm] = useState(BLANK);
  const [placementIncomplete, setPlacementIncomplete] = useState(false);
  const [askNotify, notifyDialog] = useNotifyPrompt();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');

  const load = () => api.get('/quizzes').then(({ data }) => setQuizzes(data.quizzes)).catch(() => toast.error('Could not load quizzes'));
  useEffect(() => { load(); api.get('/courses').then(({ data }) => setCourses(data.courses)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (form.course) api.get(`/topics?course=${form.course}`).then(({ data }) => setTopics(data.topics));
    else setTopics([]);
  }, [form.course]);

  const set = (k, num) => (e) => setForm({ ...form, [k]: num ? Number(e.target.value) : e.target.value });

  const createQuiz = async (e) => {
    e.preventDefault();
    if (placementIncomplete) return toast.error('Pick a topic for this review quiz, or switch to a general quiz');
    try {
      const payload = { ...form, batches: form.batches ? form.batches.split(',').map((b) => b.trim()).filter(Boolean) : [] };
      if (!payload.topic) delete payload.topic;
      const { data } = await api.post('/quizzes', payload);
      navigate(payload.source === 'google_form' ? `/admin/quiz/quizzes/${data.quiz._id}/grades` : `/admin/quiz/quizzes/${data.quiz._id}/build`);
    } catch (err) { toast.error(err.response?.data?.message || 'Could not create quiz'); }
  };

  const togglePublish = async (qz) => {
    const publishing = !qz.isPublished;
    let notify = false;
    if (publishing) {
      const choice = await askNotify({
        title: 'Publish this quiz?',
        body: 'Do you want students to be notified that it is available? You can also publish quietly.',
        notifyLabel: 'Publish and notify students',
        quietLabel: 'Publish without notifying',
      });
      if (choice === 'cancel') return;
      notify = choice === 'notify';
    }
    try {
      await api.patch(`/quizzes/${qz._id}/publish`, { isPublished: publishing });
      if (notify) await api.post('/notifications', { kind: 'quiz', refId: qz._id }).catch(() => toast.error('Published, but the notification could not be sent'));
      toast.success(!publishing ? 'Quiz unpublished' : notify ? 'Published and students notified' : 'Published quietly');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not update quiz'); }
  };

  const removeQuiz = async (qz) => {
    const ok = await confirm({ title: `Delete “${qz.title}”?`, body: 'The quiz and all of its questions will be removed. This cannot be undone.', confirmLabel: 'Delete quiz', danger: true });
    if (!ok) return;
    await api.delete(`/quizzes/${qz._id}`); toast.success('Quiz deleted'); load();
  };

  const shown = useMemo(() => (quizzes || []).filter((x) => {
    if (filter === 'published' && !x.isPublished) return false;
    if (filter === 'draft' && x.isPublished) return false;
    const t = q.trim().toLowerCase();
    return !t || x.title.toLowerCase().includes(t) || (x.course?.name || '').toLowerCase().includes(t);
  }), [quizzes, filter, q]);

  return (
    <div className="page">
      {notifyDialog}
      <PageHeader
        eyebrow="Content" title="Quizzes"
        subtitle="Build, review and publish. Students only see quizzes once they are published."
        actions={
          <>
            <Link to="/admin/quiz/quizzes/paste" className="btn-secondary"><Icon name="paste" size={16} /> Paste from AI chat</Link>
            <Link to="/admin/quiz/quizzes/ai" className="btn-secondary"><Icon name="wand" size={16} className="text-violet" /> Generate with AI</Link>
            <button onClick={() => setOpen(!open)} className="btn-primary"><Icon name={open ? 'x' : 'plus'} size={16} /> {open ? 'Close' : 'New quiz'}</button>
          </>
        }
      />

      {open && (
        <form onSubmit={createQuiz} className="card p-5 sm:p-6 mb-8 animate-fade-up">
          <h2 className="font-display font-bold text-ink mb-4">Create a new quiz</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Title" className="md:col-span-2"><input className="input" placeholder="e.g. Cardiac assessment basics" value={form.title} onChange={set('title')} required /></Field>
            <QuizPlacement className="md:col-span-2" courses={courses} topics={topics} courseId={form.course} topicId={form.topic} onChange={({ courseId, topicId, incomplete }) => { setForm((f) => ({ ...f, course: courseId, topic: topicId })); setPlacementIncomplete(incomplete); }} onTopicAdded={(t) => setTopics((ts) => [...ts, t])} />
            <Field label="Type"><select className="input" value={form.source} onChange={set('source')}><option value="manual">Built in the app</option><option value="google_form">Linked Google Form (grades entered manually)</option></select></Field>
            {form.source === 'google_form'
              ? <Field label="Google Form URL"><input className="input" value={form.googleFormUrl} onChange={set('googleFormUrl')} placeholder="https://forms.gle/…" required /></Field>
              : <Field label="Batch size"><select className="input" value={form.questionCount} onChange={set('questionCount', true)}>{[5, 10, 20, 30, 50, 100].map((n) => <option key={n} value={n}>{n} questions</option>)}</select></Field>}
            <Field label="Time limit (minutes)" hint="0 = untimed"><input type="number" min="0" className="input" value={form.timeLimitMinutes} onChange={set('timeLimitMinutes', true)} /></Field>
            <Field label="Pass mark (%)"><input type="number" min="0" max="100" className="input" value={form.passPercentage} onChange={set('passPercentage', true)} /></Field>
            <Field label="Restrict to batches" hint="Comma-separated. Leave blank for everyone." className="md:col-span-2"><input className="input" placeholder="2026-Cohort-A, 2026-Cohort-B" value={form.batches} onChange={set('batches')} /></Field>
            <Field label="Description" hint="Optional. Shown to students." className="md:col-span-2"><textarea rows={2} className="input" value={form.description} onChange={set('description')} /></Field>
          </div>
          <button className="btn-primary mt-5">{form.source === 'google_form' ? 'Create & enter grades' : 'Create & add questions'}<Icon name="arrowR" size={16} /></button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[14rem] max-w-md">
          <Icon name="search" size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input !pl-10" placeholder="Search quizzes or courses…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Segmented value={filter} onChange={setFilter} options={[
          { value: 'all', label: 'All', count: quizzes?.length ?? 0 },
          { value: 'published', label: 'Published', count: (quizzes || []).filter((x) => x.isPublished).length },
          { value: 'draft', label: 'Drafts', count: (quizzes || []).filter((x) => !x.isPublished).length },
        ]} />
      </div>

      {!quizzes && <Spinner />}
      {quizzes && shown.length === 0 && <EmptyState icon="quiz" title={quizzes.length ? 'No matches' : 'No quizzes yet'} body={quizzes.length ? 'Try a different search or filter.' : 'Create one manually, paste one from an AI chat, or generate one with AI.'} />}
      {quizzes && shown.length > 0 && (
        <div className="space-y-3">
          {shown.map((x) => (
            <div key={x._id} className="card p-4 sm:p-5 flex flex-wrap lg:flex-nowrap items-center gap-4">
              <IconTile name={x.source === 'google_form' ? 'globe' : 'quiz'} tone={x.isPublished ? 'good' : 'warm'} size={44} />
              <div className="min-w-0 flex-1 basis-60">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display font-bold text-ink leading-snug">{x.title}</h3>
                  <span className={x.isPublished ? 'chip-good' : 'chip-warm'}>{x.isPublished ? 'Published' : 'Draft'}</span>
                  <span className={x.topic ? 'chip-brand' : 'chip-mute'}>{x.topic ? 'Topic review' : 'General'}</span>
                  {x.source === 'google_form' && <span className="chip-info">Google Form</span>}
                </div>
                <p className="text-xs text-muted mt-1">{x.course?.name}{x.topic ? ` · ${x.topic.name}` : ''} · {x.source === 'google_form' ? 'External' : `${x.questionCount} questions`}{x.timeLimitMinutes ? ` · ${x.timeLimitMinutes} min` : ''}</p>
                {/* internalNotes is admin-only and never reaches students */}
                {!x.isPublished && x.internalNotes && <p className="text-xs text-warm mt-1 flex items-center gap-1.5"><Icon name="alert" size={12} /> {x.internalNotes}</p>}
              </div>
              <div className="flex items-center gap-1.5 ml-auto flex-wrap">
                {x.source === 'google_form'
                  ? <a href={x.googleFormUrl} target="_blank" rel="noreferrer" className="btn-secondary btn-sm"><Icon name="eye" size={14} /> View</a>
                  : <Link to={`/admin/quiz/quizzes/${x._id}/view`} className="btn-secondary btn-sm"><Icon name="eye" size={14} /> View</Link>}
                {x.source === 'google_form'
                  ? <Link to={`/admin/quiz/quizzes/${x._id}/grades`} className="btn-secondary btn-sm">Enter grades</Link>
                  : <Link to={`/admin/quiz/quizzes/${x._id}/build`} className="btn-secondary btn-sm"><Icon name="edit" size={14} /> {x.isPublished ? 'Edit' : 'Review'}</Link>}
                <button onClick={() => togglePublish(x)} className={`btn-sm ${x.isPublished ? 'btn-ghost' : 'btn-primary'}`}>{x.isPublished ? 'Unpublish' : 'Publish'}</button>
                <button onClick={() => removeQuiz(x)} className="btn-ghost !p-2 hover:!text-bad" aria-label={`Delete ${x.title}`}><Icon name="trash" size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}