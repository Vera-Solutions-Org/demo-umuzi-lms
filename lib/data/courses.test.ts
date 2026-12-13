import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import type { ExamQuestionInput } from "@/lib/domain/exam";
import { addPage, createCourse, getExamForAdmin, saveExam, setCourseStatus } from "./courses";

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

function examQuestion(text: string, correctOption = 1): ExamQuestionInput {
  return { question: text, options: [`${text} A`, `${text} B`, `${text} C`, `${text} D`], correctOption };
}

function exam(count: number): ExamQuestionInput[] {
  return Array.from({ length: count }, (_, i) => examQuestion(`Question ${i + 1}`));
}

describe("saveExam and getExamForAdmin", () => {
  // Allowed: a three-question exam. Checks that saveExam stores it and getExamForAdmin returns it in order, trimmed, correct options included (AC-1).
  it("AC-1 · saves a three-question exam and reads it back in order", async () => {
    const course = await draftCourse("Three questions");
    const result = await saveExam(course, [
      { question: "  Where is the first-aid kit?  ", options: [" Kitchen ", "Office", "Van", "Gate"], correctOption: 3 },
      examQuestion("Who signs the visitor book?", 2),
      examQuestion("When do we lock the gate?", 4),
    ]);
    expect(result).toEqual({ ok: true });
    expect(await getExamForAdmin(course)).toEqual([
      { position: 1, question: "Where is the first-aid kit?", options: ["Kitchen", "Office", "Van", "Gate"], correctOption: 3 },
      { position: 2, ...examQuestion("Who signs the visitor book?", 2) },
      { position: 3, ...examQuestion("When do we lock the gate?", 4) },
    ]);
  });

  // Allowed: a two-question exam over a three-question one. Checks that saveExam replaces the whole exam (AC-1).
  it("AC-1 · saving two questions over three leaves exactly the two", async () => {
    const course = await draftCourse("Replace three with two");
    expect(await saveExam(course, exam(3))).toEqual({ ok: true });
    expect(await saveExam(course, [examQuestion("New first"), examQuestion("New second")])).toEqual({ ok: true });
    expect(await getExamForAdmin(course)).toEqual([
      { position: 1, ...examQuestion("New first") },
      { position: 2, ...examQuestion("New second") },
    ]);
  });

  // Limit: five questions accepted. Checks that saveExam stores the largest exam (AC-2).
  it("AC-2 · saves a five-question exam", async () => {
    const course = await draftCourse("Five questions");
    expect(await saveExam(course, exam(5))).toEqual({ ok: true });
    expect(await questionCount(course)).toBe(5);
  });

  // Refused: a sixth question. Checks that saving an exam rejects it and keeps the stored exam unchanged (AC-2).
  it("AC-2 · refuses six questions and keeps the old exam", async () => {
    const course = await draftCourse("Six questions");
    await saveExam(course, exam(2));
    const before = await getExamForAdmin(course);
    expect(before).toHaveLength(2);
    expect(await saveExam(course, exam(6))).toEqual({ ok: false, reason: "An exam can have at most 5 questions." });
    expect(await getExamForAdmin(course)).toEqual(before);
  });

  // Refused: an empty option. Checks that saving an exam rejects it and keeps the stored exam unchanged (AC-3).
  it("AC-3 · refuses a question with an empty option and keeps the old exam", async () => {
    const course = await draftCourse("Empty option");
    await saveExam(course, exam(2));
    const before = await getExamForAdmin(course);
    expect(before).toHaveLength(2);
    const broken = { ...examQuestion("Broken"), options: ["A", "B", "", "D"] };
    expect(await saveExam(course, [examQuestion("Fine"), broken])).toEqual({
      ok: false,
      reason: "Question 2, option 3 is empty.",
    });
    expect(await getExamForAdmin(course)).toEqual(before);
  });

  // Refused: a course that doesn't exist. Checks that saveExam stores nothing for it.
  it("refuses a course that doesn't exist and stores nothing", async () => {
    const missing = 999_999;
    expect(await saveExam(missing, exam(1))).toEqual({ ok: false, reason: "Course not found." });
    expect(await questionCount(missing)).toBe(0);
  });
});

async function courseWithPage(title: string) {
  const course = await draftCourse(title);
  await addPage(course, { header: "Only page", bodyHtml: "<p>Hello</p>" });
  return course;
}

async function status(courseId: number) {
  const [row] = await sql<{ status: string }[]>`select status from courses where id = ${courseId}`;
  return row.status;
}

describe("going Live needs an exam", () => {
  // Refused: pages but no exam. Checks that setCourseStatus keeps the course Draft and gives the exam reason (AC-4).
  it("AC-4 · a course with pages and no exam stays Draft", async () => {
    const course = await courseWithPage("No exam yet");
    expect(await setCourseStatus(course, "live")).toEqual({ ok: false, reason: "Add an exam before setting the course Live." });
    expect(await status(course)).toBe("draft");
  });

  // Allowed: pages and an exam. Checks that setCourseStatus sets the course Live (AC-4).
  it("AC-4 · a course with pages and an exam goes Live", async () => {
    const course = await courseWithPage("Pages and exam");
    await saveExam(course, exam(1));
    expect(await setCourseStatus(course, "live")).toEqual({ ok: true });
    expect(await status(course)).toBe("live");
  });

  // Refused: an exam but no pages. Checks that setCourseStatus still gives the page reason and keeps the course Draft (AC-4).
  it("AC-4 · a course with an exam but no pages gets the page reason", async () => {
    const course = await draftCourse("Exam, no pages");
    await saveExam(course, exam(2));
    expect(await setCourseStatus(course, "live")).toEqual({
      ok: false,
      reason: "Add at least one page before setting the course Live.",
    });
    expect(await status(course)).toBe("draft");
  });

  // Refused: an empty exam on a Live course. Checks that saveExam keeps the old exam and the course stays Live (AC-4, R6).
  it("AC-4 · saving an empty exam on a Live course is refused and the course stays Live", async () => {
    const course = await courseWithPage("Live, empty save");
    await saveExam(course, exam(2));
    await setCourseStatus(course, "live");
    const before = await getExamForAdmin(course);
    expect((await saveExam(course, [])).ok).toBe(false);
    expect(await getExamForAdmin(course)).toEqual(before);
    expect(await status(course)).toBe("live");
  });

  // Refused: an invalid exam on a Live course. Checks that saveExam keeps the old exam and the course stays Live (AC-4, R6).
  it("AC-4 · saving six questions on a Live course is refused and the course stays Live", async () => {
    const course = await courseWithPage("Live, six questions");
    await saveExam(course, exam(2));
    await setCourseStatus(course, "live");
    const before = await getExamForAdmin(course);
    expect(await saveExam(course, exam(6))).toEqual({ ok: false, reason: "An exam can have at most 5 questions." });
    expect(await getExamForAdmin(course)).toEqual(before);
    expect(await status(course)).toBe("live");
  });

  // Allowed: a valid exam saved over a Live course's exam. Checks that saveExam replaces it and the course stays Live (AC-4).
  it("AC-4 · saving a valid exam on a Live course replaces it and the course stays Live", async () => {
    const course = await courseWithPage("Live, valid save");
    await saveExam(course, exam(2));
    await setCourseStatus(course, "live");
    expect(await saveExam(course, exam(3))).toEqual({ ok: true });
    expect(await getExamForAdmin(course)).toHaveLength(3);
    expect(await status(course)).toBe("live");
  });
});
