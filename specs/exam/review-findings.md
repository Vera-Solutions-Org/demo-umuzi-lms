# Review: Exam
> Base 21665be · head 3009b1f · 2026-12-13 · code-reviewer · PRs 2–4 of 4 (T4–T12) · PR 1's review (base 39d7392 · head bfa56fa, Accepted: 0 of 0) is in commit 6557d1a

## Reviewer report
**Verdict:** Approve

**Tests changed or deleted:** these existing test files are changed, so a person should read them first:
- `/Users/prasadsawant75/Work/aidlc-session/umuzi/demo-1/e2e/helpers.ts`
- `/Users/prasadsawant75/Work/aidlc-session/umuzi/demo-1/e2e/lms.spec.ts`
- `/Users/prasadsawant75/Work/aidlc-session/umuzi/demo-1/e2e/screens.spec.ts`
- `/Users/prasadsawant75/Work/aidlc-session/umuzi/demo-1/lib/data/courses.test.ts`
- `/Users/prasadsawant75/Work/aidlc-session/umuzi/demo-1/lib/data/learning.test.ts`: the two `completeCourse` tests are deleted, as T11 asked. Both are still covered: "called twice" by `AC-8 · a second submit…`, and "refuses a course that isn't Live" by `AC-6 · refuses a Draft course…` plus `AC-5 · returns nothing for a Draft course…`.
- `/Users/prasadsawant75/Work/aidlc-session/umuzi/demo-1/lib/domain/course.test.ts`: `canGoLive(0)` / `canGoLive(1)` became `canGoLive(0, 1)` / `canGoLive(1, 1)` because the function now takes a second argument. Nothing it checked before was dropped.
- `/Users/prasadsawant75/Work/aidlc-session/umuzi/demo-1/lib/domain/exam.test.ts`

**Findings**

| # | file:line | Rule | What's wrong | Severity | Fix |
|---|---|---|---|---|---|

None. I checked every rule against every hunk:
- **R1:** SQL appears only in `lib/data` and the seed.
- **R2:** `saveExam`, `setCourseStatus` and `submitExam` each lock the course `for update` inside one `sql.begin`.
- **R4:** both new actions run `requirePersona`, then zod, then one data call.
- **R5:** Submit and Add question are only disabled in the UI. The server re-checks both in `submitExam` and in `acceptExam`/`validExam`.
- **R6:** `saveExam` re-runs `canGoLive` for a Live course. Migration 003 moves Live courses without an exam back to Draft.
- **R7:** the exam questions are read only after the Live filter.
- **R8:** `correct_option` is never selected in `getLiveCourse`. The learner page maps the exam to position, question and options only.
- **R9:** the insert uses `on conflict do nothing` on the existing unique constraint.
- **R12:** 003 is a new migration that adds no columns, and `schema.md` is updated.
- **S2:** every task's AC has a test with its ID in the name.

**Unsure**
- `app/learn/actions.ts:10`: the tech design ("More risks") says "zod limits option numbers to 1–4", but `Answers` uses only `z.number().int()`. `submitExam` does enforce 1–4 (`lib/data/learning.ts:88-96`, with a data test), so the rule holds. The code goes against the design's wording on purpose, and the tech design doesn't record that change.
- `app/admin/actions.ts:34`: the design's AC-3 line says "zod schema with four option strings and a correct number 1–4". `ExamInput` checks only shape and caps (options `.max(10)`, correct option any integer), and leaves the limits to `validExam`, as its code comment says (R3). The rule is enforced either way; it differs from the design's text.
- `lib/data/learning.ts:88`: the answer-coverage check (one answer per position, option 1–4, Q5) is a business rule decided inside a data function rather than in `lib/domain`, which R3 doesn't allow. The tech design places this check in `submitExam`, so it may count as approved.
- `lib/data/learning.test.ts:67`: the `AC-7 · returns the learner's stored score` test inserts score 67 straight into the table instead of getting it from `submitExam`. It may break T1, a test supplying a value the code should produce. It is probably fine, because the code under test is the read and `submitExam` didn't exist yet when T8 was built.
- `steering/coding-rules.md:20`, `:28`: the R5 and R9 examples now point to `submitExam` instead of `completeCourse`. T11 lists README, the architecture notes and the component comment, not `coding-rules.md`, so this may be outside S1's scope. Without it, both rules would point to a function this diff deletes.

## Verification
```
check-findings · specs/exam/review-findings.md
Kept 0 · Dropped 0
```

## Decisions
| # | Finding (file:line · rule) | Decision | Why / how |
|---|---|---|---|

Accepted: 0 of 0
