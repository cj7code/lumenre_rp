import { useTheme } from '../context/ThemeContext';
import Icon from './Icon';

export default function ThemeToggle({ className = '', withLabel = false }) {
  const { isDark, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={`group inline-flex items-center gap-2 h-9 ${withLabel ? 'px-3' : 'w-9 justify-center'} rounded-xl text-muted hover:text-ink hover:bg-sunk transition ${className}`}
    >
      <span className="relative w-5 h-5 shrink-0">
        <Icon name="sun" className={`absolute inset-0 transition-all duration-500 ${isDark ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-50 opacity-0'}`} />
        <Icon name="moon" className={`absolute inset-0 transition-all duration-500 ${isDark ? '-rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
      </span>
      {withLabel && <span className="text-sm font-medium">{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}
