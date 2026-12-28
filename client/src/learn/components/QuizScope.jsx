import { useLayoutEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import { FeedbackProvider } from './Feedback';

/**
 * App-wide scope. Wraps the WHOLE application so every screen (sign-in,
 * results, quizzes, notes, admin) shares one set of design tokens and one
 * light / dark theme. Tailwind's default palette used by the original results
 * pages is re-pointed at these tokens in learn.css.
 */
export default function QuizScope({ children }) {
  const { theme } = useTheme();
  const ref = useRef(null);

  useLayoutEffect(() => {
    ref.current?.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <div ref={ref} className="quiz-app" data-themed="">
      <FeedbackProvider>{children}</FeedbackProvider>
    </div>
  );
}
