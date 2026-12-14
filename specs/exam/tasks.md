# Tasks: Exam
> 11 tasks · 4 PRs · Reader: tech lead, approve order and scope

## Plan at a glance
| # | Task | Layer | Needs | Covers | PR | Risk | Size |
|---|---|---|---|---|---|---|---|
| T1 | Record the exception for courses made Live before exams existed | Steering | – | — | 1 | medium 👤 | S · ~1 file, ~10 lines |
| T2 | An exam must have one to five questions, each with four options and one correct | Domain | – | AC-2, AC-3 | 1 | low | M · ~2 files, ~110 lines |
| T3 | A score is a whole percentage, every question weighing the same | Domain | – | AC-7 | 1 | low | S · ~2 files, ~40 lines |
| T4 | Save a course's exam whole, refusing an invalid one | DB · BE | T2 | AC-1, AC-2, AC-3 | 1 | high 👤 | M · ~5 files, ~180 lines |
| T5 | Admin writes a course's exam on its own screen | BE · UI | T4 | AC-1 | 2 | medium | M · ~6 files, ~190 lines |
| T6 | A course can't go Live without an exam | Domain · BE · Seed | T5 | AC-4 | 2 | high 👤 | M · ~6 files, ~150 lines |
| T7 | A learner reads a Live course's exam, without the correct answers | BE | T4 | AC-5 | 3 | high 👤 | M · ~2 files, ~100 lines |
| T8 | Submitting an exam scores it and completes the course, once | BE | T3, T7 | AC-6, AC-7, AC-8 | 3 | high 👤 | M · ~2 files, ~190 lines |
| T9 | Learner takes the exam as the course's final screen and sees their score | BE · UI | T6, T8 | AC-5, AC-6, AC-7 | 4 | medium | M · ~7 files, ~200 lines |
| T10 | Only the exam completes a course: the old Complete path is gone | BE · Steering | T9 | AC-6 | 4 | medium 👤 | S · ~5 files, ~80 lines (mostly removed) |
| T11 | Coming back shows the learner's score, not the exam | BE · UI | T9 | AC-8 | 4 | low | S · ~4 files, ~80 lines |

👤 = needs a person to check or act (see the task's **Needs a person** line).

Rules and storage come first, then the admin side (writing an exam, then requiring one to go Live, once there's a screen to write it), then the learner's server side, then the learner's screens. The old Complete button keeps working until the exam replaces it, and from PR 2 on an admin can write the exam a course needs to go Live, so the app works after every task and every PR merges on its own. The demo site gets the feature only after PR 4, through the demo deploy step.

### Rules referenced
Short meanings only. The full rules and their reasons live in the linked files.

| Code | Meaning | Source |
|---|---|---|
| R2 | One user action is one transaction, and you lock what you check | steering/coding-rules.md |
| R3 | Business rules are pure functions with a unit test beside them; callers don't re-decide | 〃 |
| R4 | A Server Action checks the persona, validates every argument, makes one data call, then returns or redirects | 〃 |
| R5 | The server enforces every rule; the UI only hides | 〃 |
| R6 | A Live course always passes the go-live rules, after every write | 〃 |
| R7 | Learners only ever see Live courses | 〃 |
| R8 | A client component gets only what its viewer may see | 〃 |
| R9 | "Only once" is a unique constraint, with the conflict handled on purpose | 〃 |
| R12 | A schema change is a new migration file, plus the meaning of new tables and columns in the schema steering, in the same change | 〃 |
| test rule T3 | Don't change or delete an existing test to make a new one pass | .claude/rules/tests.md |
| test rule T6 | A browser test that needs new data creates it through the UI, or adds it to the seed with every dependent spec updated in the same change | 〃 |
| test rule T7 | Test both sides of every behaviour: the allowed case, each refusal, each limit on both sides | 〃 |
| Q1 | Live courses without an exam stay Live; the final screen says the exam isn't ready and they can't be completed (B) | tech design |
| Q2 | Completions from before exams stand, with no score, just the date (A) | 〃 |
| Q3 | The percentage is rounded to the nearest whole percent (A) | 〃 |
| Q4 | Exams stay editable; past scores are kept; a submit against a changed exam is refused (A) | 〃 |
| Q5 | The learner sees their percentage only (A) | 〃 |
| TQ1 | A questions table per course, plus a score column on completions (A) | 〃 |
| TQ2 | Plain radio inputs styled to match; no new dependency (A) | 〃 |

"Test rule Tn" is a test-writing rule, not one of this plan's tasks.

---
## PR 1 · The exam's rules and its storage
> The team-rule exception, the two pure rules and the admin save, proven by unit and data tests before any screen exists. Nothing a user sees changes yet, so this PR is safe to merge on its own.

### T1 · Record the exception for courses made Live before exams existed
**Layer:** Steering · **Needs:** – · **Tech:** steering change (coding rules)
**What changes**
- Steering: record the exception to R6 in the coding rules: a course that was Live before exams shipped may stay Live without an exam; its final screen says the exam isn't ready and it can't be completed until an admin writes one (Q1). It ends for each course as soon as its exam is saved, and no new course can go Live without one. As today, the go-live rule runs when a course is set Live, so editing such a course's pages doesn't refuse; if it is set back to Draft, it needs an exam to go Live again.

**Works when:** the coding rules state the exception next to R6, with what it allows, why and until when.

**Reviewer checks:** the wording allows only what Q1 B decided and nothing wider (R6).
**👤 Needs a person:** a lead approves the wording of a team rule change.
- [x] done

### T2 · An exam must have one to five questions, each with four options and one correct
**Layer:** Domain · **Needs:** – · **Tech:** validation rule (no database) · unit test
**What changes**
- Domain: a rule that accepts an exam of one to five questions, each with a required question text of up to 300 characters and exactly four required options of up to 150 characters, exactly one marked correct; anything else gets a reason.

**Works when:** the rule's tests show
- 1 and 5 questions accepted; 0 and 6 refused
- 4 options accepted; 3 and 5 refused
- exactly 1 correct accepted; 0 and 2 correct refused
- a blank or over-long question or option refused

**Reviewer checks:** each limit is tested on both sides; the counts match AC-2 and AC-3, and the text lengths match the tech design's plain-text assumption (R3, test rule T7).
- [x] done

### T3 · A score is a whole percentage, every question weighing the same
**Layer:** Domain · **Needs:** – · **Tech:** calculation rule (no database) · unit test
**What changes**
- Domain: a rule that turns "correct out of total" into a percentage rounded to the nearest whole number (Q3).

**Works when:** the rule's tests show 0 of 5 is 0%, 1 of 3 is 33%, 2 of 3 is 67%, 1 of 8 is 13% (a half rounds up) and 5 of 5 is 100%.

**Reviewer checks:** rounding is to the nearest whole percent, as Q3 decided (R3).
- [x] done

### T4 · Save a course's exam whole, refusing an invalid one
**Layer:** DB · BE · **Needs:** T2 · **Tech:** new table + migration · new nullable column · check constraints · transaction with row lock · data function · schema steering update · data test
**What changes**
- Database: a questions table, one row per question of a course, with its four options, which one is correct and its position (TQ1); course completions gain an empty-by-default score column (Q2). The schema steering explains both.
- Backend: save a whole exam in one transaction that locks the course, re-runs the exam rule, and replaces the old questions; an invalid exam stores nothing.

**Works when:** the data tests show
- a valid exam of three questions is saved and read back in order
- saving again replaces the old questions
- six questions, or a question with two correct options, is refused with the rule's reason and nothing changes
- saving no questions on a Live course is refused, so its exam stays

**Reviewer checks:** the save is one transaction that locks the course and re-checks the rule on the server, and the migration only adds (R2, R5, R6, R12).
**👤 Needs a person:** the new table and column mean running a database migration; check what it adds before saying yes.
- [x] done

---
## PR 2 · Admins write exams, and Live needs one
> The admin side end to end. The editor comes before the go-live rule so that admins (and the browser tests) can write an exam before the rule demands one; the seed gets its exams in the same task as the rule.

### T5 · Admin writes a course's exam on its own screen
**Layer:** BE · UI · **Needs:** T4 · **Tech:** server action with persona check and zod schema · new route with loading state · admin read query · client form with radio inputs · link from the course page · browser test
**What changes**
- Backend: an admin action that saves the exam, and a read of a course's exam with its correct answers for the admin.
- UI: a new exam screen for each course, reached from the admin's course page: up to five questions, four options each, one picked as correct with plain radio inputs (TQ2); saving shows a success message or the rule's reason. The course page's line about the last page ending with a Complete button is reworded to say the course ends with an exam.

**Works when:** in a browser test, the admin opens a course's exam screen, writes two questions, saves, reloads and sees them with the correct options still picked; saving a question with no correct option picked shows the reason and keeps the form.

**Reviewer checks:** the action checks the admin persona and validates every field before saving (R4).
- [ ] done

### T6 · A course can't go Live without an exam
**Layer:** Domain · BE · Seed · **Needs:** T5 · **Tech:** domain rule change · question count in the go-live transaction · seed change · data test helper change · unit test · data test · browser test update
**What changes**
- Domain: the go-live rule also needs at least one exam question; a course with no pages still gets today's page reason first.
- Backend: setting a course Live counts its questions inside the same locked transaction.
- Seed: the three Live demo courses get an exam each. Databases already running (local and the deployed demo) aren't changed: their Live courses fall under the T1 exception until an admin writes exams (Q1). The data tests' helper that makes a Live course writes an exam first (test data, not an assertion).
- Browser tests: the admin test that sets a course Live writes its exam first; a new check sees the refusal for a course with pages but no exam (test rule T6).

**Works when:** the tests show
- a course with pages and an exam goes Live
- a course with pages and no exam is refused with the rule's exam reason, shown as a message, and stays Draft
- a course with no pages still gets the page reason
- a Live course with no exam that is set back to Draft is refused when set Live again

**Reviewer checks:** the question count is read inside the locked transaction, not before it, and every seeded Live course has an exam (R2, R6).
**👤 Needs a person:** changes the seed, which resets with the database; check the three demo exams read as fictional and sensible.
- [ ] done

---
## PR 3 · The learner's exam, decided on the server
> Reading and submitting the exam, with every "the server decides" risk proven by a data test before the learner's screen uses them. Nothing visible changes yet.

### T7 · A learner reads a Live course's exam, without the correct answers
**Layer:** BE · **Needs:** T4 · **Tech:** learner read query filtered to Live · field-limited select · data test
**What changes**
- Backend: a learner read of a Live course's questions and options, in the order the admin wrote them, that never includes which option is correct. A Draft course gives nothing; a Live course with no exam gives an empty exam (Q1).

**Works when:** the data tests show
- a Live course's exam comes back in order with no correct-answer field
- a Draft course's exam isn't returned
- a Live course with no exam comes back as empty

**Reviewer checks:** the correct option is never selected for the learner, and the read filters to Live in the query (R7, R8).
**👤 Needs a person:** decides what learners see; check nothing about the correct answer leaves the server.
- [ ] done

### T8 · Submitting an exam scores it and completes the course, once
**Layer:** BE · **Needs:** T3, T7 · **Tech:** transaction with row lock · insert with conflict handling · server-side scoring · data test
**What changes**
- Backend: a submit that, in one transaction, locks the Live course, checks the submit names exactly the current questions with one chosen option each, scores it with the score rule, and records the completion with its score. A repeat gives back the first score and changes nothing.

**Works when:** the data tests show
- a full submit records the completion and returns the score
- a second submit with different answers returns the first score and stores nothing new
- a missing answer, a Draft course, a Live course with no exam (Q1) and answers for questions that were changed since (Q4, "This exam was changed. Reload the page to see the new version.") are each refused and store nothing

**Reviewer checks:** the score is worked out on the server from the stored answers, and "once" relies on the existing unique constraint, not a check in code (R2, R5, R9).
**👤 Needs a person:** this is the only writer of a completion from now on; check every refusal stores nothing.
- [ ] done

---
## PR 4 · Learners take the exam
> The learner's screens on top of the proven server side, then removing the old way to complete. The Complete button goes in the same PR the exam arrives in, so no build has both or neither.

### T9 · Learner takes the exam as the course's final screen and sees their score
**Layer:** BE · UI · **Needs:** T6, T8 · **Tech:** server action with persona check and zod schema · props built field by field · client component step with radio inputs · done page change · browser test update
**What changes**
- Backend: a learner action that submits the answers and goes to the done page.
- UI: after the last page, the reader's final step is the exam, with its own "Exam" item in the sidebar; the learner picks one option per question and submits; the done page shows "You scored N%". A Live course with no exam shows "The exam for this course isn't ready yet" in its place (Q1). The Complete button is gone from the reader.
- Browser tests: the tests that clicked "Complete course" take the exam instead, using the seeded exams (test rule T6).

**Works when:** the learner reads to the end of a seeded course, sees the exam, answers it and lands on the done page showing their percentage; the submit button stays disabled until every question is answered.

**Reviewer checks:** the exam's props hold no correct answers, and the action validates every answer before the one data call (R4, R8).
- [ ] done

### T10 · Only the exam completes a course: the old Complete path is gone
**Layer:** BE · Steering · **Needs:** T9 · **Tech:** remove old server action and data function · remove their data tests · steering example update
**What changes**
- Backend: the old complete action and the data function behind it are removed, with their data tests, as the tech design records.
- Steering: the coding rules' and architecture's examples that pointed at the old complete function point at the exam submit instead; the rules' wording doesn't change.

**Works when:** a search of the code for writes to course completions finds only the exam submit, and the fast tests, types, lint and browser tests pass with the old tests gone.

**Reviewer checks:** the removed tests are only the old complete function's, as the tech design approved; no other test changed (R5, test rule T3).
**👤 Needs a person:** deletes existing tests on purpose; confirm it matches the tech design's decision.
- [ ] done

### T11 · Coming back shows the learner's score, not the exam
**Layer:** BE · UI · **Needs:** T9 · **Tech:** learner read returns the score · reader final step for a finished learner · browser test update
**What changes**
- Backend: the learner's course read also returns their stored score.
- UI: a learner who has finished sees "You scored N% on" the date in place of the exam; a completion from before exams shows only "Completed on" the date (Q2, Q5).

**Works when:** the learner who took the exam returns to the course, reads to the end and sees their score and date with no exam to take; a learner with an old completion sees only the date.

**Reviewer checks:** no exam form or submit button is shown to a finished learner, and the server refusal from T8 still backs it (R5).
- [ ] done

---
## Notes
- Not doing (tech design, binding): an admin preview of the exam as a learner, an admin view of learners' scores, a pass mark, retakes, showing which answers were right or the correct answers, fixing the known gap where an admin can delete the last page of a Live course.
- Reader test: 2 rounds · 3/4 core and 5/6 own questions answered from the doc · 4 blocking spots: 4 fixed, 0 rejected · 10 minor: 5 fixed
