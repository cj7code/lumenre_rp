/*
  Grading engine — one function per question type.
  Every grader returns: { isCorrect, isAutoGraded, pointsAwarded, pointsPossible, feedback }
  `feedback` always tells the student the correct answer + explanation when they got it wrong,
  and just the explanation (if any) when they got it right — this powers "instant feedback".
*/

const norm = (s) => (s || '').toString().trim().toLowerCase();

function gradeMcqOrTrueFalse(question, response) {
  const selected = response?.selectedKey;
  const correct = question.correctOptionKeys?.[0];
  const isCorrect = selected != null && selected === correct;
  const correctText =
    question.options?.find((o) => o.key === correct)?.text || correct;

  return buildResult(question, isCorrect, {
    correctAnswerText: correctText,
  });
}

function gradeMultiSelect(question, response) {
  const selected = new Set(response?.selectedKeys || []);
  const correct = new Set(question.correctOptionKeys || []);
  const isCorrect =
    selected.size === correct.size &&
    [...correct].every((k) => selected.has(k));

  const correctText = question.options
    .filter((o) => correct.has(o.key))
    .map((o) => o.text)
    .join(', ');

  return buildResult(question, isCorrect, { correctAnswerText: correctText });
}

function gradeFillBlank(question, response) {
  const given = response?.blankAnswers || [];
  const blanks = question.blanks || [];
  let correctCount = 0;

  blanks.forEach((blank, i) => {
    const answer = norm(given[i]);
    const accepted = (blank.acceptableAnswers || []).map(norm);
    if (accepted.includes(answer)) correctCount += 1;
  });

  const isCorrect = blanks.length > 0 && correctCount === blanks.length;
  // partial credit proportional to blanks answered correctly
  const partialFraction = blanks.length ? correctCount / blanks.length : 0;
  const correctAnswerText = blanks
    .map((b) => b.acceptableAnswers?.[0] || '')
    .join(' | ');

  return buildResult(question, isCorrect, {
    correctAnswerText,
    partialFraction,
  });
}

function gradeMatching(question, response) {
  const given = response?.matches || []; // [{promptKey, optionKey}]
  const correct = question.correctMatches || [];
  const correctMap = new Map(correct.map((m) => [m.promptKey, m.optionKey]));

  let correctCount = 0;
  given.forEach((g) => {
    if (correctMap.get(g.promptKey) === g.optionKey) correctCount += 1;
  });

  const isCorrect = correct.length > 0 && correctCount === correct.length;
  const partialFraction = correct.length ? correctCount / correct.length : 0;

  const correctAnswerText = correct
    .map((m) => {
      const promptText =
        question.matchingPrompts?.find((p) => p.key === m.promptKey)?.text || m.promptKey;
      const optionText =
        question.matchingOptions?.find((o) => o.key === m.optionKey)?.text || m.optionKey;
      return `${promptText} → ${optionText}`;
    })
    .join(' | ');

  return buildResult(question, isCorrect, { correctAnswerText, partialFraction });
}

function gradeEssay(question, response) {
  // Essays are never auto-graded — they exist so students can compare their
  // own written answer against the admin's model answer immediately.
  return {
    isAutoGraded: false,
    isCorrect: undefined,
    pointsAwarded: 0,
    pointsPossible: question.points || 1,
    feedback: question.modelAnswer
      ? `Model answer for self-review: ${question.modelAnswer}`
      : 'No model answer was provided for this question.',
  };
}

function buildResult(question, isCorrect, extra = {}) {
  const pointsPossible = question.points || 1;
  const fraction = extra.partialFraction !== undefined ? extra.partialFraction : isCorrect ? 1 : 0;
  const pointsAwarded = Math.round(pointsPossible * fraction * 100) / 100;

  let feedback = question.explanation ? question.explanation : '';
  if (!isCorrect && extra.correctAnswerText) {
    feedback = `Correct answer: ${extra.correctAnswerText}. ${feedback}`.trim();
  }

  return {
    isAutoGraded: true,
    isCorrect,
    pointsAwarded,
    pointsPossible,
    feedback: feedback || (isCorrect ? 'Correct!' : 'Not quite — review the correct answer above.'),
  };
}

function gradeAnswer(question, response) {
  switch (question.type) {
    case 'mcq':
    case 'true_false':
      return gradeMcqOrTrueFalse(question, response);
    case 'multi_select':
      return gradeMultiSelect(question, response);
    case 'fill_blank':
      return gradeFillBlank(question, response);
    case 'matching':
      return gradeMatching(question, response);
    case 'essay':
      return gradeEssay(question, response);
    default:
      throw new Error(`Unsupported question type: ${question.type}`);
  }
}

module.exports = { gradeAnswer };
