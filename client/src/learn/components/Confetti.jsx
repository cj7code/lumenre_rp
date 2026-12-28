import { useMemo } from 'react';

// Lightweight CSS confetti burst for celebratory moments (passing a quiz).
const COLORS = ['#2dd4bf', '#facc15', '#fb923c', '#60a5fa', '#c084fc', '#4ade80'];

export default function Confetti({ count = 46 }) {
  const pieces = useMemo(() => Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    dx: `${(Math.random() - 0.5) * 220}px`,
    delay: `${Math.random() * 0.6}s`,
    dur: `${2.4 + Math.random() * 1.6}s`,
    color: COLORS[i % COLORS.length],
    h: 8 + Math.random() * 10,
  })), [count]);

  if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-[60]">
      {pieces.map((p) => (
        <span key={p.id} className="confetti-piece" style={{ left: `${p.left}%`, background: p.color, height: p.h, '--dx': p.dx, '--delay': p.delay, '--dur': p.dur }} />
      ))}
    </div>
  );
}
