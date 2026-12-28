const Quiz = require('../../models/quiz/Quiz');
const Question = require('../../models/quiz/QuizQuestion');
const { logActivity } = require('../../utils/quiz/activity');

const ALL = ['mcq', 'multi_select', 'true_false', 'fill_blank', 'matching', 'essay'];
const DEFAULT_TYPES = ['mcq', 'true_false', 'fill_blank', 'matching', 'essay'];
const MAX_QUESTIONS = 60;

const FIELDS = {
  mcq: '"options": [{"key":"a","text":"..."}], "correctOptionKeys": ["a"]',
  multi_select: '"options": [{"key":"a","text":"..."}], "correctOptionKeys": ["a","c"]',
  true_false: '"correctOptionKeys": ["a"]   (option a = True, option b = False)',
  fill_blank: '"blanks": [{"acceptableAnswers": ["answer1","synonym2"]}]',
  matching: '"matchingPrompts": [{"key":"p1","text":"..."}], "matchingOptions": [{"key":"o1","text":"..."},{"key":"o2","text":"..."}], "correctMatches": [{"promptKey":"p1","optionKey":"o1"}]',
  essay: '"modelAnswer": "string"',
};

const noKey = (res) =>
  res.status(400).json({
    message: 'ANTHROPIC_API_KEY is not configured on the server. Add it to the server .env to use AI features.',
  });

// ---- shared helpers ---------------------------------------------------------
const callClaude = async ({ system, user, maxTokens }) => {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    const err = new Error('AI request failed');
    err.details = data;
    throw err;
  }
  return (data.content || []).map((b) => b.text || '').join('\n');
};

const parseQuestions = (text) => {
  try {
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
    return parsed && Array.isArray(parsed.questions) ? parsed : null;
  } catch {
    return null;
  }
};

// Turn the request into an ordered list: [{ type, count }, ...]
// Accepts the new "questionMix", or the older questionTypes + count.
const readMix = ({ questionMix, questionTypes, count }) => {
  let mix = [];
  if (Array.isArray(questionMix)) {
    const seen = new Set();
    questionMix.forEach((m) => {
      const type = String(m?.type);
      const n = Math.floor(Number(m?.count));
      if (ALL.includes(type) && n > 0 && !seen.has(type)) {
        seen.add(type);
        mix.push({ type, count: n });
      }
    });
  }
  if (!mix.length) {
    const types = (Array.isArray(questionTypes) ? questionTypes : []).filter((t) => ALL.includes(t));
    const use = types.length ? types : DEFAULT_TYPES;
    const total = Math.min(Math.max(Math.floor(Number(count)) || 10, 1), MAX_QUESTIONS);
    const base = Math.floor(total / use.length);
    let extra = total - base * use.length;
    mix = use.map((type) => ({ type, count: base + (extra-- > 0 ? 1 : 0) })).filter((m) => m.count > 0);
  }
  // never more than MAX_QUESTIONS in one go
  let left = MAX_QUESTIONS;
  mix = mix.map((m) => { const c = Math.min(m.count, left); left -= c; return { ...m, count: c }; }).filter((m) => m.count > 0);
  return mix;
};

// ---- POST /api/quiz/ai/generate-quiz ---------------------------------------
// body: { courseId, topicId, title, subject, difficulty,
//         questionMix: [{ type, count }, ...]   (the ORDER is kept) }
const generateQuiz = async (req, res) => {
  if (!process.env.ANTHROPIC_API_KEY) return noKey(res);

  const { courseId, topicId, title, subject, difficulty = 'intermediate' } = req.body;
  const mix = readMix(req.body);
  const allowed = mix.map((m) => m.type);
  const total = mix.reduce((s, m) => s + m.count, 0);
  const typesList = allowed.join(', ');
  const only = allowed.length === 1;

  const fieldLines = allowed.map((t) => `  - "${t}": ${FIELDS[t]}`).join('\n');
  const orderLines = mix.map((m, i) => `  ${i + 1}. ${m.count} × "${m.type}"`).join('\n');

  const systemPrompt = `You are a nursing education specialist writing exam-quality questions for student nurses.
Return ONLY valid JSON (no markdown fences, no commentary) matching exactly this shape:
{
  "questions": [
    {
      "type": ${allowed.map((t) => `"${t}"`).join(' | ')},
      "text": "string (for fill_blank, mark each blank with ___)",
      "points": 1,
      "explanation": "string, teaching explanation shown as feedback"
      ...plus the fields for that type (below)
    }
  ]
}
Fields by type:
${fieldLines}
Rules:
- Produce EXACTLY ${total} questions, in THIS ORDER (finish one group before starting the next):
${orderLines}
- ${only ? `EVERY question must have "type": "${allowed[0]}".` : `Use ONLY these question types: ${typesList}. Never use any other type.`}
- Include only the fields relevant to each question's "type"; omit the rest.${allowed.includes('matching') ? '\n- For "matching" questions, matchingOptions MUST contain MORE items than matchingPrompts (include distractor options).' : ''}${allowed.includes('fill_blank') ? '\n- For "fill_blank", the number of blanks in "text" must match the length of the "blanks" array.' : ''}
- Clinically accurate, unambiguous, appropriate for nursing licensure exam-style practice.
- Difficulty level: ${difficulty}.`;

  let text;
  try {
    text = await callClaude({ system: systemPrompt, user: `Subject / topic: ${subject}. Generate the quiz now.`, maxTokens: 12000 });
  } catch (err) {
    return res.status(502).json({ message: 'AI generation failed', details: err.details });
  }

  const parsed = parseQuestions(text);
  if (!parsed) return res.status(502).json({ message: 'Could not read the AI reply. Please try again.', raw: text });

  // Keep exactly the requested number of each type, in the requested order
  const pool = parsed.questions.filter((q) => q && allowed.includes(q.type));
  const ordered = [];
  const shortfall = [];
  mix.forEach(({ type, count }) => {
    const mine = pool.filter((q) => q.type === type);
    ordered.push(...mine.slice(0, count));
    if (mine.length < count) shortfall.push({ type, wanted: count, got: mine.length });
  });
  const dropped = parsed.questions.length - ordered.length;
  if (ordered.length === 0) {
    return res.status(502).json({ message: `The AI did not return any ${typesList} questions. Please try again.` });
  }

  const quiz = await Quiz.create({
    title: title || subject,
    course: courseId,
    topic: topicId || undefined,
    description: '',
    internalNotes: `AI-generated draft on "${subject}". Review each question before publishing.`,
    source: 'ai_generated',
    isPublished: false,
    createdBy: req.user._id,
  });

  const questions = await Question.insertMany(ordered.map((q, i) => ({ ...q, quiz: quiz._id, order: i })));
  quiz.questionCount = questions.length;
  await quiz.save();

  logActivity('AI_QUIZ_GENERATED', req, { quizId: quiz._id, subject, count: questions.length });
  res.status(201).json({ quiz, questions, dropped, shortfall });
};

// ---- POST /api/quiz/ai/import-questions -------------------------------------
// body: { courseId, topicId, title, text }
// Questions copied from Word (with or without an answer key). The AI keeps the
// wording, structures each question, uses the answers you supplied, works out
// the correct answer where none was given, and adds an explanation. The result
// is saved as a DRAFT so every answer can be reviewed before publishing.
const importQuestions = async (req, res) => {
  if (!process.env.ANTHROPIC_API_KEY) return noKey(res);

  const { courseId, topicId, title } = req.body;
  const source = String(req.body.text || '').trim();
  if (!courseId) return res.status(400).json({ message: 'Choose a course first.' });
  if (source.length < 20) return res.status(400).json({ message: 'Paste the questions you copied from Word.' });
  if (source.length > 60000) return res.status(400).json({ message: 'That is too much text at once. Import it in smaller parts (up to about 60 questions).' });

  const systemPrompt = `You convert exam questions copied from a Word document into structured quiz data for nursing students.
Return ONLY valid JSON (no markdown fences, no commentary) in exactly this shape:
{
  "title": "short quiz title taken from the text, or empty",
  "questions": [
    {
      "type": "mcq" | "multi_select" | "true_false" | "fill_blank" | "matching" | "essay",
      "text": "the question, wording kept as written (for fill_blank mark each blank with ___)",
      "points": 1,
      "explanation": "short teaching explanation of why the answer is correct",
      "answerSource": "provided" | "ai",
      ...plus the fields for that type (below)
    }
  ]
}
Fields by type:
${ALL.map((t) => `  - "${t}": ${FIELDS[t]}`).join('\n')}
Rules:
- Keep EVERY question, in the same order as the source. Do not add, merge or skip questions. Keep the wording unchanged.
- Choose the type from the question's shape: options A-D with one answer = mcq; "select all that apply" = multi_select; True/False statement = true_false (option a = True, option b = False); a sentence with a gap or blank = fill_blank; two lists to pair up = matching; open-ended "discuss/explain/describe" = essay.
- Option keys are lowercase letters: a, b, c, d ... Remove the "A." / "1)" labels from the option text.
- If the source gives the answer (an answer key at the end, "Answer: B", a bold or starred option, a tick), use it and set "answerSource": "provided".
- If the source gives NO answer for a question, work out the clinically correct answer yourself and set "answerSource": "ai".
- Always include a concise "explanation" (use the source's rationale if it has one). For essay questions put the model answer in "modelAnswer".
- For matching, never invent options that are not in the source.
- Be clinically accurate. If a question is ambiguous or the source's own answer looks wrong, still follow the source but mention the concern in "explanation".`;

  let text;
  try {
    text = await callClaude({ system: systemPrompt, user: `Questions copied from Word:\n\n${source}`, maxTokens: 16000 });
  } catch (err) {
    return res.status(502).json({ message: 'AI import failed', details: err.details });
  }

  const parsed = parseQuestions(text);
  if (!parsed) return res.status(502).json({ message: 'Could not read the AI reply. Try a smaller batch of questions.', raw: text });

  const valid = parsed.questions.filter((q) => q && ALL.includes(q.type) && String(q.text || '').trim());
  if (!valid.length) return res.status(502).json({ message: 'No questions could be found in that text. Check that it contains full questions.' });

  const aiAnswered = valid.filter((q) => q.answerSource !== 'provided').length;
  const clean = valid.map((q, i) => {
    const { answerSource, ...rest } = q; // eslint-disable-line no-unused-vars
    return { ...rest, order: i };
  });

  const quiz = await Quiz.create({
    title: title || parsed.title || 'Imported quiz',
    course: courseId,
    topic: topicId || undefined,
    description: '',
    internalNotes: aiAnswered
      ? `Imported from Word. ${aiAnswered} of ${valid.length} answers were worked out by AI because they were not in your source. Check every answer before publishing.`
      : 'Imported from Word using your own answers. Skim each question before publishing.',
    source: 'ai_generated',
    isPublished: false,
    createdBy: req.user._id,
  });

  const questions = await Question.insertMany(clean.map((q) => ({ ...q, quiz: quiz._id })));
  quiz.questionCount = questions.length;
  await quiz.save();

  logActivity('QUIZ_IMPORTED_FROM_PASTE', req, { quizId: quiz._id, title: quiz.title, count: questions.length });
  res.status(201).json({ quiz, questions, aiAnswered, provided: valid.length - aiAnswered });
};

module.exports = { generateQuiz, importQuestions };