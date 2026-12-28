import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import QuizPlacement from '../components/QuizPlacement';
import Icon from '../components/Icon';
import QuestionMix, { DEFAULT_MIX, TYPE_LABELS, cleanMix, mixTotal } from '../components/QuestionMix';
import WordImport from '../components/WordImport';
import { PageHeader, BackLink, Field, Segmented, Callout } from '../components/ui';
import { useToast } from '../components/Feedback';

// One example line per type. Only the ticked types are ever shown to the AI.
const EXAMPLES = {
  mcq: '{ "type": "mcq", "text": "Question?", "options": [{"key":"a","text":"..."},{"key":"b","text":"..."},{"key":"c","text":"..."},{"key":"d","text":"..."}], "correctOptionKeys": ["b"], "explanation": "Why b is correct and why the others are not." }',
  multi_select: '{ "type": "multi_select", "text": "Select all that apply...", "options": [{"key":"a","text":"..."},{"key":"b","text":"..."},{"key":"c","text":"..."}], "correctOptionKeys": ["a","c"], "explanation": "..." }',
  true_false: '{ "type": "true_false", "text": "Statement.", "correctOptionKeys": ["a"], "explanation": "..." }',
  fill_blank: '{ "type": "fill_blank", "text": "A heart rate above 100 bpm is called ___ and below 60 bpm is called ___.", "blanks": [{"acceptableAnswers":["tachycardia"]},{"acceptableAnswers":["bradycardia"]}], "explanation": "..." }',
  matching: '{ "type": "matching", "text": "Match each drug to its use.", "matchingPrompts": [{"key":"p1","text":"..."},{"key":"p2","text":"..."}], "matchingOptions": [{"key":"o1","text":"..."},{"key":"o2","text":"..."},{"key":"o3","text":"..."},{"key":"o4","text":"..."}], "correctMatches": [{"promptKey":"p1","optionKey":"o2"},{"promptKey":"p2","optionKey":"o1"}], "explanation": "..." }',
  essay: '{ "type": "essay", "text": "Discuss...", "modelAnswer": "A full model answer students can compare against." }',
};

const RULES = {
  true_false: '- true_false: option "a" is True and "b" is False; correctOptionKeys is ["a"] or ["b"].',
  fill_blank: '- fill_blank: each blank is written as ___ (three underscores) and needs one entry in "blanks", in order. List spelling variants/synonyms in acceptableAnswers.',
  matching: '- matching: matchingOptions MUST have MORE items than matchingPrompts (add distractors). Every prompt gets exactly one correct match.',
};

const buildPrompt = ({ subject, difficulty, mix }) => {
  const rows = cleanMix(mix).filter((m) => EXAMPLES[m.type]);
  const chosen = rows.map((m) => m.type);
  const total = rows.reduce((n, m) => n + m.count, 0);
  const only = chosen.length === 1;
  const order = rows.map((m, i) => `  ${i + 1}. ${m.count} × ${m.type}`).join('\n');
  return `You are a nursing education specialist writing exam-quality questions for student nurses.

Write a quiz on: ${subject || '[TYPE YOUR SUBJECT HERE]'}
Difficulty: ${difficulty}
Total questions: EXACTLY ${total}

Use EXACTLY this many questions of each type, in THIS ORDER (finish one group before starting the next):
${order}

IMPORTANT: ${only ? `EVERY question must have "type": "${chosen[0]}".` : `Use ONLY these types: ${chosen.join(', ')}. Do not use any other type, and do not add or drop questions.`}

Reply with ONLY valid JSON (no explanation before or after; a code block is fine) in exactly this shape:

{
  "title": "Quiz title",
  "questions": [
${chosen.map((t) => `    ${EXAMPLES[t]}`).join(',\n')}
  ]
}

Rules:
- Every question's "type" must be ${only ? `"${chosen[0]}"` : `one of: ${chosen.map((t) => `"${t}"`).join(', ')}`}. Never use a type that is not in that list.
- Include only the fields each type needs.
${chosen.filter((t) => RULES[t]).map((t) => RULES[t]).join('\n')}${chosen.some((t) => RULES[t]) ? '\n' : ''}${chosen.includes('essay') && chosen.length === 1 ? '' : '- Every non-essay question needs a helpful "explanation".\n'}- Be clinically accurate, unambiguous, and NCLEX-style where appropriate.`;
};

function StepHead({ n, title, done }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className={`grid place-items-center w-8 h-8 rounded-full text-sm font-bold ${done ? 'bg-good text-brand-fg' : 'bg-brand-soft text-brand-strong'}`}>{done ? <Icon name="check" size={16} strokeWidth={3} /> : n}</span>
      <h2 className="font-display font-bold text-ink">{title}</h2>
    </div>
  );
}

export default function AdminPasteQuiz() {
  const navigate = useNavigate();
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [topics, setTopics] = useState([]);
  const [mode, setMode] = useState('chat'); // chat = paste an AI reply, word = import questions from Word
  const [gen, setGen] = useState({ subject: '', difficulty: 'intermediate', mix: DEFAULT_MIX });
  const [meta, setMeta] = useState({ title: '', courseId: '', topicId: '', timeLimitMinutes: 0, passPercentage: 50 });
  const [text, setText] = useState('');
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [placementIncomplete, setPlacementIncomplete] = useState(false);

  useEffect(() => { api.get('/courses').then(({ data }) => setCourses(data.courses)); }, []);
  useEffect(() => {
    if (meta.courseId) api.get(`/topics?course=${meta.courseId}`).then(({ data }) => setTopics(data.topics));
    else setTopics([]);
  }, [meta.courseId]);

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildPrompt(gen));
      setCopied(true); toast.success('Prompt copied — paste it into your AI chat');
      setTimeout(() => setCopied(false), 2000);
    } catch { toast.error('Could not access the clipboard'); }
  };

  const runPreview = async (override) => {
    const body = typeof override === 'string' ? override : text;
    setError(''); setPreview(null); setBusy(true);
    try {
      const { data } = await api.post('/quizzes/import/preview', { text: body });
      setPreview(data);
      if (!meta.title && data.title) setMeta((m) => ({ ...m, title: data.title }));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not read the pasted text');
    } finally { setBusy(false); }
  };

  const save = async (skipInvalid) => {
    setError(''); setBusy(true);
    try {
      const { data } = await api.post('/quizzes/import', { text, skipInvalid, ...meta });
      navigate(`/admin/quiz/quizzes/${data.quiz._id}/build`, { state: { justImported: data.imported } });
    } catch (err) {
      setError(err.response?.data?.message || 'Import failed');
    } finally { setBusy(false); }
  };

  // Questions in the pasted reply whose type was NOT ticked in step 1
  const mixTypes = cleanMix(gen.mix).map((m) => m.type);
  const otherType = preview ? preview.questions.filter((q) => !mixTypes.includes(q.type)) : [];

  // Asked for 10 multiple choice but the reply has 8? Say so.
  const countNotes = preview
    ? cleanMix(gen.mix).map((m) => ({ ...m, got: preview.questions.filter((q) => q.type === m.type).length })).filter((m) => m.got !== m.count)
    : [];

  // Rewrite the pasted JSON without those questions, then check it again
  const removeOtherTypes = () => {
    try {
      const raw = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
      const obj = JSON.parse(raw);
      obj.questions = (obj.questions || []).filter((q) => mixTypes.includes(q.type));
      const cleaned = JSON.stringify(obj, null, 2);
      setText(cleaned);
      runPreview(cleaned);
    } catch {
      toast.error('Could not remove them automatically. Edit the pasted text, or ask the AI again.');
    }
  };

  const canSave = preview && preview.questions.length > 0 && meta.courseId && !placementIncomplete;
  const setM = (k, num) => (e) => setMeta({ ...meta, [k]: num ? Number(e.target.value) : e.target.value });

  return (
    <div className="page-narrow !max-w-4xl">
      <BackLink to="/admin/quiz/quizzes">Back to quizzes</BackLink>
      <PageHeader
        eyebrow="Create"
        title="Import a quiz"
        subtitle={mode === 'word'
          ? 'Copy questions from a Word file and paste them here. We add any missing answers and explanations, you review them, then publish.'
          : 'Write the quiz in Claude, ChatGPT or any AI chat, paste the reply here, check the preview and save it as a draft. Nothing is visible to students until you publish.'}
      />

      <div className="mb-5">
        <Segmented value={mode} onChange={setMode} options={[{ value: 'chat', label: 'From an AI chat' }, { value: 'word', label: 'From Word (answers added for you)' }]} />
      </div>

      {mode === 'word' ? <WordImport /> : (
      <div className="space-y-5">
        <section className="card p-5 sm:p-6">
          <StepHead n={1} title="Get the prompt for your AI chat" done={copied} />
          <div className="space-y-4">
            <Field label="Subject"><input className="input" placeholder="e.g. Nursing care of a patient with heart failure" value={gen.subject} onChange={(e) => setGen({ ...gen, subject: e.target.value })} /></Field>
            <Field label="Difficulty"><select className="input sm:max-w-xs" value={gen.difficulty} onChange={(e) => setGen({ ...gen, difficulty: e.target.value })}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced (NCLEX-style)</option></select></Field>
            <QuestionMix value={gen.mix} onChange={(mix) => setGen({ ...gen, mix })} />
            <button onClick={copyPrompt} disabled={mixTotal(gen.mix) === 0} className="btn-primary"><Icon name={copied ? 'check' : 'copy'} size={16} /> {copied ? 'Copied' : 'Copy prompt'}</button>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <StepHead n={2} title="Paste the AI’s reply" done={!!preview} />
          <textarea rows={9} className="input font-mono !text-xs" placeholder="Paste the full reply here — extra text around the JSON is fine." value={text} onChange={(e) => { setText(e.target.value); setPreview(null); }} />
          <button onClick={runPreview} disabled={!text.trim() || busy} className="btn-secondary mt-3">{busy && !preview ? 'Checking…' : <><Icon name="eye" size={16} /> Check &amp; preview</>}</button>
          {error && <Callout tone="bad" className="mt-4">{error}</Callout>}
        </section>

        {preview && (
          <section className="card p-5 sm:p-6 animate-fade-up">
            <StepHead n={3} title="Review & save as draft" />
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="chip-good"><Icon name="check" size={13} strokeWidth={3} /> {preview.questions.length} valid</span>
              {preview.errors.length > 0 && <span className="chip-bad">{preview.total - preview.questions.length} with problems</span>}
            </div>
            {otherType.length > 0 && (
              <Callout tone="warm" className="mb-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="min-w-0 flex-1 text-sm">{otherType.length} question{otherType.length === 1 ? ' is' : 's are'} of a type that is not in your list in step 1 ({[...new Set(otherType.map((q) => q.type.replace('_', ' ')))].join(', ')}).</span>
                  <button type="button" onClick={removeOtherTypes} className="btn-secondary btn-sm">Remove {otherType.length === 1 ? 'it' : 'them'}</button>
                </div>
              </Callout>
            )}
            {countNotes.length > 0 && (
              <Callout tone="info" className="mb-4">
                The reply does not match the numbers you asked for: {countNotes.map((m) => `${TYPE_LABELS[m.type]} ${m.got} of ${m.count}`).join(', ')}. You can still save it, or ask the AI to fix it.
              </Callout>
            )}
            {preview.errors.length > 0 && (
              <ul className="rounded-xl bg-bad-soft text-bad text-xs p-3.5 mb-4 list-disc pl-8 space-y-1">{preview.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
            )}
            <div className="well max-h-72 overflow-y-auto divide-y divide-line mb-5">
              {preview.questions.map((q, i) => (
                <div key={i} className="p-3 text-sm flex gap-3">
                  <span className="text-xs font-bold text-faint w-5 shrink-0 pt-0.5">{i + 1}</span>
                  <div className="min-w-0"><span className="chip-brand mr-2">{q.type.replace('_', ' ')}</span><span className="text-ink">{q.text}</span></div>
                </div>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-4 mb-5">
              <Field label="Quiz title (students will see this)" className="sm:col-span-2"><input className="input" value={meta.title} onChange={setM('title')} /></Field>
              <QuizPlacement className="sm:col-span-2" courses={courses} topics={topics} courseId={meta.courseId} topicId={meta.topicId} onChange={({ courseId, topicId, incomplete }) => { setMeta((m) => ({ ...m, courseId, topicId })); setPlacementIncomplete(incomplete); }} onTopicAdded={(t) => setTopics((ts) => [...ts, t])} />
              <Field label="Time limit (min)" hint="0 = untimed"><input type="number" min="0" className="input" value={meta.timeLimitMinutes} onChange={setM('timeLimitMinutes', true)} /></Field>
              <Field label="Pass mark (%)"><input type="number" min="0" max="100" className="input" value={meta.passPercentage} onChange={setM('passPercentage', true)} /></Field>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {preview.errors.length === 0
                ? <button onClick={() => save(false)} disabled={!canSave || busy} className="btn-primary">Save as draft &amp; review<Icon name="arrowR" size={16} /></button>
                : <button onClick={() => save(true)} disabled={!canSave || busy} className="btn-primary">Save {preview.questions.length} valid as draft<Icon name="arrowR" size={16} /></button>}
              {!meta.courseId && <span className="text-xs text-faint">Choose a course to save.</span>}
            </div>
          </section>
        )}
      </div>
      )}
    </div>
  );
}