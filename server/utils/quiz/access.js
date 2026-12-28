// Can this student open/submit this quiz?
// Published quizzes with no batch list are open to everyone; otherwise the
// student's batch must be listed. Admins can always open quizzes.
const canAccessQuiz = (quiz, user) => {
  if (user.role === 'admin') return true;
  if (!quiz.batches || quiz.batches.length === 0) return true;
  return !!user.batch && quiz.batches.includes(user.batch);
};

module.exports = { canAccessQuiz };
