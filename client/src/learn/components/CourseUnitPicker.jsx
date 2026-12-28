import { useEffect, useState } from 'react';
import api from '../api';
import Icon from './Icon';
import { useToast } from './Feedback';

/**
 * Choose a course and a unit (topic) for notes or videos.
 * Both can be created on the spot, so nothing needs to be set up first.
 *
 *   onChange({ courseId, topicId })
 */
const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });

export default function CourseUnitPicker({ courseId, topicId, onChange, courseHint, unitHint, className = '' }) {
  const toast = useToast();
  const [courses, setCourses] = useState([]);
  const [topics, setTopics] = useState([]);
  const [state, setState] = useState('loading'); // loading | ok | error
  const [adding, setAdding] = useState(null);    // 'course' | 'unit' | null
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const loadCourses = () => {
    setState('loading');
    api.get('/courses')
      .then(({ data }) => { setCourses((data.courses || []).slice().sort(byName)); setState('ok'); })
      .catch(() => setState('error'));
  };
  useEffect(loadCourses, []);

  useEffect(() => {
    if (!courseId) { setTopics([]); return; }
    api.get(`/topics?course=${courseId}`).then(({ data }) => setTopics(data.topics || [])).catch(() => setTopics([]));
  }, [courseId]);

  const create = async () => {
    const n = name.trim();
    if (!n) return;
    setBusy(true);
    try {
      if (adding === 'course') {
        const { data } = await api.post('/courses', { name: n });
        setCourses((c) => [...c, data.course].sort(byName));
        onChange({ courseId: data.course._id, topicId: '' });
        toast.success(`Course “${data.course.name}” created`);
      } else {
        const { data } = await api.post('/topics', { name: n, course: courseId });
        setTopics((t) => [...t, data.topic].sort(byName));
        onChange({ courseId, topicId: data.topic._id });
        toast.success(`“${data.topic.name}” added`);
      }
      setName(''); setAdding(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create it');
    } finally { setBusy(false); }
  };

  const AddRow = ({ placeholder }) => (
    <div className="mt-2 flex flex-wrap items-center gap-2 animate-enter">
      <input
        className="input !w-auto min-w-[12rem] flex-1" autoFocus placeholder={placeholder} value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); create(); } if (e.key === 'Escape') setAdding(null); }}
      />
      <button type="button" onClick={create} disabled={busy || !name.trim()} className="btn-primary btn-sm">{busy ? 'Adding…' : 'Add'}</button>
      <button type="button" onClick={() => setAdding(null)} className="btn-secondary btn-sm">Cancel</button>
    </div>
  );

  return (
    <div className={`space-y-4 ${className}`}>
      <div>
        <span className="field-label">Course</span>
        <div className="flex flex-wrap items-center gap-2">
          <select className="input !w-auto min-w-[14rem] flex-1" value={courseId} disabled={state === 'loading'}
            onChange={(e) => onChange({ courseId: e.target.value, topicId: '' })}>
            <option value="">{state === 'loading' ? 'Loading courses…' : 'General (not linked to a course)'}</option>
            {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          <button type="button" onClick={() => { setAdding(adding === 'course' ? null : 'course'); setName(''); }} className="btn-secondary btn-sm"><Icon name="plus" size={15} /> New course</button>
        </div>
        {adding === 'course' && <AddRow placeholder="Course name, e.g. Mental Health Nursing" />}
        {state === 'error' && <p className="mt-1.5 text-xs text-bad">Couldn’t load your courses. <button type="button" onClick={loadCourses} className="font-semibold underline">Try again</button></p>}
        {state === 'ok' && courses.length === 0 && adding !== 'course' && <p className="mt-1.5 text-xs text-muted">No courses yet. Use <strong>New course</strong> to create your first one.</p>}
        {courseHint && <p className="mt-1.5 text-xs text-faint">{courseHint}</p>}
      </div>

      {courseId && (
        <div className="animate-enter">
          <span className="field-label">Unit</span>
          <div className="flex flex-wrap items-center gap-2">
            <select className="input !w-auto min-w-[14rem] flex-1" value={topicId} onChange={(e) => onChange({ courseId, topicId: e.target.value })}>
              <option value="">{topics.length ? 'No unit (general)' : 'No units yet. Add one →'}</option>
              {topics.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
            </select>
            <button type="button" onClick={() => { setAdding(adding === 'unit' ? null : 'unit'); setName(''); }} className="btn-secondary btn-sm"><Icon name="plus" size={15} /> New unit</button>
          </div>
          {adding === 'unit' && <AddRow placeholder="e.g. Unit 1: Introduction to mental health" />}
          <p className="mt-1.5 text-xs text-faint">{unitHint || 'Units appear in order (Unit 1, Unit 2 …) inside the course, with their notes, videos and review quizzes.'}</p>
        </div>
      )}
    </div>
  );
}