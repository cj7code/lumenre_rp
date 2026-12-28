import { Link } from 'react-router-dom';
import Icon from './Icon';

/* ------------------------------------------------------------------
   Shared UI kit. Every page composes these so the app feels like one
   product, in light and dark.
   ------------------------------------------------------------------ */

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase() || '?';

export const timeAgo = (d) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(d).getTime()) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24); if (days < 7) return `${days}d ago`;
  return new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

export function PageHeader({ eyebrow, title, subtitle, actions, back }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
      <div className="min-w-0">
        {back}
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-2xl sm:text-[1.9rem] leading-tight font-bold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="text-sm text-muted mt-1.5 max-w-2xl leading-relaxed">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function BackLink({ to, children }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-brand-strong transition mb-3">
      <Icon name="arrowL" size={16} /> {children}
    </Link>
  );
}

export function Section({ title, right, children, className = '' }) {
  return (
    <section className={className}>
      {(title || right) && (
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="font-display text-base font-bold text-ink">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES = {
  brand: 'bg-brand-soft text-brand-strong',
  warm: 'bg-warm-soft text-warm',
  good: 'bg-good-soft text-good',
  bad: 'bg-bad-soft text-bad',
  info: 'bg-info-soft text-info',
  gold: 'bg-gold-soft text-gold',
  violet: 'bg-violet-soft text-violet',
  mute: 'bg-sunk text-muted',
};

export function IconTile({ name, tone = 'brand', size = 40, fill = 'none' }) {
  return (
    <span className={`grid place-items-center rounded-xl shrink-0 ${TONES[tone]}`} style={{ width: size, height: size }}>
      <Icon name={name} size={Math.round(size * 0.5)} fill={fill} />
    </span>
  );
}

export function StatTile({ icon, tone, label, value, hint, to, fill }) {
  const body = (
    <>
      <IconTile name={icon} tone={tone} fill={fill} />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-faint">{label}</p>
        <p className="font-display text-2xl font-bold text-ink leading-tight">{value}</p>
        {hint && <p className="text-xs text-muted truncate">{hint}</p>}
      </div>
    </>
  );
  const cls = 'card p-4 flex items-center gap-3.5';
  return to ? <Link to={to} className={`${cls} card-hover`}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function ProgressBar({ percent = 0, tone = 'brand', height = 'h-2', className = '' }) {
  const fillCls = { brand: 'bg-brand', good: 'bg-good', warm: 'bg-warm', bad: 'bg-bad', gold: 'bg-gold' }[tone] || 'bg-brand';
  return (
    <div className={`${height} rounded-full bg-sunk overflow-hidden ${className}`} role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${fillCls} transition-[width] duration-700 ease-out`} style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </div>
  );
}

export function Avatar({ name, size = 36, tone = 'brand' }) {
  return (
    <span className={`grid place-items-center rounded-full font-bold shrink-0 ${TONES[tone]}`} style={{ width: size, height: size, fontSize: Math.max(10, size * 0.34) }}>
      {initials(name)}
    </span>
  );
}

// Pill-style tab switcher
export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={`inline-flex p-1 rounded-xl bg-sunk border border-line max-w-full overflow-x-auto no-scrollbar ${className}`} role="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value} role="tab" aria-selected={active} onClick={() => onChange(o.value)}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap transition ${active ? 'bg-raised text-ink shadow-card' : 'text-muted hover:text-ink'}`}
          >
            {o.label}{o.count != null && <span className={`ml-1.5 text-xs ${active ? 'text-brand-strong' : 'text-faint'}`}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Callout({ tone = 'info', icon, title, children, className = '' }) {
  const cls = { info: 'bg-info-soft text-info', warm: 'bg-warm-soft text-warm', good: 'bg-good-soft text-good', bad: 'bg-bad-soft text-bad', brand: 'bg-brand-soft text-brand-strong' }[tone];
  const ic = icon || { info: 'info', warm: 'alert', good: 'checkCircle', bad: 'xCircle', brand: 'sparkle' }[tone];
  return (
    <div className={`rounded-2xl px-4 py-3.5 flex items-start gap-3 ${cls} ${className}`}>
      <Icon name={ic} size={20} className="shrink-0 mt-0.5" />
      <div className="text-sm leading-relaxed min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'opacity-90' : ''}>{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon = 'book', title, body, action }) {
  return (
    <div className="card p-10 text-center">
      <span className="mx-auto mb-3 grid place-items-center w-14 h-14 rounded-2xl bg-sunk text-faint"><Icon name={icon} size={26} /></span>
      <p className="font-display font-semibold text-ink">{title}</p>
      {body && <p className="text-sm text-muted mt-1 max-w-sm mx-auto">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="grid place-items-center py-24 text-muted" role="status" aria-live="polite">
      <span className="w-8 h-8 rounded-full border-[3px] border-line border-t-brand animate-spin" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="page space-y-5" aria-busy="true">
      <div className="skeleton h-44 rounded-3xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-24" />)}</div>
      <div className="skeleton h-56" />
    </div>
  );
}

export function ErrorState({ message, children }) {
  return (
    <div className="page-narrow">
      <div className="card p-8 text-center">
        <span className="mx-auto mb-3 grid place-items-center w-12 h-12 rounded-2xl bg-bad-soft text-bad"><Icon name="alert" size={24} /></span>
        <p className="text-ink font-semibold">{message}</p>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </div>
  );
}

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="field-label">{label}</span>}
      {children}
      {hint && <span className="block text-xs text-faint mt-1.5">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors duration-300 shrink-0 ${checked ? 'bg-brand' : 'bg-line'}`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-300 ${checked ? 'translate-x-5' : ''}`} />
    </button>
  );
}

// Selectable pill (multi-select type pickers etc.)
export function PillCheck({ checked, onChange, children, tone = 'brand' }) {
  const on = tone === 'violet' ? 'bg-violet-soft text-violet border-violet/40' : 'bg-brand-soft text-brand-strong border-brand/40';
  return (
    <label className={`inline-flex items-center gap-1.5 text-[13px] font-semibold border rounded-full px-3.5 py-1.5 cursor-pointer select-none transition ${checked ? on : 'bg-surface text-muted border-line hover:border-faint/50'}`}>
      <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
      {checked && <Icon name="check" size={14} strokeWidth={2.6} />}
      {children}
    </label>
  );
}

export const scoreTone = (pct) => (pct >= 80 ? 'good' : pct >= 50 ? 'warm' : 'bad');
export const scoreText = { good: 'text-good', warm: 'text-warm', bad: 'text-bad' };

// Deterministic accent per course so cards are recognisable at a glance.
const ACCENTS = [
  { grad: 'from-teal-500/90 to-cyan-600/90', tone: 'brand' },
  { grad: 'from-indigo-500/90 to-violet-600/90', tone: 'violet' },
  { grad: 'from-sky-500/90 to-blue-600/90', tone: 'info' },
  { grad: 'from-amber-500/90 to-orange-600/90', tone: 'warm' },
  { grad: 'from-emerald-500/90 to-green-600/90', tone: 'good' },
  { grad: 'from-rose-500/90 to-pink-600/90', tone: 'bad' },
];
export const accentFor = (key = '') => {
  let h = 0; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return ACCENTS[h % ACCENTS.length];
};
