// Shared gamification helpers so the sidebar, dashboard and leaderboard agree.
export const XP_PER_LEVEL = 100;

export const levelFor = (points = 0) => {
  const level = Math.floor(points / XP_PER_LEVEL) + 1;
  const intoLevel = points % XP_PER_LEVEL;
  return { level, intoLevel, span: XP_PER_LEVEL, percent: Math.round((intoLevel / XP_PER_LEVEL) * 100), toNext: XP_PER_LEVEL - intoLevel };
};

// Every badge the backend can award, so locked ones can be shown as goals.
export const BADGES = [
  { name: 'First Quiz Completed', short: 'First steps', hint: 'Finish your first quiz', icon: 'check' },
  { name: 'Perfect Score', short: 'Perfect score', hint: 'Score 100% on any quiz', icon: 'target' },
  { name: '7-Day Streak', short: '7-day streak', hint: 'Study 7 days in a row', icon: 'flame' },
  { name: '30-Day Streak', short: '30-day streak', hint: 'Study 30 days in a row', icon: 'bolt' },
];

export const localDayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
};

// Last `n` days (oldest → today) flagged active if any attempt landed on that local day.
export const lastDays = (activity = [], n = 7) => {
  const set = new Set(activity.map(localDayKey));
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({ date: d, active: set.has(localDayKey(d)), today: i === 0 });
  }
  return out;
};

export const motivation = ({ streak, completed, available, avg, name, activeToday }) => {
  if (!available) return { title: `Welcome, ${name}`, body: 'Your instructor will publish quizzes here soon. Check back shortly.' };
  if (!completed) return { title: `Ready when you are, ${name}`, body: 'Your first quiz takes a few minutes. It builds the habit that carries you through exams.' };
  if (streak >= 7) return { title: `${streak} days strong, ${name}`, body: 'That consistency is exactly what clinical recall is built on. Keep the chain going.' };
  if (streak >= 2 && !activeToday) return { title: `Keep your ${streak}-day streak alive`, body: 'One quick quiz today and the chain stays unbroken.' };
  if (avg != null && avg >= 80) return { title: `You're averaging ${Math.round(avg)}%, ${name}`, body: 'Strong work. Try a retake on your weakest quiz to turn good into great.' };
  if (avg != null && avg < 50) return { title: 'Every attempt makes it stick', body: 'Review the explanations on your last result, then retake. Improvement shows up fast.' };
  return { title: `Nice progress, ${name}`, body: `${completed} of ${available} quizzes done. Pick up where you left off.` };
};

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
