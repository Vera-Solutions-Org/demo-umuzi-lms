import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import { addPage, createCourse, saveExam, setCourseStatus } from "./courses";
import { completeCourse, getLiveCourse, submitExam } from "./learning";

// Data-layer tests run against a fresh, empty database (see vitest.config.ts): each test makes its own
// people and courses, with values it sets itself (T4). Copy this file's helpers for new data tests.

let n = 0;
async function person(role: "admin" | "learner") {
  n++;
  const [row] = await sql<{ id: number }[]>`
    insert into people (full_name, email, role)
    values (${`Test ${role} ${n}`}, ${`test-${role}-${n}-${Date.now()}@example.org`}, ${role})
    returning id`;
  return row.id;
}

async function liveCourse(title: string) {
  const admin = await person("admin");
  const id = await createCourse({ title, summary: "", createdBy: admin });
  await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
  await saveExam(id, [{ question: "Which exit is nearest?", options: ["Front", "Back", "Side", "Roof"], correctOption: 1 }]);
  const result = await setCourseStatus(id, "live");
  expect(result.ok).toBe(true);
  const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
  return { id, slug };
}

describe("completeCourse", () => {
  it("records one completion even when called twice (R9)", async () => {
    const course = await liveCourse("Completion twice");
    const learner = await person("learner");

    expect(await completeCourse(course.slug, learner)).toBe(true);
    expect(await completeCourse(course.slug, learner)).toBe(true);

    const [{ count }] = await sql<{ count: number }[]>`
      select count(*)::int as count from course_completions where course_id = ${course.id} and learner_id = ${learner}`;
    expect(count).toBe(1);
  });

  it("refuses a course that isn't Live (R5, R7)", async () => {
    const admin = await person("admin");
    const draft = await createCourse({ title: "Still a draft", summary: "", createdBy: admin });
    const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${draft}`;
    const learner = await person("learner");

    expect(await completeCourse(slug, learner)).toBe(false);
    expect(await getLiveCourse(slug, learner)).toBeNull();
  });
});

async function draftCourseWithExam(title: string) {
  const admin = await person("admin");
  const id = await createCourse({ title, summary: "", createdBy: admin });
  await addPage(id, { header: "Only page", bodyHtml: "<p>Hello</p>" });
  await saveExam(id, [{ question: "Which exit is nearest?", options: ["Front", "Back", "Side", "Roof"], correctOption: 1 }]);
  const [{ slug }] = await sql<{ slug: string }[]>`select slug from courses where id = ${id}`;
  return { id, slug };
}

async function storedCompletion(courseId: number, learnerId: number, score: number | null) {
  await sql`insert into course_completions (course_id, learner_id, score_percent) values (${courseId}, ${learnerId}, ${score})`;
}

describe("getLiveCourse: exam and score", () => {
  // Allowed: a Live course with three questions. Checks that getLiveCourse returns them in order, with options and no correct option (AC-5, R8).
  it("AC-5 · returns a Live course's questions in order with their options and no correct option", async () => {
    const course = await liveCourse("Exam for the learner");
    await saveExam(course.id, [
      { question: "Where is the first-aid kit?", options: ["Kitchen", "Office", "Van", "Gate"], correctOption: 3 },
      { question: "Who signs visitors in?", options: ["Anyone", "The lead", "Nobody", "A visitor"], correctOption: 2 },
      { question: "When is the gate locked?", options: ["Never", "At 6", "At 9", "At noon"], correctOption: 4 },
    ]);
    const learner = await person("learner");

    const read = await getLiveCourse(course.slug, learner);
    expect(read?.exam).toEqual([
      { position: 1, question: "Where is the first-aid kit?", options: ["Kitchen", "Office", "Van", "Gate"] },
      { position: 2, question: "Who signs visitors in?", options: ["Anyone", "The lead", "Nobody", "A visitor"] },
      { position: 3, question: "When is the gate locked?", options: ["Never", "At 6", "At 9", "At noon"] },
    ]);
    expect(JSON.stringify(read)).not.toMatch(/correct/i);
  });

  // Allowed: a completion with a score. Checks that getLiveCourse returns the learner's stored score (AC-7, Q2).
  it("AC-7 · returns the learner's stored score", async () => {
    const course = await liveCourse("Scored for the learner");
    const learner = await person("learner");
    await storedCompletion(course.id, learner, 67);
    expect((await getLiveCourse(course.slug, learner))?.scorePercent).toBe(67);
  });

  // Limit: a completion from before exams, and no completion. Checks that getLiveCourse returns no score for either (AC-7, Q2).
  it("AC-7 · returns no score for a completion without one, or for no completion", async () => {
    const course = await liveCourse("Old completion");
    const before = await person("learner");
    const notYet = await person("learner");
    await storedCompletion(course.id, before, null);

    const old = await getLiveCourse(course.slug, before);
    expect(old?.completedAt).not.toBeNull();
    expect(old?.scorePercent).toBeNull();
    const fresh = await getLiveCourse(course.slug, notYet);
    expect(fresh?.completedAt).toBeNull();
    expect(fresh?.scorePercent).toBeNull();
  });

  // Refused: a Draft course with an exam. Checks that getLiveCourse returns nothing, questions included (AC-5, R7).
  it("AC-5 · returns nothing for a Draft course with an exam", async () => {
    const draft = await draftCourseWithExam("Draft with exam");
    const learner = await person("learner");
    expect(await getLiveCourse(draft.slug, learner)).toBeNull();
  });
});

async function completionOf(courseId: number, learnerId: number) {
  return sql<{ score: number | null }[]>`
    select score_percent as score from course_completions where course_id = ${courseId} and learner_id = ${learnerId}`;
}

/** A Live course with three questions whose correct options are 2, 3 and 1. */
async function threeQuestionCourse(title: string) {
  const course = await liveCourse(title);
  await saveExam(course.id, [
    { question: "Where is the first-aid kit?", options: ["Kitchen", "Office", "Van", "Gate"], correctOption: 2 },
    { question: "Who signs visitors in?", options: ["Anyone", "Nobody", "The lead", "A visitor"], correctOption: 3 },
    { question: "When is the gate locked?", options: ["At 9", "Never", "At 6", "At noon"], correctOption: 1 },
  ]);
  return course;
}

const twoOfThreeRight = [
  { position: 1, option: 2 },
  { position: 2, option: 3 },
  { position: 3, option: 4 },
];

describe("submitExam", () => {
  // Allowed: all three answered, two right. Checks that submitExam records the completion with the score it computes (AC-6, AC-7).
  it("AC-6 · answering all three questions with two right records a completion with score 67", async () => {
    const course = await threeQuestionCourse("Submit two of three");
    const learner = await person("learner");
    expect(await submitExam(course.slug, learner, twoOfThreeRight)).toEqual({ ok: true, scorePercent: 67 });
    expect(await completionOf(course.id, learner)).toEqual([{ score: 67 }]);
  });

  // Refused: a missing answer. Checks that submitExam refuses it and records no completion (AC-6, Q5).
  it("AC-6 · refuses a missing answer and records no completion", async () => {
    const course = await threeQuestionCourse("Submit missing answer");
    const learner = await person("learner");
    const result = await submitExam(course.slug, learner, twoOfThreeRight.slice(0, 2));
    expect(result).toEqual({ ok: false, reason: "Answer every question before submitting." });
    expect(await completionOf(course.id, learner)).toEqual([]);
  });

  // Refused: an answer for a question the course doesn't have, or a repeated one. Checks that submitExam records no completion (AC-6).
  it("AC-6 · refuses an answer for a question the course doesn't have, or two for one question", async () => {
    const course = await threeQuestionCourse("Submit extra answer");
    const learner = await person("learner");
    expect((await submitExam(course.slug, learner, [...twoOfThreeRight, { position: 4, option: 1 }])).ok).toBe(false);
    expect((await submitExam(course.slug, learner, [...twoOfThreeRight, { position: 1, option: 1 }])).ok).toBe(false);
    expect(
      (await submitExam(course.slug, learner, [{ position: 1, option: 2 }, { position: 1, option: 2 }, { position: 3, option: 1 }])).ok,
    ).toBe(false);
    expect(await completionOf(course.id, learner)).toEqual([]);
  });

  // Limit: options 1 and 4 accepted, 0 and 5 refused. Checks that submitExam records nothing for an option outside 1 to 4 (AC-6).
  it("AC-6 · refuses option 0 or 5 and records no completion; accepts 1 and 4", async () => {
    const course = await threeQuestionCourse("Submit option range");
    const learner = await person("learner");
    for (const option of [0, 5]) {
      const answers = [{ position: 1, option }, ...twoOfThreeRight.slice(1)];
      expect((await submitExam(course.slug, learner, answers)).ok).toBe(false);
    }
    expect(await completionOf(course.id, learner)).toEqual([]);
    const edges = [{ position: 1, option: 1 }, { position: 2, option: 4 }, { position: 3, option: 1 }];
    expect(await submitExam(course.slug, learner, edges)).toEqual({ ok: true, scorePercent: 33 });
  });

  // Refused: a Draft course. Checks that submitExam records no completion for a course learners can't see (AC-6, R5, R7).
  it("AC-6 · refuses a Draft course and records no completion", async () => {
    const draft = await draftCourseWithExam("Submit to a draft");
    const learner = await person("learner");
    const result = await submitExam(draft.slug, learner, [{ position: 1, option: 1 }]);
    expect(result).toEqual({ ok: false, reason: "This course is no longer available." });
    expect(await completionOf(draft.id, learner)).toEqual([]);
  });

  // Refused: a Live course with no questions. Checks that submitExam records no completion without an exam (AC-6).
  it("AC-6 · refuses a course with no questions and records no completion", async () => {
    const course = await liveCourse("Submit without exam");
    await sql`delete from exam_questions where course_id = ${course.id}`;
    const learner = await person("learner");
    expect(await submitExam(course.slug, learner, [])).toEqual({ ok: false, reason: "This course has no exam." });
    expect(await completionOf(course.id, learner)).toEqual([]);
  });

  // Refused: a second submit with different answers. Checks that submitExam keeps and returns the first score (AC-8, R9).
  it("AC-8 · a second submit with different answers keeps the first score", async () => {
    const course = await threeQuestionCourse("Submit twice");
    const learner = await person("learner");
    expect(await submitExam(course.slug, learner, twoOfThreeRight)).toEqual({ ok: true, scorePercent: 67 });
    const allRight = [{ position: 1, option: 2 }, { position: 2, option: 3 }, { position: 3, option: 1 }];
    expect(await submitExam(course.slug, learner, allRight)).toEqual({ ok: true, scorePercent: 67 });
    expect(await completionOf(course.id, learner)).toEqual([{ score: 67 }]);
  });
});
