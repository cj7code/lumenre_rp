
import { useState } from 'react';
import { Collapse, Chevron } from './Collapse';
import QuizItem from './QuizItem';
import Icon from './Icon';

/*
  Coursera-style syllabus: each topic is a collapsible module with a progress
  count; the quizzes inside slide open smoothly. Used inside course cards on the
  dashboard and on the full course page.

  Responsive improvements:
  - Long module titles wrap onto multiple lines on small screens.
  - The title area can shrink without pushing the chevron off-screen.
  - Progress information can also wrap when necessary.
  - Existing expand/collapse behaviour is preserved.
*/
export default function ModuleList({
  modules,
  defaultOpen = 'first',
  compact = false
}) {
  const initial = () => {
    const o = {};

    modules.forEach((m, i) => {
      o[m._id] =
        defaultOpen === 'all' ||
        (defaultOpen === 'first' && i === 0);
    });

    return o;
  };

  const [open, setOpen] = useState(initial);

  const toggle = (id) => {
    setOpen((o) => ({ ...o, [id]: !o[id] }));
  };

  const allOpen = modules.every((m) => open[m._id]);

  const setAll = (v) => {
    setOpen(
      Object.fromEntries(modules.map((m) => [m._id, v]))
    );
  };

  return (
    <div className="w-full min-w-0">
      {modules.length > 1 && (
        <div className="flex justify-end px-4 pt-3 pb-1">
          <button
            onClick={() => setAll(!allOpen)}
            className="text-xs font-semibold text-brand-strong hover:underline underline-offset-2"
          >
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      )}

      <div className="divide-y divide-line min-w-0">
        {modules.map((m, i) => {
          const isOpen = !!open[m._id];
          const complete = m.total > 0 && m.completed === m.total;

          return (
            <section key={m._id} className="min-w-0">
              <button
                onClick={() => toggle(m._id)}
                aria-expanded={isOpen}
                aria-controls={`mod-${m._id}`}
                className="w-full min-w-0 flex items-center gap-3 px-3 sm:px-5 py-3.5 text-left transition-colors duration-200 hover:bg-sunk/50"
              >
                {/* Module number or completion icon */}
                <span
                  className={`grid place-items-center w-8 h-8 rounded-lg text-xs font-bold shrink-0 transition-colors duration-300 ${
                    complete
                      ? 'bg-good text-brand-fg'
                      : 'bg-sunk text-muted'
                  }`}
                >
                  {complete ? (
                    <Icon name="check" size={15} strokeWidth={3} />
                  ) : (
                    i + 1
                  )}
                </span>

                {/* Module title and progress */}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-ink whitespace-normal break-words leading-snug">
                    {m.name}
                  </span>

                  <span className="block text-xs text-faint whitespace-normal break-words mt-1">
                    {m.completed} of {m.total} quiz
                    {m.total === 1 ? '' : 'zes'} completed
                  </span>
                </span>

                {/* Expand/collapse indicator */}
                <span className="shrink-0">
                  <Chevron open={isOpen} className="text-faint" />
                </span>
              </button>

              <Collapse open={isOpen} id={`mod-${m._id}`}>
                <div className="border-t border-line bg-surface/60 divide-y divide-line min-w-0">
                  {m.quizzes.map((q) => (
                    <QuizItem
                      key={q._id}
                      q={q}
                      compact={compact}
                    />
                  ))}
                </div>
              </Collapse>
            </section>
          );
        })}
      </div>
    </div>
  );
}
