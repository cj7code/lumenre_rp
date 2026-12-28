/*
  Students must never see how a quiz was authored (AI draft, pasted import, etc.)
  or any admin-only field. Every quiz object that leaves the API for a student
  goes through studentQuiz() / cleanTitle() / cleanDescription().
*/
const AI_TEXT = /(\bai\b[- ]?(generated|assisted|created|import(ed)?|draft)|generated\s+(by|with|using)\s+(an?\s+)?(ai|claude|chat\s?gpt|gpt)|import(ed)?\s+(from|by|via|using)\b|\bclaude\b|chat\s?gpt|review\s+(each|every|all)\s+(the\s+)?questions?|before\s+publishing|\bdraft\s+(quiz|on)\b)/i;

const cleanTitle = (title = '') =>
  (title || '')
    .replace(/\s*[—–-]\s*ai[- ]generated(\s+quiz)?\s*$/i, '')
    .replace(/\s*\(\s*(ai[- ]generated|imported)[^)]*\)\s*$/i, '')
    .trim() || 'Untitled quiz';

const cleanDescription = (desc = '', title = '') => {
  const d = (desc || '').trim();
  if (!d) return '';
  if (AI_TEXT.test(d)) return '';
  if (title && d.toLowerCase() === cleanTitle(title).toLowerCase()) return ''; // old imports copied the title here
  if (title && d.toLowerCase() === title.trim().toLowerCase()) return '';
  return d;
};

// Strip every admin-only / authoring field from a quiz before a student sees it.
function studentQuiz(q) {
  if (!q) return q;
  const o = typeof q.toObject === 'function' ? q.toObject() : { ...q };
  const rawTitle = o.title;
  delete o.internalNotes;
  delete o.createdBy;
  delete o.__v;
  if (o.source === 'ai_generated') o.source = 'manual';
  o.title = cleanTitle(rawTitle);
  o.description = cleanDescription(o.description, rawTitle);
  return o;
}

module.exports = { studentQuiz, cleanTitle, cleanDescription };
