"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { completeCourse, submitExam } from "@/lib/data/learning";
import { requirePersona } from "@/lib/session";
import { Slug } from "@/lib/validation";

// Shape and type only: whether the answers cover the exam is submitExam's check, against the stored exam (R5).
const Answers = z.array(z.object({ position: z.number().int(), option: z.number().int() })).max(20);

/** The learner submits the exam after the last page. The server scores it; the browser never sends a score. */
export async function submitExamAction(
  slug: string,
  answers: { position: number; option: number }[],
): Promise<{ ok: false; message: string } | void> {
  const learner = await requirePersona("learner");
  const parsedSlug = Slug.safeParse(slug);
  if (!parsedSlug.success) return { ok: false, message: "That course doesn't exist." };
  const parsed = Answers.safeParse(answers);
  if (!parsed.success) return { ok: false, message: "Answer every question before submitting." };
  const result = await submitExam(parsedSlug.data, learner.id, parsed.data);
  if (!result.ok) return { ok: false, message: result.reason };
  redirect(`/learn/courses/${parsedSlug.data}/done`);
}

/** The learner clicks Complete on the final page. */
export async function completeCourseAction(slug: string): Promise<{ ok: false; message: string } | void> {
  const learner = await requirePersona("learner");
  const parsed = Slug.safeParse(slug);
  if (!parsed.success) return { ok: false, message: "That course doesn't exist." };
  const done = await completeCourse(parsed.data, learner.id);
  if (!done) return { ok: false, message: "This course is no longer available." };
  redirect(`/learn/courses/${parsed.data}/done`);
}
