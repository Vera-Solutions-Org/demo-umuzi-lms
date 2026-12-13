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

/** An exam is one to five questions, each with four filled-in options and one correct (AC-2, AC-3). */
export function validExam(questions: ExamQuestionInput[]): RuleResult {
  if (questions.length < 1) return { ok: false, reason: "Add at least one question." };
  if (questions.length > MAX_QUESTIONS) {
    return { ok: false, reason: `An exam can have at most ${MAX_QUESTIONS} questions.` };
  }
  for (const [i, q] of questions.entries()) {
    const n = i + 1;
    const text = q.question.trim();
    if (!text) return { ok: false, reason: `Question ${n} is empty.` };
    if (text.length > MAX_QUESTION_LENGTH) {
      return { ok: false, reason: `Question ${n} is longer than ${MAX_QUESTION_LENGTH} characters.` };
    }
    if (q.options.length !== OPTIONS_PER_QUESTION) {
      return { ok: false, reason: `Question ${n} needs exactly ${OPTIONS_PER_QUESTION} options.` };
    }
    for (const [j, option] of q.options.entries()) {
      const optionText = option.trim();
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
