import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import type { ExamQuestionInput } from "@/lib/domain/exam";
import { addPage, createCourse, saveExam, setCourseStatus } from "./courses";

// Data-layer tests: each test makes its own people and courses (T4). Helpers copied from learning.test.ts.

let n = 0;
async function admin() {
  n++;
  const [row] = await sql<{ id: number }[]>`
    insert into people (full_name, email, role)
    values (${`Test admin ${n}`}, ${`test-admin-${n}-${Date.now()}@example.org`}, 'admin')
    returning id`;
  return row.id;
}

async function draftCourse(title: string) {
  return createCourse({ title, summary: "", createdBy: await admin() });
}

async function liveCourse(title: string) {
  const id = await draftCourse(title);
  await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
  expect((await setCourseStatus(id, "live")).ok).toBe(true);
  return id;
}

// A valid question whose text says which one it is, so a test can tell the old exam from the new.
function question(label: string, overrides: Partial<ExamQuestionInput> = {}): ExamQuestionInput {
  return {
    prompt: `Question ${label}`,
    options: [
      { text: `${label} a`, correct: false },
      { text: `${label} b`, correct: false },
      { text: `${label} c`, correct: true },
      { text: `${label} d`, correct: false },
    ],
    ...overrides,
  };
}

async function storedExam(courseId: number) {
  return sql<{ position: number; prompt: string; options: string[]; correctOption: number }[]>`
    select position, prompt, options, correct_option as "correctOption"
    from exam_questions where course_id = ${courseId} order by position`;
}

describe("saveExam", () => {
  // Allowed: a valid three-question exam. Checks that saveExam stores it and it reads back in the order written (AC-1).
  it("AC-1 · saves an exam and reads it back in order", async () => {
    const course = await draftCourse("Save three");

    const result = await saveExam(course, [question("one"), question("two"), question("three")]);

    expect(result).toEqual({ ok: true });
    const stored = await storedExam(course);
    expect(stored.map((q) => q.prompt)).toEqual(["Question one", "Question two", "Question three"]);
    expect(stored.map((q) => q.position)).toEqual([1, 2, 3]);
    expect(stored[0].options).toEqual(["one a", "one b", "one c", "one d"]);
    expect(stored[0].correctOption).toBe(2);
  });

  // Allowed: saving a second time. Checks that saveExam replaces the old questions with the new ones (AC-1).
  it("AC-1 · saving again replaces the old questions", async () => {
    const course = await draftCourse("Replace");
    await saveExam(course, [question("old one"), question("old two"), question("old three")]);

    const result = await saveExam(course, [question("new one")]);

    expect(result).toEqual({ ok: true });
    expect((await storedExam(course)).map((q) => q.prompt)).toEqual(["Question new one"]);
  });

  // Allowed: text with spaces around it. Checks that saveExam stores the trimmed text (AC-1).
  it("AC-1 · stores the text trimmed", async () => {
    const course = await draftCourse("Trimmed");
    const padded = question("pad", {
      prompt: "  Padded question  ",
      options: [
        { text: " a ", correct: true },
        { text: " b ", correct: false },
        { text: " c ", correct: false },
        { text: " d ", correct: false },
      ],
    });

    expect(await saveExam(course, [padded])).toEqual({ ok: true });

    const [stored] = await storedExam(course);
    expect(stored.prompt).toBe("Padded question");
    expect(stored.options).toEqual(["a", "b", "c", "d"]);
    expect(stored.correctOption).toBe(0);
  });

  // Limit: five questions are accepted, six refused with the old exam kept. Checks saveExam on both sides (AC-2).
  it("AC-2 · accepts five questions and refuses six, keeping the stored exam", async () => {
    const course = await draftCourse("Five and six");
    const five = ["1", "2", "3", "4", "5"].map((l) => question(l));
    expect(await saveExam(course, five)).toEqual({ ok: true });

    const result = await saveExam(course, [...five, question("6")]);

    expect(result.ok).toBe(false);
    expect((await storedExam(course)).map((q) => q.prompt)).toEqual(five.map((q) => q.prompt));
  });

  // Refused: no questions on a Live course. Checks that saveExam refuses and the stored exam stays (AC-2).
  it("AC-2 · refuses saving no questions on a Live course, so its exam stays", async () => {
    const course = await liveCourse("Live keeps exam");
    await saveExam(course, [question("kept")]);

    const result = await saveExam(course, []);

    expect(result.ok).toBe(false);
    expect((await storedExam(course)).map((q) => q.prompt)).toEqual(["Question kept"]);
  });

  // Refused: a question with two correct options. Checks that saveExam refuses it and the stored exam is unchanged (AC-3).
  it("AC-3 · refuses a question with two correct options and stores nothing", async () => {
    const course = await draftCourse("Two correct");
    await saveExam(course, [question("kept")]);
    const twoCorrect = question("bad", {
      options: [
        { text: "a", correct: true },
        { text: "b", correct: true },
        { text: "c", correct: false },
        { text: "d", correct: false },
      ],
    });

    const result = await saveExam(course, [question("fine"), twoCorrect]);

    expect(result.ok).toBe(false);
    expect((await storedExam(course)).map((q) => q.prompt)).toEqual(["Question kept"]);
  });

  // Refused: a question with three options. Checks that saveExam refuses it and the stored exam is unchanged (AC-3).
  it("AC-3 · refuses a question with three options and stores nothing", async () => {
    const course = await draftCourse("Three options");
    await saveExam(course, [question("kept")]);
    const threeOptions = question("bad", {
      options: [
        { text: "a", correct: true },
        { text: "b", correct: false },
        { text: "c", correct: false },
      ],
    });

    const result = await saveExam(course, [threeOptions]);

    expect(result.ok).toBe(false);
    expect((await storedExam(course)).map((q) => q.prompt)).toEqual(["Question kept"]);
  });

  // Refused: a course that doesn't exist. Checks that saveExam refuses and stores no question (AC-1).
  it("AC-1 · refuses a course that doesn't exist and stores nothing", async () => {
    const missing = 2_000_000_000;

    const result = await saveExam(missing, [question("orphan")]);

    expect(result.ok).toBe(false);
    expect(await storedExam(missing)).toEqual([]);
  });
});
