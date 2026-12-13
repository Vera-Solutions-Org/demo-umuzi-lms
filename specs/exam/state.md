# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (Prasad Sawant, 2026-12-13) · tasks approved (Prasad Sawant, 2026-12-13)
**Branch:** exam · base 39d7392
**Progress:** 6 of 13 tasks done
**Now:** building T4–T12 in one run, PR gates passed over at the person's request (Prasad Sawant, 2026-12-13); T4, T5 done. Local database migrated with `003_live_needs_exam.sql` (yes from Prasad Sawant): the three seeded Live courses are Draft locally until `npm run db:reset` loads T6's seed. PR 1 was opened as a custom draft PR `exam` → `dry-run-2`: https://github.com/Vera-Solutions-Org/demo-umuzi-lms/pull/2 (no `exam-pr-1` branch)
**Blocked on:** nothing (local database rebuilt from the seed with `001_core.sql` and `002_exam.sql`, Prasad Sawant, 2026-12-13)
**Changed from the plan:** the Live-to-Draft step is its own migration in T5, not part of the first migration, so PR 1 can deploy alone (Prasad Sawant, 2026-12-13) · an older `exam` branch from an earlier run was renamed `exam-dry-run-1` and a fresh `exam` started from 39d7392 (Prasad Sawant, 2026-12-13) · T2 and T3 built in one run at the person's request, still one commit each · T13 (review fix, accepted by Prasad Sawant 2026-12-13): the trimmed exam comes from a new `acceptExam` beside `validExam`, not from `validExam` itself, because changing `validExam`'s result would mean editing its existing tests (test rule T3) · suggestion: `check-ac-tests` warns about evidence rows for tests whose names carry no AC ID; it could skip rows whose AC column is "–" · suggestion: the database doesn't refuse an empty-string option (only `null`); `validExam` does, as the design says. A `check (trim(option_n) <> '')` would be a later migration if wanted
**Next:** `/build-feature exam T6`
