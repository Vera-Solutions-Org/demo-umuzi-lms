# Exam: Exams are stored and checked
> **Review tier: Senior review needed** · needs a person: T2, T13; database migration: db/migrations/002_exam_questions.sql, db/migrations/003_exam_options_filled.sql
> Branch exam-pr-1 → demo-1 · PR 1 of 5: T1, T2, T13, T14 · 4 tasks · 7 commits · 7 files, +329 −0 lines · Spec: specs/exam/
> Checked: verify ✓ · typecheck ✓ · lint ✓ · e2e not run (no screens changed) · 3/3 ACs have a test seen failing first · Claude review: 0 findings, 0 accepted, 0 rejected · Claims verified: 12/12 confirmed

## What and why
This PR adds the rules for a valid exam, plus the database table and the server write that enforce them. Unit and data tests prove them before any screen exists.

Context (tech design): every Live course will end with a short exam of one to five multiple-choice questions, each with four options and one right answer, written by an admin. Submitting the exam becomes the only way to complete a course. Nothing changes for learners or admins in this PR: there's no screen yet.

## Review these by hand
Where your judgement is needed. Everything else is in "Checked for you" or "Safe to skim", with its evidence.

| # | What to judge | Where | Why a person | From |
|---|---|---|---|---|
| H1 | Does migration 002 only add a new table and leave existing data alone? | db/migrations/002_exam_questions.sql | Running a database migration needs a person's yes | T2 Needs a person · Major change "New table for exam questions" |
| H2 | Does migration 003 only replace the options check on the new, still-empty table, with 002 untouched? Is it safe that 003 would fail on a local database that already holds T2-era rows with an empty option list or a NULL slot? | db/migrations/003_exam_options_filled.sql | R12. Adding a stricter check validates the rows already there | T13 Needs a person · T13 Reviewer checks · reviewer's Unsure list |
| H3 | Are the check and the write in one transaction that locks the course, and do the database constraints match the rule? | lib/data/courses.ts · saveExam; db/migrations/002, 003 | R2, R12 | T2 Reviewer checks |
| H4 | Does "the database enforces four options" (TQ1) also need to refuse a four-item array whose index doesn't start at 1 (e.g. `'[0:3]={a,b,c,d}'`)? Only raw SQL could write one; `saveExam` can't | db/migrations/003_exam_options_filled.sql | TQ1 says the database holds the shape of a question | Reviewer's Unsure list (left as is, psawant75, 2026-12-13) |
| H5 | Do the limits match AC-2, AC-3 and the 300-character limit in the tech design's assumptions, and is each one tested on both sides? | lib/domain/exam.ts · validateExam; lib/domain/exam.test.ts | R3, test rule T7 | T1 Reviewer checks |
| H6 | Is the T14 change just the one restored space, with nothing else in the admin data file moved? | lib/data/courses.ts · PageSummary type | S1: PR 1's diff touches only exam code | T14 Reviewer checks |

## Decisions people made
| ID | Decision | Who, when |
|---|---|---|
| TQ1 | One question table, one row per question; the four options as a 4-item text array, the correct option as a number (0–3) | psawant75, 2026-12-12 |
| TQ4 | The exam is saved whole, in one transaction, replacing the old one | psawant75, 2026-12-12 |
| S1 (spike) | The 4-item array column works through the `postgres` client, so TQ1 A stands | psawant75, 2026-12-12 |
| Plan | Numbered migrations per task instead of the tech design's one, because a committed migration is never edited | psawant75, approved with the tasks (2026-12-12) |
| Plan | A further migration (003, T13) tightens the option check, since 002 can't be edited | psawant75, 2026-12-13 |
| Review | The two Unsure items are left as they are; no fix tasks | psawant75, 2026-12-13 |

## Major changes
| Change | Can it be undone? |
|---|---|
| New table for exam questions (`exam_questions`) | Yes: the migration only adds; dropping the table removes exams |

## Checked for you
| AC | Proven by | Seen failing first |
|---|---|---|
| AC-1 · Admin writes an exam for a course | "AC-1 · saves an exam and reads it back" (data) · "AC-1 · saving again replaces the old questions" (data) | yes: stub `getExamForAdmin` returned `[]` |
| AC-2 · An exam has one to five questions | "refuses an exam with no questions", "refuses six questions" (unit) · "accepts one question", "accepts five questions" (unit) · "saves an exam of five questions", "refuses six questions and keeps the old exam" (data) | yes: the stubs returned `{ ok: true }` for 0 and 6 questions, and stored 0 of 5 rows. The two "accepts" tests passed against the stub; their paired refusals failed |
| AC-3 · Each question has four options and exactly one correct | "refuses a question with three options", "… five options", "refuses a blank option", "refuses a question with no correct option picked", "refuses a correct option that isn't one of the four" (unit) · "refuses a blank option and stores nothing", "the database refuses a question without exactly four options", "the database refuses a correct option outside the four", "the database refuses a question with an empty option list", "the database refuses a question with an empty option slot" (data) | yes: the stubs returned `{ ok: true }`; the table without its checks accepted 3 and 5 options and -1 and 4; the 002 check accepted `{}` and `{A,NULL,C,D}` |

Also tested, with no AC: refuses a blank question; 300 characters accepted and 301 refused, for a question and for an option (unit); refuses a course that doesn't exist; refuses two questions at the same position (data). Each was seen failing first.

Other checks: `npm run verify` ✓ (39 tests in 5 files), `npm run typecheck` ✓, `npm run lint` ✓. Browser tests weren't run because no screen changed. Full evidence: `specs/exam/test-evidence.md`.

## Safe to skim
| Task | What changed | Why it's safe |
|---|---|---|
| T14 · Fix: undo the stray formatting change on an untouched admin page type | Puts back one space on the `PageSummary` line | No behaviour change; that line no longer shows in the diff |
| T2, T13 · steering | One line in `steering/schema.md` giving the new table's meaning and what the database refuses | Docs only (R12) |

## Claude's review
Second review (after fix tasks T13 and T14): Approve. 0 findings kept, 0 dropped. The first review of PR 1 led to fix tasks T13 (the database refuses an empty option list or slot) and T14 (stray formatting), both decided by psawant75 on 2026-12-13 and done in this PR.

| Finding | Decision | Result |
|---|---|---|
| none | – | – |

Unsure: two items, both in H2 and H4 above. They were left as they are, with no fix tasks (psawant75, 2026-12-13).

## Not in this PR
- Later PRs: PR 2 · Admins write exams · PR 3 · A Live course always has an exam · PR 4 · The learner's exam, safe on the server and on its own screen · PR 5 · Learners take the exam and see their score
- Not doing (tech design): a pass mark, per-question feedback, an admin reset of a learner's result, an admin "preview as learner". Fixing the `deletePage` gap, where an admin can delete the last page of a Live course (R6). Adding a transaction to `updateCourseDetails`. Changing the seed's `@launchpadworks.example` email domain.

## Try it
There's no screen in this PR. Run `npm test`. The data tests in `lib/data/courses.test.ts` show:
1. A three-question exam is saved and read back in order, with its correct options.
2. Saving again replaces the old questions.
3. A six-question exam is refused with the rule's reason, and the old exam is unchanged.
4. A question with an empty option list, or with an empty option slot, is refused by the database. A question with four filled-in options is still stored.
