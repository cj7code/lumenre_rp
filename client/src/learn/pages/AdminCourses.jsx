//AdminCourses.jsx
import { useEffect, useState } from 'react';
import api from '../api';
import Icon from '../components/Icon';
import { PageHeader, Field, EmptyState, IconTile, Spinner } from '../components/ui';
import { useConfirm, useToast } from '../components/Feedback';

const idOf = (v) => (v && v._id ? v._id : v);
const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function CourseCard({ course, units, usage, onRename, onDelete, onAddUnit, onRenameUnit, onDeleteUnit }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(course.name);
  const [desc, setDesc] = useState(course.description || '');
  const [newUnit, setNewUnit] = useState('');
  const [editUnit, setEditUnit] = useState(null); // { id, name }

  const save = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (await onRename(course, name.trim(), desc.trim())) setEditing(false);
  };
  const cancel = () => { setName(course.name); setDesc(course.description || ''); setEditing(false); };
  const addUnit = async (e) => { e.preventDefault(); if (!newUnit.trim()) return; await onAddUnit(course._id, newUnit.trim()); setNewUnit(''); };
  const saveUnit = async () => {
    if (editUnit && editUnit.name.trim()) await onRenameUnit(editUnit.id, editUnit.name.trim());
    setEditUnit(null);
  };

  const held = usage ? [usage.quizzes && plural(usage.quizzes, 'quiz').replace('quizs', 'quizzes'), usage.notes && plural(usage.notes, 'note'), usage.videos && plural(usage.videos, 'video')].filter(Boolean) : [];

  return (
    <article className="card p-5 animate-fade-up">
      {editing ? (
        <form onSubmit={save} className="space-y-3">
          <Field label="Course name"><input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} required /></Field>
          <Field label="Description" hint="Optional."><input className="input" value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
          <p className="text-xs text-faint">Renaming keeps everything already uploaded to this course: quizzes, notes, videos and units.</p>
          <div className="flex gap-2">
            <button className="btn-primary btn-sm" disabled={!name.trim()}>Save changes</button>
            <button type="button" onClick={cancel} className="btn-secondary btn-sm">Cancel</button>
          </div>
        </form>
      ) : (
        <div className="flex items-start gap-3.5">
          <IconTile name="book" tone="brand" size={44} />
          <div className="min-w-0 flex-1">
            <h3 className="font-display font-bold text-ink leading-snug">{course.name}</h3>
            {course.description && <p className="text-sm text-muted mt-0.5">{course.description}</p>}
            {usage && <p className="text-xs text-faint mt-1">{held.length ? held.join(' · ') : 'No content yet'}</p>}
          </div>
          <button onClick={() => setEditing(true)} className="btn-ghost !p-2" aria-label={`Rename ${course.name}`} title="Rename or edit"><Icon name="edit" size={17} /></button>
          <button onClick={() => onDelete(course, () => setEditing(true))} className="btn-ghost !p-2 hover:!text-bad" aria-label={`Delete ${course.name}`} title="Delete"><Icon name="trash" size={17} /></button>
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-line">
        <p className="eyebrow mb-2.5">Units · {units.length}</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {units.length === 0 && <span className="text-sm text-faint">No units yet. Content appears under “General”.</span>}
          {units.map((t) => (
            editUnit?.id === t._id ? (
              <span key={t._id} className="inline-flex items-center gap-1.5">
                <input
                  className="input !py-1 !text-[13px] !w-56" autoFocus value={editUnit.name}
                  onChange={(e) => setEditUnit({ ...editUnit, name: e.target.value })}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveUnit(); } if (e.key === 'Escape') setEditUnit(null); }}
                />
                <button onClick={saveUnit} className="btn-primary btn-sm !px-2.5">Save</button>
                <button onClick={() => setEditUnit(null)} className="btn-secondary btn-sm !px-2.5">Cancel</button>
              </span>
            ) : (
              <span key={t._id} className="chip-mute !text-[13px] !pl-3 !pr-1.5 !py-1 gap-1.5">
                {t.name}
                <button onClick={() => setEditUnit({ id: t._id, name: t.name })} aria-label={`Rename ${t.name}`} className="grid place-items-center w-5 h-5 rounded-full hover:bg-brand-soft hover:text-brand-strong transition"><Icon name="edit" size={12} strokeWidth={2.2} /></button>
                <button onClick={() => onDeleteUnit(t)} aria-label={`Remove ${t.name}`} className="grid place-items-center w-5 h-5 rounded-full hover:bg-bad-soft hover:text-bad transition"><Icon name="x" size={12} strokeWidth={2.4} /></button>
              </span>
            )
          ))}
        </div>
        <form onSubmit={addUnit} className="flex gap-2">
          <input className="input !py-2" placeholder="Add a unit (e.g. Unit 1: Introduction)" value={newUnit} onChange={(e) => setNewUnit(e.target.value)} />
          <button className="btn-secondary shrink-0" disabled={!newUnit.trim()}><Icon name="plus" size={16} /> Add</button>
        </form>
      </div>
    </article>
  );
}

export default function AdminCourses() {
  const toast = useToast();
  const confirm = useConfirm();
  const [courses, setCourses] = useState(null);
  const [units, setUnits] = useState([]);
  const [usage, setUsage] = useState({});
  const [courseName, setCourseName] = useState('');
  const [courseDesc, setCourseDesc] = useState('');

  const load = async () => {
    try {
      const [c, t] = await Promise.all([api.get('/courses'), api.get('/topics')]);
      setCourses(c.data.courses.slice().sort(byName));
      setUnits(t.data.topics.slice().sort(byName));
      // what each course holds (quizzes, notes, videos)
      const rows = await Promise.all(c.data.courses.map((x) => api.get(`/courses/${x._id}/usage`).then(({ data }) => [x._id, data.usage]).catch(() => [x._id, null])));
      setUsage(Object.fromEntries(rows));
    } catch { toast.error('Could not load courses'); }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const addCourse = async (e) => {
    e.preventDefault();
    try {
      await api.post('/courses', { name: courseName, description: courseDesc });
      setCourseName(''); setCourseDesc('');
      toast.success('Course created');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not create course'); }
  };

  const renameCourse = async (course, name, description) => {
    try {
      await api.put(`/courses/${course._id}`, { name, description });
      toast.success('Course updated. Its content is untouched.');
      load();
      return true;
    } catch (err) { toast.error(err.response?.data?.message || 'Could not update the course'); return false; }
  };

  const addUnit = async (course, name) => {
    try { await api.post('/topics', { name, course }); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Could not add the unit'); }
  };

  const renameUnit = async (id, name) => {
    try { await api.put(`/topics/${id}`, { name }); toast.success('Unit renamed'); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Could not rename the unit'); }
  };

  // A course that still holds content cannot be deleted: offer to rename it instead
  const removeCourse = async (c, startRename) => {
    let u = usage[c._id];
    try { u = (await api.get(`/courses/${c._id}/usage`)).data.usage; } catch { /* use what we have */ }
    const held = u ? [u.quizzes && plural(u.quizzes, 'quiz').replace('quizs', 'quizzes'), u.notes && plural(u.notes, 'note'), u.videos && plural(u.videos, 'video')].filter(Boolean) : [];

    if (held.length) {
      const rename = await confirm({
        title: `“${c.name}” still has content`,
        body: `It holds ${held.join(', ')}. To protect them, it can't be deleted. If the name is wrong or outdated, rename it instead and everything stays exactly where it is.`,
        confirmLabel: 'Rename course',
      });
      if (rename) startRename();
      return;
    }
    const ok = await confirm({ title: `Delete “${c.name}”?`, body: 'This course is empty. Its units will be removed too.', confirmLabel: 'Delete course', danger: true });
    if (!ok) return;
    try { await api.delete(`/courses/${c._id}`); toast.success('Course deleted'); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Could not delete the course'); }
  };

  // Removing a unit never deletes content: it moves to "General"
  const removeUnit = async (t) => {
    const ok = await confirm({ title: `Remove “${t.name}”?`, body: 'Its quizzes, notes and videos are kept and move to “General”. Nothing is deleted.', confirmLabel: 'Remove unit' });
    if (!ok) return;
    try { await api.delete(`/topics/${t._id}`); load(); }
    catch { toast.error('Could not remove the unit'); }
  };

  return (
    <div className="page">
      <PageHeader eyebrow="Content" title="Courses & units" subtitle="Create courses, add units (Unit 1, Unit 2 …) and rename anything without losing what you have uploaded." />

      <div className="grid lg:grid-cols-[22rem_1fr] gap-6 items-start">
        <form onSubmit={addCourse} className="card p-5 space-y-4 lg:sticky lg:top-6">
          <h2 className="font-display font-bold text-ink">New course</h2>
          <Field label="Course name"><input className="input" placeholder="e.g. Medical-Surgical Nursing" value={courseName} onChange={(e) => setCourseName(e.target.value)} required /></Field>
          <Field label="Description" hint="Optional. Shown to students on the course card."><input className="input" placeholder="What does this course cover?" value={courseDesc} onChange={(e) => setCourseDesc(e.target.value)} /></Field>
          <button className="btn-primary w-full"><Icon name="plus" size={16} /> Add course</button>
        </form>

        <div className="space-y-4 min-w-0">
          {!courses && <Spinner />}
          {courses?.length === 0 && <EmptyState icon="book" title="No courses yet" body="Create your first course to start organising notes, videos and quizzes." />}
          {courses?.map((c) => (
            <CourseCard
              key={c._id} course={c} usage={usage[c._id]}
              units={units.filter((t) => idOf(t.course) === c._id)}
              onRename={renameCourse} onDelete={removeCourse}
              onAddUnit={addUnit} onRenameUnit={renameUnit} onDeleteUnit={removeUnit}
            />
          ))}
        </div>
      </div>
    </div>
  );
}