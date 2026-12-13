# Exam: An admin's exam can be saved, and a broken one never is
> **Review tier: Senior review needed** · needs a person: T2; database migration: db/migrations/002_exam.sql
> Branch exam → dry-run-2 · spans planned PR 1 of 4: T1, T2, T3, T13 · 4 tasks · 7 commits · 6 files, +425 −1 lines · Spec: specs/exam/
> Checked: verify ✓ · typecheck ✓ · lint ✓ · e2e not run (no screens changed) · 3/3 ACs have a test seen failing first · Claude review: 0 findings, 0 accepted, 0 rejected (an earlier review's 1 finding was accepted and fixed in T13) · Claims verified: 10/10 confirmed

## What and why
The exam's validity rule, its storage and the save, proven by unit and data tests before any screen exists. Comes first because every later task reads or writes these questions. It changes nothing a learner or admin sees, so it is safe to deploy on its own.

Context: with the whole feature, every Live course ends with a short exam of one to five multiple-choice questions, written by an admin; submitting it completes the course and the learner sees their score.

## Review these by hand
Where your judgement is needed. Everything else is in "Checked for you" or "Safe to skim", with its evidence.

| # | What to judge | Where | Why a person | From |
|---|---|---|---|---|
| H1 | Is the migration safe to run, and does the database itself (not only code) refuse a broken question or score? It only adds a table and a nullable column. | db/migrations/002_exam.sql · exam_questions, course_completions.score_percent | A migration someone runs; TQ1, R12 | T2 Needs a person / Reviewer checks |
| H2 | Is the course row locked before the exam is checked, and is delete-then-insert one transaction? | lib/data/courses.ts · saveExam | R2, R5: a race or half-written exam if wrong | T3 Reviewer checks |
| H3 | Do the limits match AC-2, AC-3 and the text-length assumption (300 / 150 characters), each tested on both sides? | lib/domain/exam.ts · validExam | R3, test rule T7 | T1 Reviewer checks |
| H4 | Is all trimming done in the domain rule, with none left in `lib/data`, and were the existing T1 and T3 tests left unweakened? | lib/domain/exam.ts · acceptExam; lib/data/courses.ts · saveExam | R3, test rule T3 | T13 Reviewer checks |
| H5 | `saveExam` also sets `courses.updated_at = now()`, which no task asks for; it matches the other admin writes but reorders the admin course list. Keep it? | lib/data/courses.ts · saveExam | Possible S1 (nothing more than approved) | Claude review, Unsure |
| H6 | Two design steps wait for PR 2 (T5): `saveExam` re-running `canGoLive` for a Live course, and the migration step that sets Live courses without an exam back to Draft. Is PR 1 safe without them? (R6 holds meanwhile: `validExam` refuses an empty exam, and `canGoLive` doesn't yet require an exam.) | lib/data/courses.ts · saveExam; db/migrations/002_exam.sql | R6 | Claude review, Unsure; moving the Live-to-Draft step was agreed by Prasad Sawant, 2026-12-13 |
| H7 | Two open suggestions from the build, not yet agreed: (a) the database refuses a `null` option but not an empty-string one (`validExam` does, as the design says); a `check (trim(option_n) <> '')` would be a later migration; (b) `check-ac-tests` could skip evidence rows whose AC column is "–". | db/migrations/002_exam.sql · exam_questions; check-ac-tests script | (a) code-only refusal for empty options; (b) tooling only | state.md Changed from the plan |

## Decisions people made
| ID | Decision | Who, when |
|---|---|---|
| TQ1 | One questions table with four option columns and the correct option's number, so the database can refuse a broken question | Prasad Sawant, 2026-12-13 (tech design v2 approved) |
| TQ2 | The score is a nullable column on the existing completion row | Prasad Sawant, 2026-12-13 (tech design v2 approved) |
| Plan | The Live-to-Draft step is its own migration in T5, not part of this PR's migration, so PR 1 can deploy alone | Prasad Sawant, 2026-12-13 |
| T13 | The trimmed exam comes from a new `acceptExam` beside `validExam`, so `validExam`'s existing tests stay unchanged (test rule T3) | Prasad Sawant, 2026-12-13 |

## Major changes
| Change | Can it be undone? |
|---|---|
| New table for exam questions | Yes: the migration only adds; dropping the table removes the feature's data |
| A score column on course completions | Yes: the column is nullable; dropping it loses only the scores |

## Checked for you
| AC | Proven by | Seen failing first |
|---|---|---|
| AC-1 · Admin writes an exam for a course | "AC-1 · saves a three-question exam and reads it back in order", "AC-1 · saving two questions over three leaves exactly the two" (data) | yes: stub `getExamForAdmin` returned `[]` |
| AC-2 · An exam has one to five questions | "AC-2 · refuses an exam with no questions", "AC-2 · refuses an exam with six questions" (unit); "AC-2 · refuses a question at position 0 or 6", "AC-2 · refuses a second question at the same position" (data); "AC-2 · saves a five-question exam", "AC-2 · refuses six questions and keeps the old exam" (data); "AC-2 · refuses an invalid exam with the rule's reason and no exam" (unit) | yes: stub `validExam` / `acceptExam` accepted 0 and 6 questions; stub table had no position check or unique (course, position); stub `saveExam` stored nothing |
| AC-3 · Each question has four options and exactly one correct | "AC-3 · refuses a question with three options", "AC-3 · refuses an empty option and a blank-only option", "AC-3 · accepts correct option 1 and 4, refuses 0, 5 and 2.5", "AC-3 · gives back a valid exam with its texts trimmed" (unit); "AC-3 · refuses correct option 0 or 5", "AC-3 · refuses a question with a missing option", "AC-3 · refuses a question with an empty option and keeps the old exam" (data) | yes: stub `validExam` accepted three options, an empty option and correct option 0; stub table allowed a null option and correct option 0; stub `acceptExam` gave back untrimmed texts |

Also seen failing first, with no AC ID: blank-only question text, 300/301-character question, 150/151-character option (unit); questions deleted with their course, scores 0/100/none stored and −1/101 refused (data); saving to a course that doesn't exist (data).

Other checks: `npm run verify` (5 test files, 41 tests passed), `npm run typecheck` ✓, `npm run lint` ✓; browser tests not run, no screens changed. Full evidence: `specs/exam/test-evidence.md`.

## Safe to skim
| Task | What changed | Why it's safe |
|---|---|---|
| T1 · An exam is valid only with one to five questions, each with four filled-in options and one correct | A pure rule in `lib/domain/exam.ts` | No database or permission change; each limit has a unit test on both sides (H3 covers the judgement call) |
| T13 · Fix: the exam's texts are trimmed in one place, the domain rule, and the save stores what the rule returns | `acceptExam` returns the trimmed exam; `saveExam` stores it | A small move of existing logic; existing tests unchanged, new unit and data tests for the trimmed result (H4) |
| steering/schema.md | Meanings of the new table and column | Docs only (R12) |

## Claude's review
0 findings kept after verification, 0 dropped. Verdict: Approve, at head bfa56fa.

The earlier review of this PR (at 1e8e7d0) had one finding: `lib/data/courses.ts` · R3 · texts were trimmed in both the data function and the domain rule. Decision: accepted, fixed in T13.

## Not in this PR
- Later PRs: PR 2 · Admins write exams, and a Live course must have one · PR 3 · The server scores an exam and records the completion · PR 4 · Learners take the exam and see their score.
- Not doing (tech design): other question types, weighted questions, pass marks, time limits, certificates, retakes; per-question review after submitting; a delete-exam button; the R6 gap in `deletePage` / `updatePage` / `movePage`; the transaction in `updateCourseDetails`; the seed email domain question.

## Try it
Nothing changes on screen in this PR; the behaviour is in the tests.
1. `npm run db:migrate` on your local database (adds `exam_questions` and `course_completions.score_percent`).
2. `npm test`: `lib/domain/exam.test.ts` shows 1 and 5 questions accepted, 0 and 6 refused, bad options and correct-option numbers refused, text limits on both sides.
3. The data tests in `lib/data/courses.test.ts` show a three-question exam saved and read back in order, two saved over three leaving exactly two, and an invalid exam refused with the old exam unchanged.
