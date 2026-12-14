# Coding rules

> **Purpose:** the rules new code follows and reviewers cite (R1–R12), each with its reason and where to see it done right.
> **Read by:** tech-design, plan-tasks, build-feature, functional-analyst, code-explorer, code-reviewer · **Owner:** @eng-leads
> **Not here:** how layers connect and which file to copy → `architecture.md` · table meanings → `schema.md` · where files go, "done means" → `conventions.md` · how findings are reported → `REVIEW.md`

<!-- Maintainers: one rule, once, with its reason. Never renumber (findings and evals cite IDs); withdraw instead.
     Add a rule only after a repeated mistake or a review miss, in the same PR as the code. Must-hold rules → a hook, one line here. -->

## Rules

**R1. Only `lib/data/*` talks to the database.** Every file there starts with `import "server-only"` and uses `sql` from `lib/db.ts`; reads call `await connection()` first. Why: one place to check queries, and no SQL can end up in a client bundle.

**R2. One user action is one transaction, and you lock what you check.** A data function that writes runs inside one `sql.begin`. If it reads a row to decide whether the write is allowed, it reads it `for update`. Why: two clicks or two admins can't interleave a check and a write. See `setCourseStatus` in `lib/data/courses.ts`.

**R3. Business rules are pure functions in `lib/domain/*`, each with a unit test beside it.** Pages, actions and queries call them; they don't re-decide. Why: rules are tested in milliseconds without a database, and change in one place. See `canGoLive` in `lib/domain/course.ts`, used by `setCourseStatus`.

**R4. A Server Action does four things, in order:** `requirePersona(...)` → validate every argument with zod (`safeParse`; ids and slugs with `Id` and `Slug` from `lib/validation.ts`) → one `lib/data` call → return `ActionResult` or `redirect()`. Why: an action is a public endpoint; anyone can call it with any arguments. See `setStatusAction` in `app/admin/actions.ts`.

**R5. The server enforces every rule; the UI only hides.** Hiding or disabling a button is never the check. The data function re-checks the rule against the database, inside its transaction. Why: a learner can call any Server Action directly from the browser, and a check in the data function is one a data test can prove. See `completeCourse` in `lib/data/learning.ts` (refuses a course that isn't Live).

**R6. A Live course always passes the go-live rules, after every write, not only when its status changes.** Any write that removes or changes something a Live course needs re-runs the rule inside the same transaction and refuses with the rule's reason. Why: learners must never open a Live course that's broken. **Known gap, don't copy it:** `deletePage` in `lib/data/courses.ts` lets an admin delete the last page of a Live course, because `canGoLive` only runs in `setCourseStatus`.
**Exception (exam feature, Q1 B in `specs/exam/tech-design.md`): courses made Live before exams existed.** Such a course may stay Live without an exam. Learners can still read it, but its final screen says the exam isn't ready, and it can't be completed until an admin writes one. Why: no learner loses a course, and the database change stays add-only. Until when: for each course, until its exam is saved. Nothing wider: no new course goes Live without an exam. As today, the go-live rule runs when a course is set Live, so editing such a course's pages isn't refused. If it is set back to Draft, it needs an exam to go Live again.

**R7. Learners only ever see Live courses,** in lists, by slug and by direct URL. Learner reads filter on `status = 'live'` in SQL; a missing or Draft course is `notFound()`. Why: Draft content is unfinished and may be wrong. See `getLiveCourse` in `lib/data/learning.ts`.

**R8. A client component gets only what the person looking at it may see.** Props of a `"use client"` component are sent to the browser in full, so build them on the server from only the fields the viewer needs. Why: anything in props is readable in the browser's dev tools, whether or not it's rendered. See how `app/learn/courses/[slug]/page.tsx` builds the props for `CourseReader`.

**R9. "Only once" is a database constraint, not a check in code.** If something may happen once per learner (or per course), a `unique` constraint says so, and the insert handles the conflict on purpose (`on conflict … do nothing`, or a clear message). Why: two quick submits pass any check-then-insert in code. See `course_completions` in `db/migrations/001_core.sql` and `completeCourse` in `lib/data/learning.ts`.

**R10. Rich text is sanitised on save and again on render.** Saving goes through `sanitizeRichText` (`lib/domain/rich-text.ts`); `dangerouslySetInnerHTML` only ever receives its output. New formatting means adding it to the `OPTIONS` allow-list there and to the editor together. Why: admins paste from anywhere, and a script in a page runs in every learner's browser.

**R11. SQL is always the `sql` tagged template, so values are parameters.** Never build SQL text from input; `sql.unsafe` only for fixed text in scripts (migrations, reset). Why: string-built SQL is an injection hole.

**R12. A schema change is a new migration file** (`db/migrations/002_<what>.sql`, next number), plus the meaning of any new table or column in `steering/schema.md`, in the same change. Never edit an applied migration (enforced by the `protect-migrations` hook). Why: an applied migration won't run again, so editing it makes databases differ silently.
