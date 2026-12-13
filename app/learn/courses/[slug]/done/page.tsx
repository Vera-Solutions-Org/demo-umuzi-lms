import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getLiveCourse, listLiveCourses } from "@/lib/data/learning";
import { formatDate } from "@/lib/format";
import { requirePersona } from "@/lib/session";

export const metadata: Metadata = { title: "Course complete" };

export default async function CourseDonePage({ params }: PageProps<"/learn/courses/[slug]/done">) {
  const learner = await requirePersona("learner");
  const { slug } = await params;
  const course = await getLiveCourse(slug, learner.id);
  if (!course?.completedAt) notFound();
  const next = (await listLiveCourses(learner.id)).find((c) => !c.completedAt);

  return (
    <div className="mx-auto max-w-2xl py-6">
      <div className="relative overflow-hidden rounded-3xl border bg-card px-6 py-12 text-center shadow-sm sm:px-12">
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-success/15 to-transparent" />
        <div className="relative">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-success text-success-foreground shadow-lg shadow-success/30">
            <PartyPopper className="size-8" />
          </span>
          <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-success">Course complete</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">{course.title}</h1>
          <p className="mt-3 text-muted-foreground">
            Nice work, {learner.name.split(" ")[0]}. Completed on {formatDate(course.completedAt)}.
          </p>
          {course.scorePercent !== null && (
            <p className="mt-4 font-serif text-2xl font-semibold" data-testid="exam-score">
              Score {course.scorePercent}%
            </p>
          )}
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild variant="outline" size="lg" className="h-10 px-5">
              <Link href="/learn">Back to my courses</Link>
            </Button>
            {next && (
              <Button asChild size="lg" className="h-10 px-5">
                <Link href={`/learn/courses/${next.slug}`}>
                  Next: {next.title} <ArrowRight />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
