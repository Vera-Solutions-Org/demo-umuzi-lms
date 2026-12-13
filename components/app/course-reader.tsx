"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageNav } from "@/lib/domain/course";
import { cn } from "@/lib/utils";
import { courseTheme } from "./course-cover";
import { FinishStep, type ReaderQuestion } from "./finish-step";
import { PROSE_CLASSES } from "./prose";

export type ReaderCourse = {
  id: number;
  slug: string;
  title: string;
  completedAt: string | null;
  // The stored score; null if not completed, or completed before exams.
  scorePercent: number | null;
  // bodyHtml is already sanitised on the server.
  pages: { header: string; bodyHtml: string }[];
  // Never the correct options (R8).
  exam: ReaderQuestion[];
};

/**
 * Steps through a course one page at a time. Where the learner is lives only in this component's
 * state: leaving or refreshing the page starts again at page 1 (progress isn't saved).
 */
export function CourseReader({ course }: { course: ReaderCourse }) {
  const [current, setCurrent] = useState(1);
  const nav = pageNav(current, course.pages.length);
  const theme = courseTheme(course.id);
  const Icon = theme.icon;

  // Next.js keeps a page's client state when the learner navigates away and back (the route stays
  // mounted but hidden). Progress must not survive leaving, so go back to page 1 when hidden.
  useEffect(() => () => setCurrent(1), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!nav || (e.target as HTMLElement)?.closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowRight" && nav.next) setCurrent(nav.next);
      if (e.key === "ArrowLeft" && nav.prev) setCurrent(nav.prev);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nav]);

  function go(n: number) {
    setCurrent(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-6">
      <Link href="/learn" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All courses
      </Link>

      <div className="flex items-center gap-4">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md", theme.bg)}>
          <Icon className="size-6" strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">{course.title}</h1>
          {nav && (
            <p className="text-sm text-muted-foreground" data-testid="page-counter">
              Page {nav.current} of {nav.total}
            </p>
          )}
        </div>
      </div>

      {!nav ? (
        <div className="grid place-items-center rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <FileText className="size-10 text-muted-foreground" />
          <p className="mt-3 font-medium">This course has no pages yet</p>
          <p className="text-sm text-muted-foreground">Check back soon.</p>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[15rem_1fr]">
          <aside className="hidden lg:block">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">In this course</p>
            <ol className="space-y-1">
              {course.pages.map((p, i) => {
                const n = i + 1;
                const state = n < current ? "done" : n === current ? "current" : "todo";
                return (
                  <li
                    key={n}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm",
                      state === "current" && "bg-brand-soft font-medium text-accent-foreground",
                      state === "todo" && "text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full border text-xs",
                        state === "done" && "border-success bg-success text-success-foreground",
                        state === "current" && "border-primary bg-primary text-primary-foreground",
                      )}
                    >
                      {state === "done" ? <Check className="size-3.5" /> : n}
                    </span>
                    <span className="truncate">{p.header}</span>
                  </li>
                );
              })}
            </ol>
          </aside>

          <div className="min-w-0 space-y-5">
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={nav.percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${nav.percent}%` }} />
            </div>

            <article key={current} className="animate-in fade-in slide-in-from-bottom-1 rounded-2xl border bg-card px-6 py-8 shadow-sm duration-300 sm:px-10 sm:py-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Page {nav.current}</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">{course.pages[current - 1].header}</h2>
              <div className={cn(PROSE_CLASSES, "mt-6 sm:prose-lg")} dangerouslySetInnerHTML={{ __html: course.pages[current - 1].bodyHtml }} />
            </article>

            <div className="flex items-center justify-between gap-3">
              <Button variant="outline" size="lg" className="h-10 px-4" disabled={!nav.prev} onClick={() => nav.prev && go(nav.prev)}>
                <ArrowLeft /> Previous
              </Button>
              {nav.next ? (
                <Button size="lg" className="h-10 px-5" onClick={() => nav.next && go(nav.next)}>
                  Next <ArrowRight />
                </Button>
              ) : null}
            </div>

            {nav.isLast && <FinishStep slug={course.slug} completedAt={course.completedAt} scorePercent={course.scorePercent} exam={course.exam} />}
          </div>
        </div>
      )}
    </div>
  );
}
