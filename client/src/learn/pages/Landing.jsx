import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Logo from '../components/Logo';
import Icon from '../components/Icon';
import Reveal from '../components/Reveal';
import CountUp from '../components/CountUp';
import { Collapse, Chevron } from '../components/Collapse';
import { EcgLine } from '../components/Art';
import ProgressRing from '../components/ProgressRing';
import { PublicNav, SearchBox } from '../components/TopNav';
import { accentFor } from '../components/ui';

const W = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8';
const go = (id) => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
};

/* ------------------------------------------------ announcement bar (edX / Alison) */
function AnnouncementBar() {
  const [hide, setHide] = useState(() => { try { return sessionStorage.getItem('nq-ann') === '1'; } catch { return false; } });
  if (hide) return null;
  const close = () => { try { sessionStorage.setItem('nq-ann', '1'); } catch { /* ignore */ } setHide(true); };
  return (
    <div className="bg-band text-white text-[13px]">
      <div className={`${W} h-10 flex items-center justify-center gap-2.5 relative pr-8`}>
        <Icon name="shield" size={15} className="text-pop shrink-0" />
        <span className="truncate sm:whitespace-normal">Access is by invitation &mdash; ask your program administrator to add you.</span>
        <Link to="/student/login" className="font-semibold underline underline-offset-2 hover:text-pop transition-colors shrink-0">Sign in</Link>
        <button onClick={close} aria-label="Dismiss" className="absolute right-3 sm:right-6 grid place-items-center w-7 h-7 rounded-full hover:bg-white/10 transition"><Icon name="x" size={15} /></button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ hero art */
function Starburst({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" aria-hidden="true">
      <path d="M24 3v11M24 34v11M3 24h11M34 24h11M9 9l8 8M31 31l8 8M39 9l-8 8M17 31l-8 8" />
    </svg>
  );
}

function HeroMockup() {
  return (
    <div className="relative mx-auto w-full max-w-[26rem] h-[24rem] sm:h-[27rem] select-none" aria-hidden="true">
      <div className="float-a absolute left-0 right-4 top-8 card shadow-pop p-5" style={{ '--r': '-1.5deg' }}>
        <div className="flex items-center justify-between text-xs font-semibold text-faint mb-3"><span>Question 4 of 10</span><span className="chip-brand">Cardiac</span></div>
        <div className="h-1.5 rounded-full bg-sunk mb-4 overflow-hidden"><div className="h-full w-[40%] rounded-full bg-brand" /></div>
        <p className="font-display font-bold text-ink leading-snug text-[15px]">Which finding in a client with heart failure is the most concerning sign of fluid overload?</p>
        <div className="mt-4 space-y-2">
          {[['A', 'Weight gain of 1.5 kg in 24 hours', true], ['B', 'Resting heart rate of 78/min', false], ['C', 'Blood pressure of 118/76 mmHg', false]].map(([k, t, on]) => (
            <div key={k} className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-[13px] ${on ? 'border-good/60 bg-good-soft text-ink font-semibold' : 'border-line bg-raised text-muted'}`}>
              <span className={`grid place-items-center w-6 h-6 rounded-full text-[11px] font-bold ${on ? 'bg-good text-brand-fg' : 'bg-sunk'}`}>{on ? <Icon name="check" size={13} strokeWidth={3} /> : k}</span>{t}
            </div>
          ))}
        </div>
      </div>
      <div className="float-b absolute -right-2 top-0 card shadow-lift p-3 flex items-center gap-3" style={{ '--r': '3deg' }}>
        <ProgressRing percent={92} size={52} stroke={6} tone="good"><span className="text-[12px] font-extrabold text-ink">92%</span></ProgressRing>
        <div className="pr-1"><p className="text-xs font-bold text-ink leading-tight">Passed</p><p className="text-[11px] text-faint">Cardiac basics</p></div>
      </div>
      <div className="float-c absolute -left-3 bottom-14 card shadow-lift px-3.5 py-3 flex items-center gap-3" style={{ '--r': '-3deg' }}>
        <span className="grid place-items-center w-10 h-10 rounded-xl bg-warm-soft text-warm"><Icon name="flame" size={20} fill="currentColor" className="animate-flame" /></span>
        <div><p className="font-display font-extrabold text-ink leading-none">7-day streak</p><p className="text-[11px] text-faint mt-1">Keep it going</p></div>
      </div>
      <div className="float-a absolute right-0 bottom-4 card shadow-lift px-3.5 py-3 flex items-center gap-3" style={{ '--r': '2deg' }}>
        <span className="grid place-items-center w-10 h-10 rounded-xl bg-gold-soft text-gold"><Icon name="star" size={20} fill="currentColor" /></span>
        <div><p className="font-display font-extrabold text-ink leading-none">+120 XP</p><p className="text-[11px] text-faint mt-1">Level 4 &middot; 80% there</p></div>
      </div>
    </div>
  );
}

/* LinkedIn-style: the product in a big flat circle, with playful shapes (Khan) */
function HeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-[36rem] aspect-square grid place-items-center">
      <div className="absolute inset-[3%] rounded-full bg-gradient-to-br from-accent via-brand to-info shadow-pop overflow-hidden">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(rgb(255 255 255 / .55) 1.2px, transparent 1.2px)', backgroundSize: '22px 22px' }} />
        <EcgLine className="absolute inset-x-0 bottom-[18%] w-full h-24 opacity-30" stroke="white" />
        <div className="absolute -bottom-1/4 -left-1/4 w-3/4 aspect-square rounded-full bg-black/10" />
      </div>
      <Starburst className="spin-slow absolute top-[4%] left-[8%] w-12 sm:w-14 text-pop" />
      <span className="float-b absolute top-[16%] right-[3%] w-5 h-5 rotate-45 border-[3px] border-warm rounded-[4px]" />
      <span className="float-c absolute bottom-[8%] left-[10%] w-4 h-4 rounded-full bg-violet" />
      <HeroMockup />
    </div>
  );
}

function Hero({ data, query, setQuery }) {
  const courses = data?.courses || [];
  const chips = courses.slice(0, 4);
  return (
    <section className="relative isolate bg-sand overflow-hidden">
      <div className={`${W} grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-6 items-center py-12 sm:py-16 lg:py-20`}>
        <div className="stagger">
          <span className="chip-brand !px-3.5 !py-1.5 !text-[13px]"><Icon name="heart" size={14} fill="currentColor" /> Built for student nurses</span>
          <h1 className="font-display text-[2.7rem] sm:text-6xl xl:text-[4.4rem] font-extrabold tracking-[-0.035em] leading-[1.02] text-ink mt-5">
            Practise like it&rsquo;s the exam.{' '}
            <span className="bg-gradient-to-r from-brand via-info to-accent bg-clip-text text-transparent">Learn like it&rsquo;s the ward.</span>
          </h1>
          <p className="text-lg text-muted mt-6 max-w-xl leading-relaxed">Short, focused quizzes with a clear rationale after every answer. Build a daily streak, earn XP and watch your confidence grow &mdash; one topic at a time.</p>

          {courses.length > 0 ? (
            <div className="mt-8 max-w-xl">
              <SearchBox big value={query} onChange={setQuery} onSubmit={() => go('courses')} placeholder="What do you want to practise today?" />
              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="text-xs font-semibold text-faint mr-1">Popular:</span>
                {chips.map((c) => (
                  <button key={c._id} onClick={() => { setQuery(c.name); go('courses'); }} className="chip-mute !text-[13px] !px-3 !py-1 hover:bg-brand-soft hover:text-brand-strong transition-colors">{c.name}</button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 mt-8">
              <Link to="/student/login" className="btn-primary btn-lg group !rounded-full">Sign in to start <Icon name="arrowR" size={18} className="transition-transform duration-300 group-hover:translate-x-1" /></Link>
              <button onClick={() => go('how')} className="btn-secondary btn-lg !rounded-full">See how it works</button>
            </div>
          )}

          <ul className="flex flex-wrap gap-x-6 gap-y-2 mt-8 text-sm text-muted">
            {['Instant rationales', 'Works on any phone', 'Light & dark mode'].map((t) => (<li key={t} className="flex items-center gap-2"><Icon name="checkCircle" size={17} className="text-good" />{t}</li>))}
          </ul>
        </div>
        <HeroArt />
      </div>
    </section>
  );
}

/* ----------------------------------------------- big numbers row (Preply / Codefinity) */
function BigNumbers({ s }) {
  const live = s ? [[s.courses, 'Courses'], [s.quizzes, 'Quizzes'], [s.questions, 'Practice questions'], [s.learners, 'Learners']].filter(([n]) => n > 0).map(([n, l]) => ({ n, l })) : [];
  const fill = [{ t: '6', l: 'Question types' }, { t: 'Instant', l: 'Answer rationales' }, { t: 'Daily', l: 'Streaks & XP' }, { t: '24/7', l: 'On any device' }];
  const items = [...live, ...fill.slice(0, Math.max(0, 4 - live.length))].slice(0, 4);
  return (
    <section className="py-14 sm:py-20">
      <div className={`${W} grid grid-cols-2 lg:grid-cols-4 gap-y-10 gap-x-6`}>
        {items.map((it, i) => (
          <Reveal key={it.l} delay={i * 80} className="text-center">
            <p className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-ink">{it.n != null ? <CountUp value={it.n} suffix="+" /> : it.t}</p>
            <p className="text-sm font-semibold text-muted mt-2">{it.l}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* --------------------------------------- "what brings you here" (MasterClass + Khan) */
const GOALS = [
  ['target', 'Prepare for my exams', 'Short, exam-style quizzes that test what you really know.', 'try'],
  ['book', 'Revise a specific topic', 'Browse topic modules and jump straight into a quiz.', 'courses'],
  ['flame', 'Build a daily study habit', 'Streaks, XP and badges make showing up feel good.', 'features'],
  ['bulb', 'Understand why answers are right', 'Every question ends with a short, clear rationale.', 'try'],
];

function Goals({ hasCourses }) {
  const [goal, setGoal] = useState(null);
  const pick = (i) => { setGoal(i); const t = GOALS[i][3]; window.setTimeout(() => go(t === 'courses' && !hasCourses ? 'features' : t), 380); };
  return (
    <section className="section-sand py-20 sm:py-28">
      <div className={`${W} grid lg:grid-cols-[0.85fr_1.15fr] gap-10 lg:gap-16 items-center`}>
        <Reveal>
          <p className="eyebrow mb-2">Get started</p>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-ink leading-[1.08]">What brings you to Lumenre today?</h2>
          <p className="text-muted mt-4 leading-relaxed max-w-md">Pick the one closest to your goal and we&rsquo;ll show you where to begin.</p>
        </Reveal>
        <div className="space-y-3">
          {GOALS.map(([icon, title, body], i) => {
            const on = goal === i;
            return (
              <Reveal key={title} delay={i * 70}>
                <button onClick={() => pick(i)} aria-pressed={on}
                  className={`w-full text-left card flex items-center gap-4 px-5 py-4 transition-all duration-300 ease-smooth hover:-translate-y-0.5 hover:shadow-lift ${on ? 'border-brand ring-4 ring-brand/15' : 'hover:border-brand/40'}`}>
                  <span className={`grid place-items-center w-11 h-11 rounded-2xl shrink-0 transition-colors duration-300 ${on ? 'bg-brand text-brand-fg' : 'bg-brand-soft text-brand-strong'}`}><Icon name={on ? 'check' : icon} size={21} strokeWidth={on ? 3 : 1.8} /></span>
                  <span className="min-w-0 flex-1"><span className="block font-display font-bold text-ink">{title}</span><span className="block text-sm text-muted mt-0.5">{body}</span></span>
                  <Icon name="chevR" size={20} className={`shrink-0 transition-transform duration-300 ${on ? 'text-brand translate-x-1' : 'text-faint'}`} />
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- how it works */
const STEPS = [
  ['shield', 'brand', 'Get your access', 'Your program administrator adds you. Sign in with the email they registered — there is no public sign-up.'],
  ['book', 'info', 'Pick a course', 'Courses are split into topic modules. Open one to see short quizzes you can finish in minutes.'],
  ['bulb', 'gold', 'Learn from every answer', 'See the right answer and the reasoning straight after you submit, then retake to lock it in.'],
  ['flame', 'warm', 'Build the habit', 'Earn XP, keep your daily streak, unlock badges and climb the leaderboard with your cohort.'],
];
const TILE = { brand: 'bg-brand-soft text-brand-strong', info: 'bg-info-soft text-info', gold: 'bg-gold-soft text-gold', warm: 'bg-warm-soft text-warm' };

function HowItWorks() {
  return (
    <section id="how" className="py-20 sm:py-28">
      <div className={W}>
        <Reveal className="max-w-2xl">
          <p className="eyebrow mb-2">How it works</p>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-ink leading-[1.08]">From first sign-in to exam-ready in four steps</h2>
        </Reveal>
        <div className="relative grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-12">
          <div className="hidden lg:block absolute top-[2.9rem] left-[12%] right-[12%] h-px bg-gradient-to-r from-transparent via-line to-transparent" />
          {STEPS.map(([icon, tone, title, body], i) => (
            <Reveal key={title} delay={i * 90}>
              <div className="card card-hover p-6 h-full">
                <div className="flex items-center justify-between">
                  <span className={`grid place-items-center w-12 h-12 rounded-2xl ${TILE[tone]}`}><Icon name={icon} size={24} /></span>
                  <span className="font-display text-5xl font-extrabold text-line">{i + 1}</span>
                </div>
                <h3 className="font-display font-bold text-ink mt-5">{title}</h3>
                <p className="text-sm text-muted mt-1.5 leading-relaxed">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------- interactive sample question */
const SAMPLES = [
  {
    topic: 'Pharmacology', q: 'A nurse gives insulin lispro to a client with type 1 diabetes. When should the client eat?',
    options: ['Within 15 minutes of the injection', 'About 60 minutes after the injection', 'Only at bedtime', 'Within 4 hours of the injection'], answer: 0,
    why: 'Insulin lispro is rapid-acting. It starts working in about 15 minutes, so the client should eat right away to avoid hypoglycaemia.',
  },
  {
    topic: 'Surgical', q: 'Which finding after a total thyroidectomy needs the nurse to act immediately?',
    options: ['Tingling around the mouth and fingertips', 'Mild sore throat', 'Pain of 3/10 relieved by analgesia', 'Temperature of 37.2 °C'], answer: 0,
    why: 'Tingling or numbness points to hypocalcaemia from parathyroid injury. It can progress to tetany, so it must be reported and treated promptly.',
  },
  {
    topic: 'Cardiac', q: 'Which finding in a client with heart failure is the most concerning sign of fluid overload?',
    options: ['Weight gain of 1.5 kg in 24 hours', 'Resting heart rate of 78/min', 'Blood pressure of 118/76 mmHg', 'Urine output of 60 mL/hour'], answer: 0,
    why: 'Fluid shows up on the scale first. A gain of more than about 1 kg (2–3 lb) in a day, or 2 kg (5 lb) in a week, should be reported.',
  },
];

function TryQuestion() {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const s = SAMPLES[i];
  const done = picked !== null;
  const right = picked === s.answer;

  const next = () => { setPicked(null); setI((n) => (n + 1) % SAMPLES.length); };

  return (
    <section id="try" className="section-sand py-20 sm:py-28">
      <div className={`${W} grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-14 items-center`}>
        <Reveal>
          <p className="eyebrow mb-2">Try it now</p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">Answer one. See the reasoning.</h2>
          <p className="text-muted mt-4 leading-relaxed">This is exactly what happens inside every quiz: you choose, you instantly see whether you were right, and a short rationale explains <em>why</em> &mdash; so the knowledge sticks.</p>
          <ul className="mt-6 space-y-3 text-sm text-muted">
            {['No sign-in needed for this sample', 'Real exam-style wording', 'Six question types in the full app'].map((t) => <li key={t} className="flex items-center gap-2.5"><Icon name="check" size={16} strokeWidth={3} className="text-brand" />{t}</li>)}
          </ul>
        </Reveal>

        <Reveal delay={120}>
          <div className="card shadow-lift p-5 sm:p-7">
            <div className="flex items-center justify-between mb-4">
              <span className="chip-brand">{s.topic}</span>
              <span className="text-xs font-semibold text-faint">Sample {i + 1} of {SAMPLES.length}</span>
            </div>
            <h3 key={i} className="font-display text-lg sm:text-xl font-bold text-ink leading-snug animate-enter">{s.q}</h3>

            <div className="mt-5 space-y-2.5">
              {s.options.map((o, k) => {
                const isAns = k === s.answer;
                const isPick = picked === k;
                const state = !done ? 'idle' : isAns ? 'right' : isPick ? 'wrong' : 'dim';
                const cls = {
                  idle: 'border-line bg-raised hover:border-brand/60 hover:bg-sunk/50 cursor-pointer',
                  right: 'border-good/60 bg-good-soft',
                  wrong: 'border-bad/60 bg-bad-soft',
                  dim: 'border-line bg-raised opacity-50',
                }[state];
                return (
                  <button key={o} disabled={done} onClick={() => setPicked(k)}
                    className={`w-full flex items-center gap-3.5 text-left rounded-2xl border-2 px-4 py-3 transition-all duration-300 ease-smooth ${cls} ${!done ? 'active:scale-[.99]' : ''}`}>
                    <span className={`grid place-items-center w-8 h-8 rounded-full text-[13px] font-bold shrink-0 transition-colors duration-300 ${state === 'right' ? 'bg-good text-brand-fg' : state === 'wrong' ? 'bg-bad text-brand-fg' : 'bg-sunk text-muted'}`}>
                      {state === 'right' ? <Icon name="check" size={16} strokeWidth={3} /> : state === 'wrong' ? <Icon name="x" size={16} strokeWidth={3} /> : 'ABCD'[k]}
                    </span>
                    <span className="text-[15px] text-ink font-medium">{o}</span>
                  </button>
                );
              })}
            </div>

            <Collapse open={done}>
              <div className={`mt-5 rounded-2xl px-4 py-3.5 flex gap-3 text-sm leading-relaxed ${right ? 'bg-good-soft' : 'bg-warm-soft'}`}>
                <Icon name={right ? 'checkCircle' : 'bulb'} size={20} className={`shrink-0 mt-0.5 ${right ? 'text-good' : 'text-warm'}`} />
                <div><p className="font-bold text-ink">{right ? 'Correct!' : 'Not quite.'}</p><p className="text-ink/90 mt-0.5">{s.why}</p></div>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-4">
                <button onClick={next} className="btn-secondary btn-sm"><Icon name="retry" size={14} /> Try another question</button>
                <Link to="/student/login" className="btn-primary btn-sm">Sign in for the full quizzes</Link>
              </div>
            </Collapse>
          </div>
        </Reveal>
      </div>
    </section>
  );
}


/* ------------------------------------------ course carousel + syllabus (edX + Coursera) */
const matches = (c, q) => {
  const t = q.trim().toLowerCase();
  if (!t) return true;
  return [c.name, c.description, ...c.modules.flatMap((m) => [m.name, ...m.quizzes.map((x) => x.title)])].some((x) => (x || '').toLowerCase().includes(t));
};

function CourseCard({ c, selected, onSelect }) {
  const a = accentFor(c.name);
  return (
    <button onClick={onSelect} aria-pressed={selected}
      className={`group w-[17.5rem] sm:w-[19rem] text-left card overflow-hidden transition-all duration-300 ease-smooth hover:-translate-y-1 hover:shadow-lift ${selected ? 'border-brand ring-4 ring-brand/15 shadow-lift' : 'hover:border-brand/40'}`}>
      <div className="px-4 py-2 text-xs font-bold text-muted bg-sand border-b border-line flex items-center justify-between"><span>Course</span>{selected && <span className="text-brand-strong">Viewing syllabus</span>}</div>
      <div className={`relative h-28 bg-gradient-to-br ${a.grad} overflow-hidden`}>
        <div className="absolute inset-0 opacity-25" style={{ backgroundImage: 'radial-gradient(rgb(255 255 255 / .6) 1.2px, transparent 1.2px)', backgroundSize: '18px 18px' }} />
        <Icon name="bookOpen" size={92} strokeWidth={1.2} className="absolute -right-3 -bottom-4 text-white/25 transition-transform duration-500 ease-smooth group-hover:scale-110 group-hover:-rotate-6" />
        <span className="absolute left-4 bottom-3 grid place-items-center w-11 h-11 rounded-xl bg-white/90 text-slate-800 shadow-card"><Icon name="bookOpen" size={22} /></span>
      </div>
      <div className="p-4">
        <h3 className="font-display font-bold text-ink leading-snug line-clamp-2 min-h-[2.6rem]">{c.name}</h3>
        <ul className="mt-3 space-y-1.5 text-[13px] text-muted">
          <li className="flex items-center gap-2.5"><Icon name="layers" size={15} className="text-faint" />{c.modules.length} module{c.modules.length === 1 ? '' : 's'}</li>
          <li className="flex items-center gap-2.5"><Icon name="quiz" size={15} className="text-faint" />{c.quizCount} quiz{c.quizCount === 1 ? '' : 'zes'}</li>
          {c.questionCount > 0 && <li className="flex items-center gap-2.5"><Icon name="list" size={15} className="text-faint" />{c.questionCount} practice questions</li>}
        </ul>
      </div>
    </button>
  );
}

function Syllabus({ c, forceOpen }) {
  const [open, setOpen] = useState({});
  const isOpen = (k, i) => forceOpen || (open[k] ?? i === 0);
  return (
    <div className="card overflow-hidden animate-fade-up">
      <div className="p-5 sm:p-6 border-b border-line">
        <p className="eyebrow mb-1">Syllabus</p>
        <h3 className="font-display text-xl sm:text-2xl font-extrabold text-ink tracking-tight">{c.name}</h3>
        {c.description && <p className="text-sm text-muted mt-1.5 leading-relaxed max-w-2xl">{c.description}</p>}
      </div>
      <div className="divide-y divide-line">
        {c.modules.map((m, mi) => {
          const k = `${c._id}-${mi}`;
          const o = isOpen(k, mi);
          return (
            <div key={k}>
              <button onClick={() => setOpen((s) => ({ ...s, [k]: !isOpen(k, mi) }))} aria-expanded={o} className="w-full flex items-center gap-3.5 px-5 sm:px-6 py-4 text-left hover:bg-sunk/40 transition-colors duration-200">
                <span className="grid place-items-center w-8 h-8 rounded-lg bg-sunk text-xs font-bold text-muted">{mi + 1}</span>
                <span className="flex-1 min-w-0"><span className="block text-sm font-bold text-ink truncate">{m.name}</span><span className="block text-xs text-faint">{m.total} quiz{m.total === 1 ? '' : 'zes'}</span></span>
                <Chevron open={o} className="text-faint" />
              </button>
              <Collapse open={o}>
                <ul className="pb-3 bg-surface/50 border-t border-line">
                  {m.quizzes.map((q, qi) => (
                    <li key={qi} className="flex items-center gap-3 pl-[4.25rem] pr-6 py-2.5 text-sm">
                      <Icon name="lock" size={14} className="text-faint shrink-0" />
                      <span className="flex-1 min-w-0 truncate text-ink/90">{q.title}</span>
                      <span className="text-xs text-faint shrink-0">{q.external ? 'Form' : `${q.questionCount} Qs`}{q.timeLimitMinutes ? ` · ${q.timeLimitMinutes} min` : ''}</span>
                    </li>
                  ))}
                </ul>
              </Collapse>
            </div>
          );
        })}
      </div>
      <div className="px-5 sm:px-6 py-4 bg-sand/70 border-t border-line flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted flex items-center gap-2"><Icon name="lock" size={15} className="text-faint" /> Sign in to start these quizzes.</p>
        <Link to="/student/login" className="btn-primary btn-sm !rounded-full">Sign in to start <Icon name="arrowR" size={15} /></Link>
      </div>
    </div>
  );
}

function Catalogue({ courses, query, setQuery }) {
  const list = useMemo(() => courses.filter((c) => matches(c, query)), [courses, query]);
  const [sel, setSel] = useState(courses[0]?._id);
  const track = useRef(null);
  const selected = list.find((c) => c._id === sel) || list[0];
  const idx = Math.max(0, list.findIndex((c) => c._id === selected?._id));

  const choose = (i) => {
    const c = list[(i + list.length) % list.length];
    setSel(c._id);
    const el = track.current?.children[(i + list.length) % list.length];
    if (el && track.current) track.current.scrollTo({ left: el.offsetLeft - 8, behavior: 'smooth' });
  };

  return (
    <section id="courses" className="py-20 sm:py-28">
      <div className={W}>
        <Reveal className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="eyebrow mb-2">What you&rsquo;ll practise</p>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-ink leading-[1.08]">Explore the courses</h2>
            <p className="text-muted mt-4 leading-relaxed">Pick a course to see its modules and quizzes. Everything unlocks once you sign in.</p>
          </div>
          <SearchBox className="w-full sm:w-80" value={query} onChange={setQuery} placeholder="Filter courses and quizzes…" />
        </Reveal>

        {list.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="font-display font-semibold text-ink">No courses match &ldquo;{query}&rdquo;</p>
            <button onClick={() => setQuery('')} className="btn-secondary btn-sm mt-4">Clear search</button>
          </div>
        ) : (
          <>
            <Reveal>
              <div ref={track} className="snap-track -mx-4 px-4 sm:mx-0 sm:px-1">
                {list.map((c, i) => <CourseCard key={c._id} c={c} selected={c._id === selected._id} onSelect={() => choose(i)} />)}
              </div>
              {list.length > 1 && (
                <div className="flex justify-center mt-2">
                  <div className="inline-flex items-center gap-1 rounded-full bg-raised border border-line shadow-card p-1">
                    <button onClick={() => choose(idx - 1)} aria-label="Previous course" className="grid place-items-center w-9 h-9 rounded-full hover:bg-sunk transition"><Icon name="arrowL" size={17} /></button>
                    <div className="flex items-center gap-2 px-2">
                      {list.map((c, i) => (<button key={c._id} onClick={() => choose(i)} aria-label={`Show ${c.name}`} className={`h-2 rounded-full transition-all duration-300 ease-smooth ${i === idx ? 'w-6 bg-brand' : 'w-2 bg-line hover:bg-faint'}`} />))}
                    </div>
                    <button onClick={() => choose(idx + 1)} aria-label="Next course" className="grid place-items-center w-9 h-9 rounded-full hover:bg-sunk transition"><Icon name="arrowR" size={17} /></button>
                  </div>
                </div>
              )}
            </Reveal>
            <div className="mt-8" key={selected._id}><Syllabus c={selected} forceOpen={!!query.trim()} /></div>
          </>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------- dark feature band (Udacity / Codefinity) */
const FEATURES = [
  ['bulb', 'Instant rationales', 'Every answer comes with the reasoning, so you learn from mistakes the moment they happen.'],
  ['layers', 'Six question types', 'Multiple choice, select-all, true/false, word completion, matching and essay — like real assessments.'],
  ['flame', 'Streaks & XP', 'Short daily wins add up. Earn XP, level up and keep your streak alive.'],
  ['trophy', 'Leaderboard & badges', 'Friendly competition with your cohort keeps practice fun and motivating.'],
  ['chart', 'Track your progress', 'See scores, completion and best attempts for every course at a glance.'],
  ['moon', 'Light, dark, any device', 'A calm interface that looks great on a phone at night or a laptop in the library.'],
];

function Features() {
  return (
    <section id="features" className="band py-20 sm:py-28">
      <div className={W}>
        <Reveal className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60 mb-2">Why students love it</p>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">Everything you need to study smarter</h2>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-12">
          {FEATURES.map(([icon, title, body], i) => (
            <Reveal key={title} delay={(i % 3) * 80}>
              <div className="glass-dark rounded-2xl p-6 h-full group transition-all duration-300 ease-smooth hover:-translate-y-1 hover:bg-white/10">
                <span className="grid place-items-center w-12 h-12 rounded-2xl bg-white/10 text-pop transition-transform duration-300 ease-smooth group-hover:scale-110 group-hover:-rotate-3"><Icon name={icon} size={24} /></span>
                <h3 className="font-display font-bold mt-5">{title}</h3>
                <p className="text-sm text-white/70 mt-1.5 leading-relaxed">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- final cta + footer */
function FinalCta() {
  return (
    <section className="py-20 sm:py-28">
      <div className={W}>
        <Reveal>
          <div className="hero p-8 sm:p-14 text-center">
            <EcgLine className="absolute inset-x-0 bottom-0 w-full h-28 opacity-[.14] pointer-events-none" stroke="white" />
            <Starburst className="spin-slow absolute top-6 left-6 w-10 text-pop opacity-80" />
            <h2 className="relative font-display text-3xl sm:text-5xl font-extrabold tracking-tight max-w-2xl mx-auto leading-tight">Ready to make every study session count?</h2>
            <p className="relative text-white/80 mt-4 max-w-lg mx-auto">Sign in with the account your administrator created and take your first quiz in under five minutes.</p>
            <Link to="/student/login" className="relative mt-8 inline-flex items-center gap-2.5 bg-white text-slate-900 font-bold rounded-full pl-7 pr-6 py-4 shadow-lift hover:-translate-y-0.5 transition-transform duration-300 ease-smooth group">
              Sign in <Icon name="arrowR" size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="section-sand border-t border-line">
      <div className={`${W} py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-5`}>
        <Logo size={20} />
        <p className="text-xs text-faint max-w-md sm:text-right">Access is granted by your program administrator. Sample questions are for illustration and are not a substitute for clinical guidelines. &copy; {new Date().getFullYear()} Lumenre</p>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------------ page */
export default function Landing() {
  const [data, setData] = useState(null);
  const [query, setQuery] = useState('');
  useEffect(() => { api.get('/public/landing').then(({ data: d }) => setData(d)).catch(() => setData(null)); }, []);

  const courses = data?.courses || [];
  const onSearch = () => go('courses');
  return (
    <div className="min-h-screen bg-canvas overflow-x-clip">
      <AnnouncementBar />
      <PublicNav query={query} onQuery={setQuery} onSearch={onSearch} showCourses={courses.length > 0} />
      <main>
        <Hero data={data} query={query} setQuery={setQuery} />
        <BigNumbers s={data?.stats} />
        <Goals hasCourses={courses.length > 0} />
        <HowItWorks />
        <TryQuestion />
        {courses.length > 0 && <Catalogue courses={courses} query={query} setQuery={setQuery} />}
        <Features />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}