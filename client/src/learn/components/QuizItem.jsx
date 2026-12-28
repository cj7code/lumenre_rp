
import { Link } from 'react-router-dom';
import Icon from './Icon';

/*
  One quiz row, used on the student dashboard AND the course page so they match.
  `q` is the shape produced by backend quizItem(): { title, questionCount, timeLimitMinutes,
  passPercentage, source, my: { status, attempts, bestPercentage, passed, lastAttemptId } }

  Responsive improvements:
  - Quiz titles wrap instead of being cut off.
  - Quiz metadata wraps when necessary.
  - Action buttons move below the quiz details on small screens.
  - Desktop layout remains horizontal.
*/
const STATUS = {
  new: {
    icon: 'play',
    tile: 'bg-brand-soft text-brand-strong',
    label: 'Not started'
  },
  passed: {
    icon: 'check',
    tile: 'bg-good-soft text-good',
    label: 'Passed'
  },
  retry: {
    icon: 'retry',
    tile: 'bg-warm-soft text-warm',
    label: 'Keep going'
  },
};

export default function QuizItem({ q, compact = false }) {
  const s = STATUS[q.my?.status] || STATUS.new;
  const started = q.my?.attempts > 0;
  const external = q.source === 'google_form';
  const to = external ? null : `/learn/quiz/${q._id}`;

  const meta = [
    external
      ? 'External form'
      : `${q.questionCount} question${q.questionCount === 1 ? '' : 's'}`,
    q.timeLimitMinutes > 0 ? `${q.timeLimitMinutes} min` : null,
    q.passPercentage != null ? `Pass ${q.passPercentage}%` : null,
  ].filter(Boolean);

  return (
    <div
      className={`group flex flex-col sm:flex-row sm:items-center gap-3 min-w-0 ${
        compact ? 'px-3 sm:px-4 py-3' : 'px-3 sm:px-5 py-3.5'
      } transition-colors duration-200 hover:bg-sunk/60`}
    >
      {/* Quiz details */}
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <span
          className={`grid place-items-center w-9 h-9 rounded-xl shrink-0 transition-transform duration-300 ease-smooth group-hover:scale-110 ${s.tile}`}
          title={s.label}
        >
          <Icon
            name={s.icon}
            size={16}
            strokeWidth={2.4}
            fill={q.my?.status === 'new' ? 'currentColor' : 'none'}
          />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink leading-snug whitespace-normal break-words">
            {q.title}
          </p>

          <p className="text-xs text-faint mt-1 whitespace-normal break-words leading-snug">
            {meta.join(' · ')}
          </p>
        </div>

        {/* Best score */}
        {started && (
          <div className="text-right shrink-0 block self-start sm:self-center">
            <p
              className={`font-display text-base font-extrabold leading-none ${
                q.my.passed ? 'text-good' : 'text-warm'
              }`}
            >
              {Math.round(q.my.bestPercentage)}%
            </p>
            <p className="text-[10px] text-faint mt-1">best</p>
          </div>
        )}
      </div>

      {/* Quiz actions */}
      <div className="flex items-center gap-1.5 shrink-0 pl-12 sm:pl-0">
        {started && q.my.lastAttemptId && (
          <Link
            to={`/learn/results/${q.my.lastAttemptId}`}
            className="btn-ghost btn-sm hidden sm:inline-flex"
          >
            Review
          </Link>
        )}

        {external ? (
          <a
            href={q.googleFormUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary btn-sm"
          >
            Open <Icon name="external" size={13} />
          </a>
        ) : (
          <Link
            to={to}
            className={`${started ? 'btn-secondary' : 'btn-primary'} btn-sm`}
          >
            {started ? 'Retake' : 'Start'}
          </Link>
        )}
      </div>
    </div>
  );
}
