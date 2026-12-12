# Tasks: Exam
> 14 tasks · 5 PRs · Reader: tech lead, approve order and scope

## Plan at a glance
| # | Task | Layer | Needs | Covers | PR | Risk | Size |
|---|---|---|---|---|---|---|---|
| T1 | An exam has one to five questions, each with four filled-in options and one correct | Domain | – | AC-2, AC-3 | 1 | low | M · ~2 files, ~110 lines |
| T2 | Save a whole exam for a course, refusing an invalid one | DB · BE | T1 | AC-1, AC-2, AC-3 | 1 | high 👤 | M · ~5 files, ~190 lines |
| T3 | Admin opens a course's exam page and sees its saved questions | BE · UI | T2 | AC-1 | 2 | low | M · ~5 files, ~150 lines |
| T4 | Admin writes and saves the exam on its page | BE · UI | T3 | AC-1, AC-2, AC-3 | 2 | medium | M · ~3 files, ~130 lines |
| T5 | The demo's Live courses come with exams | Seed | T3 | AC-5 | 2 | low | S · ~2 files, ~70 lines |
| T6 | A course can be set Live only with a valid exam; Live courses without one move to Draft | Domain · DB · BE | T1, T2, T4, T5 | AC-4 | 3 | high 👤 | M · ~6 files, ~200 lines |
| T7 | Admin removes a course's exam, only while the course is Draft | BE · UI | T6 | AC-4 | 3 | medium | M · ~4 files, ~140 lines |
| T8 | A learner reads a Live course's exam without the answer key | BE | T2 | AC-5 | 4 | high 👤 | S · ~2 files, ~80 lines |
| T9 | Submitting answers records the completion with its score, once | DB · BE | T2 | AC-6, AC-8 | 4 | high 👤 | M · ~4 files, ~190 lines |
| T10 | The learner's exam screen shows the course's questions | BE · UI | T5, T8 | AC-5 | 4 | medium | M · ~3 files, ~130 lines |
| T11 | The last page leads to the exam, and submitting it completes the course | BE · UI | T9, T10 | AC-5, AC-6 | 5 | medium | M · ~6 files, ~170 lines |
| T12 | The learner sees their score as a percentage, and coming back shows the result | Domain · UI | T11 | AC-7, AC-8 | 5 | low | M · ~5 files, ~150 lines |
| T13 | Fix: the database also refuses an exam question with no options or a missing option | DB | T2 | AC-3 | 1 | high 👤 | S · ~3 files, ~40 lines |
| T14 | Fix: undo the stray formatting change on an untouched admin page type | BE | T2 | – | 1 | low | S · ~1 file, ~1 line |

👤 = needs a person to check or act (see the task's **Needs a person** line).

Storage and rules come first, then the admin side (so exams can be written), then the go-live rule (which needs a way to write an exam first), then the learner's server side, and the learner's screens last. Until T11 a learner still completes a course with the Complete button, so the app works after every task on a fresh or seeded database. The five PRs merge in order into the feature branch and reach the demo site together, through the review and the demo deploy step, never one PR at a time. So no deployed database ever has the go-live rule without the learner's exam. On a fresh or reset database the seed runs after the migrations, so the seeded Live courses keep their T5 exams. On the deployed demo, the T6 migration moves its Live courses without exams to Draft, as Q1 decided, until an admin writes their exams or the demo is reset to the seed. The demo deploy step lists which courses moved.

### Rules referenced
Short meanings only. The full rules and their reasons live in the linked files.

| Code | Meaning | Source |
|---|---|---|
| R2 | One user action is one transaction, and you lock what you check | steering/coding-rules.md |
| R3 | Business rules are pure functions with a unit test beside them; callers don't re-decide | 〃 |
| R4 | A Server Action checks the persona, validates every argument with zod, makes one data call, returns a result | 〃 |
| R5 | The server enforces every rule; the UI only hides | 〃 |
| R6 | A Live course always passes the go-live rules, after every write | 〃 |
| R7 | Learners only ever see Live courses | 〃 |
| R8 | A client component gets only what the person looking at it may see | 〃 |
| R9 | "Only once" is a unique constraint, with the conflict handled on purpose | 〃 |
| R12 | A schema change is a new migration file, plus the meaning of new tables and columns in the schema steering | 〃 |
| test rule T3 | Don't change or delete an existing test to make a new one pass | .claude/rules/tests.md |
| test rule T6 | A browser test that needs new data creates it through the UI or adds it to the seed, updating every dependent spec | 〃 |
| test rule T7 | Test both sides of every behaviour, each limit on both sides; a refusal test checks nothing was stored | 〃 |
| Q1 | Live courses without an exam move to Draft when this ships | tech design |
| Q2 | Learners who completed before exams stay completed, with no score and no exam to take | 〃 |
| Q3 | The score is a whole-number percentage, rounded half up | 〃 |
| Q4 | An admin can edit a Live course's exam; every save is valid, it can't be removed while Live, past scores stay | 〃 |
| Q5 | After submitting, the learner sees only their percentage | 〃 |
| TQ1 | One question table, options as a 4-item text array, the correct option as a number | 〃 |
| TQ2 | The score is two columns on the existing completion row (correct answers, number of questions) | 〃 |
| TQ3 | Today's Complete action is removed; the exam submit replaces it | 〃 |
| TQ4 | The exam is saved whole, in one transaction, replacing the old one | 〃 |

"Test rule Tn" is a test-writing rule, not one of this plan's tasks.

---
## PR 1 · Exams are stored and checked
> The rules for a valid exam, and the database and server write that enforce them, proven by unit and data tests before any screen exists.

### T1 · An exam has one to five questions, each with four filled-in options and one correct
**Layer:** Domain · **Needs:** – · **Tech:** validation rule (no database) · unit test
**What changes**
- Domain: a rule that checks a whole exam and gives a reason when it isn't valid: one to five questions; each question and option non-blank and at most 300 characters; exactly four options; the correct option is one of the four.

**Works when:** the rule's tests show
- one question and five questions accepted
- no questions and six questions refused
- three options, a blank option and a missing correct option refused (two correct options can't be expressed: the correct option is one number, TQ1)
- 300 characters accepted, 301 refused

**Reviewer checks:** the limits match AC-2 and AC-3 and the 300-character limit from the approved tech design's assumptions, each tested on both sides (R3, test rule T7).
- [x] done

### T2 · Save a whole exam for a course, refusing an invalid one
**Layer:** DB · BE · **Needs:** T1 · **Tech:** new table + migration · check constraints (array length, option range) · unique constraint (course, position) · transaction with row lock · admin read · data test
**What changes**
- Database: a table of exam questions, one row per question, the four options held as a list of four and the correct one as a number; the database itself refuses any other count or number (TQ1). Its meaning is added to the schema steering.
- Backend: save a course's whole exam in one transaction that locks the course, checks the exam with T1's rule, and replaces the old questions (TQ4); read a course's exam back for the admin, answer key included.

**Works when:** the data tests show
- a three-question exam is saved and read back in order with its correct options
- saving again replaces the old questions
- a six-question exam is refused with the rule's reason, and the old exam is unchanged

**Reviewer checks:** the check and the write happen in one transaction that locks the course, and the database constraints match the rule (R2, R12).
**👤 Needs a person:** the new table means running a database migration; check that it only adds a table and changes no existing data before saying yes.
- [x] done

---
## PR 2 · Admins write exams
> The admin's exam page on top of the stored exam, then the seed's exams, which need that page for their browser test. This comes before the go-live rule so the browser tests that set a course Live can write an exam first.

### T3 · Admin opens a course's exam page and sees its saved questions
**Layer:** BE · UI · **Needs:** T2 · **Tech:** new admin route + loading state · server component · client component with a form (copying the page editor's form) · browser test
**What changes**
- UI: an Exam section on the admin's course page, with the number of questions and a link to a new exam page.
- UI: the exam page shows the exam in a form: each question, its four options and the correct one marked; a course with no exam shows one empty question. No save yet.

**Works when:** the admin creates a course, opens its Exam section, and sees the exam page with one empty question; a learner who opens the exam page's address is refused, like every admin page.

**Reviewer checks:** only the admin persona can open the page, since it shows the answer key (R8).
- [ ] done

### T4 · Admin writes and saves the exam on its page
**Layer:** BE · UI · **Needs:** T3 · **Tech:** server action (persona check · validation of every argument · one data call) · add and remove a question in the form · inline error · toast · browser test
**What changes**
- Backend: a save action that checks the persona, validates the questions, and saves the whole exam through T2.
- UI: the admin adds up to five questions, fills four options, picks the correct one and saves; a refused save shows the reason inline and nothing is saved.

**Works when:** the browser test shows
- the admin writes two questions, saves, sees the success message, and after a reload sees both questions with their correct options
- each question has exactly one correct option picked, and saving with none picked shows the reason inline
- the add-question button is gone at five questions (the server refuses a sixth anyway, proven in T2)
- saving with a blank option shows the reason inline, and after a reload the exam is unchanged

**Reviewer checks:** the action follows the four steps and validates every argument, and the form only hides; the server re-checks (R4, R5).
- [ ] done

### T5 · The demo's Live courses come with exams
**Layer:** Seed · **Needs:** T3 · **Tech:** seed change · browser test
**What changes**
- Seed: the three Live courses each get a short exam with made-up questions. Browser tests read the seed, so this changes seeded data for every spec; no existing spec depends on a course having no exam.

**Works when:** the admin opens a seeded Live course's exam page and sees its questions with the correct options marked.

**Reviewer checks:** the seeded exams are valid by T1's rule and the content is fictional (test rule T6).
- [ ] done

---
## PR 3 · A Live course always has an exam
> The go-live rule grows an exam check, and the exam can't be removed from a Live course. It comes after PR 2 because the browser tests that set a course Live now have to write an exam first.

### T6 · A course can be set Live only with a valid exam; Live courses without one move to Draft
**Layer:** Domain · DB · BE · **Needs:** T1, T2, T4, T5 · **Tech:** go-live rule change · migration (data update only) · transaction with row lock · unit test · data test · browser test updates
**What changes**
- Domain: the go-live rule also needs a valid exam; a course with no pages still gets today's page message first.
- Backend: setting a course Live reads its questions inside the same locked transaction and refuses with the rule's reason.
- Database: the release moves Live courses without an exam to Draft (Q1).
- Tests: the data-test helper that makes a Live course now gives it an exam, and the browser tests that set a course Live write an exam through the exam page first; both are changed because the rule changed (AC-4), not to make a test pass.

**Works when:** the tests show
- a course with pages and a valid exam is set Live
- a course with pages and no exam is refused with "Add an exam before setting the course Live." and stays Draft
- a course with no pages still gets the page message
- after the migration, a Live course with no questions is Draft

**Reviewer checks:** the changed existing tests change only to add an exam, and each cites AC-4 (test rule T3); the migration touches only Live courses with no questions (Q1, R6, R12).
**👤 Needs a person:** the migration moves Live courses without an exam to Draft, hiding them from learners on any database it runs on; on the demo site that lasts until an admin writes their exams. Check that before saying yes.
- [ ] done

### T7 · Admin removes a course's exam, only while the course is Draft
**Layer:** BE · UI · **Needs:** T6 · **Tech:** transaction with row lock · server action · confirm dialog · data test · browser test
**What changes**
- Backend: remove a course's exam in one locked transaction; refused while the course is Live, with the go-live reason (R6).
- UI: a Remove exam button on the exam page, with a confirm dialog like the one for deleting a page.

**Works when:** the tests show
- a Draft course's exam is removed and its exam page shows one empty question
- removing a Live course's exam is refused with the go-live reason, and its questions are still there

**Reviewer checks:** the Live check happens inside the transaction, against the locked course, and doesn't copy the known gap where deleting a Live course's last page is allowed (R2, R6, Q4).
- [ ] done

---
## PR 4 · The learner's exam, safe on the server and on its own screen
> The two learner writes and reads that carry the risks (the answer key never leaves the server, one submit per learner), proven by data tests, then the exam screen fed from them. It comes after PR 3 so every Live course a learner can open has an exam.

### T8 · A learner reads a Live course's exam without the answer key
**Layer:** BE · **Needs:** T2 · **Tech:** learner read (Live only in the query) · return type without the answer key · data test
**What changes**
- Backend: read a Live course's questions and option text in order, plus whether this learner has completed the course (used by T12 to send them to their result); the correct option is never selected.

**Works when:** the data tests show
- a Live course's questions come back in order with no answer key in the result
- a Draft course's exam isn't found

**Reviewer checks:** the correct option is not in the query or the returned shape (R7, R8).
**👤 Needs a person:** this decides what a learner's browser can see; check that no answer key can reach it.
- [ ] done

### T9 · Submitting answers records the completion with its score, once
**Layer:** DB · BE · **Needs:** T2 · **Tech:** migration (two nullable columns + checks) · transaction with row lock · server-side scoring · insert with conflict ignored · data test
**What changes**
- Database: the completion row gets two score columns, the number right and the number of questions; old completions have none (TQ2, Q2). Their meaning is added to the schema steering.
- Backend: a submit that locks the Live course, reads its questions, refuses unless there is exactly one answer per question, scores on the server and inserts the completion once; a second submit keeps the first score (R9).

**Works when:** the data tests show
- a learner submits answers and their completion is stored with the number right and the number of questions
- a second submit with different answers is ignored, and the first score stays
- a submit with a missing answer, an extra or repeated answer, an option outside the four, or for a Draft course, is each refused and nothing is stored
- a learner with a completion from before exams submits, and their completion stays as it was, with no score (Q2)

**Reviewer checks:** the score is computed on the server from the stored answer key, never taken from the learner, and "once" is the existing unique constraint (R5, R9, R12).
**👤 Needs a person:** the new columns mean running a database migration; check that it only adds two empty, optional columns and leaves existing completions as they are before saying yes.
- [ ] done

### T10 · The learner's exam screen shows the course's questions
**Layer:** BE · UI · **Needs:** T5, T8 · **Tech:** new learner route + loading state · client component built from selected fields · radio choices · browser test
**What changes**
- UI: a learner exam page for a Live course, showing each question with its four options to pick from. It isn't linked from the course yet and has no submit, so learners still finish with the Complete button until T11.

**Works when:** the learner opens a seeded Live course's exam page and sees its questions; a Draft course's exam page isn't found.

**Reviewer checks:** the client component's props hold question ids, question text and option text only (R8, R7).
- [ ] done

---
## PR 5 · Learners take the exam and see their score
> The learner flow switches from the Complete button to the exam, then the result shows the percentage. Last, because it removes the old way to complete a course, so everything it needs must already work.

### T11 · The last page leads to the exam, and submitting it completes the course
**Layer:** BE · UI · **Needs:** T9, T10 · **Tech:** server action (persona check · validation · one data call · redirect) · form submit with a pending state · removal of the old complete action · admin hint text change · browser test updates
**What changes**
- UI: the last page of a course shows "Take the exam" instead of the Complete button; the exam page gets a submit button, enabled once every question has an answer.
- Backend: a submit action that sends the answers to T9 and goes to the done page; the old complete action and its data write are removed (TQ3).
- UI: the admin course page's hint about the Complete button now says the course ends with the exam.
- Tests: the browser tests that clicked "Complete course" take the exam instead (AC-5, AC-6).

**Works when:** the browser test shows
- a learner reads a seeded course to its end, takes the exam, submits, and lands on the done page; the course shows as completed in their list
- the submit button stays disabled until every question is answered

**Reviewer checks:** nothing else can still complete a course without the exam, and the changed browser tests only swap the Complete click for the exam (R5, test rule T3).
- [ ] done

### T12 · The learner sees their score as a percentage, and coming back shows the result
**Layer:** Domain · UI · **Needs:** T11 · **Tech:** scoring rule (no database) · unit test · server component change · redirect when completed · browser test
**What changes**
- Domain: a rule that turns the number right and the number of questions into a whole-number percentage, rounded half up (Q3).
- UI: the done page shows the percentage, or "completed" with no score for a completion from before exams (Q2); a completed learner who opens the exam page goes to the done page instead.

**Works when:** the tests show
- 1 of 3 gives 33%, 2 of 3 gives 67%, 5 of 5 gives 100% (with at most five questions no score ends in exactly .5, so these are the rounding cases)
- after submitting, the learner sees their percentage on the done page
- coming back to the exam page shows the result, not the exam
- a completion from before exams shows "completed" with no percentage

**Reviewer checks:** only the percentage is shown, no per-question results (Q5); the percentage is computed on read from the stored counts (TQ2).
- [ ] done

---
## Notes
- Not doing (tech design, binding): a pass mark, per-question feedback, an admin reset of a learner's result, an admin "preview as learner", fixing the page-delete gap, a transaction for course details edits, changing the seed's email domain.
- The tech design names one migration; the plan adds three numbered migrations (questions table in T2, the Draft move in T6, the score columns in T9), because each task is its own commit and a committed migration is never edited (R12).
- Rejected from the reader test (round 2): "who writes the exams for the deployed demo's Live courses once they move to Draft". This is Q1's accepted cost in the approved tech design. A person decides at deploy time whether an admin writes the exams or the demo is reset to the seed. It is not a task.
- Reader test: 4/4 core and 3/4 own questions answered from the doc · 9 blocking spots: 8 fixed, 1 rejected · 16 minor: 8 fixed

## Review fixes
> Found in the review of PR 1 and decided by psawant75 (2026-12-13); both are fixed before PR 1 is opened.

### T13 · Fix: the database also refuses an exam question with no options or a missing option
**Layer:** DB · **Needs:** T2 · **Tech:** migration (replaces two check constraints, no data change) · data test · schema steering wording
**What changes**
- Database: a new numbered migration tightens the question table's checks, because the committed one is never edited (R12). Today an empty option list or an empty option slot passes the database's own check (only the app's rule refuses it); after this, the database refuses both too (AC-3, TQ1).
- Steering: the schema meaning says exactly what the database refuses.

**Works when:** the data tests show
- a question with an empty option list is refused by the database, and nothing is stored
- a question with four slots where one is empty (no value at all) is refused by the database, and nothing is stored
- a question with four filled-in options is still stored

**Reviewer checks:** the migration only swaps the option check for a stricter one and changes no rows; the earlier migration is untouched (R12).
**👤 Needs a person:** this is another database migration; check that it only replaces a check on the new, still-empty questions table before saying yes.
- [x] done

### T14 · Fix: undo the stray formatting change on an untouched admin page type
**Layer:** BE · **Needs:** T2 · **Tech:** formatting revert, no behaviour change
**What changes**
- Backend: put back the space that the exam work removed on the admin page type line, so PR 1's diff only touches exam code (S1).

**Works when:** the diff of PR 1 no longer shows that line as changed.

**Reviewer checks:** the only change is that one space; nothing else in the admin data file moves.
- [ ] done
