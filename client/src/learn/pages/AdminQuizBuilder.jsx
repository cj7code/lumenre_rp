import { useEffect, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import api from '../api';
import { useNotifyPrompt } from '../components/NotifyDialog';
import Icon from '../components/Icon';
import QuestionEditor from '../components/QuestionEditor';
import { BackLink, Field, Callout, EmptyState, Spinner, PillCheck } from '../components/ui';
import { useConfirm, useToast } from '../components/Feedback';

const emptyForm = {
  type: 'mcq', text: '', points: 1, explanation: '',
  optionsText: '', correctIndexes: [], // mcq/multi_select/true_false
  blankLines: '', // fill_blank: one line per blank, comma-separated acceptable answers
  promptsText: '', matchingOptionsText: '', correctMatchLines: '', // matching
  modelAnswer: '', // essay
};

const TYPE_LABEL = {
  mcq: 'Multiple choice', multi_select: 'Multiple select', true_false: 'True / False',
  fill_blank: 'Word completion', matching: 'Matching', essay: 'Essay',
};

const keyFor = (i) => String.fromCharCode(97 + i); // a, b, c...


function QuestionCard({ q, index, onDelete, onSave }) {
  const [editing, setEditing] = useState(false);
  const correct = new Set(q.correctOptionKeys || []);


  return (
    <article className="card p-5">
      <div className="flex items-start gap-3.5">
        <span className="grid place-items-center w-8 h-8 rounded-lg bg-sunk text-sm font-bold text-muted shrink-0">{index + 1}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="chip-brand">{TYPE_LABEL[q.type] || q.type}</span>
            <span className="text-xs text-faint">{q.points || 1} pt{(q.points || 1) > 1 ? 's' : ''}</span>
          </div>

          {editing ? (
            <QuestionEditor q={q} onSave={async (patch) => { await onSave(q._id, patch); setEditing(false); }} onCancel={() => setEditing(false)} />
          ) : (
            <p className="font-semibold text-ink leading-snug whitespace-pre-line">{q.text}</p>
          )}

          {!editing && q.options?.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {q.options.map((o) => (
                <li key={o.key} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${correct.has(o.key) ? 'bg-good-soft text-ink font-medium' : 'bg-sunk/60 text-muted'}`}>
                  <Icon name={correct.has(o.key) ? 'checkCircle' : 'more'} size={16} className={correct.has(o.key) ? 'text-good' : 'opacity-0'} /> {o.text}
                </li>
              ))}
            </ul>
          )}
          {!editing && q.type === 'fill_blank' && <p className="mt-3 text-sm rounded-lg bg-good-soft px-3 py-2 text-ink"><span className="text-good font-semibold">Accepted: </span>{q.blanks?.map((b) => b.acceptableAnswers?.join(' / ')).join('  |  ')}</p>}
          {!editing && q.type === 'matching' && (
            <ul className="mt-3 space-y-1.5">
              {q.correctMatches?.map((m) => (
                <li key={m.promptKey} className="rounded-lg bg-good-soft px-3 py-2 text-sm text-ink flex items-center gap-2">
                  <span>{q.matchingPrompts?.find((p) => p.key === m.promptKey)?.text}</span><Icon name="arrowR" size={14} className="text-good shrink-0" /><span className="font-medium">{q.matchingOptions?.find((o) => o.key === m.optionKey)?.text}</span>
                </li>
              ))}
            </ul>
          )}
          {!editing && q.type === 'essay' && <p className="mt-3 text-sm rounded-lg bg-info-soft px-3 py-2 text-ink"><span className="text-info font-semibold">Model answer: </span>{q.modelAnswer}</p>}
          {!editing && q.explanation && <p className="mt-3 text-xs text-muted flex gap-2"><Icon name="bulb" size={14} className="text-gold shrink-0 mt-px" /> {q.explanation}</p>}
        </div>
        {!editing && (
          <div className="flex gap-0.5 shrink-0">
            <button onClick={() => setEditing(true)} className="btn-ghost !p-2" aria-label="Edit question"><Icon name="edit" size={16} /></button>
            <button onClick={() => onDelete(q)} className="btn-ghost !p-2 hover:!text-bad" aria-label="Delete question"><Icon name="trash" size={16} /></button>
          </div>
        )}
      </div>
    </article>
  );
}

export default function AdminQuizBuilder() {
  const { id } = useParams();
  const location = useLocation();
  const toast = useToast();
  const confirm = useConfirm();
  const [quiz, setQuiz] = useState(null);
  const [askNotify, notifyDialog] = useNotifyPrompt();
  const [questions, setQuestions] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [adding, setAdding] = useState(false);

  const load = () => {
    api.get(`/quizzes/${id}`).then(({ data }) => setQuiz(data.quiz));
    api.get(`/quizzes/${id}/questions/admin`).then(({ data }) => setQuestions(data.questions));
  };
  useEffect(load, [id]);

  const buildPayload = () => {
    const base = { type: form.type, text: form.text, points: Number(form.points) || 1, explanation: form.explanation };

    if (form.type === 'true_false') {
      base.options = [{ key: 'a', text: 'True' }, { key: 'b', text: 'False' }];
      base.correctOptionKeys = [form.correctIndexes[0] === 1 ? 'b' : 'a'];
    } else if (form.type === 'mcq') {
      const opts = form.optionsText.split('\n').filter(Boolean).map((t, i) => ({ key: keyFor(i), text: t.trim() }));
      base.options = opts;
      base.correctOptionKeys = [keyFor(form.correctIndexes[0] ?? 0)];
    } else if (form.type === 'multi_select') {
      const opts = form.optionsText.split('\n').filter(Boolean).map((t, i) => ({ key: keyFor(i), text: t.trim() }));
      base.options = opts;
      base.correctOptionKeys = form.correctIndexes.map((i) => keyFor(i));
    } else if (form.type === 'fill_blank') {
      const lines = form.blankLines.split('\n').filter(Boolean);
      base.blanks = lines.map((l) => ({ acceptableAnswers: l.split(',').map((s) => s.trim()).filter(Boolean) }));
    } else if (form.type === 'matching') {
      const prompts = form.promptsText.split('\n').filter(Boolean).map((t, i) => ({ key: `p${i}`, text: t.trim() }));
      const options = form.matchingOptionsText.split('\n').filter(Boolean).map((t, i) => ({ key: `o${i}`, text: t.trim() }));
      // correctMatchLines: one line per prompt, giving the 0-based option index it maps to
      const matchIdx = form.correctMatchLines.split('\n').filter(Boolean).map(Number);
      base.matchingPrompts = prompts;
      base.matchingOptions = options;
      base.correctMatches = prompts.map((p, i) => ({ promptKey: p.key, optionKey: `o${matchIdx[i] ?? 0}` }));
    } else if (form.type === 'essay') {
      base.modelAnswer = form.modelAnswer;
    }
    return base;
  };


  const addQuestion = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/quizzes/${id}/questions`, buildPayload());
      setForm({ ...emptyForm, type: form.type });
      toast.success('Question added');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not add question'); }
  };

  const setPublished = async (isPublished) => {
    let notify = false;
    if (isPublished) {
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
      await api.patch(`/quizzes/${id}/publish`, { isPublished });
      if (isPublished && notify) await api.post('/notifications', { kind: 'quiz', refId: id }).catch(() => toast.error('Published, but the notification could not be sent'));
      toast.success(isPublished ? (notify ? 'Published. Students have been notified' : 'Published quietly. Students can now see this quiz') : 'Moved back to drafts');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not update'); }
  };

  const removeQuestion = async (q) => {
    const ok = await confirm({ title: 'Delete this question?', body: 'It will be removed from the quiz.', confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    await api.delete(`/quizzes/questions/${q._id}`); load();
  };

  const saveQuestion = async (qid, patch) => {
    try {
      await api.put(`/quizzes/questions/${qid}`, patch);
      toast.success('Question updated');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not save'); return; }

    // A corrected answer or changed marks may change students' scores
    const changesMarking = ['options', 'correctOptionKeys', 'blanks', 'correctMatches', 'matchingPrompts', 'matchingOptions', 'points'].some((k) => k in patch);
    if (!changesMarking) return;
    const ok = await confirm({
      title: 'Re-grade existing attempts?',
      body: 'You changed an answer or its marks. Do you want every student\'s existing attempt of this quiz marked again with the corrected answer? Marks you set by hand are kept.',
      confirmLabel: 'Re-grade attempts',
    });
    if (!ok) return;
    try {
      const { data } = await api.post(`/quizzes/${id}/regrade`, {});
      toast.success(data.changed ? `${data.changed} of ${data.attempts} attempts updated` : `Checked ${data.attempts} attempts. No scores needed changing`);
    } catch (err) { toast.error(err.response?.data?.message || 'Could not re-grade'); }
  };

  const toggleIndex = (i) => {
    setForm((f) => {
      const has = f.correctIndexes.includes(i);
      const next = f.type === 'mcq' || f.type === 'true_false' ? [i] : has ? f.correctIndexes.filter((x) => x !== i) : [...f.correctIndexes, i];
      return { ...f, correctIndexes: next };
    });
  };

  if (!quiz || !questions) return <div className="page"><Spinner /></div>;

  const optionLines = form.optionsText.split('\n').filter(Boolean);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="page-narrow !max-w-4xl">
      {notifyDialog}
      <BackLink to="/admin/quiz/quizzes">Back to quizzes</BackLink>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div className="min-w-0">
          <p className="eyebrow mb-1.5">Quiz editor</p>
          <h1 className="font-display text-2xl sm:text-[1.9rem] font-bold tracking-tight text-ink leading-tight">{quiz.title}</h1>
          <p className="text-sm text-muted mt-1.5 flex flex-wrap items-center gap-2">
            <span className={quiz.isPublished ? 'chip-good' : 'chip-warm'}>{quiz.isPublished ? 'Published' : 'Draft'}</span>
            {questions.length} question{questions.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/admin/quiz/quizzes/${id}/attempts`} className="btn-secondary"><Icon name="medal" size={16} /> Attempts &amp; marking</Link>
          <button onClick={() => setPublished(!quiz.isPublished)} className={quiz.isPublished ? 'btn-secondary' : 'btn-primary'} disabled={!quiz.isPublished && questions.length === 0}>
            {quiz.isPublished ? 'Unpublish' : <><Icon name="upload" size={16} /> Publish to students</>}
          </button>
        </div>
      </div>

      {location.state?.justImported && (
        <Callout tone="good" title={`${location.state.justImported} questions saved as a draft`} className="mb-4">Read through each one below — the highlighted option is the correct answer. Edit anything that looks off, then publish.</Callout>
      )}
      {!quiz.isPublished && quiz.internalNotes && (
        <Callout tone="warm" title="Admin note (students never see this)" className="mb-4">{quiz.internalNotes}</Callout>
      )}

      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display font-bold text-ink">Review questions</h2>
        <button onClick={() => setAdding(!adding)} className={adding ? 'btn-ghost btn-sm' : 'btn-secondary btn-sm'}><Icon name={adding ? 'x' : 'plus'} size={15} /> {adding ? 'Close form' : 'Add question'}</button>
      </div>

      {adding && (
        <form onSubmit={addQuestion} className="card p-5 space-y-4 mb-6 animate-fade-up">
          <div className="grid sm:grid-cols-[1fr_7rem] gap-3">
            <Field label="Question type">
              <select className="input" value={form.type} onChange={(e) => setForm({ ...emptyForm, type: e.target.value })}>
                <option value="mcq">Multiple choice</option><option value="multi_select">Multiple select</option><option value="true_false">True / False</option>
                <option value="fill_blank">Word completion</option><option value="matching">Matching (more options than items)</option><option value="essay">Essay (self-review)</option>
              </select>
            </Field>
            <Field label="Points"><input type="number" min="1" className="input" value={form.points} onChange={set('points')} /></Field>
          </div>

          <Field label="Question"><textarea rows={2} className="input" placeholder={form.type === 'fill_blank' ? 'Mark each blank with ___ (three underscores)' : 'Type the question'} value={form.text} onChange={set('text')} required /></Field>

          {(form.type === 'mcq' || form.type === 'multi_select') && (
            <div>
              <Field label="Options" hint="One option per line"><textarea rows={4} className="input" value={form.optionsText} onChange={set('optionsText')} required /></Field>
              <p className="field-label mt-3">Mark the correct {form.type === 'mcq' ? 'option' : 'options'}</p>
              <div className="flex flex-wrap gap-2">{optionLines.map((t, i) => <PillCheck key={i} checked={form.correctIndexes.includes(i)} onChange={() => toggleIndex(i)}>{t}</PillCheck>)}</div>
            </div>
          )}

          {form.type === 'true_false' && (
            <div className="flex gap-2">{['True', 'False'].map((t, i) => <PillCheck key={t} checked={form.correctIndexes[0] === i} onChange={() => setForm({ ...form, correctIndexes: [i] })}>Correct answer: {t}</PillCheck>)}</div>
          )}

          {form.type === 'fill_blank' && (
            <Field label="Accepted answers" hint="One line per blank, in order. Separate spelling variants or synonyms with commas."><textarea rows={3} className="input" placeholder={'tachycardia, fast heart rate'} value={form.blankLines} onChange={set('blankLines')} required /></Field>
          )}

          {form.type === 'matching' && (
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Items to match" hint="One per line"><textarea rows={4} className="input" value={form.promptsText} onChange={set('promptsText')} required /></Field>
              <Field label="Option pool" hint="One per line — include extra distractors"><textarea rows={4} className="input" value={form.matchingOptionsText} onChange={set('matchingOptionsText')} required /></Field>
              <Field className="md:col-span-2" label="Answer key" hint="One line per item: the 0-based line number of its matching option (first option = 0)."><textarea rows={3} className="input font-mono" value={form.correctMatchLines} onChange={set('correctMatchLines')} required /></Field>
            </div>
          )}

          {form.type === 'essay' && (
            <Field label="Model answer" hint="Shown to students after they submit, for self-review."><textarea rows={4} className="input" value={form.modelAnswer} onChange={set('modelAnswer')} required /></Field>
          )}

          <Field label="Explanation" hint="Optional feedback shown to students after they submit."><textarea rows={2} className="input" value={form.explanation} onChange={set('explanation')} /></Field>
          <button className="btn-primary"><Icon name="plus" size={16} /> Add question</button>
        </form>
      )}

      {questions.length === 0
        ? <EmptyState icon="quiz" title="No questions yet" body="Add your first question to get started." action={<button className="btn-primary" onClick={() => setAdding(true)}>Add question</button>} />
        : <div className="space-y-3">{questions.map((q, i) => <QuestionCard key={q._id} q={q} index={i} onDelete={removeQuestion} onSave={saveQuestion} />)}</div>}
    </div>
  );
}