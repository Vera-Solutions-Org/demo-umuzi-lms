# Review: Exam
> PR 1 of 5 · T1, T2, T13, T14 · Base 8c1df9f · head 93b1e56 · 2026-12-13 · code-reviewer (second review, after fix tasks T13 and T14)

## Reviewer report
**Verdict:** Approve

**Tests changed or deleted:** none. All three test files in the diff are new: `/Users/prasadsawant75/Work/aidlc-session/umuzi/demo-1/lib/data/courses.test.ts` and `/Users/prasadsawant75/Work/aidlc-session/umuzi/demo-1/lib/domain/exam.test.ts`.

**Findings**

| # | file:line | Rule | What's wrong | Severity | Fix |
|---|---|---|---|---|---|

No findings. What I checked, rule by rule, across all 394 lines of the diff:
- **R1:** `sql` is used only in `lib/data/courses.ts` and its data test. `lib/domain/exam.ts` has no database code.
- **R2:** `saveExam` (`lib/data/courses.ts:125-140`) runs in one `sql.begin`. It locks the course with `for update` before it validates, deletes, inserts and bumps `updated_at`. This is the `setCourseStatus` pattern the tech design asks for.
- **R3:** `validateExam` is a pure function in `lib/domain/exam.ts`, with unit tests beside it. Every limit is tested on both sides: 1 and 5 questions accepted, 0 and 6 refused; 300 characters accepted, 301 refused; correct option 0–3 accepted, -1, 4 and 1.5 refused.
- **R6:** every save goes through `validateExam`, so a save can't leave a Live course with an invalid exam. The go-live exam check itself is T6, in PR 3.
- **R8:** `getExamForAdmin` returns the answer key, but it's admin-only, documented as such, and no client component uses it yet.
- **R9:** `unique (course_id, position)` backs the numbering.
- **R11:** every query uses the tagged template, including the options array.
- **R12:** 002 and 003 are both new files. 003 swaps the check and doesn't edit 002. Postgres names a column check `<table>_<column>_check`, so 003 drops the right constraint. `steering/schema.md:15` gives the new table's meaning and says exactly what the database refuses and what only `validateExam` refuses.
- **S1:** nothing beyond T1, T2, T13 and T14. The T14 revert is done: the `PageSummary` line now shows only as unchanged context.
- **S2:** AC-1, AC-2 and AC-3 each have tests with their ID in the name, at both the unit and the data level. T13's three "works when" cases (empty list, empty slot, four filled options still stored) are covered at `lib/data/courses.test.ts:172-185`.
- **T1–T6:** `@example.org` emails and made-up names. Each test creates its own people and courses. Refusal tests check that nothing was stored or that the old exam is unchanged.

**Unsure**
- I couldn't confirm that no local database already holds T2-era rows with an empty option list or a NULL slot. If one does, `db/migrations/003_exam_options_filled.sql:30-33` would fail when it runs, because adding the stricter check validates existing rows. This is the T13 "Needs a person" check.
- `db/migrations/003_exam_options_filled.sql:33` still accepts a four-item array whose index doesn't start at 1 (e.g. `'[0:3]={a,b,c,d}'`). That could only come from raw SQL, not from `saveExam`, and I couldn't confirm whether the design's "the database enforces four options" (TQ1) has to cover that case.

## Verification
```
check-findings · specs/exam/review-findings.md
Kept 0 · Dropped 0
```

## Decisions
| # | Finding (file:line · rule) | Decision | Why / how |
|---|---|---|---|

Unsure items: left as they are, no fix tasks (psawant75, 2026-12-13)

Accepted: 0 of 0
