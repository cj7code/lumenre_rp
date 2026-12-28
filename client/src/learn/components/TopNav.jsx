import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import Icon from './Icon';
import ThemeToggle from './ThemeToggle';
import { initials } from './ui';
import { levelFor } from '../lib/gamify';

/* Pill search used by both navs (Alison / MasterClass / Udacity pattern). */
export function SearchBox({ value, onChange, onSubmit, placeholder = 'What do you want to practise today?', className = '', big = false }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit?.(value); }} className={`relative ${className}`} role="search">
      <Icon name="search" size={big ? 22 : 18} className={`absolute top-1/2 -translate-y-1/2 text-faint pointer-events-none ${big ? 'left-5' : 'left-3.5'}`} />
      <input
        type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label="Search courses and quizzes"
        className={`w-full bg-raised border border-line text-ink placeholder:text-faint rounded-full transition-all duration-200 ease-smooth hover:border-faint/50 focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 ${big ? 'pl-14 pr-32 py-4 text-base shadow-lift' : 'pl-10 pr-9 py-2 text-sm'}`}
      />
      {big ? (
        <button type="submit" className="btn-primary !rounded-full absolute right-2 top-1/2 -translate-y-1/2 !py-2.5">Search</button>
      ) : value ? (
        <button type="button" onClick={() => onChange('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 grid place-items-center w-6 h-6 rounded-full text-faint hover:text-ink hover:bg-sunk transition"><Icon name="x" size={14} /></button>
      ) : null}
    </form>
  );
}

const go = (id) => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
};

/* ---------------------------------------------------------------- public */
export function PublicNav({ query, onQuery, onSearch, showCourses }) {
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const links = [['how', 'How it works'], ['try', 'Try a question'], ...(showCourses ? [['courses', 'Courses']] : []), ['features', 'Features']];
  return (
    <header className={`sticky top-0 z-40 transition-all duration-300 ${solid ? 'nav-solid' : 'bg-sand border-b border-transparent'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-4 lg:gap-6">
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Lumenre home" className="shrink-0"><Logo /></button>
        <nav className="hidden lg:flex items-center gap-0.5">
          {links.map(([id, label]) => (
            <button key={id} onClick={() => go(id)} className="px-3 py-2 rounded-lg text-sm font-semibold text-muted hover:text-ink hover:bg-sunk/70 transition-colors duration-200">{label}</button>
          ))}
        </nav>
        {showCourses && <SearchBox className="hidden md:block flex-1 max-w-md ml-auto" value={query} onChange={onQuery} onSubmit={onSearch} placeholder="Search courses…" />}
        <div className={`flex items-center gap-2 ${showCourses ? '' : 'ml-auto'}`}>
          <ThemeToggle />
          <Link to="/student/login" className="btn-secondary btn-sm !px-4 !rounded-full hidden sm:inline-flex">Sign in</Link>
          <Link to="/student/login" className="btn-primary btn-sm !px-4 !rounded-full">Get started</Link>
        </div>
      </div>
    </header>
  );
}

