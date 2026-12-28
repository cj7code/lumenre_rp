/*
  Pure functions (no DB) that turn raw quizzes / attempts into what the student
  home page and course page display. Kept separate so they are easy to test.
  Expects `attempts` sorted newest-first.
*/

const { cleanTitle, cleanDescription } = require('./publicQuiz');

const round1 = (n) => Math.round(n * 10) / 10;
const id = (v) => (v && v._id ? String(v._id) : String(v));

// quizId -> { attempts, bestPercentage, lastPercentage, lastAttemptId, lastAt, passed }
function summariseAttempts(attempts) {
  const map = new Map();
  for (const a of attempts) {
    const key = id(a.quiz);
    const e = map.get(key);
    if (!e) {
      map.set(key, {
        attempts: 1,
        bestPercentage: a.percentage || 0,
        lastPercentage: a.percentage || 0,
        lastAttemptId: String(a._id),
        lastAt: a.submittedAt || a.createdAt,
        passed: !!a.passed,
      });
    } else {
      e.attempts += 1;
      e.bestPercentage = Math.max(e.bestPercentage, a.percentage || 0);
      e.passed = e.passed || !!a.passed;
    }
  }
  return map;
}

const statusOf = (entry) => (!entry ? 'new' : entry.passed ? 'passed' : 'retry');


// One quiz as a student sees it (same shape on the home page, course page and public landing).
function quizItem(q, entry, topicName) {
  return {
    _id: q._id,
    title: cleanTitle(q.title),
    description: cleanDescription(q.description, q.title),
    source: q.source === 'google_form' ? 'google_form' : 'manual', // never reveal AI authorship
    googleFormUrl: q.source === 'google_form' ? q.googleFormUrl : undefined,
    questionCount: q.questionCount || 0,
    timeLimitMinutes: q.timeLimitMinutes || 0,
    passPercentage: q.passPercentage,
    topic: topicName ? { _id: id(q.topic), name: topicName } : null,
    my: entry ? { ...entry, status: statusOf(entry) } : { attempts: 0, status: 'new' },
  };
}

// Group a course's quizzes into collapsible "modules" (one per topic, plus a catch-all).
// Quizzes inside a module run oldest -> newest so a course reads like a syllabus.
function buildModules(courseQuizzes, courseTopics, mine) {
  const topicName = new Map(courseTopics.map((t) => [String(t._id), t.name]));
  const sorted = [...courseQuizzes].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const items = sorted.map((q) => quizItem(q, mine.get(String(q._id)), q.topic ? topicName.get(id(q.topic)) : null));

  const modules = [...courseTopics]
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }))
    .map((t) => ({ _id: String(t._id), name: t.name, quizzes: items.filter((i) => i.topic?._id === String(t._id)) }))
    .filter((m) => m.quizzes.length);
  const loose = items.filter((i) => !i.topic);
  if (loose.length) modules.push({ _id: 'general', name: 'General quizzes', quizzes: loose });

  return modules.map((m) => {
    const done = m.quizzes.filter((i) => i.my.attempts > 0).length;
    return { ...m, completed: done, total: m.quizzes.length };
  });
}

function buildHome({ quizzes, courses, topics = [], attempts, rank, studentCount }) {
  const mine = summariseAttempts(attempts);
  const courseName = new Map(courses.map((c) => [String(c._id), c.name]));

  const courseCards = courses.map((c) => {
    const qs = quizzes.filter((q) => id(q.course) === String(c._id));
    const done = qs.filter((q) => mine.has(String(q._id)));
    const passed = done.filter((q) => mine.get(String(q._id)).passed);
    const avgBest = done.length
      ? round1(done.reduce((s, q) => s + mine.get(String(q._id)).bestPercentage, 0) / done.length)
      : null;
    return {
      _id: c._id,
      name: c.name,
      description: c.description || '',
      quizCount: qs.length,
      completed: done.length,
      passed: passed.length,
      avgBest,
      progress: qs.length ? Math.round((done.length / qs.length) * 100) : 0,
      modules: buildModules(qs, topics.filter((t) => id(t.course) === String(c._id)), mine),
    };
  });

  const visibleDone = quizzes.filter((q) => mine.has(String(q._id)));

  // Up next: brand-new quizzes first (newest first), then weakest retakes
  const toItem = (q, reason) => ({
    quizId: q._id,
    title: cleanTitle(q.title),
    courseId: id(q.course),
    courseName: courseName.get(id(q.course)) || '',
    reason,
    questionCount: q.questionCount || 0,
    timeLimitMinutes: q.timeLimitMinutes || 0,
    passPercentage: q.passPercentage,
    source: q.source === 'google_form' ? 'google_form' : 'manual',
    bestPercentage: mine.get(String(q._id))?.bestPercentage ?? null,
  });
  const fresh = quizzes.filter((q) => !mine.has(String(q._id))).map((q) => toItem(q, 'new'));
  const retakes = quizzes
    .filter((q) => mine.has(String(q._id)) && !mine.get(String(q._id)).passed)
    .sort((a, b) => mine.get(String(a._id)).bestPercentage - mine.get(String(b._id)).bestPercentage)
    .map((q) => toItem(q, 'retry'));
  const upNext = [...fresh, ...retakes].slice(0, 3);

  return {
    stats: {
      quizzesAvailable: quizzes.length,
      quizzesCompleted: visibleDone.length,
      totalAttempts: attempts.length,
      avgScore: attempts.length ? round1(attempts.reduce((s, a) => s + (a.percentage || 0), 0) / attempts.length) : null,
      rank,
      studentCount,
    },
    courses: courseCards,
    upNext,
  };
}

function buildCourse({ course, topics, quizzes, attempts }) {
  const mine = summariseAttempts(attempts);

  const items = quizzes.map((q) => {
    const entry = mine.get(String(q._id));
    return {
      _id: q._id,
      title: cleanTitle(q.title),
      description: cleanDescription(q.description, q.title),
      source: q.source === 'google_form' ? 'google_form' : 'manual', // never reveal AI authorship
      googleFormUrl: q.source === 'google_form' ? q.googleFormUrl : undefined,
      questionCount: q.questionCount,
      timeLimitMinutes: q.timeLimitMinutes,
      passPercentage: q.passPercentage,
      topic: q.topic ? { _id: id(q.topic), name: q.topic.name } : null,
      my: entry ? { ...entry, status: statusOf(entry) } : { attempts: 0, status: 'new' },
    };
  });

  const done = items.filter((i) => i.my.attempts > 0);
  const topicList = topics
    .map((t) => ({ _id: String(t._id), name: t.name, quizCount: items.filter((i) => i.topic?._id === String(t._id)).length }))
    .filter((t) => t.quizCount > 0);

  return {
    course: { _id: course._id, name: course.name, description: course.description || '' },
    summary: {
      quizCount: items.length,
      completed: done.length,
      passed: done.filter((i) => i.my.status === 'passed').length,
      avgBest: done.length ? round1(done.reduce((s, i) => s + i.my.bestPercentage, 0) / done.length) : null,
      progress: items.length ? Math.round((done.length / items.length) * 100) : 0,
    },
    modules: buildModules(quizzes, topics, mine),
    topics: topicList,
    hasGeneral: items.some((i) => !i.topic),
    quizzes: items,
  };
}

module.exports = { buildHome, buildCourse, buildModules, summariseAttempts };