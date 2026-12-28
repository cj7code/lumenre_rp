import Icon from './Icon';

/**
 * Question mix: how many questions of EACH type, and in what ORDER.
 *   value = [{ type: 'mcq', count: 10 }, { type: 'true_false', count: 5 }, ...]
 * The order of the rows is the order of the questions in the quiz.
 */
export const TYPE_LABELS = {
  mcq: 'Multiple choice',
  multi_select: 'Select all that apply',
  true_false: 'True / False',
  fill_blank: 'Fill in the blank',
  matching: 'Matching',
  essay: 'Essay',
};

export const DEFAULT_MIX = [
  { type: 'mcq', count: 5 },
  { type: 'true_false', count: 3 },
  { type: 'fill_blank', count: 2 },
];

export const mixTotal = (mix) => mix.reduce((s, m) => s + (Number(m.count) || 0), 0);
export const cleanMix = (mix) => mix.filter((m) => Number(m.count) > 0).map((m) => ({ type: m.type, count: Math.floor(Number(m.count)) }));

const Glyph = ({ d, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const UP = 'M6 15l6-6 6 6';
const DOWN = 'M6 9l6 6 6-6';

const small = 'grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-sunk hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent';

export default function QuestionMix({ value, onChange, max = 60 }) {
  const used = new Set(value.map((v) => v.type));
  const free = Object.keys(TYPE_LABELS).filter((t) => !used.has(t));
  const total = mixTotal(value);

  const setCount = (i, n) => onChange(value.map((m, k) => (k === i ? { ...m, count: Math.max(0, Math.min(max, Number.isFinite(n) ? n : 0)) } : m)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = value.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const remove = (i) => onChange(value.filter((_, k) => k !== i));
  const add = (type) => onChange([...value, { type, count: 5 }]);

  return (
    <div>
      <span className="field-label">Questions per type</span>
      <p className="mb-2.5 text-xs text-faint">Set how many of each type you want. The rows are the order of the quiz: the first row comes first.</p>

      <ul className="card divide-y divide-line">
        {value.length === 0 && <li className="px-4 py-4 text-sm text-muted">Add at least one question type below.</li>}
        {value.map((m, i) => (
          <li key={m.type} className="flex items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand-strong">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{TYPE_LABELS[m.type]}</span>

            <div className="flex items-center rounded-xl border border-line bg-surface">
              <button type="button" className={small} onClick={() => setCount(i, m.count - 1)} disabled={m.count <= 0} aria-label={`Fewer ${TYPE_LABELS[m.type]} questions`}>
                <Glyph d="M5 12h14" />
              </button>
              <input
                type="number" min="0" max={max} inputMode="numeric" value={m.count}
                onChange={(e) => setCount(i, parseInt(e.target.value, 10))}
                aria-label={`Number of ${TYPE_LABELS[m.type]} questions`}
                className="h-8 w-12 bg-transparent text-center text-sm font-bold text-ink focus:outline-none"
              />
              <button type="button" className={small} onClick={() => setCount(i, m.count + 1)} disabled={total >= max} aria-label={`More ${TYPE_LABELS[m.type]} questions`}>
                <Glyph d="M12 5v14M5 12h14" />
              </button>
            </div>

            <div className="flex items-center">
              <button type="button" className={small} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><Glyph d={UP} /></button>
              <button type="button" className={small} onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down"><Glyph d={DOWN} /></button>
              <button type="button" className={`${small} hover:!bg-bad-soft hover:!text-bad`} onClick={() => remove(i)} aria-label={`Remove ${TYPE_LABELS[m.type]}`}><Icon name="x" size={15} /></button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {free.length > 0 && <span className="text-xs font-semibold text-faint">Add:</span>}
        {free.map((t) => (
          <button key={t} type="button" onClick={() => add(t)} className="chip-mute hover:bg-brand-soft hover:text-brand-strong transition-colors">
            <Icon name="plus" size={12} /> {TYPE_LABELS[t]}
          </button>
        ))}
        <span className={`ml-auto text-sm font-bold ${total === 0 ? 'text-bad' : 'text-ink'}`}>{total} question{total === 1 ? '' : 's'} in total</span>
      </div>
      {total >= max && <p className="mt-1.5 text-xs text-muted">Up to {max} questions can be made at once.</p>}
    </div>
  );
}