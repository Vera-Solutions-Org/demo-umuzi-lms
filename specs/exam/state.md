# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (Prasad Sawant, 2026-12-13) · tasks approved (Prasad Sawant, 2026-12-13)
**Branch:** exam · base 39d7392
**Progress:** 4 of 13 tasks done
**Now:** PR `exam` → `dry-run-2` opened as a draft: https://github.com/Vera-Solutions-Org/demo-umuzi-lms/pull/2 (custom PR spanning planned PR 1: T1, T2, T3, T13; base `dry-run-2` chosen and pushed by Prasad Sawant, 2026-12-13; no `exam-pr-1` branch, so the plan still counts PR 1 as unopened)
**Blocked on:** nothing (local database rebuilt from the seed with `001_core.sql` and `002_exam.sql`, Prasad Sawant, 2026-12-13)
**Changed from the plan:** the Live-to-Draft step is its own migration in T5, not part of the first migration, so PR 1 can deploy alone (Prasad Sawant, 2026-12-13) · an older `exam` branch from an earlier run was renamed `exam-dry-run-1` and a fresh `exam` started from 39d7392 (Prasad Sawant, 2026-12-13) · T2 and T3 built in one run at the person's request, still one commit each · T13 (review fix, accepted by Prasad Sawant 2026-12-13): the trimmed exam comes from a new `acceptExam` beside `validExam`, not from `validExam` itself, because changing `validExam`'s result would mean editing its existing tests (test rule T3) · suggestion: `check-ac-tests` warns about evidence rows for tests whose names carry no AC ID; it could skip rows whose AC column is "–" · suggestion: the database doesn't refuse an empty-string option (only `null`); `validExam` does, as the design says. A `check (trim(option_n) <> '')` would be a later migration if wanted
**Next:** `/clear`, then `/build-feature exam`
