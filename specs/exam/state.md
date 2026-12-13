# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (Prasad Sawant, 2026-12-13) · tasks approved (Prasad Sawant, 2026-12-13)
**Branch:** exam · base 39d7392
**Progress:** 1 of 12 tasks done
**Now:** T1 done (`validExam` in `lib/domain/exam.ts`); next is T2
**Blocked on:** nothing
**Changed from the plan:** the Live-to-Draft step is its own migration in T5, not part of the first migration, so PR 1 can deploy alone (Prasad Sawant, 2026-12-13) · an older `exam` branch from an earlier run was renamed `exam-dry-run-1` and a fresh `exam` started from 39d7392 (Prasad Sawant, 2026-12-13) · suggestion: `check-ac-tests` warns about evidence rows for tests whose names carry no AC ID (the T1 length and blank-text tests); it could skip rows whose AC column is "–"
**Next:** /build-feature exam T2
