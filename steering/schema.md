# Schema: what the tables mean

> **Purpose:** meanings and invariants the SQL can't show. Columns and types live in `db/migrations/`.
> **Read by:** code-explorer, build-feature (when a task changes the database) · **Owner:** @eng-leads
> **Not here:** how to write a migration → R12 in `coding-rules.md` and `.claude/rules/database.md` · column lists → `db/migrations/*.sql`

<!-- Maintainers: update in the same change as the migration that makes it true (R12). Meanings only. -->

| Table | Means | Invariants and gotchas |
|---|---|---|
| `people` | The demo personas and fictional learners. `role` is `admin` or `learner` | Looked up by email on every request (`requirePersona`). Seeded only; the app never creates people |
| `courses` | A course. `status` `draft` = only admins see it; `live` = learners see it | `slug` is unique and fixed when the course is created (`createCourse` adds `-2`, `-3`… on clashes). A Live course must pass `canGoLive` at all times (R6): at least one page and an exam. `003_live_needs_exam.sql` set Live courses without an exam back to Draft |
| `course_pages` | The ordered pages of a course: a header and sanitised HTML (`body_html`) | `position` runs 1..N with no gaps; the unique check is **deferred** to the end of the transaction so two pages can swap. Any write that removes a page renumbers the rest |
| `course_completions` | A learner finished a course; the only learning record we keep. `score_percent` is their exam score, a whole percent 0–100 | One row per learner per course (`unique`), so a second completion is ignored, never stored twice (R9). No partial progress is ever stored. `score_percent` is null for completions recorded before exams existed |
| `exam_questions` | One question of a course's exam: the question, four options in the order the admin wrote them, and `correct_option` (1–4) | `position` runs 1..5, at most five per course; the unique check is **deferred** to the end of the transaction, so a save replaces the whole exam at once. All four options are required. Deleted with its course. `correct_option` is never sent to a learner (R8) |
| `schema_migrations` | Which migration files have run on this database | Written by `db/scripts/lib.mjs`, never by the app |
