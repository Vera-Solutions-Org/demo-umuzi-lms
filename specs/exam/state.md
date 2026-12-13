# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (Prasad Sawant, 2026-12-13) · tasks approved (Prasad Sawant, 2026-12-13)
**Branch:** exam · base 39d7392
**Progress:** 2 of 12 tasks done
**Now:** T3 · An admin's exam is saved whole, replacing the old one, and an invalid exam stores nothing
**Blocked on:** the local `.data/` database still has the earlier run's `002_exam_questions.sql` and `003_exam_options_filled.sql`, so `002_exam.sql` can't be applied there; a person decides on `npm run db:reset` (tests are unaffected: they build their own database)
**Changed from the plan:** the Live-to-Draft step is its own migration in T5, not part of the first migration, so PR 1 can deploy alone (Prasad Sawant, 2026-12-13) · an older `exam` branch from an earlier run was renamed `exam-dry-run-1` and a fresh `exam` started from 39d7392 (Prasad Sawant, 2026-12-13) · suggestion: `check-ac-tests` warns about evidence rows for tests whose names carry no AC ID; it could skip rows whose AC column is "–" · suggestion: the database doesn't refuse an empty-string option (only `null`); `validExam` does, as the design says. A `check (trim(option_n) <> '')` would be a later migration if wanted
**Next:** /build-feature exam T3
