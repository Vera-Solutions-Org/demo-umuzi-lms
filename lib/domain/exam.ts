// Exam rules. Pure functions, no database, so they're quick to test.

import type { RuleResult } from "./course";

export const MAX_QUESTIONS = 5;
export const OPTIONS_PER_QUESTION = 4;
export const MAX_QUESTION_LENGTH = 300;
export const MAX_OPTION_LENGTH = 150;

/** One exam question as an admin writes it; correctOption is 1 to 4. */
export type ExamQuestionInput = {
  question: string;
  options: string[];
  correctOption: number;
};

/** Texts are trimmed here and only here, so a blank-only text counts as empty and is never stored padded. */
function trimExam(questions: ExamQuestionInput[]): ExamQuestionInput[] {
  return questions.map((q) => ({
    question: q.question.trim(),
    options: q.options.map((o) => o.trim()),
    correctOption: q.correctOption,
  }));
}

/** An exam is one to five questions, each with four filled-in options and one correct (AC-2, AC-3). */
export function validExam(questions: ExamQuestionInput[]): RuleResult {
  if (questions.length < 1) return { ok: false, reason: "Add at least one question." };
  if (questions.length > MAX_QUESTIONS) {
    return { ok: false, reason: `An exam can have at most ${MAX_QUESTIONS} questions.` };
  }
  for (const [i, q] of trimExam(questions).entries()) {
    const n = i + 1;
    const text = q.question;
    if (!text) return { ok: false, reason: `Question ${n} is empty.` };
    if (text.length > MAX_QUESTION_LENGTH) {
      return { ok: false, reason: `Question ${n} is longer than ${MAX_QUESTION_LENGTH} characters.` };
    }
    if (q.options.length !== OPTIONS_PER_QUESTION) {
      return { ok: false, reason: `Question ${n} needs exactly ${OPTIONS_PER_QUESTION} options.` };
    }
    for (const [j, optionText] of q.options.entries()) {
      if (!optionText) return { ok: false, reason: `Question ${n}, option ${j + 1} is empty.` };
      if (optionText.length > MAX_OPTION_LENGTH) {
        return { ok: false, reason: `Question ${n}, option ${j + 1} is longer than ${MAX_OPTION_LENGTH} characters.` };
      }
    }
    if (!Number.isInteger(q.correctOption) || q.correctOption < 1 || q.correctOption > OPTIONS_PER_QUESTION) {
      return { ok: false, reason: `Question ${n} needs one correct option, from 1 to ${OPTIONS_PER_QUESTION}.` };
    }
  }
  return { ok: true };
}

/** The exam to store: valid by validExam, with every question and option text trimmed. */
export function acceptExam(
  questions: ExamQuestionInput[],
): { ok: true; exam: ExamQuestionInput[] } | { ok: false; reason: string } {
  const check = validExam(questions);
  if (!check.ok) return check;
  return { ok: true, exam: trimExam(questions) };
}

/** The score as a whole percent of right answers, halves rounding up (Q4). Throws for no questions. */
export function examScore(correct: number, total: number): number {
  if (!Number.isInteger(total) || total < 1) throw new RangeError("An exam score needs at least one question.");
  if (!Number.isInteger(correct) || correct < 0 || correct > total) {
    throw new RangeError("Right answers must be between 0 and the number of questions.");
  }
  return Math.round((100 * correct) / total);
}
