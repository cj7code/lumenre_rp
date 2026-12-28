/**
 * ==========================================================
 * learn/pages/StudentCourse.jsx
 * ----------------------------------------------------------
 * ONE page per course. Everything a student needs for a course
 * lives here, in tabs:
 *
 *   Overview        details, progress, latest notes and files
 *   Notes           notes for this course, grouped by unit (Unit 1, Unit 2 ...)
 *   Videos          video links and uploads, grouped the same way
 *   Slides & files  PowerPoint, PDF and Word files from those notes
 *   Quizzes         the course's quizzes, grouped by module
 *
 * The open tab is kept in the address (?tab=notes) so the back
 * button, refresh and links work.
 * ==========================================================
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api, { portalApi } from '../api';
import Icon from '../components/Icon';
import ProgressRing from '../components/ProgressRing';
import ModuleList from '../components/ModuleList';
import VideoPlayer, { providerOf } from '../components/VideoPlayer';
import { EcgLine } from '../components/Art';
import { PageSkeleton, ErrorState, BackLink, EmptyState, ProgressBar, Section, Segmented, accentFor, timeAgo } from '../components/ui';
import { KIND_META, downloadUrl, fileSize, previewUrl } from '../../notes/files';

/* ---------------------------------------------------------------- pieces */

function NoteCard({ n }) {
  return (
    <Link to={`/student/notes/${n._id}`} className="card card-hover p-5 flex flex-col group">
      <div className="flex items-center gap-2 mb-3">
        <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand-soft text-brand-strong"><Icon name="note" size={18} /></span>
        {n.pinned && <span className="chip-gold"><Icon name="pin" size={12} /> Pinned</span>}
        {n.attachments?.length > 0 && <span className="chip-mute ml-auto"><Icon name="file" size={12} />{n.attachments.length}</span>}
      </div>
      <h3 className="font-display font-bold text-ink leading-snug group-hover:text-brand-strong transition-colors">{n.title}</h3>
      {n.summary && <p className="text-sm text-muted mt-1.5 line-clamp-2 leading-relaxed">{n.summary}</p>}
      <p className="mt-auto pt-4 text-xs text-faint">Updated {timeAgo(n.updatedAt)}</p>
    </Link>
  );
}

function FileRow({ f }) {
  const [open, setOpen] = useState(false);
  const meta = KIND_META[f.kind] || KIND_META.doc;
  return (
    <li className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3.5">
        <span className={`grid place-items-center w-11 h-11 rounded-xl shrink-0 ${meta.tone}`}><Icon name={meta.icon} size={22} /></span>
        <div className="min-w-0 flex-1 basis-48">
          <p className="text-sm font-semibold text-ink truncate">{f.name}</p>
          <p className="text-xs text-faint truncate">
            {[meta.label, fileSize(f.size)].filter(Boolean).join(' · ')}
            {f.note && <> · from <Link to={`/student/notes/${f.note._id}`} className="text-brand-strong hover:underline">{f.note.title}</Link></>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setOpen((o) => !o)} className="btn-secondary btn-sm"><Icon name="eye" size={15} /> {open ? 'Hide' : 'Preview'}</button>
          <a href={f.url} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm hidden sm:inline-flex"><Icon name="external" size={15} /> Open</a>
          <a href={downloadUrl(f)} download className="btn-primary btn-sm"><Icon name="download" size={15} /> Download</a>
        </div>
      </div>
      {open && (
        <div className="border-t border-line bg-sunk animate-enter">
          <iframe title={f.name} src={previewUrl(f)} loading="lazy" className="block w-full h-[70vh] bg-raised" />
          {f.kind !== 'pdf' && <p className="px-4 py-2 text-xs text-faint">Preview provided by the Microsoft Office viewer. Download the file for the best experience.</p>}
        </div>
      )}
    </li>
  );
}

// Group items by unit, in natural order (Unit 1, Unit 2 ... Unit 10); items without a unit last
const unitGroups = (items) => {
  const map = new Map();
  items.forEach((it) => {
    const key = it.topic?._id || 'general';
    if (!map.has(key)) map.set(key, { key, title: it.topic?.name || 'General', items: [] });
    map.get(key).items.push(it);
  });
  return [...map.values()].sort((a, b) =>
    a.key === 'general' ? 1 : b.key === 'general' ? -1 : a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' })
  );
};

function UnitHeading({ title, count, show }) {
  if (!show) return null;
  return (
    <div className="mb-3 flex items-baseline gap-3">
      <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
      <span className="text-xs font-medium text-faint">{count}</span>
    </div>
  );
}

function VideoCard({ v }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="card overflow-hidden">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-sunk/50">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-bad-soft text-bad"><Icon name="play" size={20} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink">{v.title}</span>
          <span className="block truncate text-xs text-faint">{[providerOf(v), v.description].filter(Boolean).join(' · ')}</span>
        </span>
        <span className="chip-mute">{open ? 'Hide' : 'Watch'}</span>
      </button>
      {open && <div className="border-t border-line bg-sunk p-3 sm:p-4 animate-enter"><VideoPlayer video={v} /></div>}
    </li>
  );
}

const Glance = ({ icon, tone, label, value, onClick }) => (
  <button type="button" onClick={onClick} className="card card-hover p-4 text-left">
    <span className={`grid place-items-center w-10 h-10 rounded-xl ${tone}`}><Icon name={icon} size={20} /></span>
    <p className="font-display text-2xl font-extrabold text-ink mt-3 leading-none">{value}</p>
    <p className="text-xs font-semibold text-muted mt-1">{label}</p>
  </button>
);

/* ------------------------------------------------------------------ page */

export default function StudentCourse() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'overview';
  const setTab = (t) => setParams(t === 'overview' ? {} : { tab: t }, { replace: true });

  const [data, setData] = useState(null);
  const [notes, setNotes] = useState(null);
  const [videos, setVideos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null); setNotes(null); setVideos(null); setError('');
    api.get(`/student/courses/${id}`)
      .then(({ data: d }) => setData(d))
      .catch((err) => setError(err.response?.status === 404 ? 'Course not found.' : 'Could not load this course.'));
    portalApi.get('/notes', { params: { course: id } })
      .then(({ data: d }) => setNotes(d.data || []))
      .catch(() => setNotes([]));
    api.get('/videos', { params: { course: id } })
      .then(({ data: d }) => setVideos(d.videos || []))
      .catch(() => setVideos([]));
  }, [id]);

  // PowerPoint / PDF / Word files from this course's notes (pictures stay inside their notes)
  const files = useMemo(
    () => (notes || []).flatMap((n) => (n.attachments || []).filter((a) => a.kind !== 'image').map((a) => ({ ...a, note: { _id: n._id, title: n.title } }))),
    [notes]
  );

  if (error) return <ErrorState message={error}><Link to="/learn" className="btn-secondary">Back to courses</Link></ErrorState>;
  if (!data) return <PageSkeleton />;

  const { course, summary, modules = [], quizzes } = data;
  const a = accentFor(course.name);
  const next = quizzes.find((q) => q.my.status !== 'passed' && q.source !== 'google_form');
  const noteCount = notes ? notes.length : null;

  return (
    <div className="page !max-w-5xl">
      <BackLink to="/learn">Courses</BackLink>

      <section className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${a.grad} text-white p-6 sm:p-9 shadow-lift`}>
        <EcgLine className="absolute inset-x-0 bottom-0 w-full h-24 opacity-[.16] pointer-events-none" stroke="white" />
        <Icon name="bookOpen" size={210} className="absolute -right-8 -top-6 text-white/10" strokeWidth={1.1} />
        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/75">Course</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight mt-1 leading-tight">{course.name}</h1>
          {course.description && <p className="text-white/85 mt-3 leading-relaxed">{course.description}</p>}
          <div className="flex flex-wrap items-center gap-2 mt-5 text-xs font-semibold">
            <span className="rounded-full bg-white/20 backdrop-blur-sm px-3 py-1">{summary.quizCount} quiz{summary.quizCount === 1 ? '' : 'zes'}</span>
            {noteCount != null && <span className="rounded-full bg-white/20 backdrop-blur-sm px-3 py-1">{noteCount} note{noteCount === 1 ? '' : 's'}</span>}
            {notes && <span className="rounded-full bg-white/20 backdrop-blur-sm px-3 py-1">{files.length} file{files.length === 1 ? '' : 's'}</span>}
            {videos && videos.length > 0 && <span className="rounded-full bg-white/20 backdrop-blur-sm px-3 py-1">{videos.length} video{videos.length === 1 ? '' : 's'}</span>}
          </div>
        </div>
      </section>

      <div className="mt-6 overflow-x-auto no-scrollbar">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'overview', label: 'Overview' },
            { value: 'notes', label: 'Notes', count: noteCount ?? undefined },
            { value: 'videos', label: 'Videos', count: videos ? videos.length : undefined },
            { value: 'files', label: 'Slides & files', count: notes ? files.length : undefined },
            { value: 'quizzes', label: 'Quizzes', count: summary.quizCount },
          ]}
        />
      </div>

      <div key={tab} className="mt-6 animate-enter">
        {tab === 'overview' && (
          <div className="grid lg:grid-cols-[1fr_19rem] gap-6 items-start">
            <div className="min-w-0 space-y-8">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <Glance icon="layers" tone="bg-info-soft text-info" label="Modules" value={modules.length} onClick={() => setTab('quizzes')} />
                <Glance icon="quiz" tone="bg-brand-soft text-brand-strong" label="Quizzes" value={summary.quizCount} onClick={() => setTab('quizzes')} />
                <Glance icon="note" tone="bg-violet-soft text-violet" label="Notes" value={noteCount ?? '—'} onClick={() => setTab('notes')} />
                <Glance icon="play" tone="bg-bad-soft text-bad" label="Videos" value={videos ? videos.length : '—'} onClick={() => setTab('videos')} />
                <Glance icon="slides" tone="bg-warm-soft text-warm" label="Slides & files" value={notes ? files.length : '—'} onClick={() => setTab('files')} />
              </div>

              <Section title="About this course">
                <div className="card p-5">
                  <p className="text-sm text-muted leading-relaxed">
                    {course.description || 'Your instructor has not added a description yet. Use the tabs above to read notes, open slides and take quizzes for this course.'}
                  </p>
                </div>
              </Section>

              {(notes || []).length > 0 && (
                <Section title="Latest notes" right={<button onClick={() => setTab('notes')} className="text-xs font-semibold text-brand-strong hover:underline">All notes</button>}>
                  <div className="grid sm:grid-cols-2 gap-4">{notes.slice(0, 2).map((n) => <NoteCard key={n._id} n={n} />)}</div>
                </Section>
              )}

              {files.length > 0 && (
                <Section title="Slides & files" right={<button onClick={() => setTab('files')} className="text-xs font-semibold text-brand-strong hover:underline">All files</button>}>
                  <ul className="space-y-3">{files.slice(0, 2).map((f) => <FileRow key={f._id} f={f} />)}</ul>
                </Section>
              )}
            </div>

            <aside className="card p-5 lg:sticky lg:top-20">
              <div className="flex items-center gap-4">
                <ProgressRing percent={summary.progress} size={76} stroke={8} tone={summary.progress === 100 ? 'good' : 'brand'}>
                  <span className="font-display text-lg font-extrabold text-ink">{summary.progress}%</span>
                </ProgressRing>
                <div>
                  <p className="font-display font-bold text-ink leading-tight">Your progress</p>
                  <p className="text-xs text-muted mt-0.5">{summary.completed} of {summary.quizCount} quizzes completed</p>
                </div>
              </div>
              <ProgressBar percent={summary.progress} className="mt-4" />
              <dl className="grid grid-cols-2 gap-3 mt-5">
                <div className="rounded-xl bg-sunk/70 px-3.5 py-3"><dt className="text-[11px] font-semibold text-faint">Passed</dt><dd className="font-display text-xl font-bold text-ink">{summary.passed}</dd></div>
                <div className="rounded-xl bg-sunk/70 px-3.5 py-3"><dt className="text-[11px] font-semibold text-faint">Avg best</dt><dd className="font-display text-xl font-bold text-ink">{summary.avgBest == null ? '—' : `${Math.round(summary.avgBest)}%`}</dd></div>
              </dl>
              {next && (
                <Link to={`/learn/quiz/${next._id}`} className="btn-primary w-full mt-5 group">
                  {summary.completed > 0 ? 'Continue learning' : 'Start course'} <Icon name="arrowR" size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              )}
            </aside>
          </div>
        )}

        {tab === 'notes' && (
          notes === null ? <div className="skeleton h-40" /> :
          notes.length === 0
            ? <EmptyState icon="note" title="No notes for this course yet" body="Notes your instructor publishes for this course will appear here." />
            : (() => {
                const groups = unitGroups(notes);
                return (
                  <div className="space-y-9">
                    {groups.map((g) => (
                      <section key={g.key}>
                        <UnitHeading title={g.title} count={`${g.items.length} note${g.items.length === 1 ? '' : 's'}`} show={groups.length > 1 || g.key !== 'general'} />
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">{g.items.map((n) => <NoteCard key={n._id} n={n} />)}</div>
                      </section>
                    ))}
                  </div>
                );
              })()
        )}

        {tab === 'videos' && (
          videos === null ? <div className="skeleton h-40" /> :
          videos.length === 0
            ? <EmptyState icon="play" title="No videos yet" body="Videos your instructor adds for this course will appear here." />
            : (() => {
                const groups = unitGroups(videos);
                return (
                  <div className="space-y-9">
                    {groups.map((g) => (
                      <section key={g.key}>
                        <UnitHeading title={g.title} count={`${g.items.length} video${g.items.length === 1 ? '' : 's'}`} show={groups.length > 1 || g.key !== 'general'} />
                        <ul className="space-y-3">{g.items.slice().sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).map((v) => <VideoCard key={v._id} v={v} />)}</ul>
                      </section>
                    ))}
                  </div>
                );
              })()
        )}

        {tab === 'files' && (
          notes === null ? <div className="skeleton h-40" /> :
          files.length === 0
            ? <EmptyState icon="slides" title="No slides or files yet" body="PowerPoint, PDF and Word files attached to this course's notes will appear here." />
            : <ul className="space-y-3">{files.map((f) => <FileRow key={f._id} f={f} />)}</ul>
        )}

        {tab === 'quizzes' && (
          modules.length === 0
            ? <EmptyState icon="quiz" title="No quizzes here yet" body="New quizzes will appear as your instructor publishes them." />
            : <div className="card overflow-hidden"><ModuleList modules={modules} defaultOpen={modules.length === 1 ? 'all' : 'first'} /></div>
        )}
      </div>
    </div>
  );
}