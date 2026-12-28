import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import Icon from './Icon';
import { timeAgo } from './ui';

/**
 * The student's notification bell.
 * Shows what admins chose to send (and released results). Clicking one
 * opens exactly that thing and marks it as read.
 */
const META = {
  note: { icon: 'note', tone: 'bg-violet-soft text-violet' },
  video: { icon: 'play', tone: 'bg-bad-soft text-bad' },
  quiz: { icon: 'quiz', tone: 'bg-brand-soft text-brand-strong' },
  result: { icon: 'medal', tone: 'bg-good-soft text-good' },
  announcement: { icon: 'sparkle', tone: 'bg-gold-soft text-gold' },
};

const BELL = 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0';

export default function NotificationBell() {
  const navigate = useNavigate();
  const ref = useRef(null);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const unread = items.filter((i) => i.unread).length;

  const refresh = useCallback(() => {
    api.get('/notifications').then(({ data }) => setItems(data.items || [])).catch(() => {});
  }, []);

  // load now, then every minute and whenever the tab comes back into view
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 60000);
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [refresh]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const openItem = (item) => {
    setItems((list) => list.map((i) => (i.id === item.id ? { ...i, unread: false } : i)));
    api.post('/notifications/read', { id: item.id }).catch(() => {});
    setOpen(false);
    navigate(item.link);
  };

  const markAll = () => {
    setItems((list) => list.map((i) => ({ ...i, unread: false })));
    api.post('/notifications/read', { all: true }).catch(() => {});
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => { setOpen((o) => !o); if (!open) refresh(); }}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        className="relative grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-sunk hover:text-ink"
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={BELL} /></svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-bad px-1 text-[10px] font-bold leading-none text-white ring-2 ring-canvas">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div role="dialog" aria-label="Notifications" className="card fixed inset-x-3 top-[4.5rem] z-50 max-h-[70vh] overflow-hidden shadow-pop animate-pop sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[24rem]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-display text-sm font-bold text-ink">Notifications</p>
            {unread > 0 && <button type="button" onClick={markAll} className="text-xs font-semibold text-brand-strong hover:underline">Mark all as read</button>}
          </div>

          {items.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-good-soft text-good"><Icon name="checkCircle" size={22} /></span>
              <p className="text-sm font-semibold text-ink">You&rsquo;re all caught up</p>
              <p className="mt-1 text-xs text-muted">New notes, videos, quizzes and results will appear here.</p>
            </div>
          ) : (
            <ul className="max-h-[calc(70vh-3.25rem)] divide-y divide-line overflow-y-auto overscroll-contain">
              {items.map((i) => {
                const m = META[i.type] || META.note;
                return (
                  <li key={i.id}>
                    <button type="button" onClick={() => openItem(i)} className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-sunk/60 ${i.unread ? 'bg-brand-soft/30' : ''}`}>
                      <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${m.tone}`}><Icon name={m.icon} size={17} /></span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm ${i.unread ? 'font-bold text-ink' : 'font-semibold text-muted'}`}>{i.title}</span>
                        <span className="block truncate text-xs text-muted">{i.body}</span>
                        <span className="mt-0.5 block text-[11px] text-faint">{timeAgo(i.at)}</span>
                      </span>
                      {i.unread && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}