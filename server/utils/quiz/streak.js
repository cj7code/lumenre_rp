// Simple calendar-day streak: counts consecutive days with at least one
// quiz attempt. Same-day attempts don't double-count; a missed day resets it.
const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);

function applyActivity(user) {
  const today = dayKey();
  if (user.lastActivityDate === today) {
    return { streak: user.currentStreak, changed: false };
  }
  const yesterday = dayKey(new Date(Date.now() - 24 * 60 * 60 * 1000));
  user.currentStreak = user.lastActivityDate === yesterday ? user.currentStreak + 1 : 1;
  user.longestStreak = Math.max(user.longestStreak || 0, user.currentStreak);
  user.lastActivityDate = today;
  return { streak: user.currentStreak, changed: true };
}

module.exports = { applyActivity, dayKey };
