/**
 * ==========================================================
 * learn/pages/AdminVideos.jsx          (route: /admin/videos)
 * ----------------------------------------------------------
 * Add videos to a course: paste a link (YouTube, Vimeo, Google
 * Drive ...) or upload a short video file. Videos can sit in a
 * unit (Unit 1, Unit 2 ...) and students watch them on the
 * course's Videos tab.
 * ==========================================================
 */

import { useEffect, useRef, useState } from 'react';
import api from '../api';
import Icon from '../components/Icon';
import CourseUnitPicker from '../components/CourseUnitPicker';
import VideoPlayer, { embedUrl, providerOf } from '../components/VideoPlayer';
import { useConfirm, useToast } from '../components/Feedback';
import { useNotifyPrompt } from '../components/NotifyDialog';
import { EmptyState, Field, PageHeader, Segmented, Toggle, timeAgo } from '../components/ui';

const BLANK = { courseId: '', topicId: '', title: '', description: '', mode: 'link', url: '', upload: null };
const mb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default function AdminVideos() {
  const toast = useToast();
  const confirm = useConfirm();
  const [askNotify, notifyDialog] = useNotifyPrompt();
  const fileRef = useRef(null);
  const [videos, setVideos] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [progress, setProgress] = useState(null); // null = not uploading, 0-100 = uploading
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(null);         // video being previewed
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const load = () => api.get('/videos').then(({ data }) => setVideos(data.videos)).catch(() => { setVideos([]); toast.error('Could not load videos'); });
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const pick = async (file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    setProgress(0);
    try {
      const { data } = await api.post('/videos/upload', fd, { onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded / e.total) * 100)) });
      set({ upload: { ...data.upload, name: file.name }, title: form.title || file.name.replace(/\.[^.]+$/, '') });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally { setProgress(null); }
  };

  const ready = form.courseId && form.title.trim() && (form.mode === 'link' ? /^https:\/\//i.test(form.url.trim()) : form.upload);

  const save = async () => {
    const choice = await askNotify({
      title: 'Add this video?',
      body: 'Do you want students to be notified that a new video is available? You can also add it quietly.',
      notifyLabel: 'Add and notify students',
      quietLabel: 'Add without notifying',
    });
    if (choice === 'cancel') return;
    const notify = choice === 'notify';

    setSaving(true);
    try {
      const { data } = await api.post('/videos', {
        course: form.courseId, topic: form.topicId || null, title: form.title, description: form.description,
        kind: form.mode === 'link' ? 'link' : 'upload',
        url: form.mode === 'link' ? form.url.trim() : form.upload.url,
        publicId: form.upload?.publicId, size: form.upload?.size,
      });
      if (notify) await api.post('/notifications', { kind: 'video', refId: data.video._id }).catch(() => toast.error('Added, but the notification could not be sent'));
      toast.success(notify ? 'Video added. Students have been notified.' : 'Video added quietly. Students can watch it, but were not notified.');
      setForm({ ...BLANK, courseId: form.courseId, topicId: form.topicId, mode: form.mode });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add the video');
    } finally { setSaving(false); }
  };

  const toggle = async (v) => {
    try { await api.patch(`/videos/${v._id}`, { isPublished: !v.isPublished }); load(); }
    catch { toast.error('Could not update the video'); }
  };

  const remove = async (v) => {
    const ok = await confirm({ title: `Remove “${v.title}”?`, body: v.kind === 'upload' ? 'The uploaded file is deleted too.' : 'Only the link is removed.', confirmLabel: 'Remove video', danger: true });
    if (!ok) return;
    try { await api.delete(`/videos/${v._id}`); toast.success('Video removed'); load(); }
    catch { toast.error('Could not remove the video'); }
  };

  const linkKnown = form.mode === 'link' && form.url && embedUrl(form.url);

  return (
    <div className="page space-y-8">
      {notifyDialog}
      <PageHeader eyebrow="Courses" title="Course videos" subtitle="Share a YouTube, Vimeo or Google Drive link, or upload a short video. Students watch it inside the course." />

      <section className="card space-y-5 p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-ink">Add a video</h2>

        <CourseUnitPicker
          courseId={form.courseId} topicId={form.topicId}
          onChange={({ courseId, topicId }) => set({ courseId, topicId })}
          courseHint="The video appears on this course's Videos tab."
        />

        <Field label="Title"><input className="input" value={form.title} maxLength={160} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Taking a manual blood pressure" /></Field>
        <Field label="Short description" hint="Optional."><input className="input" value={form.description} maxLength={600} onChange={(e) => set({ description: e.target.value })} /></Field>

        <div>
          <span className="field-label">Video source</span>
          <Segmented value={form.mode} onChange={(mode) => set({ mode })} options={[{ value: 'link', label: 'Paste a link' }, { value: 'upload', label: 'Upload a file' }]} />

          {form.mode === 'link' ? (
            <div className="mt-3">
              <input className="input" value={form.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" inputMode="url" />
              <p className={`mt-1.5 text-xs ${linkKnown ? 'text-good' : 'text-faint'}`}>
                {linkKnown ? `${embedUrl(form.url).provider} link recognised. It will play inside the course.` : 'YouTube, Vimeo and Google Drive links play inside the course. Other https links open in a new tab.'}
              </p>
              {form.url && form.url.startsWith('http://') && <p className="mt-1 text-xs text-bad">The link must start with https://</p>}
            </div>
          ) : (
            <div className="mt-3">
              {form.upload ? (
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-bad-soft text-bad"><Icon name="play" size={18} /></span>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{form.upload.name}</p><p className="text-xs text-faint">{mb(form.upload.size)} uploaded</p></div>
                  <button type="button" onClick={() => set({ upload: null })} className="btn-secondary btn-sm">Replace</button>
                </div>
              ) : (
                <button type="button" onClick={() => fileRef.current?.click()} disabled={progress !== null}
                  className="w-full rounded-2xl border-2 border-dashed border-line bg-surface px-5 py-7 text-center transition hover:border-faint/60">
                  <span className="mx-auto mb-2 grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Icon name="upload" size={22} /></span>
                  {progress === null
                    ? <><span className="block text-sm font-semibold text-ink">Choose a video file</span><span className="block text-xs text-faint">MP4, WebM or MOV, up to 100 MB. For longer videos, paste a YouTube link instead.</span></>
                    : <><span className="block text-sm font-semibold text-ink">Uploading… {progress}%</span><span className="mx-auto mt-2 block h-1.5 w-48 overflow-hidden rounded-full bg-sunk"><span className="block h-full bg-brand transition-all" style={{ width: `${progress}%` }} /></span></>}
                </button>
              )}
              <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime,video/ogg" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
          )}
        </div>

        <button type="button" onClick={save} disabled={!ready || saving || progress !== null} className="btn-primary">{saving ? 'Adding…' : 'Add video'}</button>
      </section>

      <section>
        <h2 className="mb-3 font-display text-base font-bold text-ink">All videos</h2>
        {videos === null ? <div className="skeleton h-32" /> : videos.length === 0 ? (
          <EmptyState icon="play" title="No videos yet" body="Videos you add appear here and on each course's Videos tab." />
        ) : (
          <ul className="space-y-3">
            {videos.map((v) => (
              <li key={v._id} className="card overflow-hidden">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bad-soft text-bad"><Icon name="play" size={18} /></span>
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="truncate text-sm font-semibold text-ink">{v.title}</p>
                    <p className="truncate text-xs text-faint">{[v.course?.name, v.topic?.name, providerOf(v), timeAgo(v.createdAt)].filter(Boolean).join(' · ')}</p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-muted">
                    <Toggle checked={v.isPublished} onChange={() => toggle(v)} label={`Show ${v.title} to students`} />
                    {v.isPublished ? 'Visible' : 'Hidden'}
                  </label>
                  <button type="button" onClick={() => setOpen(open === v._id ? null : v._id)} className="btn-secondary btn-sm"><Icon name="eye" size={15} /> {open === v._id ? 'Hide' : 'Preview'}</button>
                  <button type="button" onClick={() => remove(v)} aria-label={`Remove ${v.title}`} className="grid h-9 w-9 place-items-center rounded-lg text-faint transition hover:bg-bad-soft hover:text-bad"><Icon name="trash" size={17} /></button>
                </div>
                {open === v._id && <div className="border-t border-line bg-sunk p-3 sm:p-4 animate-enter"><VideoPlayer video={v} /></div>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}