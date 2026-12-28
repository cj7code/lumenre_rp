import { useState } from 'react';
import api from '../api';
import Icon from './Icon';
import { useToast } from './Feedback';

/**
 * Where does this quiz go?
 *
 *   Course  (always)
 *   General quiz  - part of the course, not tied to a topic
 *   Topic review  - attached to one topic so students can revise it
 *
 * Topics can be added right here, so you never have to leave the page.
 *
 * onChange({ courseId, topicId, incomplete })
 *   incomplete = true while "Topic review" is chosen but no topic is picked yet
 * onTopicAdded(topic)  lets the page add the new topic to its list
 */
export default function QuizPlacement({ courses, topics, courseId, topicId, onChange, onTopicAdded, className = '' }) {
  const toast = useToast();
  const [mode, setMode] = useState(topicId ? 'review' : 'general');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [extra, setExtra] = useState([]);          // courses created from here
  const [addingCourse, setAddingCourse] = useState(false);
  const [courseName, setCourseName] = useState('');
  const allCourses = [...courses, ...extra.filter((e) => !courses.some((c) => c._id === e._id))];

  const setCourse = (id) => onChange({ courseId: id, topicId: '', incomplete: mode === 'review' });
  const setTopic = (id) => onChange({ courseId, topicId: id, incomplete: mode === 'review' && !id });
  const chooseMode = (m) => {
    setMode(m);
    if (m === 'general') onChange({ courseId, topicId: '', incomplete: false });
    else onChange({ courseId, topicId, incomplete: !topicId });
  };

  const addCourse = async () => {
    const n = courseName.trim();
    if (!n) return;
    setBusy(true);
    try {
      const { data } = await api.post('/courses', { name: n });
      setExtra((e) => [...e, data.course]);
      onChange({ courseId: data.course._id, topicId: '', incomplete: mode === 'review' });
      setCourseName(''); setAddingCourse(false);
      toast.success(`Course “${data.course.name}” created`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create the course');
    } finally { setBusy(false); }
  };

  const addTopic = async () => {
    const t = name.trim();
    if (!t) return;
    setBusy(true);
    try {
      const { data } = await api.post('/topics', { name: t, course: courseId });
      onTopicAdded?.(data.topic);
      onChange({ courseId, topicId: data.topic._id, incomplete: false });
      setName(''); setAdding(false);
      toast.success(`“${data.topic.name}” added`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add the topic');
    } finally { setBusy(false); }
  };

  const Option = ({ value, icon, title, body }) => {
    const on = mode === value;
    return (
      <button
        type="button" role="radio" aria-checked={on} onClick={() => chooseMode(value)}
        className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition-all duration-200 ${on ? 'border-brand bg-brand-soft/60 ring-4 ring-brand/10' : 'border-line bg-raised hover:border-faint/60'}`}
      >
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${on ? 'bg-brand text-brand-fg' : 'bg-sunk text-muted'}`}><Icon name={icon} size={18} /></span>
        <span className="min-w-0">
          <span className="block text-sm font-bold text-ink">{title}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">{body}</span>
        </span>
      </button>
    );
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div>
        <span className="field-label">Course</span>
        <div className="flex flex-wrap items-center gap-2">
          <select className="input !w-auto min-w-[14rem] flex-1" value={courseId} onChange={(e) => setCourse(e.target.value)} required>
            <option value="">{allCourses.length ? 'Select course…' : 'No courses yet. Create one →'}</option>
            {allCourses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          <button type="button" onClick={() => setAddingCourse((a) => !a)} className="btn-secondary btn-sm"><Icon name="plus" size={15} /> New course</button>
        </div>
        {addingCourse && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 animate-enter">
            <input
              className="input !w-auto min-w-[14rem] flex-1" autoFocus placeholder="Course name, e.g. Mental Health Nursing"
              value={courseName} onChange={(e) => setCourseName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCourse(); } }}
            />
            <button type="button" onClick={addCourse} disabled={busy || !courseName.trim()} className="btn-primary btn-sm">{busy ? 'Creating…' : 'Create course'}</button>
          </div>
        )}
      </div>

      <div>
        <span className="field-label">Quiz kind</span>
        <div role="radiogroup" aria-label="Quiz kind" className="grid gap-3 sm:grid-cols-2">
          <Option value="general" icon="quiz" title="General quiz" body="Belongs to the course as a whole. Students find it under “General quizzes”." />
          <Option value="review" icon="layers" title="Topic review" body="Attached to one unit (topic), so students can revise it and find it at the end of that unit’s notes." />
        </div>
      </div>

      {mode === 'review' && (
        <div className="animate-enter">
          <span className="field-label">Unit</span>
          {!courseId ? (
            <p className="text-sm text-muted">Choose a course first, then pick or add its unit.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <select className="input !w-auto min-w-[14rem] flex-1" value={topicId} onChange={(e) => setTopic(e.target.value)}>
                  <option value="">{topics.length ? 'Select a unit…' : 'No units yet. Add one →'}</option>
                  {topics.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
                <button type="button" onClick={() => setAdding((a) => !a)} className="btn-secondary btn-sm"><Icon name="plus" size={15} /> New unit</button>
              </div>
              {adding && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 animate-enter">
                  <input
                    className="input !w-auto min-w-[14rem] flex-1" autoFocus placeholder="e.g. Unit 1: Cardiac assessment"
                    value={name} onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTopic(); } }}
                  />
                  <button type="button" onClick={addTopic} disabled={busy || !name.trim()} className="btn-primary btn-sm">{busy ? 'Adding…' : 'Add topic'}</button>
                </div>
              )}
              {!topicId && <p className="mt-2 text-xs text-warm">Pick a unit, or switch to a general quiz.</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}