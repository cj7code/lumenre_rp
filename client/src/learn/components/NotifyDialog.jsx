import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

/**
 * "Notify students?" prompt shown before publishing.
 * Nothing is notified automatically; the admin decides each time.
 *
 *   const [askNotify, notifyDialog] = useNotifyPrompt();
 *   const choice = await askNotify({ title, body, notifyLabel, quietLabel });
 *   // choice is 'notify', 'quiet' or 'cancel'
 *   ...and render {notifyDialog} anywhere in the page.
 */
const BELL = 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0';

export function NotifyDialog({ title, body, notifyLabel = 'Publish and notify students', quietLabel = 'Publish without notifying', onChoose }) {
  const quietRef = useRef(null);

  useEffect(() => {
    quietRef.current?.focus(); // the quiet option is the safe default
    const esc = (e) => { if (e.key === 'Escape') onChoose('cancel'); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onChoose]);

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center p-4 animate-fade-in" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={() => onChoose('cancel')} />
      <div className="card relative w-full max-w-md p-6 shadow-pop animate-pop">
        <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={BELL} /></svg>
        </span>
        <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
        <div className="mt-5 space-y-2.5">
          <button type="button" onClick={() => onChoose('notify')} className="btn-primary w-full"><Icon name="check" size={16} strokeWidth={3} /> {notifyLabel}</button>
          <button type="button" ref={quietRef} onClick={() => onChoose('quiet')} className="btn-secondary w-full">{quietLabel}</button>
          <button type="button" onClick={() => onChoose('cancel')} className="w-full rounded-xl px-4 py-2 text-sm font-semibold text-muted transition hover:text-ink">Cancel</button>
        </div>
      </div>
    </div>
  );
}

export function useNotifyPrompt() {
  const [state, setState] = useState(null);
  const ask = (opts) => new Promise((resolve) => setState({ opts, resolve }));
  const dialog = state ? (
    <NotifyDialog {...state.opts} onChoose={(choice) => { state.resolve(choice); setState(null); }} />
  ) : null;
  return [ask, dialog];
}

export default NotifyDialog;