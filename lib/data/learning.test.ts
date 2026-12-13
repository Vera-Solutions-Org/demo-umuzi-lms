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
