# Tech design: Exam
> Status: approved v2 · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: not run yet. Once the questions are answered and the spikes are done, run `@agent-doc-reader` on this file.
> Claims verified: 10/10 confirmed · 0 corrected · 0 made assumed

## In short
Today a learner finishes a course by clicking Complete on its last page. With this change, every Live course ends with a short exam that an admin writes: one to five questions, four options each, one correct. Submitting the exam is what completes the course, the learner sees their score as a percentage, and they can't take it again. A course can't go Live without an exam. Reading the pages, the course list and the admin's completion counts stay as they are.

## Decisions needed

### Business questions
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Courses that are Live today have no exam. What happens to them when this ships? (On a fresh or reset database the seed gives the three Live demo courses an exam, so this is about databases already running: your local one and the deployed demo.) | A) They move to Draft until an admin writes an exam: learners lose them meanwhile, and the deployed demo has no Live course until someone writes exams · B) They stay Live and readable, but the final screen says "The exam for this course isn't ready yet" and the learner can't complete it until an admin adds one · C) They stay Live with the old Complete button until an exam is added | B, because no learner loses a course, the database change stays add-only (which is how demo deploys work), and the gap closes as soon as an admin writes the exam. B and C break "every Live course has an exam" for those courses, so they need an R6 exception; choosing B or C makes "record the exception in the coding rules" the first task in `/plan-tasks` |
| Q2 | Learners who completed a course before exams existed: what do they get? | A) Their completion stands; no exam is offered and no score is shown, just "Completed on" the date · B) Completion stands, but they're asked to take the exam for a score · C) Their completion is cleared until they take the exam | A, because the completion is their record and AC-8 says no retakes; B means storing a score later on an existing completion, and C deletes data |
| Q3 | How is the percentage rounded? 1 of 3 is 33.33…% | A) Nearest whole percent (33%, 67%) · B) Always round down (33%, 66%) · C) One decimal (33.3%) | A, because it's what people expect to see and it's simple to store as a whole number |
| Q4 | Can an admin change an exam after learners have submitted it? | A) Yes: scores already given stay as they were, and a learner who had the old exam open is asked to reload · B) No: the exam is locked once anyone has submitted | A, because admins need to fix a typo or a wrong answer; a score is history and isn't recalculated |
| Q5 | After submitting, and when they come back later, what does the learner see? | A) Their percentage only · B) Their percentage and which questions they got right or wrong · C) Their percentage plus the correct answers | A, because it's what the spec asks for (AC-7); B and C mean storing every answer, and C shows answers other learners haven't seen yet |

### Technical questions
| # | Question | Options and trade-offs | Recommended |
|---|---|---|---|
| TQ1 | Where are the exam and the score stored? | A) A new questions table (one row per question, its four options and which one is correct, linked to the course) plus a score column on the existing completions table (fewest tables; completion and score are one event, as N4 says, so the existing "one per learner per course" rule gives "no retakes" for free; old completions have an empty score) · B) Separate tables for exams, questions, options and submissions (most flexible; two rows must be written together on submit, and "completed" and "submitted" could disagree) · C) The whole exam as one JSON value on the course, plus the score column (one column; the database can't enforce "four options, one correct") | A, because the database itself can enforce four options and one correct answer, and there's one record of completion. Hard to reverse: moving it later means migrating data |
| TQ2 | The learner picks one option per question. The UI kit has no radio-button component. | A) Plain radio inputs styled to match (no new dependency; a little more markup) · B) Add the UI kit's radio group (consistent with other components; adds a new package, which needs a person's yes) | A, because it adds no dependency and it's one screen |

## Major changes
| Change | Why | Can it be undone? |
|---|---|---|
| New table for exam questions, and a new score column on course completions | AC-1, AC-7 · TQ1 | Yes: the database change only adds; dropping them removes the exam data |
| A course can't go Live without an exam, and a Live course's exam can't be removed (only replaced with another valid one) | AC-4 · R6 | Yes: a code change |
| Completing a course changes: the Complete button and the code behind it go; a course is completed only by submitting its exam. Past completions are kept | AC-6 · R5 | Yes, through git; existing completions are never touched |
| Courses already Live without an exam: what learners see, per Q1 (under B or C, an R6 exception recorded in the coding rules) | N1 · Q1 | Yes: once an admin writes the exam, the course behaves like any other |
| New admin screen to write a course's exam | AC-1 | Yes: a new page only |
| The demo seed gives its three Live courses an exam, and the browser tests that click Complete change to take the exam | AC-5, AC-6 | Yes: the seed and the tests change together |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | Questions stored per course: text, four options, which one is correct, position. Completions gain a score; old completions have none (Q2). One completion per learner per course already exists and becomes "no retakes" (AC-8 · No retakes) | seen (spike S1) |
| Data | Admin: save a whole exam in one transaction that locks the course and refuses an invalid exam (AC-2, AC-3); going Live checks the exam (AC-4 · A Live course has an exam). Learner: read the exam of a Live course without the correct answers; submit scores on the server and records the completion with its score once, in one transaction (AC-6 · Submitting the exam completes the course) | seen |
| Domain | Rules: one to five questions, four options, exactly one correct; going Live needs an exam; score as a percentage, every question equal (AC-7 · The learner sees their score) | decide: Q3 |
| Actions | Admin "save exam" and learner "submit exam" each check the persona and validate every field; the learner must answer every question. The old complete action is removed | seen |
| UI | Admin: a new exam editor for a course. Learner: after the last page, the exam is the final screen; after submitting, the done page shows the score; coming back shows the score, not the exam (AC-5 · The exam is the final screen, AC-8) | decide: Q5 |

Learners read pages as before, then take the exam instead of clicking Complete. Admins get one new screen per course, and a course can't go Live until it has one. In the code, completion now has a single writer, the exam submit, which also scores on the server, so the browser never holds the answers.

## Spikes needed
| # | Question (and why reading can't answer it) | How to try it | Expected | Time box | If yes / if no | Result |
|---|---|---|---|---|---|---|
| S1 | Does a list of four option texts save and read back as one column through our database client, on the local in-Node database as well as on Railway's Postgres? It depends on how the client and the local database server talk, not on our code | In a scratch script using `lib/db.ts` against `npm run dev:local`'s database: create a temp table with a `text[]` column and a `check (cardinality(options) = 4)`, insert a JS array of four strings with the `sql` template, select it back, and try a three-item array | Four strings come back as a JS array; the three-item insert is refused by the check | 20 min | Yes: options are one array column, as designed · No: four separate option columns, same rules | Works, accepted by the developer: options are one `text[]` column, as designed |

## Risks
| Risk | What we do |
|---|---|
| A learner completes a course without the exam by calling the old complete action from the browser | The old complete action and its data function are removed; the only code that writes a completion is the exam submit, and it refuses unless every current question is answered (R5). A data test submits with a missing answer and checks nothing is stored |
| The correct answers reach the browser before the learner submits | The learner's exam read never selects which option is correct, and the page builds the exam props field by field (R8). A data test checks the learner read has no correct-answer field |
| A double click, a second tab or a return visit gives a second score | The existing one-per-learner-per-course constraint on completions; the insert does nothing on conflict and returns the stored score (R9, AC-8). A data test submits twice with different answers and checks the score is the first one |
+6 more risks in the appendix

All three are "the server decides", which is why each has its own data test.

## Assumptions: check these
- There's no pass mark: a 0% still completes the course (N4 and AC-6 say completion is recorded on submit). If wrong, a pass rule is added, and with no retakes a learner who fails is stuck, so N6 would need revisiting.
- Questions and options are plain text, not rich text: required, at most 300 characters for a question and 150 for an option. If wrong, rich text means the editor and sanitiser work in R10.
- Questions and options appear in the order the admin wrote them; nothing is shuffled. If wrong, the learner read shuffles options and the submit stays the same.
- An exam is saved only when it's complete and valid; there's no half-written exam on a Draft course (AC-2, AC-3 as written). If wrong, the editor needs a draft state and go-live re-checks the exam.
- One exam per course, edited in place. If wrong, the schema needs an exam table above the questions.
- When a course is deleted, its exam and scores go with it, as completions do today. A course set back to Draft keeps its exam and scores. If wrong, the delete is blocked once scores exist.
- An admin can't remove an exam entirely, even on a Draft course; they replace it. If wrong, a "remove exam" action for Draft courses is added.

## Not doing
- An admin preview of the exam as a learner sees it, and an admin view of learners' scores. Not asked for.
- A pass mark, retakes, or showing which answers were right (Q5).
- Considered, not acting: `deletePage` in `lib/data/courses.ts` lets an admin delete the last page of a Live course (the R6 known gap). It's existing code this feature doesn't touch.
- Considered, not acting: the admin course page and page list say "The last page ends with a Complete button" and "A course needs at least one page to go Live"; the first is rewritten because the exam replaces the button, the second stays.

## Changed since v1
- All questions answered with the recommendation: Q1 B (Live courses without an exam stay Live; the final screen says the exam isn't ready and they can't be completed until an admin adds one) · Q2 A (past completions stand, no score) · Q3 A (nearest whole percent) · Q4 A (exams editable; past scores kept; stale submits refused) · Q5 A (percentage only) · TQ1 A (questions table + score column on completions) · TQ2 A (plain radio inputs, no new dependency).
- Q1 B needs an R6 exception for courses made Live before exams existed: the first task in `/plan-tasks` records it in `steering/coding-rules.md`.
- S1 run by the developer: a four-item `text[]` column works through our client, so the options are one array column.

---
## Appendix: builder view

### Technical decisions
| Decision | Reason | Alternatives considered |
|---|---|---|
| The exam is a final step inside `CourseReader`: `FinishStep` is replaced by an exam step shown after the last page, with its own "Exam" item in the sidebar; the "Page X of N" counter is unchanged on page steps | `architecture.md` names `FinishStep` as the one place that decides how a course is finished, and progress isn't stored, so a step in the reader's state matches the "no progress" decision | A separate `/learn/courses/[slug]/exam` route: a new route and loading state, and it can be opened without reading the pages |
| An exam is saved whole: one admin action sends all questions; `saveExam` locks the course row `for update`, runs `validateExam`, deletes the old questions and inserts the new ones in one `sql.begin` | R2, R5; copying `setCourseStatus`. Saving whole means the database never holds a half-valid exam (AC-2, AC-3) | Per-question add, edit and delete: each would need its own R6 re-check, and in between the exam could have zero questions on a Live course |
| New rules in `lib/domain/exam.ts` (`validateExam`, `scorePercent`) with `exam.test.ts`; `canGoLive` in `lib/domain/course.ts` takes the question count as well as the page count, and checks pages first | R3; keeps the existing page refusal reason unchanged for a course with no pages | Putting the exam rules in `course.ts`: it would mix two topics |
| Admin reads and writes in `lib/data/courses.ts` (`getExamForAdmin`, `saveExam`); learner reads and writes in `lib/data/learning.ts` (`getLiveExam`, `submitExam`) | The two-halves split in `architecture.md`; learner code never imports admin data (R7) | A shared `lib/data/exams.ts`: the learner half would import code that doesn't filter to Live |
| `completeCourse` and `completeCourseAction` are removed, with their tests in `lib/data/learning.test.ts`; `submitExam` gets its own tests that cover "once" and "refuses a Draft course" | Leaving them exported keeps a way to skip the exam (R5). Deleting the tests is deliberate, recorded here, not editing tests to pass | Keeping `completeCourse` and refusing courses with an exam: dead code once every Live course has one, and under Q1 B it would still need to refuse |
| The steering's examples that point at `completeCourse` (R5 and R9 in `coding-rules.md`, the patterns table and "The end of a course" in `architecture.md`) are updated to point at `submitExam` in the same change | The steering must not point at deleted code. This changes only examples, not the rules' wording | Leaving them: the next reader follows a dead link |
| The learner submit action redirects to the existing done page, which shows the score (or only the date for a completion with no score, Q2) | Copies `completeCourseAction` → `redirect`; one result screen | Showing the result inside the reader: lost on reload |
| When the learner already has a completion, the reader's final step shows "You scored N% on" the date instead of the exam (AC-8) | `getLiveCourse` already returns `completedAt`; it returns the score too | A redirect away from the course: learners can still reread pages |
| A submit names each question's id and the chosen option index; if the ids don't match the exam's current questions, `submitExam` refuses with "This exam was changed. Reload the page to see the new version." and stores nothing | Q4 A: a stale submit is never scored against questions the learner didn't see | Scoring against the current exam: wrong answers for questions the learner never saw |
| Zod schemas `ExamInput` and `ExamAnswers` in `lib/validation.ts` | R4; `"use server"` files may only export async functions | Defining them in the action files: not allowed there |
| The admin exam editor is a new route `app/admin/courses/[id]/exam/page.tsx` with its own `loading.tsx`, a form copying `PageForm`, and a link from `EditCoursePage` | Copies the pages editor route; every data-reading route needs a `loading.tsx` (`.claude/rules/app-router.md`) | A section on `EditCoursePage`: that page is already long |
| Steering and code agree; no disagreement found | — | — |

### How each AC is met
- AC-1 · Admin writes an exam for a course: `ExamInput` in the admin action, then `saveExam` in one transaction; data test "AC-1 · saves an exam"; browser test writes an exam in the new editor.
- AC-2 · An exam has one to five questions: `validateExam` (unit tests for 0, 1, 5 and 6 questions), called again inside `saveExam` (data test: 6 questions refused, nothing stored).
- AC-3 · Each question has four options and exactly one correct: `validateExam` (unit tests for 3, 4 and 5 options; 0, 1 and 2 correct); the database check on four options and a correct index from 0 to 3 backs it.
- AC-4 · A Live course has an exam: `canGoLive(pageCount, questionCount)` in `setCourseStatus`; unit test both sides; data test "refuses Live with no exam"; browser test sees the refusal toast.
- AC-5 · The exam is the final screen: the exam step in `CourseReader` after the last page, built from `getLiveExam` with no correct answers; browser test reads to the end and sees the exam.
- AC-6 · Submitting the exam completes the course: `submitExam` locks the Live course, checks every question is answered, scores, inserts the completion; data tests for a full submit, a missing answer and a Draft course.
- AC-7 · The learner sees their score: `scorePercent` (unit tests 0/5, 1/3, 2/3, 5/5), stored with the completion, shown on the done page; browser test answers known options and sees the percentage.
- AC-8 · No retakes: the unique constraint on `course_completions`, `on conflict do nothing returning`, and the reader showing the stored score; data test submits twice; browser test returns to the course and sees the score, not the exam.

### Evidence
| Claim | Where (path → name) | Verifier |
|---|---|---|
| Completions are one row per learner per course, enforced by a unique constraint, with no score column | db/migrations/001_core.sql → course_completions | confirmed |
| The go-live rule takes only a page count today | lib/domain/course.ts → canGoLive | confirmed |
| Going Live locks the course row and calls the go-live rule in one transaction | lib/data/courses.ts → setCourseStatus | confirmed |
| The learner course read filters to Live in SQL and returns the completion date | lib/data/learning.ts → getLiveCourse | confirmed |
| The completion write does nothing on a repeat and returns true either way, so it can't tell a first submit from a repeat | lib/data/learning.ts → completeCourse | confirmed |
| The learner complete action validates the slug and redirects to the done page | app/learn/actions.ts → completeCourseAction | confirmed |
| The finish step's Complete button is the only caller of the complete action | components/app/finish-step.tsx → FinishStep, completeCourseAction | confirmed |
| The reader shows the finish step on the last page, tracking the page in client state | components/app/course-reader.tsx → CourseReader, FinishStep | confirmed |
| The learner page builds the reader's props field by field | app/learn/courses/[slug]/page.tsx → CourseReader | confirmed |
| The done page shows only for a course the learner has completed | app/learn/courses/[slug]/done/page.tsx → CourseDonePage, completedAt | not checked |
| The seed has three Live courses and none has an exam | db/seed/seed.mjs → COURSES | not checked |
| The data tests' helper sets a course Live and expects it to succeed | lib/data/learning.test.ts → liveCourse | confirmed |
| Browser tests click "Complete course" | e2e/lms.spec.ts → Complete course | not checked |
| The admin page action validates with a zod schema and refreshes | app/admin/actions.ts → addPageAction, PageInput | not checked |
| Deleting a page never re-checks the go-live rule | lib/data/courses.ts → deletePage | not checked |
| Admin reads count completions from course_completions | lib/data/courses.ts → getCourseForAdmin, completionCount | not checked |

### More risks
| Risk | What we do |
|---|---|
| A Live course loses its exam | No function removes an exam; `saveExam` only accepts a valid exam, so a Live course always has one (R6). Data test: saving zero questions on a Live course is refused |
| Courses already Live have no exam (Q1) | Under B, `getLiveExam` returns no exam and the reader's final step says the exam isn't ready; `submitExam` refuses. Data test for a Live course with no exam |
| An admin changes the exam while a learner has it open | `submitExam` refuses when the submitted question ids don't match the current ones, and stores nothing (Q4). Data test |
| The seed and browser tests break once Live needs an exam | The seed adds exams to its three Live courses; `e2e/lms.spec.ts` and `e2e/screens.spec.ts` take the exam instead of clicking Complete, and admin tests that set a course Live write an exam first, in the same change. The `liveCourse` helper adds an exam (test data, not assertions) |
| The score is wrong for counts that don't divide evenly | `scorePercent` is a pure function with unit tests for 1/3, 2/3, 0/5 and 5/5 (R3, Q3) |
| Admin completion counts or "Completed" badges change meaning | Completion is still one row in `course_completions`, so counts and badges read the same table as before; an existing data test still covers counts |

### Details
- Migration `db/migrations/002_exam.sql` (R12), add-only:
  - `exam_questions (id serial pk, course_id int not null references courses(id) on delete cascade, position int not null check (position between 1 and 5), prompt text not null, options text[] not null check (cardinality(options) = 4), correct_option int not null check (correct_option between 0 and 3), unique (course_id, position) deferrable initially deferred)`. The `text[]` column is confirmed by S1.
  - `alter table course_completions add column score_percent int check (score_percent between 0 and 100)`; null for completions made before exams (Q2).
  - No data change to existing courses (Q1 B): Live courses without an exam stay Live.
  - `steering/schema.md` gets the table and column meanings in the same change.
- `saveExam(courseId, input)`: one `sql.begin`; `select … from courses where id = … for update`; `validateExam(input)`; `delete from exam_questions where course_id = …`; insert each question; bump `courses.updated_at` (R2, R5, R6).
- `setCourseStatus`: its select adds `(select count(*) from exam_questions where course_id = c.id) as question_count` and passes it to `canGoLive` (R6).
- `getLiveExam(slug)`: joins `courses` with `status = 'live'` (R7); selects `id, position, prompt, options` only, never `correct_option` (R8). May be folded into `getLiveCourse`, as long as the correct option isn't selected.
- `submitExam(slug, learnerId, answers)`: one `sql.begin`; lock the Live course `for update` (refuse if not Live); load its questions with `correct_option`; refuse if the exam is empty (Q1 B), or the answered ids differ from the current ids, or any answer is missing; `scorePercent(correctCount, total)`; `insert into course_completions (course_id, learner_id, score_percent) … on conflict (course_id, learner_id) do nothing returning score_percent`; if no row came back, read the existing completion and return it as `{ ok: true, already: true, score }` (R2, R5, R9).
- Learner action `submitExamAction(slug, answers)`: `requirePersona("learner")` → `Slug` and `ExamAnswers` `safeParse` → `submitExam` → `redirect` to `/learn/courses/[slug]/done` (R4).
- Admin action `saveExamAction(courseId, input)`: `requirePersona("admin")` → `Id` and `ExamInput` `safeParse` → `saveExam` → `ActionResult` and `refresh()` (R4).
- `scorePercent(correct, total)` = `Math.round(correct / total * 100)` under Q3 A.

### Rejected or corrected findings
- None yet.
