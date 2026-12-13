import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ExternalLink, ListChecks, Plus } from "lucide-react";
import { BackLink } from "@/components/admin/back-link";
import { CourseForm } from "@/components/admin/course-form";
import { PageList } from "@/components/admin/page-list";
import { StatusSwitch } from "@/components/admin/status-switch";
import { CourseCover } from "@/components/app/course-cover";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { getCourseForAdmin, getExamForAdmin } from "@/lib/data/courses";
import { formatDate, plural } from "@/lib/format";
import { requirePersona } from "@/lib/session";

export const metadata: Metadata = { title: "Edit course" };

export default async function EditCoursePage({ params }: PageProps<"/admin/courses/[id]">) {
  await requirePersona("admin");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const data = await getCourseForAdmin(id);
  if (!data) notFound();
  const { course, pages } = data;
  const questionCount = (await getExamForAdmin(id)).length;

  return (
    <div className="space-y-6">
      <BackLink href="/admin">All courses</BackLink>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <CourseCover id={course.id} className="grid size-14 shrink-0 place-items-center rounded-2xl" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-serif text-2xl font-semibold tracking-tight sm:text-3xl">{course.title}</h1>
              <StatusBadge status={course.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              {plural(course.pageCount, "page")} · {plural(course.completionCount, "completion")} · updated {formatDate(course.updatedAt)}
            </p>
          </div>
        </div>
        <StatusSwitch key={course.status} courseId={course.id} status={course.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Pages</h2>
            {pages.length > 0 && (
              <Button asChild size="sm" className="h-8 px-3">
                <Link href={`/admin/courses/${course.id}/pages/new`}>
                  <Plus /> Add page
                </Link>
              </Button>
            )}
          </div>
          <PageList courseId={course.id} pages={pages} />
          {pages.length > 0 && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 text-success" />
              Learners read these in order. The last page ends with a Complete button.
            </p>
          )}
        </section>

        <aside className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded-2xl border bg-card p-5 shadow-xs">
            <div>
              <h2 className="text-lg font-semibold">Exam</h2>
              <p className="text-sm text-muted-foreground">{questionCount > 0 ? plural(questionCount, "question") : "No exam yet"}</p>
            </div>
            <Button asChild size="sm" variant="outline" className="h-8 px-3">
              <Link href={`/admin/courses/${course.id}/exam`}>
                <ListChecks /> Exam
              </Link>
            </Button>
          </div>
          <div className="rounded-2xl border bg-card p-5 shadow-xs">
            <h2 className="mb-4 text-lg font-semibold">Details</h2>
            <CourseForm key={course.updatedAt.toISOString()} courseId={course.id} initial={{ title: course.title, summary: course.summary }} />
          </div>
          {course.status === "live" && (
            <p className="flex items-start gap-2 rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
              <ExternalLink className="mt-0.5 size-4 shrink-0" />
              <span>
                Learners find this course at <code className="text-foreground">/learn/courses/{course.slug}</code>
              </span>
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
