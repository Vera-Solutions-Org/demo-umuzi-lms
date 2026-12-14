# State: Exam
> For a new session or a teammate. Rewritten after every step.

**Phase:** Building · tech design approved (psawant75, 2026-12-14) · tasks approved (psawant75, 2026-12-14)
**Branch:** exam-2 · base 39d7392
**Progress:** 4 of 11 tasks done
**Now:** T4 · Save a course's exam whole, refusing an invalid one: done. PR 1 (T1–T4) is built
**Blocked on:** nothing for the code. The local dev database (127.0.0.1:5434) already ran `002_exam.sql` and `003_live_needs_exam.sql` from an earlier run of this feature, so it is ahead of this branch and `db:migrate` applied nothing. A person decides whether to reset it (`npm run db:reset`) before browser work in PR 2
**Changed from the plan:** feature branch is `exam-2`, not `exam`: an `exam` branch from an earlier run already exists (psawant75 agreed, 2026-12-14). `/review-code` and `/open-pr` need pointing at `exam-2`. Suggestion for T8: `scorePercent` returns null for counts that can't be a score (no questions, more correct than total), so `submitExam` should refuse on null rather than store it.
**Next:** `/clear`, then `/review-code exam` (reviews PR 1, T1–T4), then `/open-pr exam`
