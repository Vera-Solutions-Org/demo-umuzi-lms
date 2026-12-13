import { describe, expect, it } from "vitest";
import { acceptExam, examScore, validExam, type ExamQuestionInput } from "./exam";

function question(overrides: Partial<ExamQuestionInput> = {}): ExamQuestionInput {
  return {
    question: "Who do you call first after an injury on site?",
    options: ["The site lead", "A friend", "Nobody", "The newspaper"],
    correctOption: 1,
    ...overrides,
  };
}

function questions(count: number): ExamQuestionInput[] {
  return Array.from({ length: count }, () => question());
}

describe("validExam", () => {
  // Allowed: the smallest and largest exams. Checks that validExam accepts one and five questions (AC-2).
  it("AC-2 · accepts one question and five questions", () => {
    expect(validExam(questions(1))).toEqual({ ok: true });
    expect(validExam(questions(5))).toEqual({ ok: true });
  });

  // Refused: no questions. Checks that validExam rejects an empty exam with a reason (AC-2).
  it("AC-2 · refuses an exam with no questions", () => {
    expect(validExam([])).toEqual({ ok: false, reason: "Add at least one question." });
  });

  // Refused: a sixth question. Checks that validExam rejects more than five questions with a reason (AC-2).
  it("AC-2 · refuses an exam with six questions", () => {
    expect(validExam(questions(6))).toEqual({ ok: false, reason: "An exam can have at most 5 questions." });
  });

  // Refused: a question with three options. Checks that validExam needs exactly four options (AC-3).
  it("AC-3 · refuses a question with three options", () => {
    const result = validExam([question({ options: ["A", "B", "C"] })]);
    expect(result).toEqual({ ok: false, reason: "Question 1 needs exactly 4 options." });
  });

  // Refused: an empty or blank-only option. Checks that validExam treats trimmed-empty text as missing (AC-3).
  it("AC-3 · refuses an empty option and a blank-only option", () => {
    expect(validExam([question(), question({ options: ["A", "", "C", "D"] })])).toEqual({
      ok: false,
      reason: "Question 2, option 2 is empty.",
    });
    expect(validExam([question({ options: ["A", "B", "C", "   "] })])).toEqual({
      ok: false,
      reason: "Question 1, option 4 is empty.",
    });
  });

  // Refused: a blank-only question text. Checks that validExam needs the question itself filled in.
  it("refuses a blank-only question text", () => {
    expect(validExam([question({ question: "  " })])).toEqual({ ok: false, reason: "Question 1 is empty." });
  });

  // Limit: correct option 1 and 4 accepted, 0, 5 and 2.5 refused. Checks that validExam needs one of the four options marked correct (AC-3).
  it("AC-3 · accepts correct option 1 and 4, refuses 0, 5 and 2.5", () => {
    expect(validExam([question({ correctOption: 1 })])).toEqual({ ok: true });
    expect(validExam([question({ correctOption: 4 })])).toEqual({ ok: true });
    const refused = { ok: false, reason: "Question 1 needs one correct option, from 1 to 4." };
    expect(validExam([question({ correctOption: 0 })])).toEqual(refused);
    expect(validExam([question({ correctOption: 5 })])).toEqual(refused);
    expect(validExam([question({ correctOption: 2.5 })])).toEqual(refused);
  });

  // Limit: question text of 300 characters accepted, 301 refused. Checks the tech design's text-length assumption.
  it("accepts a 300-character question and refuses 301", () => {
    expect(validExam([question({ question: "q".repeat(300) })])).toEqual({ ok: true });
    expect(validExam([question({ question: "q".repeat(301) })])).toEqual({
      ok: false,
      reason: "Question 1 is longer than 300 characters.",
    });
  });

  // Limit: option text of 150 characters accepted, 151 refused. Checks the tech design's text-length assumption.
  it("accepts a 150-character option and refuses 151", () => {
    expect(validExam([question({ options: ["o".repeat(150), "B", "C", "D"] })])).toEqual({ ok: true });
    expect(validExam([question({ options: ["A", "B", "o".repeat(151), "D"] })])).toEqual({
      ok: false,
      reason: "Question 1, option 3 is longer than 150 characters.",
    });
  });
});

describe("acceptExam", () => {
  // Allowed: padded question and option texts. Checks that acceptExam gives back the exam with every text trimmed (AC-3).
  it("AC-3 · gives back a valid exam with its texts trimmed", () => {
    const padded = question({ question: "  Who do you call first?  ", options: [" The site lead ", "A friend ", " Nobody", "The newspaper"] });
    expect(acceptExam([padded, question()])).toEqual({
      ok: true,
      exam: [
        { question: "Who do you call first?", options: ["The site lead", "A friend", "Nobody", "The newspaper"], correctOption: 1 },
        question(),
      ],
    });
  });

  // Refused: a sixth question. Checks that acceptExam gives back validExam's reason and no exam (AC-2).
  it("AC-2 · refuses an invalid exam with the rule's reason and no exam", () => {
    expect(acceptExam(questions(6))).toEqual({ ok: false, reason: "An exam can have at most 5 questions." });
  });
});

describe("examScore", () => {
  // Allowed: whole results. Checks that examScore gives the share of right answers as a percent, every question equal (AC-7).
  it("AC-7 · scores 0 of 1, 1 of 2 and 5 of 5 as 0, 50 and 100", () => {
    expect(examScore(0, 1)).toBe(0);
    expect(examScore(1, 2)).toBe(50);
    expect(examScore(5, 5)).toBe(100);
  });

  // Limit: thirds round to the nearest whole percent. Checks that examScore gives 1 of 3 → 33 and 2 of 3 → 67 (AC-7, Q4).
  it("AC-7 · rounds 1 of 3 to 33 and 2 of 3 to 67", () => {
    expect(examScore(1, 3)).toBe(33);
    expect(examScore(2, 3)).toBe(67);
  });

  // Refused: no questions, or more right than asked. Checks that examScore throws instead of giving a score (AC-7).
  it("AC-7 · refuses 0 of 0 and more right answers than questions", () => {
    expect(() => examScore(0, 0)).toThrow(RangeError);
    expect(() => examScore(4, 3)).toThrow(RangeError);
    expect(() => examScore(-1, 3)).toThrow(RangeError);
  });
});
