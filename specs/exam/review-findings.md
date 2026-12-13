# Review: Exam
> Base 39d7392 · head bfa56fa · 2026-12-13 · code-reviewer · PR 1 of 4 (T1, T2, T3, T13)

## Reviewer report
**Verdict:** Approve

**Tests changed or deleted:** none

**Findings**

| # | file:line | Rule | What's wrong | Severity | Fix |
|---|---|---|---|---|---|

No findings.

**Unsure**
- `lib/data/courses.ts:123`: `update courses set updated_at = now()` in `saveExam` isn't in T3 or T13. It follows the pattern of every other admin write, but it changes the order of the admin course list after an exam save. Possible S1; a person decides.
- `lib/data/courses.ts:110`: the tech design's appendix says `saveExam` re-runs `canGoLive` for a Live course. `tasks.md` puts that in T5 (PR 2), so it isn't a finding here. R6 holds in the meantime: `validExam` refuses an empty exam, and `canGoLive` doesn't yet require an exam.
- `db/migrations/002_exam.sql`: it leaves out the tech design's step that sets Live courses without an exam back to Draft. This matches the recorded deviation in `tasks.md` (that step moves to T5's migration), so it isn't a finding.

What I checked:
- **R2 and T3's reviewer check:** the course row is locked `for update` before `acceptExam` runs. The delete and all the inserts happen in one `sql.begin`.
- **T13's reviewer check:** `lib/data` does no trimming of its own; the save stores `accepted.exam`.
- **R12:** `steering/schema.md` describes the new table and the new column.
- **R11:** all SQL uses the parameterised `sql` template.
- **S2:** AC-1, AC-2 and AC-3 each have tests with their ID in the name.
- **T7:** each limit is tested on both sides, and every refusal test checks that nothing was stored.
- **T5:** test people are fictional, with `@example.org` emails.

## Verification
```
check-findings · specs/exam/review-findings.md
Kept 0 · Dropped 0
```

## Decisions
| # | Finding (file:line · rule) | Decision | Why / how |
|---|---|---|---|

Accepted: 0 of 0
