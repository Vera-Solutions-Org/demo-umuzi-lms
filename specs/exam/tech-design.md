# Tech design: Exam
> Status: approved v3 (psawant75, 2026-12-10) · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: 4/5 core and 11/12 own questions answered from the doc · 3 blocking spots: 3 fixed, 0 moved to Decisions, 0 rejected · 11 minor: 10 fixed · re-check: 5/5 core, 3/3 blocking resolved, 0 new blocking, 2 of 7 minor fixed
> Claims verified: 10/10 confirmed · 0 corrected · 0 made assumed (2 Evidence rows not checked)

## In short
Today a learner finishes a course by clicking Complete on its last page. With this feature every Live course ends with a short exam instead. An admin writes one to five multiple-choice questions for each course, and a course can't go Live without them. A learner answers the questions once, sees a percentage score, and that submission is what marks the course complete. Learners who already completed a course stay complete, without a score. Reading pages, the course lists and admin page editing stay as they are.

## Decisions needed

### Business questions
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Courses that are Live today have no exam, but every Live course must have one (AC-4 · A Live course has an exam). What happens to them when this ships? | A) The migration sets them back to Draft. An admin writes an exam and sets them Live again · B) They stay Live, but learners can't finish them until an admin adds an exam · C) They stay Live and keep the old Complete button until an exam is added | **Decided: A** (v2). A, because it's the only option where every Live course has an exam from day one (R6) and learners never see a course they can't finish. The seeded demo courses get exams in the seed, so the demo looks the same after a reset |
| Q2 | A learner completed a course before exams existed. What do they see now, and must they take the exam? | A) Still complete, shown as "Completed" with no score, no exam · B) Still complete, but they're offered the exam to get a score · C) Their completion is cleared until they pass the exam | **Decided: A** (v2). A, because a completion is the learning record and admins' counts read it; B makes "no retakes" mean two things |
| Q3 | What does a learner see when they come back after submitting, and what do we store? | A) Their score only (we store the score) · B) Score and their own answers (we also store their answers) · C) Score, their answers and the correct answers | **Decided: A** (v2). A, because AC-7 · The learner sees their score asks only for the score; C shows the answer key to other learners via screenshots |
| Q4 | How is the percentage rounded, and is there a pass mark? | A) Whole percent, half rounded up (1 of 3 = 33%, 2 of 3 = 67%); no pass mark, so 0% still completes the course · B) One decimal (33.3%), no pass mark · C) A pass mark, below which the course isn't complete | **Decided: A** (v2). A, because the one-pager records completion on submit whatever the score (AC-6 · Submitting the exam completes the course), and whole percents are easier to read |
| Q5 | Can an admin change an exam after learners have submitted it? | A) Yes; stored scores stay as they were · B) No, the exam is locked once anyone has submitted · C) Yes, and everyone's score is recalculated | **Decided: A** (v2). A, because admins need to fix a typo or a wrong answer key; recalculating changes learners' past results silently |

### Technical questions
| # | Question | Options and trade-offs | Recommended |
|---|---|---|---|
| TQ1 | How are exam questions stored? | A) One new table of questions: course, position, question text, four option columns and the index of the correct one, with a database check that it's 1–4 (options are numbered 1 to 4 everywhere: database, form schema and submit; the database itself enforces "four options, exactly one correct"; changing to a variable number of options later means a migration) · B) Two tables, questions and options, with an "is correct" flag (flexible; "exactly four, exactly one correct" can only be checked in code) · C) One JSON column on the course (one write; the database checks nothing, and queries into it are awkward) | **Decided: A** (v2). A, because the spec fixes the shape at four options with one correct, and a check constraint makes AC-3 true even if code is wrong. There is no separate "exam" row: a course has an exam when it has questions |
| TQ2 | Where is the learner's result stored? | A) A new score column on the existing completion row, written in the same insert (one row per learner per course already, with its unique constraint, so "no retakes" and "complete" are one fact; earlier completions have no score) · B) A new attempts table next to completions (keeps completions untouched; two rows to write in one transaction and two unique constraints that must agree) | **Decided: A** (v2). A, because submitting and completing are the same event (AC-6), so the existing unique constraint gives "no retakes" for free (R9) and the admin counts don't change |
| TQ3 | What happens to today's Complete path (`completeCourse` and `completeCourseAction`)? | A) Remove both; submitting the exam becomes the only way to write a completion. The two existing data tests of `completeCourse` are rewritten against the submit (an approved edit of existing tests) · B) Keep them, and have `completeCourse` refuse any course with an exam (keeps the old tests; leaves a second write path that must stay in step) | **Decided: A** (v2). A, because once every Live course has an exam (Q1) `completeCourse` could only refuse, and a second path to a completion is how R5 gets broken later |

## Major changes
| Change | Why | Can it be undone? |
|---|---|---|
| New table for exam questions | AC-1 · Admin writes an exam for a course, TQ1 | Yes: the migration only adds; dropping the table removes the feature's data |
| New nullable score column on completions | AC-7 · The learner sees their score, TQ2 | Yes: dropping the column loses only scores; completions stay |
| The go-live rule changes: a course needs an exam as well as a page | AC-4 · A Live course has an exam | Yes: the rule is one function; reverting it lets exam-less courses go Live again |
| Existing Live courses without an exam are set to Draft by the migration | Q1 (answered A) | Partly: an admin can set each one Live again after writing an exam; which courses were Live isn't kept |
| Clicking Complete no longer finishes a course; submitting the exam does. `completeCourse` and `completeCourseAction` are removed | AC-6 · Submitting the exam completes the course, TQ3 | Yes, by restoring the code from git; completions written meanwhile stay valid |
| Seed: all five seed courses get an exam. The browser tests that click Complete (in `e2e/lms.spec.ts`, and in `e2e/screens.spec.ts` on two courses), and the admin test that sets a course Live, are rewritten to use the exam | AC-4, AC-5 · The exam is the final screen | Yes: seed and tests are code |
| New admin screen to write a course's exam | AC-1 | Yes: a route and a form |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | A questions table (course, position, text, four options, index of the correct one) deleted with its course; a score column on completions, empty for earlier completions; the migration's handling of today's Live courses | decide: TQ1 |
| Data | Admin: save a whole exam in one transaction that locks the course, checks the exam is valid (1–5 questions, four non-empty options each, one correct) and replaces the questions; the go-live write also checks for an exam. Learner: read the Live course's questions without the correct answers; submit answers in one transaction that locks the Live course, scores on the server and inserts the completion once | seen |
| Domain | Rules: an exam has 1 to 5 questions; a question has four non-empty options and exactly one correct; a course can go Live only with a page and a valid exam; the score as a whole percentage | decide: Q4 |
| Actions | Admin save-exam action and learner submit-exam action, each persona → zod → one data call (R4); the old Complete action goes | decide: TQ3 |
| UI | Admin: an Exam section on the course page and an exam form. Learner: after the last page the Next step is the exam instead of the Complete button, with Submit disabled until every question has an answer; after submitting, the done page shows the score; coming back shows the score, not the exam | seen |

Learners see an exam where the Complete button was and a score afterwards; nothing else on their side changes. Admins get one new screen and one new go-live reason ("add an exam first"). In the code, the end of the course still lives in one component, and completions are still written in one function, now the exam submit.

## Spikes needed
None needed. Every behaviour the design relies on (check constraints, `on conflict do nothing`, a nullable column added to a table with rows) is standard Postgres and already used in this codebase.

## Risks
| Risk | What we do |
|---|---|
| The correct answers reach the learner's browser, where dev tools show them | The learner read selects question text and options only, never the correct option, and the props for the reader are built from that (R8); the score is computed only on the server. A data test asserts the learner read has no correct-answer field |
| A learner completes the course without the exam, or takes it twice, by calling a Server Action directly | `completeCourse` and its action are removed (TQ3); submit inserts into completions with `on conflict do nothing` on the existing unique constraint (R5, R9). Data tests submit twice and check the first score stays |
| A Live course ends up without a valid exam | Only a whole valid exam can be saved (domain rule, re-checked in the save transaction); there's no delete-exam action; the go-live write checks for an exam; the migration handles today's Live courses (Q1, R6). Data tests: saving an invalid exam on a Live course is refused and nothing changes |
+5 more risks in the appendix

The first is the riskiest: if it goes wrong, every learner can read the answer key and nothing on screen shows it. All three are "the server must decide, not the screen", which is why each has its own data test. The least reversible step is different: the migration that sets today's Live courses to Draft (Major changes).

## Assumptions: check these
- Questions and options are plain text (no formatting), shown in the order the admin wrote them, never shuffled. Question text up to 500 characters, each option up to 200, none empty, enforced by the domain rule and the form's zod schema (not the database). If wrong, rich text brings in the sanitiser (R10) and the limits change in one domain rule.
- A learner must answer every question to submit; the button stays disabled until they have, and the server refuses a submission with a missing or out-of-range answer (AC-6 says "one answer per question"). If wrong, blanks count as wrong and the domain score rule changes.
- The exam is the last step of the reader, reached with Next from the last page. Progress isn't stored, so a learner who knows the action could submit without reading the pages; that's accepted, as reading isn't tracked today. If wrong, the server needs reading progress, which is a new feature.
- The admin writes the exam on its own screen, saved as a whole (not question by question). Saving replaces the course's questions. If wrong, the form and save function change, not the table.
- A course going back to Draft keeps its questions and its learners' scores; learners can't reach a Draft course (R7). If wrong, a delete step is added to the status change.

## Not doing
- Admin reports of learners' scores, and admins previewing or taking the exam. Not asked for.
- Deleting an exam. Not asked for, and on a Live course it would break AC-4.
- A pass mark, a timer, shuffled questions, question types other than four-option picklists (Q4 and the assumptions above).
- Considered, not acting: `deletePage` in `lib/data/courses.ts` lets an admin delete the last page of a Live course (the known R6 gap). It stays as it is; the new exam check in the go-live rule is not added to it.
- Considered, not acting: the other admin page writes (`updatePage`, `movePage`) don't lock the course row. They don't check a rule, so that's fine today.

## Changed since v1
- All recommendations taken (approver, 2026-12-10). Q1: A, the migration sets today's Live courses without an exam to Draft. Q2: A, earlier completions stay complete with no score and no exam. Q3: A, score only is shown and stored. Q4: A, whole percent rounded half up, no pass mark. Q5: A, exams can be edited after submissions; stored scores stay.
- TQ1: A, one questions table with four option columns and a check on the correct option. TQ2: A, a score column on the completion row. TQ3: A, `completeCourse` and `completeCourseAction` are removed and their two data tests rewritten against the exam submit.
- No spikes were needed. The design is otherwise unchanged from v1.

## Changed since v2
- Reader test run. Options are numbered 1–4 everywhere (TQ1 said 0–3). A submit is now checked against the current question ids, not just their count, so an admin's edit mid-exam (even a changed answer key) is refused with "reload" instead of scoring against a key the learner never saw. `e2e/screens.spec.ts` is named among the tests that change. Smaller clarifications are listed under Rejected or corrected findings.

---
## Appendix: builder view

### Technical decisions
| Decision | Reason | Alternatives considered |
|---|---|---|
| `canGoLive` takes `{ pageCount, questionCount }` instead of `pageCount`; the existing unit test `canGoLive(1)` is updated to the new call shape, and a new case expects `{ ok: false }` for a course with pages but no exam | One go-live rule in one place, next to the existing one (R3, architecture "Course status") | A separate `canGoLiveWithExam`: two rules that must both be called, and the next caller will forget one |
| Exam rules in a new `lib/domain/exam.ts` with `exam.test.ts`: `validateExam`, `scoreExam` | One file per area (conventions); pure and unit-tested (R3) | Putting them in `course.ts`: it holds course rules, the exam has its own |
| Admin exam reads and writes go in `lib/data/courses.ts` (`getExamForAdmin`, `saveExam`); learner reads and the submit go in `lib/data/learning.ts` (`getLiveCourse` gains questions, `submitExam`) | The two personas use separate data files; learner code never imports admin functions (architecture, R7) | A new `lib/data/exams.ts` shared by both: mixes an admin read (with answers) and a learner read (without) in one file, which is how R8 slips |
| `saveExam` copies `setCourseStatus`: one `sql.begin`, lock the course `for update`, `validateExam`, delete the course's questions, insert the new ones | The agreed guarded-write pattern (R2) | Updating questions in place by position: more code, no gain, since scores don't reference questions (TQ2) |
| `submitExam` copies `completeCourse`: lock the Live course `for update`, load its questions with their correct options, `scoreExam`, insert the completion with its score `on conflict (course_id, learner_id) do nothing`; returns the stored result whether new or not | R2, R5, R9; one transaction for scoring and completing (AC-6) | Scoring in the action: the action isn't the place for rules (R3, R4) |
| Answers are sent keyed by question id. A submission whose question ids aren't exactly the course's current ones is refused with "This exam has changed. Reload the page to see the new version." (the learner's picks aren't kept; they answer the new version from scratch, as no progress is stored). Every save deletes and re-inserts the questions, so any edit (wording, order or answer key, even with the same number of questions) gives new ids | Q5 lets admins edit after learners open the exam; refusing beats scoring answers against a key the learner never saw | Checking only the answer count: misses a changed answer key. A hash of the exam sent to the browser: with the correct options in it, 4^5 guesses recover the key (R8). A version column: a schema change for what the ids already give |
| The exam screen is a new client component `components/app/exam-step.tsx`, shown by `CourseReader` after the last page in place of `FinishStep`'s Complete branch; `FinishStep` keeps its completed card and adds the score | `FinishStep` is the one place that decides how a course ends (architecture "The end of a course") | A separate `/exam` route: a second place to check Live, completion and R8 |
| The admin exam form copies `components/admin/page-form.tsx` (`PageForm`): controlled state, `useTransition`, inline `role="alert"` error, toast on success, at `app/admin/courses/[id]/exam/page.tsx` with its own `loading.tsx` | The admin form pattern (architecture) | Inline editing on the course page: crowds a page that already holds the page list and status |
| zod schemas for the exam (questions `.min(1).max(5)`, options `.length(4)`, correct option 1–4, question text 1–500 characters, option text 1–200) go in `lib/validation.ts` | "use server" files may only export async functions; shared with the form | Defining them in the action file: not allowed |
| `steering/schema.md` gets rows for the questions table and the new score column in the same change | R12 | — |
| The admin course page text "The last page ends with a Complete button." changes to say the course ends with its exam | It becomes false | — |

### How each AC is met
- AC-1 · Admin writes an exam for a course: `saveExamAction` → `saveExam` stores the questions; data test "AC-1 · saves an exam of one to five questions", browser test writes an exam through the form.
- AC-2 · An exam has one to five questions: `validateExam` in the domain (unit tests at 0, 1, 5 and 6 questions), re-run inside `saveExam`; data test checks 6 questions are refused and nothing is stored.
- AC-3 · Each question has four options and exactly one correct: zod shape plus `validateExam` (unit tests for 3, 4 and 5 options and for a correct option outside 1–4), plus the table's check constraint on the correct option.
- AC-4 · A Live course has an exam: `canGoLive({ pageCount, questionCount })` called by `setCourseStatus`; unit test for pages without questions, data test that going Live without an exam is refused.
- AC-5 · The exam is the final screen: `CourseReader` shows `ExamStep` after the last page; browser test reads to the end and sees the questions.
- AC-6 · Submitting the exam completes the course: `submitExam` inserts the completion; data test checks the completion exists after submit and not before; browser test lands on the done page.
- AC-7 · The learner sees their score: `scoreExam` (unit tests 0 of 3 = 0, 1 of 3 = 33, 2 of 3 = 67, 5 of 5 = 100); the done page shows the stored score; browser test checks the percentage.
- AC-8 · No retakes: unique constraint plus `on conflict do nothing`; data test submits twice with different answers and checks the first score stays; `FinishStep` shows the score instead of the exam when completed.

### Evidence
| Claim | Where (path → name) | Verifier |
|---|---|---|
| Completions are one row per learner per course, enforced by a unique constraint | db/migrations/001_core.sql → course_completions, unique (course_id, learner_id) | confirmed |
| The learner completion write locks the Live course and inserts once, in one transaction; it's the only app code that writes completions | lib/data/learning.ts → completeCourse | confirmed |
| The learner read filters on Live in SQL and loads the pages | lib/data/learning.ts → getLiveCourse | confirmed |
| The go-live write locks the course, calls the go-live rule and writes in one transaction | lib/data/courses.ts → setCourseStatus | confirmed |
| The go-live rule today takes only the page count | lib/domain/course.ts → canGoLive | confirmed |
| The end of the course is decided in one component, which calls the Complete action | components/app/finish-step.tsx → FinishStep, completeCourseAction | confirmed |
| The reader shows the finish step on the last page | components/app/course-reader.tsx → FinishStep | confirmed |
| The learner course page builds the reader's props on the server, field by field | app/learn/courses/[slug]/page.tsx → CourseReader | confirmed |
| The seed has Live courses without exams and seeded completions | db/seed/seed.mjs → COURSES, COMPLETIONS | confirmed |
| Browser tests click "Complete course", including after an admin sets a new course Live | e2e/lms.spec.ts → Complete course | confirmed |
| Screen tests click "Complete course" | e2e/screens.spec.ts → Complete course | not checked |
| The admin form pattern to copy | components/admin/page-form.tsx → PageForm | not checked |

### More risks
| Risk | What we do |
|---|---|
| The deployed demo database has Live courses with no exam | The migration applies Q1's answer: on a database that isn't reset, every Live course becomes Draft, and learners can't open it until an admin writes its exam and sets it Live again. A learner reading one at that moment gets "not found" on the next load. `/deploy-demo` reports which courses changed; resetting the demo instead gives the seeded courses their exams |
| Existing browser tests fail because Complete is gone and courses can't go Live without an exam | The seed gives all five courses an exam, and the tests that click Complete or set a course Live are rewritten in the same change (T6); listed in Major changes because it edits existing tests (T3) |
| Seeded and earlier completions have no score, and the done page or `FinishStep` shows "null%" | Score is nullable; the UI shows "Completed" with no score line when it's empty (Q2); the seed keeps its completions without scores, so the demo shows both cases; a browser test on the seeded completion checks no percentage shows |
| The score is rounded differently in two places | One `scoreExam` in the domain, stored as a whole number at submit; the UI only displays it (R3) |
| An admin edits the exam while a learner is taking it | The submit is refused if its question ids aren't the current ones, which covers any edit including a changed answer key, with a message to reload (Technical decisions) |

### Details
- Migration `db/migrations/002_exam.sql` (R12):
  - `exam_questions (id serial primary key, course_id int not null references courses (id) on delete cascade, position int not null, prompt text not null, option_1 text not null, option_2 text not null, option_3 text not null, option_4 text not null, correct_option smallint not null check (correct_option between 1 and 4), unique (course_id, position))`.
  - `alter table course_completions add column score_percent smallint check (score_percent between 0 and 100)` (null for earlier completions).
  - Q1 (answered A): `update courses set status = 'draft' where status = 'live' and not exists (select 1 from exam_questions q where q.course_id = courses.id)`. In the migration this matches every Live course, since the table is new.
- `saveExam(courseId, questions)`: `sql.begin`; `select … from courses where id = ${courseId} for update`; `validateExam(questions)`; if not ok return its reason; `delete from exam_questions where course_id = …`; insert each with its position (R2, R6).
- `getExamForAdmin(courseId)`: the course's questions with their correct options, ordered by position, for the admin form. The form works the same on Draft and Live courses; on a Live course `saveExam` still accepts only a valid exam, so the course can't be left without one (R6).
- `setCourseStatus`: its select adds `(select count(*) from exam_questions where course_id = c.id) as question_count` and passes it to `canGoLive`.
- `getLiveCourse`: adds `exam: { id, position, prompt, options: [4 strings] }[]` (no `correct_option`) and the learner's `scorePercent` (R8).
- `submitExam(slug, learnerId, answers: { questionId: number, option: number }[])`: `sql.begin`; lock the Live course `for update` (refuse otherwise, R5, R7); load questions with `correct_option`; refuse unless the answers' question ids are exactly the current questions' ids, once each, and every option is 1–4; `scoreExam`; `insert into course_completions (course_id, learner_id, score_percent) … on conflict (course_id, learner_id) do nothing`; return the stored row (R9). Data tests in `lib/data/learning.test.ts` with their own people and courses (T4).
- `scoreExam(questions: { id, correctOption }[], answers: { questionId, option }[]): number` matches each answer to its question by id (never by array position, so the order the browser sends doesn't matter) and returns `Math.round(100 * right / total)` (half up for positive values, Q4).
- `submitExamAction(slug, answers)` in `app/learn/actions.ts`: `requirePersona("learner")` → zod → `submitExam` → `redirect` to the done page (R4).

### Rejected or corrected findings
- Reader, blocking: the correct option was 0–3 in TQ1 and the zod schema but 1–4 in the migration and submit. Fixed: 1–4 everywhere.
- Reader, blocking: `e2e/screens.spec.ts` also clicks Complete but wasn't named in Major changes. Fixed: named in the Seed row. Its Evidence row stays "not checked" by the verifier, now shown on the claims line.
- Reader, blocking: an edit that kept the question count (a fixed answer key) slipped past the "answer count" guard. Fixed: answers are keyed by question id, and every save gives new ids, so any edit is refused at submit.
- Reader, minor, fixed: decisions marked "Decided: A" in their tables; riskiest risk named; demo-without-reset behaviour stated; where the text limits are enforced; Submit disabled until all answered (UI row); the exam validity rule spelled out in the Data row; earlier completions in In short; `getExamForAdmin` and editing a Live course's exam in Details; seeded completions keep no score.
- Reader, minor, rejected: shorthand (Rn, Tn, persona, zod, Server Action) isn't explained in the doc. The approver is a senior engineer on this codebase, and these terms are defined once in `steering/` and `.claude/rules/`; repeating them here would make copies that drift (cite, don't copy).
