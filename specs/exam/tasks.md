# Tasks: Exam
> 12 tasks · 4 PRs · Reader: tech lead, approve order and scope

## Plan at a glance
| # | Task | Layer | Needs | Covers | PR | Risk | Size |
|---|---|---|---|---|---|---|---|
| T1 | An exam is valid only with 1–5 questions, each with four options and one correct | Domain | – | AC-2, AC-3 | 1 | low | S · ~2 files, ~100 lines |
| T2 | The score is a whole percentage, every question weighing the same | Domain | – | AC-7 | 1 | low | S · ~2 files, ~50 lines |
| T3 | An admin saves a whole exam for a course; an invalid one is refused | DB · BE | T1 | AC-1, AC-2, AC-3 | 1 | high 👤 | M · ~5 files, ~190 lines |
| T4 | Every demo course has an exam, and the admin's course page says so | Seed · UI | T3 | AC-1 | 2 | low | M · ~3 files, ~115 lines |
| T5 | A course's exam opens on its own screen, showing the saved questions | UI | T4 | AC-1 | 2 | low | M · ~4 files, ~150 lines |
| T6 | The admin saves the exam from that screen; an invalid one is refused with a reason | BE · UI | T3, T5 | AC-1, AC-2, AC-3 | 2 | medium | M · ~4 files, ~130 lines |
| T7 | A course can't go Live without an exam | Domain · BE · UI | T6 | AC-4 | 3 | medium | M · ~6 files, ~130 lines |
| T8 | A learner reads a Live course's exam without the correct answers | BE | T3 | AC-5 | 3 | high 👤 | S · ~2 files, ~80 lines |
| T9 | Submitting the exam scores it on the server and completes the course, once | BE | T2, T3 | AC-6, AC-7, AC-8 | 3 | high 👤 | M · ~2 files, ~140 lines |
| T10 | A submit with missing, out-of-range or outdated answers is refused | BE | T9 | AC-6 | 4 | high | M · ~2 files, ~90 lines |
| T11 | After the last page the learner takes the exam and lands on the done page | BE · UI | T8, T10 | AC-5, AC-6 | 4 | medium | M · ~7 files, ~200 lines |
| T12 | The learner sees their score, and a completed course never shows the exam again | BE · UI | T9, T11 | AC-7, AC-8 | 4 | medium | M · ~6 files, ~120 lines |

👤 = needs a person to check or act (see the task's **Needs a person** line).

Order: rules first, then storage, then screens, so the app works after every task. The PRs merge into the feature branch one by one. The feature reaches the demo site only after all four are reviewed, so the in-between states (for example the old Complete button still working until T12) are never deployed.

### Rules referenced
Short meanings only. The full rules and their reasons live in the linked files.

| Code | Meaning | Source |
|---|---|---|
| R2 | One user action is one transaction; lock what you check (`for update`) | `steering/coding-rules.md` |
| R3 | Business rules are pure functions in `lib/domain/*` with a unit test; callers don't re-decide | 〃 |
| R4 | A Server Action: persona check → zod → one `lib/data` call → result or redirect | 〃 |
| R5 | The server enforces every rule; the UI only hides | 〃 |
| R6 | A Live course passes the go-live rules after every write, not only on status change | 〃 |
| R7 | Learners only ever see Live courses | 〃 |
| R8 | A client component gets only what its viewer may see; props are readable in the browser | 〃 |
| R9 | "Only once" is a unique constraint, with the conflict handled on purpose | 〃 |
| R12 | A schema change is a new migration plus its meaning in `steering/schema.md` | 〃 |
| Test rule T3 | Don't change or delete an existing test to make a new one pass | `.claude/rules/tests.md` |
| Test rule T5 | Fake people only: made-up names, `@example.org` emails | 〃 |
| Test rule T6 | A browser test that needs new data creates it through the UI or the seed | 〃 |
| Q1 | Live courses with no exam are set back to Draft by the migration | `tech-design.md` |
| Q2 | Earlier completions stay complete, with no score and no exam | 〃 |
| Q4 | Whole percent, half rounded up; no pass mark | 〃 |
| TQ1 | One questions table, four option columns, correct option checked to be 1–4 | 〃 |
| TQ3 | The old Complete write and action are removed; their data tests move to the submit | 〃 |

"Test rule Tn" is a test-writing rule, not one of this plan's tasks.

---
## PR 1 · Exam rules and storage
> The two pure rules and the exam's storage, proven by unit and data tests. No screens yet.

### T1 · An exam is valid only with 1–5 questions, each with four options and one correct
**Layer:** Domain · **Needs:** – · **Tech:** validation rule (no database) · unit test
**What changes**
- Domain: a rule that accepts an exam of one to five questions, each with question text of 1–500 characters, exactly four options of 1–200 characters, and a correct option numbered 1 to 4, and gives a reason otherwise. "Exactly one correct" (AC-3) holds by shape: each question stores one correct option number (TQ1), so "none" or "two correct" can't be expressed; a missing or out-of-range number is the refusal case.

**Works when:** the unit tests show
- 1 and 5 questions accepted; 0 and 6 refused
- 4 options accepted; 3 and 5 refused
- correct option 1 and 4 accepted; 0, 5 and missing refused
- an empty option refused
- 500 and 200 characters accepted; 501 and 201 refused

**Reviewer checks:** the limits match AC-2, AC-3 and the tech design's assumptions exactly, and options are numbered 1–4, as everywhere else (R3).
- [ ] done

### T2 · The score is a whole percentage, every question weighing the same
**Layer:** Domain · **Needs:** – · **Tech:** scoring rule (no database) · unit test
**What changes**
- Domain: a rule that matches each answer to its question by question id (not by order) and returns the share right as a whole percent, half rounded up (Q4).

**Works when:** the unit tests give
- 0 of 3 = 0, 1 of 3 = 33, 2 of 3 = 67, 1 of 8 = 13 (12.5 rounded up), 5 of 5 = 100
- the same score when the answers arrive in a different order

**Reviewer checks:** rounding is half up as decided in Q4, and answers are matched by id, never by position (R3).
- [ ] done

### T3 · An admin saves a whole exam for a course; an invalid one is refused
**Layer:** DB · BE · **Needs:** T1 · **Tech:** new table + migration · check constraint · nullable column · data migration (Live to Draft) · schema meanings · transaction with row lock · read query · data test
**What changes**
- Database: one migration, as the tech design's Details lay out: a questions table (four option columns, the correct one checked to be 1–4, deleted with its course); an empty score column on completions, used from T9; and every course that is Live today set back to Draft (Q1).
- Steering: the schema meanings gain the new table and column (R12).
- Backend: save a whole exam in one transaction that locks the course, re-checks the T1 rule, and replaces the course's questions; read a course's questions with their correct options for the admin.

**Works when:** the data tests show
- a valid exam of one and of five questions saved and read back in order
- saving again replaces it
- six questions, and a question with a correct option outside 1–4, refused with the rule's reason, and the course's earlier exam unchanged, on a Draft and on a Live course

**Reviewer checks:** the migration matches the approved Details and only adds, apart from the Live-to-Draft update (R12, Q1); the rule is re-checked inside the locked transaction, so a Live course can't be left with an invalid exam (R2, R6).
**👤 Needs a person:** a new migration to run, which sets every Live course on that database to Draft. Locally, a database reset brings back the seeded courses with their exams (from T4). On the demo site the migration runs at deploy, after all four PRs; the courses come back by resetting the demo to the seed, or by an admin writing each exam and setting it Live again; decide which at deploy time (the deploy step reports which courses changed).
- [ ] done

---
## PR 2 · Admins can write an exam
> The seeded exams and the screen to write one. Must come before T7: once a course can't go Live without an exam, the browser test that sets a new course Live has to write its exam through this screen.

### T4 · Every demo course has an exam, and the admin's course page says so
**Layer:** Seed · UI · **Needs:** T3 · **Tech:** seed change · server component section · browser test
**What changes**
- Seed: all five demo courses get a short exam, including the two Draft ones, so "Running an Inclusive Event" can still be set Live in the browser tests after T7; their seeded completions keep no score (Q2). The page text that tells learners to click Complete now points to the exam. Seeded behaviour changes: Live courses now have questions, which T11's browser tests rely on.
- UI: an Exam section on the admin's course page showing how many questions the course has, or "No exam yet".

**Works when:**
- after a database reset, the admin opens a seeded course and sees its question count
- a course the admin creates in the browser test shows "No exam yet"
- the existing browser tests still pass

**Reviewer checks:** the seed stays fictional and each seeded exam passes the T1 rule (test rule T5).
- [ ] done

### T5 · A course's exam opens on its own screen, showing the saved questions
**Layer:** UI · **Needs:** T4 · **Tech:** route + loading state · client component form (controlled state) · browser test
**What changes**
- UI: from the Exam section, a link opens the course's exam screen: one block per question with its text, four options and the correct one marked, filled from what's saved; an empty first question when there is no exam yet.

**Works when:**
- the admin opens a seeded course's exam and sees its questions with the right option marked
- a new course's exam screen opens one empty question
- a learner who opens the exam screen's address doesn't get it

**Reviewer checks:** the screen copies the admin page form pattern, and only admins can open it (R8; the admin area's persona check).
- [ ] done

### T6 · The admin saves the exam from that screen; an invalid one is refused with a reason
**Layer:** BE · UI · **Needs:** T3, T5 · **Tech:** server action · zod schema (shared with the form) · form submit with inline error and toast · add and remove question · browser test
**What changes**
- Backend: an admin save-exam action: persona check, input checks, one call to T3's save.
- UI: Save, Add question (up to five) and Remove question (down to one) on the exam screen; "Exam saved." on success; the reason inline when refused.

**Works when:**
- the admin writes a two-question exam on a Draft course, saves, reloads and sees it
- clearing an option and saving shows the refusal reason, and the saved exam is unchanged

**Reviewer checks:** the action does only persona, zod, one data call, result (R4); the zod limits are the same numbers as T1's rule, which stays the check that counts (R3, R5).
- [ ] done

---
## PR 3 · Server rules for learners
> The server rules where a mistake leaks or breaks results (go-live, answers never sent, score and complete once), each proven by data tests before any learner screen calls them.

### T7 · A course can't go Live without an exam
**Layer:** Domain · BE · UI · **Needs:** T6 · **Tech:** validation rule change · question count in the go-live transaction · unit test · data test · browser test rewrite
**What changes**
- Domain: the go-live rule also needs an exam; a course with pages and no questions is refused with "Add an exam before setting the course Live." The existing unit test moves to the new input shape (the tech design's Technical decisions).
- Backend: the go-live write counts the course's questions inside its locked transaction.
- UI: the admin course page no longer says the course ends with a Complete button; it says it ends with its exam.
- Tests: the data-test helper that makes a Live course writes an exam first. In the admin browser test that creates a course and sets it Live, this task owns the go-live steps: it writes the exam through the T6 screen before going Live. That test's final "Complete course" check is left to T11.

**Works when:**
- unit and data tests: a course with pages and an exam goes Live; one with pages and no exam is refused with the reason and stays Draft
- browser: setting a course with pages and no exam Live shows the reason, and a course with no pages still shows the page reason

**Reviewer checks:** one go-live rule, called by the one go-live write inside its transaction (R3, R2); the existing test edits are the ones the tech design approved (test rule T3).
- [ ] done

### T8 · A learner reads a Live course's exam without the correct answers
**Layer:** BE · **Needs:** T3 · **Tech:** read query (learner side) · data test
**What changes**
- Backend: the learner's read of a Live course also returns its questions in order, each with its id, text and four options, never the correct option, and the learner's stored score if they completed it.

**Works when:** the data tests show
- the questions come back in order with no correct-answer field anywhere in the result
- a Draft course still returns nothing

**Reviewer checks:** the correct option is never selected by the learner read, so it can't reach the browser (R8, R7). This is the riskiest task: if it's wrong, every learner can read the answer key.
**👤 Needs a person:** decides what learners can see; read the learner query's selected columns by hand.
- [ ] done

### T9 · Submitting the exam scores it on the server and completes the course, once
**Layer:** BE · **Needs:** T2, T3 · **Tech:** transaction with row lock · conflict-safe insert on the existing unique constraint · server-side scoring · data test
**What changes**
- Backend: submit answers keyed by question id in one transaction: lock the Live course, load its correct options, score with the T2 rule, and insert the completion with its score once; a second submit returns the first result.
- Tests: the two existing data tests of the old Complete write (once only, Live only) get their equivalents here against the submit (TQ3). The old write stays until T12 removes it.

**Works when:** the data tests show
- no completion before the submit, and one with the right score after
- a second submit with other answers keeps the first score
- a submit on a Draft course is refused with nothing stored

**Reviewer checks:** the score is computed only on the server, and "once" is the unique constraint with the conflict handled on purpose (R5, R9, R2).
**👤 Needs a person:** after T12 this is the only way a completion is written; check it against AC-6 and AC-8.
- [ ] done

---
## PR 4 · Learners take the exam
> The submit's refusals, then the learner's Complete button is swapped for the exam and the old Complete path is removed.

### T10 · A submit with missing, out-of-range or outdated answers is refused
**Layer:** BE · **Needs:** T9 · **Tech:** server-side input check inside the submit transaction · data test
**What changes**
- Backend: before scoring, the submit checks the answers cover exactly the course's current questions, once each, with options 1–4. A submit whose question ids aren't the current ones (the admin saved the exam since the learner opened it) is refused with "This exam has changed. Reload the page to see the new version."

**Works when:** the data tests show a complete set of answers accepted, and each of these refused with nothing stored
- a missing answer
- a repeated question
- an option of 5
- answers to the questions from before an admin's save

**Reviewer checks:** the check uses question ids, not the count, so a changed answer key with the same number of questions is still refused (R5; the tech design's Technical decisions).
- [ ] done

### T11 · After the last page the learner takes the exam and lands on the done page
**Layer:** BE · UI · **Needs:** T8, T10 · **Tech:** client component · server action · zod schema · props built on the server · browser test rewrite
**What changes**
- UI: Next on the last page leads to the exam in place of the Complete button: each question with its four options; Submit stays disabled until every question has an answer; a refusal from T10 shows inline. Picks aren't kept on reload, as reading progress isn't stored (tech design assumptions).
- Backend: a learner submit-exam action: persona check, input checks, one call to the submit, then the done page.
- Tests: this task owns every "Complete course" click and check in the browser tests (the learner reading test, the end of the admin go-live test, and the screen tests on two courses); each answers the exam instead (test rule T6).

**Works when:**
- a learner reads to the end of a seeded Live course and sees its questions
- Submit is disabled while one is unanswered
- the learner answers all, submits and lands on the done page; the course card then shows Completed

**Reviewer checks:** the reader's props carry only the T8 fields, no correct option (R8); the action follows persona, zod, one data call, redirect (R4).
- [ ] done

### T12 · The learner sees their score, and a completed course never shows the exam again
**Layer:** BE · UI · **Needs:** T9, T11 · **Tech:** server component change · removal of the old completion write and its action · browser test
**What changes**
- UI: the done page and the completed card at the end of the course show "Completed" with the score as a percentage; a completion from before exams shows "Completed" with no percentage (Q2).
- Backend: the old Complete write and its action are removed, with their two old data tests, now covered by T9's (TQ3).

**Works when:**
- a learner who submitted sees their percentage on the done page
- coming back to the course, they see the score and no exam
- the seeded earlier completion shows its date with no percentage

**Reviewer checks:** nothing else writes a completion any more, and the removed tests' cases exist in T9 (R5, test rule T3).
- [ ] done

---
## Notes
- Not doing (tech design, binding): admin score reports, admins previewing the exam, deleting an exam, pass marks, timers, shuffling. Also left as it is: an admin can still delete the last page of a Live course, a known gap in R6 that the tech design chose not to fix here.
- Reader test: 4/4 core and 4/9 own questions answered from the doc · 6 blocking spots: 6 fixed, 0 rejected · 12 minor: 5 fixed.
- Reader test, round 1: T9 was split into T9 (score and complete once) and T10 (refusals), as it was over the size a reviewer reads in one pass; this takes the plan to 12 tasks.
