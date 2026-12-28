/*
  Parses quiz text pasted from an AI chat (Claude.ai, ChatGPT, etc.) into
  Question documents. Tolerant of: markdown code fences, text before/after the
  JSON, trailing commas, smart quotes, type aliases, options given as plain
  strings, and correct answers given as letters or as the option text.
  Returns { questions, errors } — errors are per-question, human-readable.
*/

const TYPE_ALIASES = {
  mcq: 'mcq', multiple_choice: 'mcq', 'multiple choice': 'mcq', single_choice: 'mcq',
  multi_select: 'multi_select', multiple_select: 'multi_select', 'multiple select': 'multi_select', multi: 'multi_select',
  true_false: 'true_false', truefalse: 'true_false', 'true/false': 'true_false', tf: 'true_false', boolean: 'true_false',
  fill_blank: 'fill_blank', fill_in_the_blank: 'fill_blank', fill_in: 'fill_blank', word_completion: 'fill_blank',
  completion: 'fill_blank', cloze: 'fill_blank', 'fill in the blank': 'fill_blank',
  matching: 'matching', match: 'matching',
  essay: 'essay', short_answer: 'essay', open_ended: 'essay',
};

const letter = (i) => String.fromCharCode(97 + i);
const str = (v) => (v == null ? '' : String(v).trim());

function extractJson(raw) {
  let text = str(raw);
  if (!text) throw new Error('Nothing was pasted.');

  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();

  const start = text.search(/[\[{]/);
  if (start === -1) throw new Error('No JSON found. Ask the AI to reply in the JSON format from the prompt.');
  const open = text[start];
  const end = text.lastIndexOf(open === '[' ? ']' : '}');
  if (end <= start) throw new Error('The JSON looks cut off (missing closing bracket). Ask the AI to continue or regenerate.');
  const body = text.slice(start, end + 1);

  const attempts = [
    (s) => s,
    (s) => s.replace(/,\s*([\]}])/g, '$1'), // trailing commas
    (s) => s.replace(/,\s*([\]}])/g, '$1').replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'"),
  ];
  let lastErr;
  for (const fix of attempts) {
    try { return JSON.parse(fix(body)); } catch (e) { lastErr = e; }
  }
  throw new Error(`Could not read the JSON: ${lastErr.message}`);
}

function normOptions(list, prefix) {
  return (Array.isArray(list) ? list : [])
    .map((o, i) => {
      if (o && typeof o === 'object') {
        return { key: str(o.key) || (prefix ? `${prefix}${i + 1}` : letter(i)), text: str(o.text ?? o.label ?? o.value) };
      }
      return { key: prefix ? `${prefix}${i + 1}` : letter(i), text: str(o) };
    })
    .filter((o) => o.text);
}

// resolve "a", "A", "Option text" (or 1-based number as string like "2") -> key
function resolveKey(value, options) {
  const v = str(value);
  const lower = v.toLowerCase();
  const byKey = options.find((o) => o.key.toLowerCase() === lower);
  if (byKey) return byKey.key;
  const byText = options.find((o) => o.text.toLowerCase() === lower);
  if (byText) return byText.key;
  const m = lower.match(/^\(?([a-z])[\).:]?$/); // "(b)" "b." "b)"
  if (m) { const k = options.find((o) => o.key.toLowerCase() === m[1]); if (k) return k.key; }
  return null;
}

function normalizeQuestion(raw, index) {
  const errors = [];
  const label = `Question ${index + 1}`;
  if (!raw || typeof raw !== 'object') return { errors: [`${label}: not a valid object`] };

  const type = TYPE_ALIASES[str(raw.type).toLowerCase().replace(/[-\s]+/g, '_')] || TYPE_ALIASES[str(raw.type).toLowerCase()];
  if (!type) return { errors: [`${label}: unknown type "${raw.type}"`] };

  const text = str(raw.text ?? raw.question);
  if (!text) errors.push(`${label}: missing question text`);

  const q = {
    type,
    text,
    points: Number(raw.points) > 0 ? Number(raw.points) : 1,
    explanation: str(raw.explanation ?? raw.rationale ?? raw.feedback),
    tags: Array.isArray(raw.tags) ? raw.tags.map(str).filter(Boolean) : [],
  };

  if (type === 'mcq' || type === 'multi_select' || type === 'true_false') {
    let options = normOptions(raw.options ?? raw.choices);
    if (type === 'true_false' && options.length === 0) {
      options = [{ key: 'a', text: 'True' }, { key: 'b', text: 'False' }];
    }
    if (options.length < 2) errors.push(`${label}: needs at least 2 options`);

    let given = raw.correctOptionKeys ?? raw.correctAnswers ?? raw.correctAnswer ?? raw.answer;
    if (type === 'true_false' && typeof given === 'boolean') given = given ? 'True' : 'False';
    given = Array.isArray(given) ? given : given == null ? [] : [given];

    const keys = [...new Set(given.map((g) => resolveKey(g, options)))];
    if (keys.includes(null)) errors.push(`${label}: a correct answer doesn't match any option`);
    const valid = keys.filter(Boolean);
    if (valid.length === 0) errors.push(`${label}: no correct answer given`);
    if (type !== 'multi_select' && valid.length > 1) errors.push(`${label}: only one correct answer allowed for this type`);

    q.options = options;
    q.correctOptionKeys = valid;
  }

  if (type === 'fill_blank') {
    const blankCount = (text.match(/___/g) || []).length;
    let blanks = raw.blanks ?? raw.answers ?? raw.correctAnswers;
    blanks = (Array.isArray(blanks) ? blanks : []).map((b) => {
      const list = b && typeof b === 'object' && !Array.isArray(b) ? b.acceptableAnswers ?? b.answers : b;
      return { acceptableAnswers: (Array.isArray(list) ? list : [list]).map(str).filter(Boolean) };
    });
    if (blankCount === 0) errors.push(`${label}: text must contain ___ (three underscores) for each blank`);
    else if (blanks.length !== blankCount) errors.push(`${label}: has ${blankCount} blank(s) but ${blanks.length} answer set(s)`);
    if (blanks.some((b) => b.acceptableAnswers.length === 0)) errors.push(`${label}: a blank has no accepted answer`);
    q.blanks = blanks;
  }

  if (type === 'matching') {
    const prompts = normOptions(raw.matchingPrompts ?? raw.prompts ?? raw.items, 'p');
    const options = normOptions(raw.matchingOptions ?? raw.options ?? raw.pool, 'o');
    if (prompts.length < 2) errors.push(`${label}: needs at least 2 items to match`);
    if (options.length <= prompts.length) errors.push(`${label}: option pool (${options.length}) must be larger than items (${prompts.length})`);

    const rawMatches = Array.isArray(raw.correctMatches ?? raw.matches) ? raw.correctMatches ?? raw.matches : [];
    const matches = rawMatches.map((m) => ({
      promptKey: resolveKey(m.promptKey ?? m.prompt ?? m.item, prompts),
      optionKey: resolveKey(m.optionKey ?? m.option ?? m.match, options),
    }));
    if (matches.some((m) => !m.promptKey || !m.optionKey)) errors.push(`${label}: a correct match refers to an item/option that doesn't exist`);
    const good = matches.filter((m) => m.promptKey && m.optionKey);
    if (good.length !== prompts.length) errors.push(`${label}: every item needs exactly one correct match`);

    q.matchingPrompts = prompts;
    q.matchingOptions = options;
    q.correctMatches = good;
  }

  if (type === 'essay') {
    q.modelAnswer = str(raw.modelAnswer ?? raw.answer ?? raw.sampleAnswer);
    if (!q.modelAnswer) errors.push(`${label}: essay needs a modelAnswer`);
  }

  return { question: q, errors };
}

function parseQuizText(raw) {
  const data = extractJson(raw);
  const list = Array.isArray(data) ? data : data.questions;
  if (!Array.isArray(list) || list.length === 0) throw new Error('No "questions" array found in the pasted JSON.');

  const questions = [];
  const errors = [];
  list.forEach((item, i) => {
    const res = normalizeQuestion(item, i);
    if (res.errors.length) errors.push(...res.errors);
    else questions.push({ ...res.question, _sourceIndex: i });
  });

  const title = !Array.isArray(data) ? str(data.title) : '';
  return { questions, errors, total: list.length, title };
}

module.exports = { parseQuizText };
