# Tech design: Exam
> Status: approved v2 (Prasad Sawant, 2026-12-13) · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: not run yet. Once the questions are answered and the spikes are done, run `@agent-doc-reader` on this file.
> Claims verified: 10/10 confirmed · 0 corrected · 0 made assumed

<!-- APPROVER VIEW: everything above the Appendix. A senior engineer approves from here in about 5 minutes. -->

## In short
Today a learner finishes a course by clicking Complete on its last page. With this change, every Live course ends with a short exam of one to five multiple-choice questions, written by an admin. Submitting the exam is what completes the course, and the learner sees their score as a percentage. The exam can be taken once. A course can't go Live without an exam, so the three Live courses in the demo data get one.

## Decisions needed

### Business questions
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Live courses that exist today have no exam. What happens to them when this ships? | A) The demo data gets a short made-up exam for each of its 3 Live courses; on the deployed demo, the migration sets any Live course without an exam back to Draft until an admin adds one · B) They stay Live without an exam and keep the old Complete button · C) The migration writes a placeholder exam into each one | A, because B breaks AC-4 · A Live course has an exam and keeps two ways to complete, and C puts invented questions in front of learners |
| Q2 | What is kept when a learner submits, and what do they see when they come back? | A) Keep the score with their completion; coming back shows "Completed on 12 March · Score 80%", no retake · B) Also keep which option they picked for each question · C) Keep nothing new; the score shows once, coming back shows only "Completed" | A, because AC-8 · No retakes has the learner come back, and the score should still be there; B is only needed for per-question review, which no AC asks for |
| Q3 | Can an admin change the exam of a Live course, or after learners have submitted it? | A) Yes, as long as the exam stays valid (one to five questions, four options, one correct); scores already given don't change · B) Only while the course is Draft · C) Locked once anyone has submitted | A, because admins can already edit the pages of a Live course, and with Q2 A the score is saved at submit time so later edits can't change it |
| Q4 | How is the percentage rounded? 1 of 3 right is 33.33…% | A) Whole percent, halves round up (1/3 → 33%, 2/3 → 67%) · B) One decimal (33.3%) · C) "1 of 3 (33%)" | A, because with at most five questions the score is one of 0, 20, 25, 33, 40, 50, 60, 67, 75, 80, 100 and decimals add nothing |
| Q5 | Must the learner answer every question before submitting? | A) Yes: the Submit button stays disabled until each question has an answer, and the server refuses anything else · B) No: an unanswered question counts as wrong | A, because AC-6 · Submitting the exam completes the course says "one answer per question", and B lets a learner complete a course with an empty exam |

### Technical questions
| # | Question | Options and trade-offs | Recommended |
|---|---|---|---|
| TQ1 | How are questions and options stored? | A) One new table, one row per question, with four option columns and the number of the correct option (1–4): "four options, exactly one correct" and "at most five questions" become plain database checks; adding a fifth option later needs a migration · B) Three tables (exam, question, option with an "is correct" flag): flexible option counts; "exactly four" and "exactly one correct" can't be a plain check, so they live only in code · C) A JSON column on the course: one column; no database checks at all, and every read parses it | A, because N2 fixes four options, and A lets the database refuse a broken question as well as the code (R9's reasoning: what must always hold belongs in the database) |
| TQ2 | Where is the score stored? | A) A new nullable column on the existing completion row: one insert, the existing "once per learner" constraint covers it, and old completions simply have no score · B) A new results table, one row per learner per course, written in the same transaction as the completion: keeps the completion table unchanged; two rows that must always agree | A, because completing the course and getting the score are one event, so one row can't half-exist; if Q2 is B, the picked answers go in their own table either way |

## Major changes
| Change | Why | Can it be undone? |
|---|---|---|
| New table for exam questions | AC-1 · Admin writes an exam for a course, TQ1 | Yes: the migration only adds; dropping the table removes the feature's data |
| A score column on course completions | AC-7 · The learner sees their score, TQ2 | Yes: the column is nullable; dropping it loses only the scores |
| Going Live now also needs an exam | AC-4 · A Live course has an exam | Yes: one line in the go-live rule |
| The Complete button and its action are removed; submitting the exam is the only way to complete a course | AC-6 · Submitting the exam completes the course, N4 | Yes, in code; but completions made after it ship all come from exams |
| On the deployed demo, Live courses without an exam are set back to Draft by the migration | Q1 | Only by hand: the migration doesn't record which courses were Live, so an admin sets each one Live again after adding its exam |
| The demo data gets an exam on each of its 3 Live courses, and the browser tests answer it | Q1, AC-5 · The exam is the final screen | Yes: seed and tests change together |
| New admin screen: the exam editor for a course | AC-1 · Admin writes an exam for a course | Yes: one route |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | A questions table: course, position 1–5, question text, four option texts, the correct option's number; deleted with its course. A score column on completions | decide: TQ1 |
| Data (admin) | Save the whole exam in one transaction that locks the course first and refuses an invalid exam; going Live checks the course has an exam, as it checks pages today | seen |
| Data (learner) | The Live course read also returns the questions and options, never which option is correct. A new submit write locks the Live course, checks one answer per question, scores, and records the completion with the score, once | seen |
| Domain | Two rules with unit tests: an exam is valid (one to five questions, four non-empty options, one correct), and the score from the answers. The go-live rule also needs an exam | seen |
| Actions | Admin: save exam (admin only, every field validated). Learner: submit exam (learner only, slug and answers validated). The old complete action goes | seen |
| UI | Admin: an exam editor reached from the course page. Learner: after the last page, the exam replaces the Complete button; after submitting, the done page shows the score | decide: Q2 |

Learners meet one new screen at the end of each course and see their score on the done page. Admins get an exam editor and a new reason when going Live is refused. In the code, the end of a course still lives in one component, and completions still come from one data function, now the exam submit.

## Spikes needed
None needed. The design uses only plain checks, a unique constraint and a transaction, which the existing migration and data functions already use on the same database.

## Risks
| Risk | What we do |
|---|---|
| A learner reads the correct answers in the browser before submitting | The learner read never selects the correct option, and the exam component's props are built from that read (R8); a data test asserts the learner read has no correct-option field |
| A learner completes a course without the exam, by calling the old complete action | The old action and data function are removed; the exam submit is the only writer of completions, and it refuses a missing answer or a course that isn't Live (R5); a data test submits with an answer missing and checks no completion exists |
| A double click or a second tab gives a learner a second try | The existing unique constraint on completions; the insert does nothing on conflict, and the first score stays (R9); a data test submits twice with different answers and checks the first score |
+6 more risks in the appendix

All three are "the server decides, not the screen", which is why each has its own data test.

## Assumptions: check these
- Question and option texts are plain text, required, up to 300 characters for a question and 150 for an option; options show in the order the admin entered them, not shuffled. If wrong, the domain rule and the editor change.
- The result shows only the score, not which answers were right. If wrong, the correct options are sent to the browser after submitting, and Q2 becomes B.
- An exam has no "delete" button: an admin replaces its questions, and every save must be a valid exam. If wrong, a delete write needs the R6 re-check for Live courses.
- The exam is the last step inside the course reader, with no URL of its own; picked answers are lost on refresh, as page position is today. If wrong, a new learner route is added.
- The server doesn't check that the learner opened every page before submitting, as it doesn't today. If wrong, page progress must be stored, which reverses an agreed decision in `architecture.md`.
- Deleting a course deletes its exam and its scores, as it already deletes its completions. If wrong, course delete is blocked once anyone has submitted.
- Old completions (before exams) show "Completed on 12 March" with no score. If wrong, the done page needs a different message for them.

## Not doing
- Other question types, weighted questions, pass marks, time limits, certificates, retakes: not in the spec (N5, N6).
- Reviewing answers per question after submitting (see assumptions).
- Considered, not acting: `deletePage` in `lib/data/courses.ts` lets an admin delete the last page of a Live course (the R6 known gap); `updatePage` and `movePage` also skip the Live re-check. Not touched by this feature.
- Considered, not acting: `updateCourseDetails` in `lib/data/courses.ts` writes outside a transaction (R2). Not touched by this feature.
- Considered, not acting: seed emails use `@launchpadworks.example`, while `CLAUDE.md` says `@example.org`. Both are fictional; a person decides which document is right.

## Changed since v1
- Q1 answered: A, the seed gets an exam on each of its 3 Live courses; on the deployed demo, the migration sets Live courses without an exam back to Draft.
- Q2: A, the score is kept with the completion and shown again on return. Q3: A, a Live course's exam can be edited while it stays valid; given scores don't change. Q4: A, whole percent, halves round up. Q5: A, every question must be answered; the server refuses anything else.
- TQ1: A, one questions table with four option columns and the correct option's number. TQ2: A, a nullable score column on course completions.
- All answers match the recommendations, so the design above is unchanged.

---
## Appendix: builder view

### Technical decisions
| Decision | Reason | Alternatives considered |
|---|---|---|
| Admin exam reads and writes go in `lib/data/courses.ts`; learner ones in `lib/data/learning.ts` | The two personas stay separate halves; learner code never imports admin data functions (R7, `architecture.md`) | A new `lib/data/exams.ts` shared by both: rejected, it would mix admin reads into learner code |
| `saveExam` replaces all of a course's questions in one `sql.begin`, locking the course row `for update` first and calling `validExam` before writing | Copies `setCourseStatus`; one save is one user action (R2, R3, R5) | Per-question add/edit/delete writes: more R6 paths to re-check, and more actions |
| `canGoLive` gains a question count and returns "Add an exam before setting the course Live." | `architecture.md` says a new "Live needs X" rule goes next to `canGoLive`; `setCourseStatus` already shows its reason in a toast (R6) | A separate rule function: two calls to keep in step |
| `saveExam` on a Live course re-runs `canGoLive` in the same transaction | R6, even though `validExam` already requires at least one question, so the rule holds for any future write path | Rely on `validExam` alone: correct today, but the R6 check is the agreed safety net |
| `submitExam` replaces `completeCourse`; `submitExamAction` replaces `completeCourseAction` | Completion has one writer (N4, R5); `FinishStep` is the one place that decides how a course ends (`architecture.md`) | Keep `completeCourse` for courses without an exam: none can be Live after Q1 A |
| The action takes only the answers (one option number per question position); the server computes the score | A client-sent score could be anything (R4, R5) | — |
| Exam editor: new route `app/admin/courses/[id]/exam/page.tsx` with `loading.tsx`, form copied from `components/admin/page-form.tsx` | Existing admin form pattern | Inline on the course page: too much on one screen |
| `FinishStep` becomes the exam (radio group per question, Submit disabled until all answered); the done page shows the score | `FinishStep` is the one place that decides how a course ends | A separate exam route: see assumptions |
| A second submit returns the stored score and redirects to the done page, not an error | The learner already has a result; R9 says handle the conflict on purpose | An error message: confusing after a double click |
| Steering vs code: none found beyond the R6 known gap, which the steering already records | — | — |

### How each AC is met
- AC-1 · Admin writes an exam for a course: exam editor → `saveExamAction` → `saveExam` (lock, `validExam`, replace rows); data test "AC-1 · saves an exam"; browser test writes an exam through the UI.
- AC-2 · An exam has one to five questions: `validExam` refuses 0 and 6, accepts 1 and 5 (unit tests); the database check `position between 1 and 5` with `unique (course_id, position)`; data test saving 6 questions stores nothing.
- AC-3 · Each question has four options and exactly one correct: zod schema with four option strings and a correct number 1–4; `validExam` refuses an empty option; the table's `check (correct_option between 1 and 4)` and four `not null` option columns; unit tests for 3 options, empty option, correct 0 and 5.
- AC-4 · A Live course has an exam: `canGoLive(pageCount, questionCount)` called by `setCourseStatus`; unit test for 0 questions; data test sets a course with pages and no exam Live and checks it stays Draft.
- AC-5 · The exam is the final screen: `CourseReader` shows `FinishStep` (now the exam) on the last page; browser test reads to the end and sees the questions.
- AC-6 · Submitting the exam completes the course: `submitExamAction` → `submitExam` inserts the completion with the score; data test checks the completion row; browser test submits and lands on the done page.
- AC-7 · The learner sees their score: `examScore` (unit tests: 0/1, 1/3 = 33, 2/3 = 67, 5/5 = 100, every question equal); done page shows "Score 67%"; browser test checks the text.
- AC-8 · No retakes: unique constraint on completions + `on conflict do nothing`; data test submits twice and the first score stays; `FinishStep` shows the result, not the questions, when `completedAt` is set; browser test comes back and sees no Submit button.

### Evidence
| Claim | Where (path → name) | Verifier |
|---|---|---|
| Going Live is decided by one domain rule that only counts pages today | lib/domain/course.ts → canGoLive | confirmed |
| The go-live write locks the course, runs the rule and writes in one transaction | lib/data/courses.ts → setCourseStatus | confirmed |
| Adding a page locks the course row before writing children | lib/data/courses.ts → addPage | not checked |
| Completion locks the Live course and inserts once with `on conflict do nothing`; it's the only app writer of completions (the seed script also inserts) | lib/data/learning.ts → completeCourse | confirmed |
| The learner course read filters to Live in SQL and returns pages and `completedAt` | lib/data/learning.ts → getLiveCourse | confirmed |
| The learner complete action is persona → slug check → `completeCourse` → redirect | app/learn/actions.ts → completeCourseAction | confirmed |
| The admin page action validates with zod and calls one data function | app/admin/actions.ts → addPageAction | not checked |
| The end of a course is decided in one component, shown by the reader on the last page | components/app/finish-step.tsx → FinishStep | confirmed |
| The reader renders `FinishStep` after the last page | components/app/course-reader.tsx → CourseReader, FinishStep | confirmed |
| The learner page builds the reader's props from the learner read | app/learn/courses/[slug]/page.tsx → CourseReader, getLiveCourse | confirmed |
| Completions are one row per learner per course, deleted with the course | db/migrations/001_core.sql → course_completions, on delete cascade | confirmed |
| The seed has 3 Live courses with no exam | db/seed/seed.mjs → COURSES | confirmed |
| Data tests make Live courses through `setCourseStatus` in a helper | lib/data/learning.test.ts → liveCourse | confirmed |
| Browser tests click the Complete course button | e2e/lms.spec.ts → Complete course | confirmed |
| Screen tests click the Complete course button | e2e/screens.spec.ts → Complete course | confirmed |

### More risks
| Risk | What we do |
|---|---|
| A Live course ends up with no exam | `saveExam` refuses an invalid exam and re-runs `canGoLive` for a Live course; there is no delete-exam write (R6); data test saves 0 questions on a Live course and checks the old exam is still there |
| An answer names an option outside 1–4, or a question the course doesn't have | zod limits option numbers to 1–4; `submitExam` checks the answers cover exactly the course's question positions (R4, R5); data test with an extra and a missing position |
| A learner submits for a Draft course | `submitExam` locks with `status = 'live'` like `completeCourse` (R5, R7); data test |
| Seed and browser tests drift apart | Seed exams and the e2e changes land in the same change (`architecture.md`, Seed and browser tests); `liveCourse` in data tests adds an exam first |
| On the deployed demo, learners lose access to a Live course until an admin adds its exam | Q1 A; `/deploy-demo` lists the courses moved to Draft so an admin can add exams |
| Text that still says "Complete button" goes stale | Update the admin course page text, `README.md`, the `FinishStep` comment and `architecture.md` ("The end of a course") in the same change |

### Details
- Migration `db/migrations/002_exam.sql` (R12), meanings added to `steering/schema.md`:
  - `exam_questions (id serial pk, course_id int not null references courses on delete cascade, position int not null check (position between 1 and 5), question text not null, option_1..option_4 text not null, correct_option smallint not null check (correct_option between 1 and 4), constraint exam_questions_position_unique unique (course_id, position) deferrable initially deferred)`.
  - `alter table course_completions add column score_percent smallint check (score_percent between 0 and 100)` (nullable: old completions).
  - Deployed demo (Q1 A): `update courses set status = 'draft' where status = 'live' and not exists (select 1 from exam_questions q where q.course_id = courses.id)`.
- `lib/domain/exam.ts` + `exam.test.ts` (R3): `validExam(questions): RuleResult`; `examScore(correct, total): number` = `Math.round(100 * correct / total)` (Q4 A).
- `lib/domain/course.ts`: `canGoLive(pageCount, questionCount)`; update `course.test.ts`.
- `lib/data/courses.ts`: `getExamForAdmin(courseId)`; `saveExam(courseId, questions)`: `sql.begin` → `select … from courses where id = … for update` → `validExam` → delete the course's questions → insert new rows → if Live, `canGoLive` again → commit or return the reason. `setCourseStatus` also counts questions.
- `lib/data/learning.ts`: `getLiveCourse` adds `exam: { position, question, options: [4 strings] }[]` and `scorePercent`, never `correct_option` (R8). `submitExam(slug, learnerId, answers)`: `sql.begin` → lock the Live course `for update` → load its questions → check one answer per position → `examScore` → `insert into course_completions (…, score_percent) … on conflict (course_id, learner_id) do nothing` → return the stored score (R2, R5, R9). Remove `completeCourse`.
- Actions: `saveExamAction(courseId, questions)` in `app/admin/actions.ts`; `submitExamAction(slug, answers)` in `app/learn/actions.ts` replaces `completeCourseAction` (R4).
- Tests: `lib/domain/exam.test.ts`; data tests in `lib/data/learning.test.ts` and a courses data test file; e2e `lms.spec.ts` and `screens.spec.ts` answer the seeded exams; admin e2e write an exam before setting Live.

### Rejected or corrected findings
- Verifier, caveat on `completeCourse`: the seed script also inserts completions. Not a correction: "only writer" means app code; the seed changes with this feature anyway (Q1).
