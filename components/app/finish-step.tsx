"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2, ClipboardCheck, Loader2 } from "lucide-react";
import { submitExamAction } from "@/app/learn/actions";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

/** A question as the learner sees it: never which option is correct (R8). */
export type ReaderQuestion = { position: number; question: string; options: string[] };

/**
 * What the learner sees at the end of the last page: the course's exam. Submitting it completes the course.
 * This is the one place that decides how a course ends.
 */
export function FinishStep({
  slug,
  completedAt,
  scorePercent,
  exam,
}: {
  slug: string;
  completedAt: string | null;
  scorePercent: number | null;
  exam: ReaderQuestion[];
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [pending, startTransition] = useTransition();

  if (completedAt) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl border border-success/30 bg-success/5 p-6 sm:flex-row sm:items-center">
        <CheckCircle2 className="size-8 shrink-0 text-success" />
        <div className="flex-1">
          {/* The stored score, never recomputed here (Q2). A completion from before exams has none. */}
          <p className="font-medium">
            You completed this course on {formatDate(new Date(completedAt))}
            {scorePercent !== null ? ` · Score ${scorePercent}%` : "."}
          </p>
          <p className="text-sm text-muted-foreground">You can read it again any time. The exam can be taken once.</p>
        </div>
        <Button asChild variant="outline" className="h-10 px-4">
          <Link href="/learn">Back to courses</Link>
        </Button>
      </div>
    );
  }

  const allAnswered = exam.length > 0 && exam.every((q) => answers[q.position] !== undefined);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const picked = exam.map((q) => ({ position: q.position, option: answers[q.position] }));
      const result = await submitExamAction(slug, picked);
      if (result && !result.ok) toast.error(result.message);
    });
  }

  return (
    <form onSubmit={submit} data-testid="exam" className="space-y-5 rounded-2xl border border-primary/20 bg-brand-soft/60 p-6">
      <div className="flex items-center gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
          <ClipboardCheck className="size-5" />
        </span>
        <div>
          <h2 className="font-serif text-xl font-semibold">Exam</h2>
          <p className="text-sm text-muted-foreground">Answer every question, then submit to complete the course. You get one try.</p>
        </div>
      </div>

      <ol className="space-y-4">
        {exam.map((q, i) => (
          <li key={q.position}>
            <fieldset className="space-y-2 rounded-xl border bg-card p-4">
              <legend className="sr-only">{q.question}</legend>
              <p aria-hidden className="font-medium">
                {i + 1}. {q.question}
              </p>
              {q.options.map((option, j) => (
                <label key={j} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/60">
                  <input
                    type="radio"
                    name={`question-${q.position}`}
                    checked={answers[q.position] === j + 1}
                    onChange={() => setAnswers((a) => ({ ...a, [q.position]: j + 1 }))}
                    className="size-4 shrink-0 accent-primary"
                  />
                  {option}
                </label>
              ))}
            </fieldset>
          </li>
        ))}
      </ol>

      <Button type="submit" size="lg" className="h-10 px-5" disabled={!allAnswered || pending}>
        {pending ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Submit answers
      </Button>
    </form>
  );
}
