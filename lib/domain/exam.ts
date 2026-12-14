// Exam rules. Pure functions, no database, so they're quick to test.

import type { RuleResult } from "./course";

export const MIN_QUESTIONS = 1;
export const MAX_QUESTIONS = 5;
export const OPTIONS_PER_QUESTION = 4;
export const MAX_PROMPT_LENGTH = 300;
export const MAX_OPTION_LENGTH = 150;

export type ExamOptionInput = { text: string; correct: boolean };
export type ExamQuestionInput = { prompt: string; options: ExamOptionInput[] };

/** An exam is valid with one to five questions, each with four filled-in options and exactly one correct. */
export function validateExam(questions: ExamQuestionInput[]): RuleResult {
  if (questions.length < MIN_QUESTIONS || questions.length > MAX_QUESTIONS) {
    return { ok: false, reason: `An exam needs between ${MIN_QUESTIONS} and ${MAX_QUESTIONS} questions.` };
  }

  for (const [i, q] of questions.entries()) {
    const n = i + 1;
    const prompt = q.prompt.trim();
    if (prompt === "") return { ok: false, reason: `Question ${n} needs its question text.` };
    if (prompt.length > MAX_PROMPT_LENGTH) {
      return { ok: false, reason: `Question ${n} is too long: at most ${MAX_PROMPT_LENGTH} characters.` };
    }

    if (q.options.length !== OPTIONS_PER_QUESTION) {
      return { ok: false, reason: `Question ${n} needs exactly ${OPTIONS_PER_QUESTION} options.` };
    }
    for (const [j, option] of q.options.entries()) {
      const text = option.text.trim();
      if (text === "") return { ok: false, reason: `Question ${n}, option ${j + 1} is empty.` };
      if (text.length > MAX_OPTION_LENGTH) {
        return { ok: false, reason: `Question ${n}, option ${j + 1} is too long: at most ${MAX_OPTION_LENGTH} characters.` };
      }
    }

    if (q.options.filter((o) => o.correct).length !== 1) {
      return { ok: false, reason: `Question ${n} needs exactly one correct option.` };
    }
  }

  return { ok: true };
}
