# Architecture: how the parts connect, what to copy, what we decided

> **Purpose:** the flows, patterns to copy (and not to copy) and decisions that the code alone doesn't make clear.
> **Read by:** tech-design, build-feature, code-explorer · **Owner:** @eng-leads
> **Not here:** the rules themselves (R1–R12) → `coding-rules.md` · table meanings → `schema.md` · file-type gotchas (Next.js, components, tests, database) → `.claude/rules/`

<!-- Maintainers: no stack list or folder tree (the code shows those). Point to code by path + function or
     component name, never line numbers. Each pattern: what to copy, what not to copy, why. -->

## How a request flows

| Step | Where | Does | Rule |
|---|---|---|---|
| Page | `app/**/page.tsx` (async server component) | `requirePersona`, then reads through `lib/data`, then renders | R4, R7 |
| Interaction | `components/app/*`, `components/admin/*` (`"use client"`) | Calls a Server Action inside `useTransition`; shows the result with a toast or an inline alert | R8 |
| Action | `app/admin/actions.ts`, `app/learn/actions.ts` | Persona → zod → one data call → `ActionResult`, `refresh()` or `redirect()` | R4, R5 |
| Data | `lib/data/*` | SQL; each write one transaction; calls domain rules before writing | R1, R2, R9, R11 |
| Rules | `lib/domain/*` | Pure functions with tests | R3 |

The two personas are separate halves of the app: `app/admin/**` with `lib/data/courses.ts`, and `app/learn/**` with `lib/data/learning.ts`. Learner code never imports admin data functions, because they don't filter to Live courses (R7).

## Patterns to copy

| When you add… | Copy | Don't copy | Why |
|---|---|---|---|
| A write that checks a rule first | `setCourseStatus` in `lib/data/courses.ts` (lock with `for update`, call the domain rule, write, all in one `sql.begin`) | `deletePage` in the same file: it never re-checks `canGoLive` (R6 known gap) | R2, R6 |
| A Server Action | `setStatusAction` in `app/admin/actions.ts` | — | R4 |
| A learner read | `getLiveCourse` in `lib/data/learning.ts` (Live filter in SQL, `null` → `notFound()`) | Reusing an admin read for learners | R7 |
| A "once per learner" write | `submitExam` in `lib/data/learning.ts` with the unique constraint on `course_completions` | Checking for an existing row in code, then inserting | R9 |
| A client component fed by a page | `CourseReader` and its props built in `app/learn/courses/[slug]/page.tsx` | Passing a whole data row into a client component | R8 |
| An admin form | `components/admin/page-form.tsx` (controlled state, `useTransition`, inline `role="alert"` error, toast on success) | — | consistency |
| A destructive admin button | `components/admin/page-list.tsx` (`AlertDialog` to confirm) | — | consistency |
| A domain rule + test | `canGoLive` + `lib/domain/course.test.ts` | — | R3 |
| A test that a write is refused, or happens once | `lib/data/learning.test.ts` (its own people and courses, real Postgres) | Asserting on seeded rows | R5, R9, T4 |

## Relationships: what breaks if you touch it

- **Course status.** Learner lists, the learner course page and `submitExam` all filter on `status = 'live'`. A new "Live course needs X" rule belongs in `lib/domain/course.ts` next to `canGoLive`, and every write that could remove X must re-check it (R6).
- **The end of a course.** `CourseReader` shows `FinishStep` (`components/app/finish-step.tsx`) on the last page. It's the one place that decides how a course is finished: it shows the course's exam and calls `submitExamAction`. Completion is recorded only by `submitExam` in `lib/data/learning.ts`, which scores the answers against the stored correct options and keeps the first score; the "done" page reads it back. Correct options never reach the learner's browser (R8). Browser tests in `e2e/lms.spec.ts` and `e2e/screens.spec.ts` answer the seeded exams.
- **Completions are the learning record.** The admin's completion counts and the learner's "Completed" badges both read `course_completions`. Deleting a course deletes its completions (`on delete cascade`).
- **Rich text.** The editor (`components/admin/rich-text-editor.tsx`), the sanitiser allow-list (`OPTIONS` in `lib/domain/rich-text.ts`) and the reader's typography (`PROSE_CLASSES` in `components/app/prose.ts`) change together (R10).
- **Seed and browser tests.** `e2e/*.spec.ts` assert on the exact seeded courses in `db/seed/seed.mjs`. Changing the seed means updating those tests in the same change.

## Decisions

- **No accounts:** two built-in personas picked on the landing page, stored in the `rl_persona` cookie (`lib/personas.ts`, `lib/session.ts`). `requirePersona` also looks the person up in the database, so an empty database sends you back to the landing page. Why: a training demo; login isn't the point.
- **No progress is stored:** where a learner is lives only in `CourseReader`'s state; leaving starts again at page 1. Only a completion is saved. Why: a product decision in the core requirements.
- **All reads are dynamic:** no `use cache`, `cacheTag` or `revalidatePath`. After a write, actions call `refresh()` or `redirect()`. Why: data changes during the demo and must show at once.
- **Local work uses PGlite; Railway is for the deployed demo only.** `npm run dev:local`, `npm run test:e2e` and `.env` all use a Postgres running inside Node. Why: nothing done on a laptop can break the shared demo, and it works offline on Mac and Windows.
- **Rich text is HTML from a TipTap editor, cleaned with `sanitize-html`.** Why: admins need headings, lists and links; HTML is easy to store and render once it's cleaned.
