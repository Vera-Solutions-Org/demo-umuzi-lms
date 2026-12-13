import { describe, expect, it } from "vitest";
import { sql } from "@/lib/db";
import { addPage, createCourse, saveExam, setCourseStatus } from "./courses";
import { completeCourse, getLiveCourse } from "./learning";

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
