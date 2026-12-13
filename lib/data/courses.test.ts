import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import { createCourse } from "./courses";

// Data-layer tests for the admin side, against a fresh, empty database (see vitest.config.ts): each test
// makes its own people and courses, with values it sets itself (T4). Helpers copied from learning.test.ts.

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

type Row = { position: number; correctOption: number; option4?: string | null };

async function insertQuestion(courseId: number, row: Row) {
  const option4 = row.option4 === undefined ? "Option D" : row.option4;
  await sql`
    insert into exam_questions (course_id, position, question, option_1, option_2, option_3, option_4, correct_option)
    values (${courseId}, ${row.position}, 'Which exit is nearest?', 'Option A', 'Option B', 'Option C', ${option4},
            ${row.correctOption})`;
}

async function questionCount(courseId: number) {
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from exam_questions where course_id = ${courseId}`;
  return count;
}

async function completion(score: number | null) {
  const courseId = await draftCourse("Scored course");
  const learner = await person("learner");
  await sql`insert into course_completions (course_id, learner_id, score_percent) values (${courseId}, ${learner}, ${score})`;
  const [row] = await sql<{ score: number | null }[]>`
    select score_percent as score from course_completions where course_id = ${courseId} and learner_id = ${learner}`;
  return row.score;
}

async function completionCount(score: number) {
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from course_completions where score_percent = ${score}`;
  return count;
}

describe("exam_questions table", () => {
  // Allowed: the first and last positions. Checks that the table stores questions at positions 1 and 5 (AC-2).
  it("AC-2 · stores questions at positions 1 and 5", async () => {
    const course = await draftCourse("Positions 1 and 5");
    await insertQuestion(course, { position: 1, correctOption: 2 });
    await insertQuestion(course, { position: 5, correctOption: 2 });
    expect(await questionCount(course)).toBe(2);
  });

  // Refused: positions 0 and 6. Checks that the table refuses a question outside 1 to 5 and stores nothing (AC-2).
  it("AC-2 · refuses a question at position 0 or 6", async () => {
    const course = await draftCourse("Positions 0 and 6");
    await expect(insertQuestion(course, { position: 0, correctOption: 2 })).rejects.toThrow(/check constraint/);
    await expect(insertQuestion(course, { position: 6, correctOption: 2 })).rejects.toThrow(/check constraint/);
    expect(await questionCount(course)).toBe(0);
  });

  // Refused: two questions at one position. Checks that the table keeps one question per position per course (AC-2).
  it("AC-2 · refuses a second question at the same position", async () => {
    const course = await draftCourse("Same position twice");
    await insertQuestion(course, { position: 3, correctOption: 2 });
    await expect(insertQuestion(course, { position: 3, correctOption: 1 })).rejects.toThrow(/unique/);
    expect(await questionCount(course)).toBe(1);
  });

  // Allowed: correct options 1 and 4. Checks that the table stores either end of the option range (AC-3).
  it("AC-3 · stores correct options 1 and 4", async () => {
    const course = await draftCourse("Correct 1 and 4");
    await insertQuestion(course, { position: 1, correctOption: 1 });
    await insertQuestion(course, { position: 2, correctOption: 4 });
    expect(await questionCount(course)).toBe(2);
  });

  // Refused: correct options 0 and 5. Checks that the table refuses a correct option outside 1 to 4 and stores nothing (AC-3).
  it("AC-3 · refuses correct option 0 or 5", async () => {
    const course = await draftCourse("Correct 0 and 5");
    await expect(insertQuestion(course, { position: 1, correctOption: 0 })).rejects.toThrow(/check constraint/);
    await expect(insertQuestion(course, { position: 1, correctOption: 5 })).rejects.toThrow(/check constraint/);
    expect(await questionCount(course)).toBe(0);
  });

  // Refused: a missing fourth option. Checks that the table needs all four options and stores nothing (AC-3).
  it("AC-3 · refuses a question with a missing option", async () => {
    const course = await draftCourse("Missing option");
    await expect(insertQuestion(course, { position: 1, correctOption: 1, option4: null })).rejects.toThrow(/null/);
    expect(await questionCount(course)).toBe(0);
  });

  // Allowed: deleting a course. Checks that its questions go with it.
  it("deletes a course's questions with the course", async () => {
    const course = await draftCourse("Deleted with questions");
    await insertQuestion(course, { position: 1, correctOption: 1 });
    await sql`delete from courses where id = ${course}`;
    expect(await questionCount(course)).toBe(0);
  });
});

describe("course_completions.score_percent", () => {
  // Allowed: scores 0 and 100, and no score. Checks that a completion stores either end of the range, or none.
  it("stores scores 0 and 100, and no score", async () => {
    expect(await completion(0)).toBe(0);
    expect(await completion(100)).toBe(100);
    expect(await completion(null)).toBeNull();
  });

  // Refused: scores -1 and 101. Checks that a completion outside 0 to 100 is refused and nothing is stored.
  it("refuses scores -1 and 101", async () => {
    await expect(completion(-1)).rejects.toThrow(/check constraint/);
    await expect(completion(101)).rejects.toThrow(/check constraint/);
    expect(await completionCount(-1)).toBe(0);
    expect(await completionCount(101)).toBe(0);
  });
});
