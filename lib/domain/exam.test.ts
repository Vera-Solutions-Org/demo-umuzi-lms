import { describe, expect, it } from "vitest";
import { validateExam, type ExamQuestionInput } from "./exam";

function question(overrides: Partial<ExamQuestionInput> = {}): ExamQuestionInput {
  return {
    prompt: "Who do you call first when a volunteer is hurt?",
    options: ["The site lead", "A friend", "Nobody", "The newsletter"],
    correctOption: 0,
    ...overrides,
  };
}

function questions(count: number): ExamQuestionInput[] {
  return Array.from({ length: count }, (_, i) => question({ prompt: `Question ${i + 1}` }));
}

describe("validateExam", () => {
  it("AC-2 · accepts one question", () => {
    expect(validateExam(questions(1))).toEqual({ ok: true });
  });

  it("AC-2 · accepts five questions", () => {
    expect(validateExam(questions(5))).toEqual({ ok: true });
  });

  it("AC-2 · refuses an exam with no questions", () => {
    expect(validateExam([])).toEqual({ ok: false, reason: "Add at least one question." });
  });

  it("AC-2 · refuses six questions", () => {
    expect(validateExam(questions(6))).toEqual({ ok: false, reason: "An exam has at most 5 questions." });
  });

  it("AC-3 · refuses a question with three options", () => {
    const result = validateExam([question({ options: ["A", "B", "C"] })]);
    expect(result).toEqual({ ok: false, reason: "Question 1 needs exactly 4 options." });
  });

  it("AC-3 · refuses a question with five options", () => {
    const result = validateExam([question({ options: ["A", "B", "C", "D", "E"] })]);
    expect(result).toEqual({ ok: false, reason: "Question 1 needs exactly 4 options." });
  });

  it("AC-3 · refuses a blank option", () => {
    const result = validateExam([question(), question({ options: ["A", "   ", "C", "D"] })]);
    expect(result).toEqual({ ok: false, reason: "Question 2, option 2 can't be blank." });
  });

  it("AC-3 · refuses a question with no correct option picked", () => {
    const result = validateExam([question({ correctOption: null })]);
    expect(result).toEqual({ ok: false, reason: "Pick the correct option for question 1." });
  });

  it("AC-3 · refuses a correct option that isn't one of the four", () => {
    for (const correctOption of [-1, 4, 1.5]) {
      expect(validateExam([question({ correctOption })])).toEqual({
        ok: false,
        reason: "Pick the correct option for question 1.",
      });
    }
  });

  it("accepts each of the four options as the correct one", () => {
    for (const correctOption of [0, 1, 2, 3]) {
      expect(validateExam([question({ correctOption })])).toEqual({ ok: true });
    }
  });

  it("refuses a blank question", () => {
    expect(validateExam([question({ prompt: "  " })])).toEqual({ ok: false, reason: "Question 1 can't be blank." });
  });

  it("accepts a question of 300 characters and refuses 301", () => {
    expect(validateExam([question({ prompt: "q".repeat(300) })])).toEqual({ ok: true });
    expect(validateExam([question({ prompt: "q".repeat(301) })])).toEqual({
      ok: false,
      reason: "Question 1 is longer than 300 characters.",
    });
  });

  it("accepts an option of 300 characters and refuses 301", () => {
    expect(validateExam([question({ options: ["o".repeat(300), "B", "C", "D"] })])).toEqual({ ok: true });
    expect(validateExam([question({ options: ["B", "C", "D", "o".repeat(301)] })])).toEqual({
      ok: false,
      reason: "Question 1, option 4 is longer than 300 characters.",
    });
  });
});
