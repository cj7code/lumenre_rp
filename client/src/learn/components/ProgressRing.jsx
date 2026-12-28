import { useEffect, useState } from 'react';

// Animated SVG ring. Colours come from theme tokens so it works in light and dark.
// Pass `children` to render content (e.g. a percentage) in the centre.
const TONE = { brand: 'stroke-brand', good: 'stroke-good', warm: 'stroke-warm', bad: 'stroke-bad', gold: 'stroke-gold', white: 'stroke-white' };

export default function ProgressRing({ percent = 0, size = 72, stroke = 7, tone = 'brand', track = 'stroke-line', children, label, sub, className = '' }) {
  const [shown, setShown] = useState(0);
  useEffect(() => { const t = requestAnimationFrame(() => setShown(percent)); return () => cancelAnimationFrame(t); }, [percent]);

  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, shown)) / 100) * c;

  const ring = (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className={track} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none"
          strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
          className={`${TONE[tone] || TONE.brand} transition-[stroke-dashoffset] duration-1000 ease-out`}
        />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center">{children}</div>}
    </div>
  );

  if (!label && !sub) return <div className={className}>{ring}</div>;
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {ring}
      <div>
        {label && <p className="font-display text-lg font-semibold text-ink leading-tight">{label}</p>}
        {sub && <p className="text-xs text-muted">{sub}</p>}
      </div>
    </div>
  );
}
