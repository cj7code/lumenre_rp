import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const ThemeContext = createContext(null);

const systemPrefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
const getSaved = () => {
  try { const t = localStorage.getItem('theme'); return t === 'light' || t === 'dark' ? t : null; } catch { return null; }
};

// Dark mode only applies inside the quiz screens (".quiz-app" wrappers), so the
// results portal pages keep their original look whatever theme is saved.
export const apply = (theme) => {
  document.querySelectorAll('.quiz-app[data-themed]').forEach((el) => el.classList.toggle('dark', theme === 'dark'));
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => getSaved() || (systemPrefersDark() ? 'dark' : 'light'));

  useEffect(() => { apply(theme); }, [theme]);

  // Follow the OS setting until the user picks a theme explicitly.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => { if (!getSaved()) setTheme(e.matches ? 'dark' : 'light'); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', next); } catch { /* private mode */ }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;

    // Soft cross-fade of the whole page (Chrome, Edge, Safari 18+).
    // Every CSS transition is paused while the page is captured, so the new
    // theme appears cleanly and fades in instead of flickering.
    if (document.startViewTransition && !reduce) {
      root.classList.add('theme-switching');
      try {
        const t = document.startViewTransition(() => { apply(next); setTheme(next); });
        t.finished.finally(() => root.classList.remove('theme-switching'));
        return;
      } catch {
        root.classList.remove('theme-switching');
      }
    }

    // Other browsers: one uniform colour fade across the whole page.
    if (!reduce) {
      root.classList.add('theme-fade');
      void root.offsetWidth; // let the browser see the transition rules before the colours change
      window.setTimeout(() => root.classList.remove('theme-fade'), 500);
    }
    apply(next);
    setTheme(next);
  }, [theme]);

  const value = useMemo(() => ({ theme, toggle, isDark: theme === 'dark' }), [theme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);