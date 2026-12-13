import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/back-link";
import { ExamForm } from "@/components/admin/exam-form";
import { getCourseForAdmin, getExamForAdmin } from "@/lib/data/courses";
import { requirePersona } from "@/lib/session";

export const metadata: Metadata = { title: "Exam" };

export default async function ExamPage({ params }: PageProps<"/admin/courses/[id]/exam">) {
  await requirePersona("admin");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const data = await getCourseForAdmin(id);
  if (!data) notFound();
  const exam = await getExamForAdmin(id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink href={`/admin/courses/${id}`}>{data.course.title}</BackLink>
      <div>
        <p className="text-sm font-medium text-primary">One to five questions, four options each, one correct</p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Exam</h1>
      </div>
      <ExamForm
        courseId={id}
        initial={exam.map((q) => ({ question: q.question, options: q.options, correctOption: q.correctOption }))}
      />
    </div>
  );
}
