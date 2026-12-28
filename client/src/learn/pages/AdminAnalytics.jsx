import { useEffect, useState } from 'react';
import api from '../api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { PageHeader, Section, ProgressBar, Avatar, EmptyState, Spinner, scoreTone, scoreText } from '../components/ui';

// Chart colours are read from the theme so bars/tooltips follow light and dark.
const cssVar = (n) => `rgb(${getComputedStyle(document.documentElement).getPropertyValue(`--${n}`).trim().split(' ').join(',')})`;

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-raised border border-line rounded-xl shadow-pop px-3 py-2 text-sm">
      <p className="font-semibold text-ink">{payload[0].payload.full || label}</p>
      <p className="text-muted">Average <span className="font-bold text-ink">{payload[0].value}%</span></p>
    </div>
  );
}

export default function AdminAnalytics() {
  const [byQuiz, setByQuiz] = useState(null);
  const [byStudent, setByStudent] = useState(null);

  useEffect(() => {
    api.get('/analytics/by-quiz').then(({ data }) => setByQuiz(data.rows)).catch(() => setByQuiz([]));
    api.get('/analytics/by-student').then(({ data }) => setByStudent(data.rows)).catch(() => setByStudent([]));
  }, []);

  if (!byQuiz || !byStudent) return <div className="page"><Spinner /></div>;

  const palette = { good: cssVar('good'), warm: cssVar('warm'), bad: cssVar('bad') };
  const chartData = byQuiz.map((r) => ({
    name: (r.quiz?.title || 'Quiz').length > 14 ? `${r.quiz.title.slice(0, 13)}…` : r.quiz?.title || 'Quiz',
    full: r.quiz?.title, avg: Math.round(r.avgPercentage), fill: palette[scoreTone(r.avgPercentage)],
  }));

  return (
    <div className="page space-y-8">
      <PageHeader eyebrow="Insights" title="Analytics" subtitle="See which quizzes are hardest and which students could use extra support." />

      <Section title="Average score by quiz">
        <div className="card p-4 sm:p-6">
          {chartData.length === 0 ? (
            <EmptyState icon="chart" title="No attempts yet" body="Charts appear once students complete quizzes." />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ left: -12, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: cssVar('sunk'), opacity: 0.6 }} />
                <Bar dataKey="avg" radius={[8, 8, 0, 0]} maxBarSize={48}>
                  {chartData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Section>

      <div className="grid lg:grid-cols-2 gap-6">
        <Section title="Quizzes — hardest to easiest">
          <div className="card divide-y divide-line">
            {byQuiz.length === 0 && <p className="p-6 text-sm text-muted">No data yet.</p>}
            {byQuiz.map((r, i) => (
              <div key={r.quiz?._id || i} className="px-4 py-3.5">
                <div className="flex items-center justify-between gap-3 text-sm mb-2">
                  <div className="min-w-0"><p className="font-semibold text-ink truncate">{r.quiz?.title}</p><p className="text-xs text-faint">{r.attempts} attempt{r.attempts === 1 ? '' : 's'}</p></div>
                  <span className={`font-display font-bold ${scoreText[scoreTone(r.avgPercentage)]}`}>{Math.round(r.avgPercentage)}%</span>
                </div>
                <ProgressBar percent={r.avgPercentage} tone={scoreTone(r.avgPercentage)} height="h-1.5" />
              </div>
            ))}
          </div>
        </Section>

        <Section title="Students needing support">
          <div className="card divide-y divide-line">
            {byStudent.length === 0 && <p className="p-6 text-sm text-muted">No data yet.</p>}
            {byStudent.map((r, i) => (
              <div key={r.student?._id || i} className="flex items-center gap-3 px-4 py-3">
                <Avatar name={r.student?.name} size={36} tone={r.avgPercentage < 50 ? 'bad' : 'mute'} />
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-ink truncate">{r.student?.name}</p><p className="text-xs text-faint">{r.attempts} attempt{r.attempts === 1 ? '' : 's'}</p></div>
                <span className={`font-display font-bold ${scoreText[scoreTone(r.avgPercentage)]}`}>{Math.round(r.avgPercentage)}%</span>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
