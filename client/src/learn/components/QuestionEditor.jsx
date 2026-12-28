import { useState } from 'react';
import Icon from './Icon';

/**
 * Edit a question completely: wording, options, the CORRECT ANSWER, accepted
 * answers, matching pairs, model answer, marks and explanation.
 *   onSave(patch)  receives only valid data
 */
const letter = (i) => String.fromCharCode(97 + i);
const nextKey = (used, prefix = '', start = 0) => { let i = start; while (used.has(prefix + (prefix ? i + 1 : letter(i)))) i += 1; return prefix + (prefix ? i + 1 : letter(i)); };

const init = (q) => ({
  text: q.text || '',
  explanation: q.explanation || '',
  points: q.points ?? 1,
  options: (q.options || []).map((o) => ({ key: o.key, text: o.text })),
  correct: [...(q.correctOptionKeys || [])],
  blanks: (q.blanks || []).map((b) => (b.acceptableAnswers || []).join(', ')).join('\n'),
  prompts: (q.matchingPrompts || []).map((p) => ({ key: p.key, text: p.text })),
  mopts: (q.matchingOptions || []).map((o) => ({ key: o.key, text: o.text })),
  map: Object.fromEntries((q.correctMatches || []).map((m) => [m.promptKey, m.optionKey])),
  modelAnswer: q.modelAnswer || '',
});

export default function QuestionEditor({ q, onSave, onCancel }) {
  const [d, setD] = useState(() => init(q));
  const [busy, setBusy] = useState(false);
  const set = (p) => setD((s) => ({ ...s, ...p }));

  const isSingle = q.type === 'mcq' || q.type === 'true_false';
  const hasOptions = q.type === 'mcq' || q.type === 'multi_select';

  const pickCorrect = (key) => set({ correct: isSingle ? [key] : d.correct.includes(key) ? d.correct.filter((k) => k !== key) : [...d.correct, key] });
  const setOption = (i, text) => set({ options: d.options.map((o, k) => (k === i ? { ...o, text } : o)) });
  const addOption = () => set({ options: [...d.options, { key: nextKey(new Set(d.options.map((o) => o.key))), text: '' }] });
  const removeOption = (i) => { const key = d.options[i].key; set({ options: d.options.filter((_, k) => k !== i), correct: d.correct.filter((k) => k !== key) }); };

  // matching
  const addPrompt = () => set({ prompts: [...d.prompts, { key: nextKey(new Set(d.prompts.map((p) => p.key)), 'p'), text: '' }] });
  const addMopt = () => set({ mopts: [...d.mopts, { key: nextKey(new Set(d.mopts.map((o) => o.key)), 'o'), text: '' }] });
  const removeMopt = (i) => { const key = d.mopts[i].key; set({ mopts: d.mopts.filter((_, k) => k !== i), map: Object.fromEntries(Object.entries(d.map).filter(([, v]) => v !== key)) }); };

  // what will be saved, and what is wrong with it
  const build = () => {
    const patch = { text: d.text.trim(), explanation: d.explanation.trim(), points: Math.max(0, Number(d.points) || 0) };
    let problem = '';
    if (!patch.text) problem = 'Write the question.';

    if (hasOptions) {
      patch.options = d.options.filter((o) => o.text.trim()).map((o) => ({ key: o.key, text: o.text.trim() }));
      patch.correctOptionKeys = d.correct.filter((k) => patch.options.some((o) => o.key === k));
      if (!problem && patch.options.length < 2) problem = 'Give at least two options.';
      if (!problem && patch.correctOptionKeys.length < 1) problem = 'Tick the correct answer.';
      if (!problem && q.type === 'mcq' && patch.correctOptionKeys.length !== 1) problem = 'Choose exactly one correct answer.';
    } else if (q.type === 'true_false') {
      patch.correctOptionKeys = d.correct.slice(0, 1);
      if (!problem && !patch.correctOptionKeys.length) problem = 'Choose True or False.';
    } else if (q.type === 'fill_blank') {
      patch.blanks = d.blanks.split('\n').map((l) => l.split(',').map((a) => a.trim()).filter(Boolean)).filter((a) => a.length).map((acceptableAnswers) => ({ acceptableAnswers }));
      if (!problem && !patch.blanks.length) problem = 'Add the accepted answer for each blank, one line per blank.';
    } else if (q.type === 'matching') {
      patch.matchingPrompts = d.prompts.filter((p) => p.text.trim()).map((p) => ({ key: p.key, text: p.text.trim() }));
      patch.matchingOptions = d.mopts.filter((o) => o.text.trim()).map((o) => ({ key: o.key, text: o.text.trim() }));
      patch.correctMatches = patch.matchingPrompts.filter((p) => patch.matchingOptions.some((o) => o.key === d.map[p.key])).map((p) => ({ promptKey: p.key, optionKey: d.map[p.key] }));
      if (!problem && patch.matchingPrompts.length < 2) problem = 'Give at least two items to match.';
      if (!problem && patch.correctMatches.length !== patch.matchingPrompts.length) problem = 'Choose the correct match for every item.';
    } else if (q.type === 'essay') {
      patch.modelAnswer = d.modelAnswer;
    }
    return { patch, problem };
  };
  const { patch, problem } = build();

  const save = async () => { setBusy(true); try { await onSave(patch); } finally { setBusy(false); } };
  const row = 'flex items-center gap-2';

  return (
    <div className="space-y-4">
      <div><span className="field-label">Question</span><textarea rows={3} className="input" value={d.text} onChange={(e) => set({ text: e.target.value })} /></div>

      {(hasOptions || q.type === 'true_false') && (
        <div>
          <span className="field-label">{isSingle ? 'Options. Select the correct answer' : 'Options. Tick every correct answer'}</span>
          <div className="space-y-2">
            {d.options.map((o, i) => (
              <div key={o.key} className={row}>
                <input
                  type={isSingle ? 'radio' : 'checkbox'} name={`c-${q._id}`} checked={d.correct.includes(o.key)} onChange={() => pickCorrect(o.key)}
                  className="h-4 w-4 shrink-0 accent-[rgb(var(--good))]" aria-label={`Option ${letter(i)} is correct`}
                />
                <input className="input !py-2" value={o.text} disabled={q.type === 'true_false'} onChange={(e) => setOption(i, e.target.value)} placeholder={`Option ${letter(i).toUpperCase()}`} />
                {hasOptions && d.options.length > 2 && (
                  <button type="button" onClick={() => removeOption(i)} aria-label="Remove option" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-faint hover:bg-bad-soft hover:text-bad"><Icon name="x" size={15} /></button>
                )}
              </div>
            ))}
          </div>
          {hasOptions && d.options.length < 8 && <button type="button" onClick={addOption} className="btn-ghost btn-sm mt-2"><Icon name="plus" size={14} /> Add option</button>}
        </div>
      )}

      {q.type === 'fill_blank' && (
        <div>
          <span className="field-label">Accepted answers</span>
          <textarea rows={Math.max(2, d.blanks.split('\n').length)} className="input" value={d.blanks} onChange={(e) => set({ blanks: e.target.value })} placeholder={'tachycardia, fast heart rate\nbradycardia'} />
          <p className="mt-1 text-xs text-faint">One line for each blank, in order. Separate the answers you accept for that blank with commas.</p>
        </div>
      )}

      {q.type === 'matching' && (
        <div className="space-y-4">
          <div>
            <span className="field-label">Items and their correct match</span>
            <div className="space-y-2">
              {d.prompts.map((p, i) => (
                <div key={p.key} className={`${row} flex-wrap sm:flex-nowrap`}>
                  <input className="input !py-2 min-w-0 flex-1" value={p.text} onChange={(e) => set({ prompts: d.prompts.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)) })} />
                  <Icon name="arrowR" size={15} className="shrink-0 text-faint" />
                  <select className="input !py-2 min-w-0 flex-1" value={d.map[p.key] || ''} onChange={(e) => set({ map: { ...d.map, [p.key]: e.target.value } })}>
                    <option value="">Choose the match…</option>
                    {d.mopts.filter((o) => o.text.trim()).map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
                  </select>
                  <button type="button" onClick={() => set({ prompts: d.prompts.filter((_, k) => k !== i) })} aria-label="Remove item" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-faint hover:bg-bad-soft hover:text-bad"><Icon name="x" size={15} /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addPrompt} className="btn-ghost btn-sm mt-2"><Icon name="plus" size={14} /> Add item</button>
          </div>
          <div>
            <span className="field-label">Choices to match from</span>
            <div className="space-y-2">
              {d.mopts.map((o, i) => (
                <div key={o.key} className={row}>
                  <input className="input !py-2" value={o.text} onChange={(e) => set({ mopts: d.mopts.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)) })} />
                  <button type="button" onClick={() => removeMopt(i)} aria-label="Remove choice" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-faint hover:bg-bad-soft hover:text-bad"><Icon name="x" size={15} /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addMopt} className="btn-ghost btn-sm mt-2"><Icon name="plus" size={14} /> Add choice</button>
          </div>
        </div>
      )}

      {q.type === 'essay' && (
        <div><span className="field-label">Model answer</span><textarea rows={4} className="input" value={d.modelAnswer} onChange={(e) => set({ modelAnswer: e.target.value })} /></div>
      )}

      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <div><span className="field-label">Marks</span><input type="number" min="0" step="0.5" className="input" value={d.points} onChange={(e) => set({ points: e.target.value })} /></div>
        <div><span className="field-label">Explanation</span><textarea rows={2} className="input" placeholder="Shown to students as feedback" value={d.explanation} onChange={(e) => set({ explanation: e.target.value })} /></div>
      </div>

      {problem && <p className="text-sm font-medium text-warm">{problem}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={!!problem || busy} className="btn-primary btn-sm">{busy ? 'Saving…' : 'Save changes'}</button>
        <button type="button" onClick={onCancel} className="btn-ghost btn-sm">Cancel</button>
      </div>
    </div>
  );
}