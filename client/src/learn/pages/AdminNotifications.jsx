/**
 * ==========================================================
 * learn/pages/AdminNotifications.jsx   (route: /admin/notifications)
 * ----------------------------------------------------------
 * You decide what students are notified about.
 *
 *  - Nothing is sent automatically. When you publish a note, video
 *    or quiz you are asked whether to notify students.
 *  - Here you can also write an announcement, see everything that
 *    has been sent, and remove a notification so it disappears from
 *    students' bells.
 * ==========================================================
 */

import { useEffect, useState } from 'react';
import api from '../api';
import Icon from '../components/Icon';
import { useConfirm, useToast } from '../components/Feedback';
import { EmptyState, Field, PageHeader, timeAgo } from '../components/ui';

const LINKS = [
  { value: '', label: 'No link' },
  { value: '/learn', label: 'Courses' },
  { value: '/student/results', label: 'My results' },
  { value: '/learn/leaderboard', label: 'Leaderboard' },
];

const KIND = {
  note: { icon: 'note', label: 'Note', tone: 'bg-violet-soft text-violet' },
  video: { icon: 'play', label: 'Video', tone: 'bg-bad-soft text-bad' },
  quiz: { icon: 'quiz', label: 'Quiz', tone: 'bg-brand-soft text-brand-strong' },
  announcement: { icon: 'sparkle', label: 'Announcement', tone: 'bg-gold-soft text-gold' },
};

const BLANK = { title: '', message: '', link: '', batchesText: '' };

export default function AdminNotifications() {
  const toast = useToast();
  const confirm = useConfirm();
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const load = () => api.get('/notifications/sent').then(({ data }) => setItems(data.notifications)).catch(() => { setItems([]); toast.error('Could not load notifications'); });
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const send = async () => {
    setBusy(true);
    try {
      await api.post('/notifications', {
        kind: 'announcement', title: form.title, message: form.message, link: form.link,
        batches: form.batchesText.split(',').map((b) => b.trim()).filter(Boolean),
      });
      toast.success('Announcement sent. Students will see it in their bell.');
      setForm(BLANK);
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not send the announcement'); }
    finally { setBusy(false); }
  };

  const remove = async (n) => {
    const ok = await confirm({ title: `Remove “${n.title}”?`, body: 'It disappears from every student\'s notification bell. The note, video or quiz it was about is not affected.', confirmLabel: 'Remove notification', danger: true });
    if (!ok) return;
    try { await api.delete(`/notifications/${n._id}`); toast.success('Notification removed'); load(); }
    catch { toast.error('Could not remove it'); }
  };

  return (
    <div className="page space-y-8">
      <PageHeader
        eyebrow="Content"
        title="Notifications"
        subtitle="Nothing is sent automatically. You are asked whether to notify students whenever you publish a note, video or quiz. Write an announcement here, or remove one you sent."
      />

      <section className="card space-y-5 p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-ink">Write an announcement</h2>
        <Field label="Title"><input className="input" value={form.title} maxLength={120} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Semester 1 exam timetable is out" /></Field>
        <Field label="Message" hint="Optional. Keep it short."><textarea className="input" rows={2} maxLength={300} value={form.message} onChange={(e) => set({ message: e.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Where should it lead?" hint="What opens when a student taps it.">
            <select className="input" value={form.link} onChange={(e) => set({ link: e.target.value })}>
              {LINKS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </Field>
          <Field label="Batches" hint="Optional, comma separated. Leave empty for every student.">
            <input className="input" value={form.batchesText} onChange={(e) => set({ batchesText: e.target.value })} placeholder="e.g. 2026-A" />
          </Field>
        </div>
        <button type="button" onClick={send} disabled={!form.title.trim() || busy} className="btn-primary">{busy ? 'Sending…' : 'Send to students'}</button>
      </section>

      <section>
        <h2 className="mb-3 font-display text-base font-bold text-ink">Sent notifications</h2>
        {items === null ? <div className="skeleton h-32" /> : items.length === 0 ? (
          <EmptyState icon="sparkle" title="Nothing sent yet" body="Notifications you choose to send appear here." />
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {items.map((n) => {
              const k = KIND[n.kind] || KIND.announcement;
              return (
                <li key={n._id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${k.tone}`}><Icon name={k.icon} size={18} /></span>
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="truncate text-sm font-semibold text-ink">{n.title}</p>
                    <p className="truncate text-xs text-faint">{[n.body, n.batches?.length ? `Batches: ${n.batches.join(', ')}` : 'All students', timeAgo(n.createdAt)].filter(Boolean).join(' · ')}</p>
                  </div>
                  <span className="chip-mute">{k.label}</span>
                  <button type="button" onClick={() => remove(n)} aria-label={`Remove ${n.title}`} className="grid h-9 w-9 place-items-center rounded-lg text-faint transition hover:bg-bad-soft hover:text-bad"><Icon name="trash" size={17} /></button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}