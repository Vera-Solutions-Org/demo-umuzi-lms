# Schema: what the tables mean

> **Purpose:** meanings and invariants the SQL can't show. Columns and types live in `db/migrations/`.
> **Read by:** code-explorer, build-feature (when a task changes the database) · **Owner:** @eng-leads
> **Not here:** how to write a migration → R12 in `coding-rules.md` and `.claude/rules/database.md` · column lists → `db/migrations/*.sql`

<!-- Maintainers: update in the same change as the migration that makes it true (R12). Meanings only. -->

| Table | Means | Invariants and gotchas |
|---|---|---|
| `people` | The demo personas and fictional learners. `role` is `admin` or `learner` | Looked up by email on every request (`requirePersona`). Seeded only; the app never creates people |
| `courses` | A course. `status` `draft` = only admins see it; `live` = learners see it | `slug` is unique and fixed when the course is created (`createCourse` adds `-2`, `-3`… on clashes). A Live course must pass `canGoLive` at all times (R6) |
| `course_pages` | The ordered pages of a course: a header and sanitised HTML (`body_html`) | `position` runs 1..N with no gaps; the unique check is **deferred** to the end of the transaction so two pages can swap. Any write that removes a page renumbers the rest |
| `course_completions` | A learner finished a course; the only learning record we keep | One row per learner per course (`unique`), so a second completion is ignored, never stored twice (R9). No partial progress is ever stored |
| `exam_questions` | A course's exam: one row per question, with its four options (`options`, a 4-item text array) and the number of the correct one (`correct_option`, 0–3). This is the answer key | Saved whole by `saveExam`, which validates with `validateExam` and replaces every row in one locked transaction (TQ4), so `position` runs 1..N. The database also refuses an option list that isn't exactly four filled slots (an empty list or a NULL slot included) and any correct option outside 0–3; blank or over-long text is refused only by `validateExam`. Only admin reads may select `correct_option`; learner reads never do (R8). Deleted with the course |
| `schema_migrations` | Which migration files have run on this database | Written by `db/scripts/lib.mjs`, never by the app |
