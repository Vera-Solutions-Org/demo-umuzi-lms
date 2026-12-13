"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { saveExamAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MAX_OPTION_LENGTH, MAX_QUESTION_LENGTH, MAX_QUESTIONS, OPTIONS_PER_QUESTION } from "@/lib/domain/exam";

/** correctOption 0 means none picked yet; the server refuses it with validExam's reason. */
type Question = { question: string; options: string[]; correctOption: number };

const blankQuestion = (): Question => ({ question: "", options: Array(OPTIONS_PER_QUESTION).fill(""), correctOption: 0 });

/** Writes a course's whole exam: up to five questions, each with four options and one marked correct. */
export function ExamForm({ courseId, initial }: { courseId: number; initial: Question[] }) {
  const [questions, setQuestions] = useState<Question[]>(initial.length > 0 ? initial : [blankQuestion()]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function update(index: number, change: Partial<Question>) {
    setQuestions((qs) => qs.map((q, i) => (i === index ? { ...q, ...change } : q)));
  }

  function setOption(index: number, option: number, text: string) {
    setQuestions((qs) => qs.map((q, i) => (i === index ? { ...q, options: q.options.map((o, j) => (j === option ? text : o)) } : q)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await saveExamAction(courseId, questions);
      if (!result.ok) setError(result.message);
      else {
        setError(null);
        if (result.message) toast.success(result.message);
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <ol className="space-y-4">
        {questions.map((q, i) => {
          const n = i + 1;
          return (
            <li key={i} className="space-y-4 rounded-2xl border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={`question-${n}`} className="text-base font-semibold">
                  Question {n}
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 text-muted-foreground"
                  disabled={questions.length === 1}
                  onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))}
                  aria-label={`Remove question ${n}`}
                >
                  <Trash2 /> Remove
                </Button>
              </div>
              <Textarea
                id={`question-${n}`}
                value={q.question}
                onChange={(e) => update(i, { question: e.target.value })}
                placeholder="e.g. Who do you tell first if something goes wrong?"
                maxLength={MAX_QUESTION_LENGTH}
              />
              <fieldset className="space-y-2">
                <legend className="mb-2 text-sm text-muted-foreground">Options: mark the correct one</legend>
                {q.options.map((text, j) => (
                  <div key={j} className="flex items-center gap-3">
                    <input
                      type="radio"
                      name={`correct-${n}`}
                      checked={q.correctOption === j + 1}
                      onChange={() => update(i, { correctOption: j + 1 })}
                      aria-label={`Question ${n}: option ${j + 1} is correct`}
                      className="size-4 shrink-0 accent-primary"
                    />
                    <Input
                      value={text}
                      onChange={(e) => setOption(i, j, e.target.value)}
                      aria-label={`Question ${n}, option ${j + 1}`}
                      placeholder={`Option ${j + 1}`}
                      maxLength={MAX_OPTION_LENGTH}
                    />
                  </div>
                ))}
              </fieldset>
            </li>
          );
        })}
      </ol>
      <Button
        type="button"
        variant="outline"
        disabled={questions.length >= MAX_QUESTIONS}
        onClick={() => setQuestions((qs) => [...qs, blankQuestion()])}
      >
        <Plus /> Add question
      </Button>
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <div>
        <Button type="submit" size="lg" className="h-10 px-5" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          Save exam
        </Button>
      </div>
    </form>
  );
}
