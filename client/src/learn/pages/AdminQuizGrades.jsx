import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { portalApi } from '../api';
import Icon from '../components/Icon';
import { BackLink, PageHeader, Avatar, Spinner, scoreTone, scoreText } from '../components/ui';
import { useToast } from '../components/Feedback';

// For Google-Form-linked quizzes: admin enters each student's score here so
// that ALL grades live inside NurseQuiz even when the quiz itself runs on Google Forms.
export default function AdminQuizGrades() {
  const { id } = useParams();
  const toast = useToast();
  const [quiz, setQuiz] = useState(null);
  const [students, setStudents] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [scores, setScores] = useState({});
  const [maxScore, setMaxScore] = useState(20);
  const [q, setQ] = useState('');

  const load = () => {
    api.get(`/quizzes/${id}`).then(({ data }) => setQuiz(data.quiz));
    portalApi.get('/students/admin/all', { params: { limit: 1000, status: 'true' } })
      .then(({ data }) => setStudents((data.data || []).map((s) => ({ _id: s._id, name: s.fullName, email: s.studentId }))));
    api.get(`/attempts/quiz/${id}/all`).then(({ data }) => setAttempts(data.attempts));
  };
  useEffect(load, [id]);

  const existing = (sid) => attempts.find((a) => a.student?._id === sid);

  const saveScore = async (sid) => {
    const score = Number(scores[sid]);
    if (scores[sid] === '' || scores[sid] == null || Number.isNaN(score)) { toast.error('Enter a numeric score first'); return; }
    if (score > maxScore) { toast.error(`Score cannot exceed the maximum of ${maxScore}`); return; }
    try {
      await api.post(`/quizzes/${id}/grade`, { studentId: sid, score, maxScore });
      toast.success('Grade saved');
      setScores((s) => ({ ...s, [sid]: '' }));
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not save grade'); }
  };

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return students.filter((s) => !t || s.name.toLowerCase().includes(t) || (s.email || '').toLowerCase().includes(t));
  }, [students, q]);

  if (!quiz) return <div className="page"><Spinner /></div>;
  const recorded = students.filter((s) => existing(s._id)).length;

  return (
    <div className="page-narrow">
      <BackLink to="/admin/quiz/quizzes">Back to quizzes</BackLink>
      <PageHeader
        eyebrow="Manual grades" title={quiz.title}
        subtitle={`${recorded} of ${students.length} students graded`}
        actions={quiz.googleFormUrl && <a href={quiz.googleFormUrl} target="_blank" rel="noreferrer" className="btn-secondary">Open Google Form <Icon name="external" size={15} /></a>}
      />

      <div className="card p-4 mb-5 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-3 text-sm font-semibold text-muted">Maximum score
          <input type="number" min="1" className="input !w-24 !py-2" value={maxScore} onChange={(e) => setMaxScore(Number(e.target.value))} />
        </label>
        <div className="relative flex-1 min-w-[12rem]">
          <Icon name="search" size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input !pl-10 !py-2" placeholder="Find a student…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className="card divide-y divide-line overflow-hidden">
        {shown.map((s) => {
          const att = existing(s._id);
          return (
            <div key={s._id} className="flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-3">
              <Avatar name={s.name} size={38} tone={att ? 'good' : 'mute'} />
              <div className="min-w-0 flex-1 basis-40">
                <p className="font-semibold text-ink truncate">{s.name}</p>
                <p className="text-xs text-faint truncate">{s.email}</p>
              </div>
              {att && <span className={`text-sm font-bold ${scoreText[scoreTone(att.percentage)]}`}>{att.score}/{att.maxScore} · {Math.round(att.percentage)}%</span>}
              <input type="number" min="0" className="input !w-24 !py-2" placeholder="Score" value={scores[s._id] ?? ''}
                onChange={(e) => setScores({ ...scores, [s._id]: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && saveScore(s._id)} />
              <button onClick={() => saveScore(s._id)} className="btn-primary btn-sm">{att ? 'Update' : 'Save'}</button>
            </div>
          );
        })}
        {shown.length === 0 && <p className="p-8 text-center text-sm text-muted">No students found.</p>}
      </div>
    </div>
  );
}
