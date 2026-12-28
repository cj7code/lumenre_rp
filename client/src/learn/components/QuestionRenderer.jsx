import { useEffect } from 'react';
import Icon from './Icon';

// Renders the correct input UI per question type and reports the response
// shape back up via onChange — matching exactly what the backend grader expects.
const LETTERS = 'ABCDEFGHIJ';

function Choice({ index, text, selected, multi, onSelect, name }) {
  return (
    <label
      className={`group flex items-center gap-3.5 rounded-2xl border-2 px-4 py-3.5 cursor-pointer select-none transition-all duration-150 active:scale-[.995] ${
        selected
          ? 'border-brand bg-brand-soft shadow-card'
          : 'border-line bg-raised hover:border-brand/50 hover:bg-sunk/50'
      }`}
    >
      <input type={multi ? 'checkbox' : 'radio'} name={name} className="sr-only" checked={selected} onChange={onSelect} />
      <span
        className={`grid place-items-center w-8 h-8 shrink-0 text-[13px] font-bold transition ${multi ? 'rounded-lg' : 'rounded-full'} ${
          selected ? 'bg-brand text-brand-fg' : 'bg-sunk text-muted group-hover:text-ink'
        }`}
      >
        {selected ? <Icon name="check" size={16} strokeWidth={3} /> : LETTERS[index] || index + 1}
      </span>
      <span className={`text-[15px] leading-snug ${selected ? 'text-ink font-semibold' : 'text-ink'}`}>{text}</span>
    </label>
  );
}

export default function QuestionRenderer({ question, value, onChange }) {
  const q = question;

  useEffect(() => {
    // initialise empty response shapes so students can't submit "undefined"
    if (value) return;
    if (q.type === 'fill_blank') {
      const blankCount = (q.text.match(/___/g) || []).length;
      onChange({ blankAnswers: Array(blankCount).fill('') });
    } else if (q.type === 'multi_select') {
      onChange({ selectedKeys: [] });
    } else if (q.type === 'matching') {
      onChange({ matches: [] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q._id]);

  if (q.type === 'mcq' || q.type === 'true_false') {
    return (
      <div className={q.type === 'true_false' ? 'grid sm:grid-cols-2 gap-3' : 'space-y-3'}>
        {q.options?.map((opt, i) => (
          <Choice
            key={opt.key} index={i} text={opt.text} name={q._id}
            selected={value?.selectedKey === opt.key}
            onSelect={() => onChange({ selectedKey: opt.key })}
          />
        ))}
      </div>
    );
  }

  if (q.type === 'multi_select') {
    const selected = value?.selectedKeys || [];
    const toggle = (key) => {
      const next = selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key];
      onChange({ selectedKeys: next });
    };
    return (
      <div className="space-y-3">
        <p className="chip-info"><Icon name="info" size={13} /> Select all that apply</p>
        {q.options?.map((opt, i) => (
          <Choice key={opt.key} multi index={i} text={opt.text} name={q._id} selected={selected.includes(opt.key)} onSelect={() => toggle(opt.key)} />
        ))}
      </div>
    );
  }

  if (q.type === 'fill_blank') {
    const parts = q.text.split('___');
    const answers = value?.blankAnswers || [];
    const setBlank = (i, v) => {
      const next = [...answers];
      next[i] = v;
      onChange({ blankAnswers: next });
    };
    return (
      <p className="leading-[2.6rem] text-lg text-ink">
        {parts.map((part, i) => (
          <span key={i}>
            {part}
            {i < parts.length - 1 && (
              <input
                aria-label={`Blank ${i + 1}`}
                autoComplete="off" autoCapitalize="off" spellCheck={false}
                className="mx-1.5 w-36 text-center bg-sunk/60 rounded-lg border-b-2 border-brand px-2 py-1 text-base font-semibold text-brand-strong placeholder:text-faint focus:outline-none focus:bg-brand-soft transition"
                placeholder="type here"
                value={answers[i] || ''}
                onChange={(e) => setBlank(i, e.target.value)}
              />
            )}
          </span>
        ))}
      </p>
    );
  }

  if (q.type === 'matching') {
    const matches = value?.matches || [];
    const getMatch = (promptKey) => matches.find((m) => m.promptKey === promptKey)?.optionKey || '';
    const setMatch = (promptKey, optionKey) => {
      const next = matches.filter((m) => m.promptKey !== promptKey);
      if (optionKey) next.push({ promptKey, optionKey });
      onChange({ matches: next });
    };
    return (
      <div className="space-y-3">
        <p className="chip-info"><Icon name="info" size={13} /> Match each item with the best option — there are extra options</p>
        {q.matchingPrompts?.map((prompt) => {
          const picked = !!getMatch(prompt.key);
          return (
            <div key={prompt.key} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <div className={`sm:flex-1 rounded-xl border-2 px-4 py-3 text-[15px] font-medium text-ink transition ${picked ? 'border-brand/50 bg-brand-soft' : 'border-line bg-raised'}`}>{prompt.text}</div>
              <Icon name="arrowR" size={18} className="hidden sm:block text-faint shrink-0" />
              <select
                className="input sm:flex-1 !rounded-xl !py-3"
                value={getMatch(prompt.key)}
                onChange={(e) => setMatch(prompt.key, e.target.value)}
                aria-label={`Match for ${prompt.text}`}
              >
                <option value="">Choose an option…</option>
                {q.matchingOptions?.map((opt) => <option key={opt.key} value={opt.key}>{opt.text}</option>)}
              </select>
            </div>
          );
        })}
      </div>
    );
  }

  if (q.type === 'essay') {
    const text = value?.essayText || '';
    return (
      <div>
        <textarea
          rows={8}
          placeholder="Write your answer here. After submitting, you'll see a model answer to compare against."
          className="input !rounded-2xl !p-4 text-[15px]"
          value={text}
          onChange={(e) => onChange({ essayText: e.target.value })}
        />
        <p className="text-xs text-faint mt-1.5 text-right">{text.trim() ? text.trim().split(/\s+/).length : 0} words</p>
      </div>
    );
  }

  return <p className="text-bad">Unsupported question type: {q.type}</p>;
}
