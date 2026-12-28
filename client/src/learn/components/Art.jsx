/* Inline SVG illustrations: sharp at any size, theme-aware, zero image downloads. */

export function EcgLine({ className = '', stroke = 'currentColor', width = 2.5 }) {
  return (
    <svg className={className} viewBox="0 0 600 100" preserveAspectRatio="none" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path className="ecg-line" d="M0 62h150l22-34 28 66 26-52 18 20h356" />
    </svg>
  );
}

// Soft decorative blobs behind hero content
export function Blobs() {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
      <div className="blob absolute -top-24 -right-16 w-[28rem] h-[28rem] rounded-full bg-brand/25 blur-3xl" />
      <div className="blob absolute top-40 -left-24 w-[22rem] h-[22rem] rounded-full bg-accent/20 blur-3xl" style={{ animationDelay: '-6s' }} />
    </div>
  );
}

// Medical cross / stethoscope-ish glyph set used on feature cards
export function Cross({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z" /></svg>
  );
}
