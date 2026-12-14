import { describe, expect, it } from "vitest";
import { scorePercent, validateExam, type ExamQuestionInput } from "./exam";

// Test data: a valid question, with a way to vary one thing at a time.
function question(overrides: Partial<ExamQuestionInput> = {}): ExamQuestionInput {
  return {
    prompt: "Who signs the volunteer sheet?",
    options: [
      { text: "The shift lead", correct: true },
      { text: "A passer-by", correct: false },
      { text: "Nobody", correct: false },
      { text: "The treasurer", correct: false },
    ],
    ...overrides,
  };
}

function options(correctFlags: boolean[]) {
  return correctFlags.map((correct, i) => ({ text: `Option ${i + 1}`, correct }));
}

function refused(result: ReturnType<typeof validateExam>) {
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.reason.length).toBeGreaterThan(0);
}

describe("validateExam", () => {
  describe("AC-2 · number of questions", () => {
    // Allowed: one question, the lower limit. Checks that validateExam accepts it (AC-2).
    it("AC-2 · accepts an exam with one question", () => {
      expect(validateExam([question()])).toEqual({ ok: true });
    });

    // Limit: five questions, the upper limit. Checks that validateExam accepts it (AC-2).
    it("AC-2 · accepts an exam with five questions", () => {
      expect(validateExam(Array.from({ length: 5 }, () => question()))).toEqual({ ok: true });
    });

    // Refused: no questions. Checks that validateExam rejects an empty exam with a reason (AC-2).
    it("AC-2 · refuses an exam with no questions", () => {
      refused(validateExam([]));
    });

    // Refused: a sixth question. Checks that validateExam rejects it with a reason (AC-2).
    it("AC-2 · refuses an exam with six questions", () => {
      refused(validateExam(Array.from({ length: 6 }, () => question())));
    });
  });

  describe("AC-3 · options and the correct one", () => {
    // Allowed: four options, exactly one correct. Checks that validateExam accepts the question (AC-3).
    it("AC-3 · accepts four options with exactly one correct", () => {
      expect(validateExam([question({ options: options([false, false, true, false]) })])).toEqual({ ok: true });
    });

    // Refused: three options. Checks that validateExam rejects the question with a reason (AC-3).
    it("AC-3 · refuses a question with three options", () => {
      refused(validateExam([question({ options: options([true, false, false]) })]));
    });

    // Refused: five options. Checks that validateExam rejects the question with a reason (AC-3).
    it("AC-3 · refuses a question with five options", () => {
      refused(validateExam([question({ options: options([true, false, false, false, false]) })]));
    });

    // Refused: no option marked correct. Checks that validateExam rejects the question with a reason (AC-3).
    it("AC-3 · refuses a question with no correct option", () => {
      refused(validateExam([question({ options: options([false, false, false, false]) })]));
    });

    // Refused: two options marked correct. Checks that validateExam rejects the question with a reason (AC-3).
    it("AC-3 · refuses a question with two correct options", () => {
      refused(validateExam([question({ options: options([true, true, false, false]) })]));
    });

    // Refused: one bad question among good ones. Checks that validateExam rejects the whole exam (AC-3).
    it("AC-3 · refuses the exam when only the second question is broken", () => {
      refused(validateExam([question(), question({ options: options([false, false, false, false]) })]));
    });
  });

  describe("text of questions and options", () => {
    // Refused: a blank question. Checks that validateExam rejects it, whitespace counting as blank (AC-2).
    it("refuses a blank question text", () => {
      refused(validateExam([question({ prompt: "" })]));
      refused(validateExam([question({ prompt: "   " })]));
    });

    // Refused: a blank option. Checks that validateExam rejects it, whitespace counting as blank (AC-3).
    it("refuses a blank option text", () => {
      const blank = options([true, false, false, false]);
      blank[2].text = "";
      refused(validateExam([question({ options: blank })]));
      blank[2].text = "  ";
      refused(validateExam([question({ options: blank })]));
    });

    // Limit: a question of 300 characters is accepted, 301 refused. Checks validateExam on both sides.
    it("accepts a 300-character question and refuses 301", () => {
      expect(validateExam([question({ prompt: "q".repeat(300) })])).toEqual({ ok: true });
      refused(validateExam([question({ prompt: "q".repeat(301) })]));
    });

    // Limit: an option of 150 characters is accepted, 151 refused. Checks validateExam on both sides.
    it("accepts a 150-character option and refuses 151", () => {
      const ok = options([true, false, false, false]);
      ok[0].text = "o".repeat(150);
      expect(validateExam([question({ options: ok })])).toEqual({ ok: true });
      const tooLong = options([true, false, false, false]);
      tooLong[3].text = "o".repeat(151);
      refused(validateExam([question({ options: tooLong })]));
    });
  });
});

describe("scorePercent", () => {
  // Allowed: no answer right. Checks that scorePercent gives 0 (AC-7).
  it("AC-7 · scores 0 of 5 as 0%", () => {
    expect(scorePercent(0, 5)).toBe(0);
  });

  // Allowed: a third and two thirds. Checks that scorePercent rounds to the nearest whole percent (AC-7).
  it("AC-7 · rounds 1 of 3 to 33% and 2 of 3 to 67%", () => {
    expect(scorePercent(1, 3)).toBe(33);
    expect(scorePercent(2, 3)).toBe(67);
  });

  // Limit: exactly a half percent (12.5%). Checks that scorePercent rounds a half up (AC-7).
  it("AC-7 · rounds 1 of 8 up to 13%", () => {
    expect(scorePercent(1, 8)).toBe(13);
  });

  // Limit: every answer right, on a five-question and a one-question exam. Checks that scorePercent gives 100 (AC-7).
  it("AC-7 · scores a full mark as 100%", () => {
    expect(scorePercent(5, 5)).toBe(100);
    expect(scorePercent(1, 1)).toBe(100);
  });

  // Refused: an exam with no questions. Checks that scorePercent gives no score instead of dividing by zero (AC-7).
  it("AC-7 · gives no score for zero questions", () => {
    expect(scorePercent(0, 0)).toBeNull();
  });

  // Refused: more correct answers than questions, or negative or fractional counts. Checks that scorePercent gives no score (AC-7).
  it("AC-7 · gives no score for counts that can't happen", () => {
    expect(scorePercent(6, 5)).toBeNull();
    expect(scorePercent(-1, 5)).toBeNull();
    expect(scorePercent(1.5, 5)).toBeNull();
    expect(scorePercent(1, 2.5)).toBeNull();
  });
});
