"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import * as courses from "@/lib/data/courses";
import { parseStatus } from "@/lib/domain/course";
import { isBlankRichText } from "@/lib/domain/rich-text";
import { requirePersona } from "@/lib/session";
import { Id } from "@/lib/validation";

// Every action: check the persona, validate the input, then call lib/data (one transaction each).

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };

const CourseInput = z.object({
  title: z.string().trim().min(1, "Give the course a title.").max(120, "Keep the title under 120 characters."),
  summary: z.string().trim().max(300, "Keep the summary under 300 characters."),
});
const PageInput = z.object({
  header: z.string().trim().min(1, "Give the page a header.").max(120, "Keep the header under 120 characters."),
  bodyHtml: z
    .string()
    .max(50_000, "This page is too long.")
    .refine((html) => !isBlankRichText(html), "Write something in the page body."),
});

// Shape and type only, with generous caps; the exam's limits and its reasons are validExam's (R3).
const ExamInput = z
  .array(
    z.object({
      question: z.string().max(2_000, "This question is too long."),
      options: z.array(z.string().max(1_000, "This option is too long.")).max(10, "Check the form and try again."),
      correctOption: z.number().int("Pick the correct option for each question."),
    }),
  )
  .max(20, "Check the form and try again.");

function firstError(error: z.ZodError): ActionResult {
  return { ok: false, message: error.issues[0]?.message ?? "Check the form and try again." };
}

export async function createCourseAction(input: { title: string; summary: string }): Promise<ActionResult> {
  const admin = await requirePersona("admin");
  const parsed = CourseInput.safeParse(input);
  if (!parsed.success) return firstError(parsed.error);
  const id = await courses.createCourse({ ...parsed.data, createdBy: admin.id });
  redirect(`/admin/courses/${id}`);
}

export async function updateCourseAction(courseId: number, input: { title: string; summary: string }): Promise<ActionResult> {
  await requirePersona("admin");
  const parsed = CourseInput.safeParse(input);
  if (!Id.safeParse(courseId).success) return { ok: false, message: "Course not found." };
  if (!parsed.success) return firstError(parsed.error);
  await courses.updateCourseDetails(courseId, parsed.data);
  refresh();
  return { ok: true, message: "Course details saved." };
}

export async function setStatusAction(courseId: number, status: string): Promise<ActionResult> {
  await requirePersona("admin");
  const next = parseStatus(status);
  if (!Id.safeParse(courseId).success || !next) return { ok: false, message: "Something went wrong. Try again." };
  const result = await courses.setCourseStatus(courseId, next);
  if (!result.ok) return { ok: false, message: result.reason };
  refresh();
  return { ok: true, message: next === "live" ? "The course is Live. Learners can see it now." : "The course is a Draft. Learners can't see it." };
}

export async function saveExamAction(
  courseId: number,
  questions: { question: string; options: string[]; correctOption: number }[],
): Promise<ActionResult> {
  await requirePersona("admin");
  if (!Id.safeParse(courseId).success) return { ok: false, message: "Course not found." };
  const parsed = ExamInput.safeParse(questions);
  if (!parsed.success) return firstError(parsed.error);
  const result = await courses.saveExam(courseId, parsed.data);
  if (!result.ok) return { ok: false, message: result.reason };
  refresh();
  return { ok: true, message: "Exam saved." };
}

export async function addPageAction(courseId: number, input: { header: string; bodyHtml: string }): Promise<ActionResult> {
  await requirePersona("admin");
  const parsed = PageInput.safeParse(input);
  if (!Id.safeParse(courseId).success) return { ok: false, message: "Course not found." };
  if (!parsed.success) return firstError(parsed.error);
  await courses.addPage(courseId, parsed.data);
  redirect(`/admin/courses/${courseId}`);
}

export async function updatePageAction(courseId: number, pageId: number, input: { header: string; bodyHtml: string }): Promise<ActionResult> {
  await requirePersona("admin");
  const parsed = PageInput.safeParse(input);
  if (!Id.safeParse(courseId).success || !Id.safeParse(pageId).success) return { ok: false, message: "Page not found." };
  if (!parsed.success) return firstError(parsed.error);
  const found = await courses.updatePage(courseId, pageId, parsed.data);
  if (!found) return { ok: false, message: "Page not found." };
  refresh();
  return { ok: true, message: "Page saved." };
}

export async function deletePageAction(courseId: number, pageId: number): Promise<ActionResult> {
  await requirePersona("admin");
  if (!Id.safeParse(courseId).success || !Id.safeParse(pageId).success) return { ok: false, message: "Page not found." };
  await courses.deletePage(courseId, pageId);
  refresh();
  return { ok: true, message: "Page deleted." };
}

export async function movePageAction(courseId: number, pageId: number, direction: "up" | "down"): Promise<ActionResult> {
  await requirePersona("admin");
  if (!Id.safeParse(courseId).success || !Id.safeParse(pageId).success || !["up", "down"].includes(direction)) {
    return { ok: false, message: "Page not found." };
  }
  await courses.movePage(courseId, pageId, direction);
  refresh();
  return { ok: true };
}
