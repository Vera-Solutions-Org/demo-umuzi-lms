# Review: Exam
> PR 1 of 5 · T1, T2 · Base 8c1df9f · head 2fd129c · 2026-12-13 · code-reviewer (hashes updated after rebasing onto demo-1; the reviewed code is identical)

## Reviewer report
**Verdict:** Approve. No rule in REVIEW.md is broken on a changed line.

**Tests changed or deleted:** none. `lib/data/courses.test.ts` and `lib/domain/exam.test.ts` are both new files.

**Findings**

| # | file:line | Rule | What's wrong | Severity | Fix |
|---|---|---|---|---|---|

(none)

**Unsure**
- `db/migrations/002_exam_questions.sql:16`, the line `check (array_length(options, 1) = 4)`: for an empty array `'{}'`, `array_length` returns NULL, and a check that evaluates to NULL passes. So the database would accept zero options. It also accepts NULL elements inside a 4-item array. This is exactly the check the approved tech design specifies, so it isn't a deviation. But `steering/schema.md:358` says "The database also refuses any option count but four", which isn't true for an empty array. Today `validateExam` covers both cases in code. If the database should hold the rule as well, a later migration could use `coalesce(array_length(options, 1), 0) = 4` and add `array_position(options, null) is null`. A person should decide.
- `lib/data/courses.ts:23`: the diff changes the untouched `PageDetail` type line to `PageDetail ={` (the space before `=` is gone). It's formatting only, with no change in behaviour, so I haven't reported it under S1. I couldn't confirm that `npm run lint` or the formatter catches it. If not, revert the line so the diff only touches exam code.

Checked and fine:
- **R2:** `saveExam` runs in one `sql.begin`, locks the course row `for update`, then validates, deletes, inserts and bumps `updated_at`.
- **R3:** `validateExam` has a unit test beside it, covering both sides of every limit.
- **R6:** every save is a full, validated exam.
- **R11:** all the SQL uses the `sql` tagged template.
- **R12:** the change is a new migration, and `schema.md` has a line for the new table.
- **S1:** the diff stays within T1 and T2.
- **S2:** AC-1, AC-2 and AC-3 are each named in a test.
- **T1, T4, T5:** each test creates its own data, and the data uses `@example.org` emails and made-up names.
- **Refusal tests:** they check that nothing was stored or that the old exam is unchanged.

## Verification
```
check-findings · specs/exam/review-findings.md
Kept 0 · Dropped 0
```

## Decisions
| # | Finding (file:line · rule) | Decision | Why / how |
|---|---|---|---|
| U1 | db/migrations/002_exam_questions.sql:16 · Unsure (TQ1, R12) | accept | psawant75, 2026-12-13: the database should hold the rule too. Fix task T13: a new numbered migration refuses an empty option list and an empty option slot; the schema wording says exactly what's refused |
| U2 | lib/data/courses.ts:23 · Unsure (S1) | accept | psawant75, 2026-12-13: fix task T14 puts the space back so the diff only touches exam code |

Accepted: 0 of 0 findings · Unsure items turned into fix tasks: 2 of 2
