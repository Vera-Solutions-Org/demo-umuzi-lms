import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import type { ExamQuestionInput } from "@/lib/domain/exam";
import { createCourse, getExamForAdmin, saveExam } from "./courses";

// Admin-side data tests against a fresh, empty database: each test makes its own people and courses (T4).
// Helpers copied from learning.test.ts.

let n = 0;
async function person(role: "admin" | "learner") {
  n++;
  const [row] = await sql<{ id: number }[]>`
    insert into people (full_name, email, role)
    values (${`Test ${role} ${n}`}, ${`test-${role}-${n}-${Date.now()}@example.org`}, ${role})
    returning id`;
  return row.id;
}

async function draftCourse(title: string) {
  const admin = await person("admin");
  return createCourse({ title, summary: "", createdBy: admin });
}

function question(label: string, correctOption: number): ExamQuestionInput {
  return { prompt: `${label}?`, options: [`${label} A`, `${label} B`, `${label} C`, `${label} D`], correctOption };
}

async function questionCount(courseId: number) {
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from exam_questions where course_id = ${courseId}`;
  return count;
}

describe("saveExam", () => {
  it("AC-1 · saves an exam and reads it back", async () => {
    const course = await draftCourse("Exam saved");

    const result = await saveExam(course, [question("First", 2), question("Second", 0), question("Third", 3)]);
    expect(result).toEqual({ ok: true });

    const exam = await getExamForAdmin(course);
    expect(exam.map((q) => [q.position, q.prompt, q.options, q.correctOption])).toEqual([
      [1, "First?", ["First A", "First B", "First C", "First D"], 2],
      [2, "Second?", ["Second A", "Second B", "Second C", "Second D"], 0],
      [3, "Third?", ["Third A", "Third B", "Third C", "Third D"], 3],
    ]);
  });

  it("AC-1 · saving again replaces the old questions", async () => {
    const course = await draftCourse("Exam replaced");
    await saveExam(course, [question("Old one", 0), question("Old two", 1)]);

    const result = await saveExam(course, [question("New", 3)]);
    expect(result).toEqual({ ok: true });

    const exam = await getExamForAdmin(course);
    expect(exam.map((q) => [q.position, q.prompt, q.correctOption])).toEqual([[1, "New?", 3]]);
  });

  it("AC-2 · saves an exam of five questions", async () => {
    const course = await draftCourse("Five questions");
    const five = [1, 2, 3, 4, 5].map((i) => question(`Q${i}`, i % 4));

    expect(await saveExam(course, five)).toEqual({ ok: true });
    expect(await questionCount(course)).toBe(5);
  });

  it("AC-2 · refuses six questions and keeps the old exam", async () => {
    const course = await draftCourse("Six questions");
    await saveExam(course, [question("Kept", 1)]);
    const six = [1, 2, 3, 4, 5, 6].map((i) => question(`Q${i}`, 0));

    const result = await saveExam(course, six);
    expect(result).toEqual({ ok: false, reason: "An exam has at most 5 questions." });

    const exam = await getExamForAdmin(course);
    expect(exam.map((q) => [q.prompt, q.correctOption])).toEqual([["Kept?", 1]]);
  });

  it("AC-3 · refuses a blank option and stores nothing", async () => {
    const course = await draftCourse("Blank option");
    const blank = { prompt: "Which?", options: ["A", " ", "C", "D"], correctOption: 0 };

    const result = await saveExam(course, [blank]);
    expect(result).toEqual({ ok: false, reason: "Question 1, option 2 can't be blank." });
    expect(await questionCount(course)).toBe(0);
  });

  it("refuses a course that doesn't exist", async () => {
    const result = await saveExam(999_999, [question("Nowhere", 0)]);
    expect(result).toEqual({ ok: false, reason: "Course not found." });
    expect(await questionCount(999_999)).toBe(0);
  });
});

describe("exam_questions constraints", () => {
  // The database holds the rules too, so a write that skips validateExam still can't store a broken question (TQ1).
  async function insert(courseId: number, position: number, options: string[], correctOption: number) {
    await sql`
      insert into exam_questions (course_id, position, prompt, options, correct_option)
      values (${courseId}, ${position}, ${"Q?"}, ${options}, ${correctOption})`;
  }

  it("AC-3 · the database refuses a question without exactly four options", async () => {
    const course = await draftCourse("Three options in the database");
    await expect(insert(course, 1, ["A", "B", "C"], 0)).rejects.toThrow(/check constraint/);
    await expect(insert(course, 1, ["A", "B", "C", "D", "E"], 0)).rejects.toThrow(/check constraint/);
    expect(await questionCount(course)).toBe(0);
  });

  it("AC-3 · the database refuses a correct option outside the four", async () => {
    const course = await draftCourse("Correct option in the database");
    await expect(insert(course, 1, ["A", "B", "C", "D"], 4)).rejects.toThrow(/check constraint/);
    await expect(insert(course, 1, ["A", "B", "C", "D"], -1)).rejects.toThrow(/check constraint/);
    await insert(course, 1, ["A", "B", "C", "D"], 3);
    expect(await questionCount(course)).toBe(1);
  });

  it("the database refuses two questions at the same position", async () => {
    const course = await draftCourse("Same position");
    await insert(course, 1, ["A", "B", "C", "D"], 0);
    await expect(insert(course, 1, ["A", "B", "C", "D"], 1)).rejects.toThrow(/unique/);
    expect(await questionCount(course)).toBe(1);
  });

  // Options that a string[] can't express: an empty list and an empty (null) slot. Cast so Postgres knows the type.
  async function insertRaw(courseId: number, options: (string | null)[]) {
    await sql`
      insert into exam_questions (course_id, position, prompt, options, correct_option)
      values (${courseId}, ${1}, ${"Q?"}, ${options}::text[], ${0})`;
  }

  it("AC-3 · the database refuses a question with an empty option list", async () => {
    const course = await draftCourse("Empty option list in the database");
    await expect(insertRaw(course, [])).rejects.toThrow(/check constraint/);
    expect(await questionCount(course)).toBe(0);
  });

  it("AC-3 · the database refuses a question with an empty option slot", async () => {
    const course = await draftCourse("Empty option slot in the database");
    await expect(insertRaw(course, ["A", null, "C", "D"])).rejects.toThrow(/check constraint/);
    expect(await questionCount(course)).toBe(0);

    await insertRaw(course, ["A", "B", "C", "D"]);
    expect(await questionCount(course)).toBe(1);
  });
});
