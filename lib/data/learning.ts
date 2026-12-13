import "server-only";
import { connection } from "next/server";
import { sql } from "@/lib/db";
import { examScore, OPTIONS_PER_QUESTION } from "@/lib/domain/exam";

// Learner-side reads and writes. Learners only ever see Live courses.
// Progress through the pages is never stored: only a completion, when the learner finishes.

export type CatalogueCourse = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  pageCount: number;
  completedAt: Date | null;
};

export type LearnerPage = { position: number; header: string; bodyHtml: string };

/** An exam question as a learner may see it: never which option is correct (R8). */
export type LearnerExamQuestion = { position: number; question: string; options: string[] };

export type LearnerCourse = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  completedAt: Date | null;
  /** The learner's stored exam score; null if not completed, or completed before exams. */
  scorePercent: number | null;
  pages: LearnerPage[];
  exam: LearnerExamQuestion[];
};

export async function listLiveCourses(learnerId: number): Promise<CatalogueCourse[]> {
  await connection();
  return sql<CatalogueCourse[]>`
    select c.id, c.slug, c.title, c.summary,
           (select count(*)::int from course_pages p where p.course_id = c.id) as "pageCount",
           cc.completed_at as "completedAt"
    from courses c
    left join course_completions cc on cc.course_id = c.id and cc.learner_id = ${learnerId}
    where c.status = 'live'
    order by c.created_at`;
}

/** A Live course with all its pages, or null if it doesn't exist or isn't Live. */
export async function getLiveCourse(slug: string, learnerId: number): Promise<LearnerCourse | null> {
  await connection();
  const [course] = await sql<Omit<LearnerCourse, "pages" | "exam">[]>`
    select c.id, c.slug, c.title, c.summary, cc.completed_at as "completedAt", cc.score_percent as "scorePercent"
    from courses c
    left join course_completions cc on cc.course_id = c.id and cc.learner_id = ${learnerId}
    where c.slug = ${slug} and c.status = 'live'`;
  if (!course) return null;
  const pages = await sql<LearnerPage[]>`
    select position, header, body_html as "bodyHtml"
    from course_pages where course_id = ${course.id} order by position`;
  // Never select correct_option here: this read feeds the learner's browser (R8).
  const questions = await sql<{ position: number; question: string; o1: string; o2: string; o3: string; o4: string }[]>`
    select position, question, option_1 as o1, option_2 as o2, option_3 as o3, option_4 as o4
    from exam_questions where course_id = ${course.id} order by position`;
  const exam = questions.map((q) => ({ position: q.position, question: q.question, options: [q.o1, q.o2, q.o3, q.o4] }));
  return { ...course, pages, exam };
}

/** One chosen option (1 to 4) for the question at a position. */
export type ExamAnswer = { position: number; option: number };

export type SubmitResult = { ok: true; scorePercent: number | null } | { ok: false; reason: string };

/**
 * Scores a learner's answers on a Live course's exam and records the completion with the score.
 * Needs exactly one answer, 1 to 4, per question. A second submit keeps and returns the first score.
 */
export async function submitExam(slug: string, learnerId: number, answers: ExamAnswer[]): Promise<SubmitResult> {
  return sql.begin(async (tx) => {
    // Lock the Live course, so it can't go Draft or have its exam replaced between this check and the insert (R2, R5).
    const [course] = await tx<{ id: number }[]>`select id from courses where slug = ${slug} and status = 'live' for update`;
    if (!course) return { ok: false, reason: "This course is no longer available." } as const;

    // The correct options are read here, on the server, and never leave this function (R8).
    const questions = await tx<{ position: number; correctOption: number }[]>`
      select position, correct_option as "correctOption" from exam_questions where course_id = ${course.id} order by position`;
    if (questions.length === 0) return { ok: false, reason: "This course has no exam." } as const;

    // Exactly one answer, 1 to 4, for each question's position, and none for any other (Q5).
    const chosen = new Map(answers.map((a) => [a.position, a.option]));
    const covered =
      answers.length === questions.length &&
      chosen.size === questions.length &&
      questions.every((q) => {
        const option = chosen.get(q.position);
        return option !== undefined && Number.isInteger(option) && option >= 1 && option <= OPTIONS_PER_QUESTION;
      });
    if (!covered) return { ok: false, reason: "Answer every question before submitting." } as const;

    const right = questions.filter((q) => chosen.get(q.position) === q.correctOption).length;
    await tx`
      insert into course_completions (course_id, learner_id, score_percent)
      values (${course.id}, ${learnerId}, ${examScore(right, questions.length)})
      on conflict (course_id, learner_id) do nothing`;
    // On a second submit the insert did nothing, so this is the first score (R9, AC-8).
    const [stored] = await tx<{ scorePercent: number | null }[]>`
      select score_percent as "scorePercent" from course_completions where course_id = ${course.id} and learner_id = ${learnerId}`;
    return { ok: true, scorePercent: stored.scorePercent } as const;
  });
}

/**
 * Records that the learner finished a Live course. Safe to call twice: the first completion stays.
 * Returns false if the course isn't Live (or doesn't exist).
 */
export async function completeCourse(slug: string, learnerId: number): Promise<boolean> {
  return sql.begin(async (tx) => {
    // Lock the course row, so it can't be set back to Draft between this check and the insert (R2).
    const [course] = await tx<{ id: number }[]>`select id from courses where slug = ${slug} and status = 'live' for update`;
    if (!course) return false;
    await tx`
      insert into course_completions (course_id, learner_id) values (${course.id}, ${learnerId})
      on conflict (course_id, learner_id) do nothing`;
    return true;
  });
}
