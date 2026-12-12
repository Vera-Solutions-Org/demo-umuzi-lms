// Exam rules. Pure functions, no database, so they're quick to test.
import type { RuleResult } from "./course";

export const MAX_QUESTIONS = 5;
export const OPTIONS_PER_QUESTION = 4;
export const MAX_TEXT_LENGTH = 300;

/** One question as an admin writes it: four options, and the number (0–3) of the correct one. */
export type ExamQuestionInput = {
  prompt: string;
  options: string[];
  correctOption: number | null;
};

/** A whole exam: one to five questions, each with four filled-in options and exactly one correct (AC-2, AC-3). */
export function validateExam(questions: ExamQuestionInput[]): RuleResult {
  if (questions.length < 1) return { ok: false, reason: "Add at least one question." };
  if (questions.length > MAX_QUESTIONS) {
    return { ok: false, reason: `An exam has at most ${MAX_QUESTIONS} questions.` };
  }

  for (const [i, q] of questions.entries()) {
    const n = i + 1;
    if (q.prompt.trim() === "") return { ok: false, reason: `Question ${n} can't be blank.` };
    if (q.prompt.length > MAX_TEXT_LENGTH) {
      return { ok: false, reason: `Question ${n} is longer than ${MAX_TEXT_LENGTH} characters.` };
    }
    if (q.options.length !== OPTIONS_PER_QUESTION) {
      return { ok: false, reason: `Question ${n} needs exactly ${OPTIONS_PER_QUESTION} options.` };
    }
    for (const [j, option] of q.options.entries()) {
      if (option.trim() === "") return { ok: false, reason: `Question ${n}, option ${j + 1} can't be blank.` };
      if (option.length > MAX_TEXT_LENGTH) {
        return { ok: false, reason: `Question ${n}, option ${j + 1} is longer than ${MAX_TEXT_LENGTH} characters.` };
      }
    }
    const c = q.correctOption;
    if (c === null || !Number.isInteger(c) || c < 0 || c >= OPTIONS_PER_QUESTION) {
      return { ok: false, reason: `Pick the correct option for question ${n}.` };
    }
  }

  return { ok: true };
}
