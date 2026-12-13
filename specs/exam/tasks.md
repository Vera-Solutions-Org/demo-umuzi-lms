# Tasks: Exam
> 13 tasks · 4 PRs · Reader: tech lead, approve order and scope

## Plan at a glance
| # | Task | Layer | Needs | Covers | PR | Risk | Size |
|---|---|---|---|---|---|---|---|
| T1 | An exam is valid only with one to five questions, each with four filled-in options and one correct | Domain | – | AC-2, AC-3 | 1 | low | S · ~2 files, ~80 lines |
| T2 | The database stores exam questions and a score, and refuses a broken question or score | DB | – | AC-2, AC-3 | 1 | high 👤 | M · ~3 files, ~110 lines |
| T3 | An admin's exam is saved whole, replacing the old one, and an invalid exam stores nothing | BE | T1, T2 | AC-1, AC-2, AC-3 | 1 | medium | M · ~2 files, ~170 lines |
| T4 | An admin writes a course's exam in an exam editor | BE · UI | T3 | AC-1 | 2 | medium | M · ~6 files, ~190 lines |
| T5 | A course can't go Live without an exam, and a Live course's exam can't be saved broken | Domain · DB · BE | T4 | AC-4 | 2 | high 👤 | M · ~7 files, ~180 lines |
| T6 | The demo's three Live courses each have an exam | Seed | T4 | AC-4 | 2 | low | S · ~2 files, ~80 lines |
| T7 | The score is the share of right answers, as a whole percent | Domain | – | AC-7 | 3 | low | S · ~2 files, ~50 lines |
| T8 | A learner's course read carries the exam questions and their stored score, never the correct answers | BE | T3, T5 | AC-5 | 3 | high 👤 | S · ~2 files, ~90 lines |
| T9 | Submitting answers records the completion with its score, once, only for a fully answered Live course | BE | T7, T8 | AC-6, AC-7, AC-8 | 3 | high 👤 | M · ~2 files, ~190 lines |
| T10 | The exam replaces the Complete button at the end of the course, and submitting it completes the course | BE · UI | T6, T9 | AC-5, AC-6 | 4 | medium | M · ~5 files, ~170 lines |
| T11 | The exam is the only way to complete a course: the old complete path is gone | BE · UI | T10 | AC-6 | 4 | medium | S · ~6 files, ~80 lines |
| T12 | The learner sees their score after submitting and when they come back, with no second try | UI | T11 | AC-7, AC-8 | 4 | low | S · ~3 files, ~80 lines |
| T13 | Fix: the exam's texts are trimmed in one place, the domain rule, and the save stores what the rule returns | Domain · BE | T3 | AC-2, AC-3 | 1 | low | S · ~4 files, ~40 lines |

👤 = needs a person to check or act (see the task's **Needs a person** line).

Storage and rules come first, then the admin side (so every Live course can have an exam before the rule demands one), then the learner's server side, then the learner's screens. The old Complete button keeps working until the exam replaces it in T10, so the app works after every task, on a fresh database and on the deployed demo alike.

### Rules referenced
Short meanings only. The full rules and their reasons live in the linked files.

| Code | Meaning | Source |
|---|---|---|
| R2 | One user action is one transaction, and you lock what you check | steering/coding-rules.md |
| R3 | Business rules are pure functions with a unit test beside them; callers don't re-decide | 〃 |
| R4 | A Server Action checks the persona, validates every argument, makes one data call, then returns or redirects | 〃 |
| R5 | The server enforces every rule; the UI only hides | 〃 |
| R6 | A Live course passes the go-live rules after every write, not only when its status changes | 〃 |
| R7 | Learners only ever see Live courses, filtered in SQL | 〃 |
| R8 | A client component gets only what the person looking at it may see | 〃 |
| R9 | "Only once" is a unique constraint, with the conflict handled on purpose | 〃 |
| R12 | A schema change is a new migration file, with the meaning of new tables and columns in the schema notes | 〃 |
| test rule T3 | Don't change or delete an existing test to make a new one pass | .claude/rules/tests.md |
| test rule T6 | A browser test that needs new data creates it through the UI, or adds it to the seed with every dependent spec updated together | 〃 |
| test rule T7 | Test both sides of every behaviour, and each limit on both sides; a refusal test checks nothing was stored | 〃 |
| Q1 | Seed gets an exam for each of its 3 Live courses; on the deployed demo the migration sets Live courses without an exam back to Draft | tech design |
| Q2 | The score is kept with the completion and shown again on return; no retake | 〃 |
| Q4 | Whole percent, halves round up (1/3 → 33%, 2/3 → 67%) | 〃 |
| Q5 | Every question must be answered; Submit stays disabled until then and the server refuses anything else | 〃 |
| TQ1 | One questions table with four option columns and the correct option's number | 〃 |
| TQ2 | The score is a nullable column on the existing completion row | 〃 |

"Test rule Tn" is a test-writing rule, not one of this plan's tasks.

---
## PR 1 · An admin's exam can be saved, and a broken one never is
> The exam's validity rule, its storage and the save, proven by unit and data tests before any screen exists. Comes first because every later task reads or writes these questions. It changes nothing a learner or admin sees, so it is safe to deploy on its own.

### T1 · An exam is valid only with one to five questions, each with four filled-in options and one correct
**Layer:** Domain · **Needs:** – · **Tech:** validation rule (no database) · unit test
**What changes**
- Domain: a rule that accepts an exam of one to five questions, each with question text up to 300 characters, four option texts up to 150 characters each, and a correct option numbered 1 to 4; texts are trimmed, so a blank-only text counts as empty; otherwise it gives a reason an admin can read.

**Works when:** the rule's tests show
- 1 and 5 questions accepted; 0 and 6 refused
- 3 options, an empty option, or a blank-only option refused
- correct option 0 and 5 refused; 1 and 4 accepted
- a 300-character question accepted, 301 refused; a 150-character option accepted, 151 refused

**Reviewer checks:** the limits match AC-2, AC-3 and the tech design's text-length assumption, each tested on both sides (R3, test rule T7).
- [x] done

### T2 · The database stores exam questions and a score, and refuses a broken question or score
**Layer:** DB · **Needs:** – · **Tech:** new table + migration · check constraints · unique constraint · cascade delete · nullable column · schema notes · data test
**What changes**
- Database: a questions table, one row per question of a course, at positions 1 to 5, with four option texts and the correct option's number (TQ1); deleted with its course.
- Database: a nullable score column on course completions, 0 to 100 (TQ2); old completions keep no score.
- Steering: the meaning of the new table and column in the schema notes (R12).

**Works when:** the data tests show
- positions 1 and 5 and correct options 1 and 4 are stored; position 6, correct option 5, and a second question at the same position are refused
- scores 0 and 100 and no score are stored; 101 is refused
- deleting the course deletes its questions

**Reviewer checks:** what must always hold is a database check, not only code (TQ1, R12).
**👤 Needs a person:** a migration someone runs; it only adds a table and a nullable column.
- [x] done

### T3 · An admin's exam is saved whole, replacing the old one, and an invalid exam stores nothing
**Layer:** BE · **Needs:** T1, T2 · **Tech:** admin read · write in one transaction · row lock on the course · domain rule call · data test
**What changes**
- Backend: read a course's exam for the admin, correct options included.
- Backend: save a course's whole exam in one transaction that locks the course first, checks the exam with T1's rule, and replaces all its questions; on refusal it returns the rule's reason.

**Works when:** the data tests show
- saving three questions stores them, and the admin read returns them in order
- saving two questions over those three leaves exactly the two
- saving six questions, or one with an empty option, is refused and the old exam is unchanged

**Reviewer checks:** the lock is taken before the check and the delete-then-insert is one transaction (R2, R5).
- [x] done

### T13 · Fix: the exam's texts are trimmed in one place, the domain rule, and the save stores what the rule returns
**Layer:** Domain · BE · **Needs:** T3 · **Tech:** domain rule returns the trimmed exam · unit test · data function stores the rule's result · data test
**What changes**
- Domain: T1's rule, when it accepts an exam, also gives back the exam with its question and option texts trimmed (review finding #1, R3).
- Backend: T3's save stores the exam the rule gave back and no longer trims texts itself (`lib/data/courses.ts:118`).

**Works when:** the tests show
- the rule gives back "  What is a ladder?  " as "What is a ladder?", and each option trimmed the same way
- saving an exam with padded texts stores and reads back the trimmed texts
- the existing T1 and T3 tests still pass unchanged

**Reviewer checks:** no trimming is left in `lib/data` (R3); existing tests are not weakened (test rule T3).
- [x] done

---
## PR 2 · Admins write exams, and a Live course must have one
> The admin screen comes before the go-live rule, so an admin can always add the exam the rule asks for. The step that moves exam-less Live courses back to Draft lands here with the rule, not earlier, so no deploy leaves courses hidden without the editor to fix them.

### T4 · An admin writes a course's exam in an exam editor
**Layer:** BE · UI · **Needs:** T3 · **Tech:** new admin route + loading state · client component with a form · server action with zod validation · admin-only check · browser test
**What changes**
- UI: an "Exam" link on the admin's course page opens an exam editor: up to five questions (the add button is disabled at five), each with four option boxes and a required choice of the correct one, plus remove buttons; it opens with the saved exam, if any.
- BE: a save-exam action, admin only, that validates every field and calls T3's save; the refusal reason shows as a message.

**Works when:** an admin writes a two-question exam, saves it and sees it again after a refresh; saving with an empty option shows the reason and nothing changes.

**Reviewer checks:** the action is persona → validation → one data call (R4); the form copies the existing admin page form, not a new pattern; the editor's layout is judged by eye.
- [x] done

### T5 · A course can't go Live without an exam, and a Live course's exam can't be saved broken
**Layer:** Domain · DB · BE · **Needs:** T4 · **Tech:** domain rule change · unit test · go-live write counts questions · re-check inside the save transaction · data migration (Live without exam → Draft) · data tests · data-test helper change · browser test changes
**What changes**
- Domain: the go-live rule also needs at least one question, with the reason "Add an exam before setting the course Live."
- Backend: setting a course Live counts its questions; saving the exam of a Live course re-runs the go-live rule in the same transaction (R6).
- Database: a second migration sets any Live course without an exam back to Draft, so existing data obeys the new rule (Q1). This moves that one step out of T2's migration (the tech design put both in one file), so it ships together with the rule and the editor.
- Tests: the data-test helper that makes a Live course saves an exam first; the admin browser test that creates a course and sets it Live writes an exam through the editor first (test rule T6).

**Works when:** the tests show
- a course with pages and no exam stays Draft, and the admin sees the new reason
- a course with pages and an exam goes Live
- a course with an exam but no pages still gets the old "Add at least one page" reason
- saving an empty or invalid exam on a Live course is refused, the old exam stays, and the course stays Live

**Reviewer checks:** the rule lives in one place and both writes call it (R3, R6); existing tests are extended, not weakened (test rule T3); by hand, on a local database with one Live course with questions and one without, running the migration moves only the second to Draft.
**👤 Needs a person:** a migration someone runs: on the deployed demo it moves Live courses without an exam to Draft, which only an admin can undo by hand after adding an exam; also check the rule's reason text.
- [x] done

### T6 · The demo's three Live courses each have an exam
**Layer:** Seed · **Needs:** T4 · **Tech:** seed change · browser test
**What changes**
- Seed: each of the three Live demo courses gets a short made-up exam (Q1); the first Live course has exactly three questions, which the learner browser tests in T10 and T12 answer, the others two each. At least one seeded completion stays without a score, as a completion from before exams, for T12's test.

**Works when:** a new browser test opens each seeded Live course's exam editor as an admin and sees its questions; the existing browser tests still pass.

**Reviewer checks:** the questions are made up and fit each course's subject; nothing real in them.
- [x] done

---
## PR 3 · The server scores an exam and records the completion
> The learner-side rules that matter most (no peeking at answers, no completion without a full exam, only once), proven by data tests before the screen uses them. The old Complete path still works alongside until PR 4.

### T7 · The score is the share of right answers, as a whole percent
**Layer:** Domain · **Needs:** – · **Tech:** scoring rule (no database) · unit test
**What changes**
- Domain: a rule that turns the number right out of the number of questions into a whole percent, halves rounding up (Q4); it refuses a total of zero questions rather than divide by zero.

**Works when:** the rule's tests show 0 of 1 → 0, 1 of 3 → 33, 2 of 3 → 67, 1 of 2 → 50, 5 of 5 → 100, and 0 of 0 refused.

**Reviewer checks:** every question weighs the same and rounding matches Q4 (R3).
- [x] done

### T8 · A learner's course read carries the exam questions and their stored score, never the correct answers
**Layer:** BE · **Needs:** T3, T5 · **Tech:** learner read change (select list) · data test
**What changes**
- Backend: the learner's read of a Live course also returns each question's position, text and four options, and the learner's stored score if they've completed it; it never selects the correct option.

**Works when:** the data tests show
- a Live course's questions come back in order with their options and no correct-option field
- a completion with a score returns that score; a completion with no score returns none
- a Draft course still returns nothing

**Reviewer checks:** the correct option is never selected in the learner read, so it can't reach the browser (R8, R7).
**👤 Needs a person:** this decides what a learner's browser can see; check the selected columns.
- [x] done

### T9 · Submitting answers records the completion with its score, once, only for a fully answered Live course
**Layer:** BE · **Needs:** T7, T8 · **Tech:** write in one transaction · row lock on the Live course · answer coverage check · insert on conflict do nothing · data test
**What changes**
- Backend: a submit write that takes one chosen option (1 to 4) per question position, locks the Live course, loads its questions, checks there is exactly one answer per question position and every option number is 1 to 4, scores with T7's rule, and records the completion with the score; a second submit keeps the first score and returns it; a course with no questions is refused.

**Works when:** the data tests show
- answering all three questions with two right records a completion with score 67
- a missing answer, an answer for a question the course doesn't have, or option 5 is refused and no completion exists
- a Draft course, or a course with no questions, is refused and no completion exists
- a second submit with different answers keeps the first score

**Reviewer checks:** the server computes the score from the stored correct options, never from the browser, and "once" is the existing unique constraint (R5, R9, R2).
**👤 Needs a person:** this is now how completions are recorded; check the refusals and the conflict handling.
- [x] done

---
## PR 4 · Learners take the exam and see their score
> The screens on top of the server work in PR 3, then the old Complete path goes away, so submitting the exam becomes the only way to complete a course. The three tasks merge together: between them a returning learner sees no score yet.

### T10 · The exam replaces the Complete button at the end of the course, and submitting it completes the course
**Layer:** BE · UI · **Needs:** T6, T9 · **Tech:** client component with a radio group per question · disabled submit until all answered · server action with zod validation (learner only) · browser test changes
**What changes**
- UI: after the last page, the learner sees the exam's questions with four options each, in place of the Complete button; Submit stays disabled until every question has an answer (Q5); submitting goes to the done page.
- BE: a learner-only submit action that validates the slug and answers and calls T9's write.
- Tests: the learner browser tests and the screen tests answer the seeded exams instead of clicking Complete (test rule T6).

**Works when:** a learner reads the first seeded Live course to the end, sees its three questions, cannot submit until all are answered, submits, and lands on the done page with the course marked Completed.

**Reviewer checks:** the component's props hold no correct options (R8); the exam's layout is judged by eye.
- [x] done

### T11 · The exam is the only way to complete a course: the old complete path is gone
**Layer:** BE · UI · **Needs:** T10 · **Tech:** removal of a server action and a data write · removal of their data tests · docs text
**What changes**
- BE: the old complete action and its write are removed, with their data tests, since T9's tests cover the same refusals (test rule T3).
- UI: the admin course page text that mentions how learners finish a course says they take the exam.
- Docs: the README, the architecture notes on the end of a course, and the end-of-course component's comment say the exam completes a course.

**Works when:** the fast tests, type check and browser tests pass with the old action and write gone.

**Reviewer checks:** by reading: no code path writes a completion except the exam submit (the seed script aside) (R5); the removed tests are only the old write's, and each of their refusals is still tested in T9.
- [x] done

### T12 · The learner sees their score after submitting and when they come back, with no second try
**Layer:** UI · **Needs:** T11 · **Tech:** done page change · end-of-course result state · browser test
**What changes**
- UI: the done page shows "Score 67%"; coming back to a completed course shows "Completed on 12 March · Score 67%" instead of the questions; a completion from before exams shows only the date (Q2).

**Works when:** the browser tests show
- a learner submits the first seeded course with two of three right and sees "Score 67%"
- reopening that course shows the date and score and no Submit button
- a seeded completion with no score shows only its date

**Reviewer checks:** the score shown is the stored one, not recomputed in the browser (Q2, R5).
- [ ] done

---
## Notes
- Not doing (tech design, binding): other question types, weighted questions, pass marks, time limits, certificates, retakes, per-question review after submitting, a delete-exam button, fixing the R6 gap in page delete / update / move, the transaction in course detail updates, the seed email domain question.
- Changed from the tech design: the Live-to-Draft step is its own migration in T5 instead of part of T2's, so PR 1 can be deployed alone without hiding courses. Same statement, same effect. The tech design's builder details still show one migration file; this plan wins where they differ.
- Deployed demo: after T5 ships, the deploy step lists the courses moved to Draft (Q1); an admin adds their exams and sets them Live again. Not a task here.
- Reader test: 3/4 core and 1/5 own questions answered from the doc · 4 blocking spots: 4 fixed, 0 rejected · 17 minor: 15 fixed (open: task ids next to test-rule ids read alike; no single list of by-hand checks)
