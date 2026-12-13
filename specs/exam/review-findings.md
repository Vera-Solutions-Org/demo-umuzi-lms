# Review: Exam
> Base 39d7392 · head 1e8e7d0 · 2026-12-13 · code-reviewer · PR 1 of 4 (T1, T2, T3)

## Reviewer report
**Verdict:** No blocking issues

**Tests changed or deleted:** none. The two test files, `lib/data/courses.test.ts` and `lib/domain/exam.test.ts`, are both new.

**Findings**

| # | file:line | Rule | What's wrong | Severity | Fix |
|---|---|---|---|---|---|
| 1 | lib/data/courses.ts:118 | R3 | The data function trims the texts itself (`q.options.map((o) => o.trim())`, `q.question.trim()`). `validExam` also trims, but only to check them. The "texts are trimmed" rule now lives in two places, and they could drift apart. | nit | Have `lib/domain/exam.ts` return or expose the trimmed exam, and save that. |

**Unsure**
- lib/data/courses.ts:123: `saveExam` also sets `courses.updated_at = now()`, which changes the admin list order (it sorts by `updated_at desc`). No task asks for this. It matches what `addPage`, `updatePage`, `deletePage` and `movePage` already do, so I didn't call it an S1 finding.
- db/migrations/002_exam.sql: the tech design puts the "Live courses without an exam go back to Draft" update in this file, and it isn't there. tasks.md Notes approve moving it to T5 in PR 2, so it's not a finding here. I'm only noting it so PR 2 doesn't drop it.

Checks that passed:
- **R2:** `saveExam` locks the course `for update` before `validExam`, and the delete and inserts are one `sql.begin`.
- **R11:** all SQL uses tagged templates.
- **R12:** a new migration, and `steering/schema.md` explains the new table and column.
- **S2:** AC-1, AC-2 and AC-3 each have tests with the ID in the name.
- **T7:** both sides of each limit are tested, and refusal tests check that nothing was stored.
- **T5:** the test data is fictional, with `@example.org` emails.

## Verification
```
check-findings · specs/exam/review-findings.md
  ✓ #1 lib/data/courses.ts:118 · R3 · nit
Kept 1 · Dropped 0
```

## Decisions
| # | Finding (file:line · rule) | Decision | Why / how |
|---|---|---|---|
| 1 | lib/data/courses.ts:118 · R3 | accept | Fix as suggested: the domain rule returns the trimmed exam and `saveExam` stores that (T13) |

Accepted: 1 of 1
