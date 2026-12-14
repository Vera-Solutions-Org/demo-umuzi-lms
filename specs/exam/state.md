# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (psawant75, 2026-12-14) · tasks approved (psawant75, 2026-12-14)
**Branch:** exam-2 · base 39d7392
**Progress:** 3 of 11 tasks done
**Now:** T3 · A score is a whole percentage, every question weighing the same: done
**Blocked on:** nothing
**Changed from the plan:** feature branch is `exam-2`, not `exam`: an `exam` branch from an earlier run already exists (psawant75 agreed, 2026-12-14). `/review-code` and `/open-pr` need pointing at `exam-2`. Suggestion for T4: `validateExam` trims text only to check it, so `saveExam` should store the trimmed text. Suggestion for T8: `scorePercent` returns null for counts that can't be a score (no questions, more correct than total), so `submitExam` should refuse on null rather than store it.
**Next:** /build-feature exam T4
