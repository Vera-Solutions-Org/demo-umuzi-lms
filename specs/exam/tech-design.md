# Tech design: Exam
> Status: approved v2 (psawant75, 2026-12-12) · Approver: a senior engineer, reading the top once · Builder: Claude and the developer, using the appendix
> Reader test: not run yet. Once the questions are answered and the spikes are done, run `@agent-doc-reader` on this file.
> Claims verified: 12/12 confirmed · 0 corrected · 0 made assumed

<!-- APPROVER VIEW: everything above the Appendix. A senior engineer approves from here in about 5 minutes. -->

## In short
Today a learner finishes a course by clicking Complete on its last page, and nothing checks what they learned. Every Live course will end with a short exam: one to five multiple-choice questions, each with four options and one right answer, written by an admin. Submitting the exam is now the only way to complete a course, and the learner sees their score as a percentage. They take it once. Reading the pages, the admin's page editor and the completion counts stay as they are.

## Decisions needed

### Business questions
| # | Question | Options | Recommended |
|---|---|---|---|
| Q1 | Courses that are Live today have no exam, but every Live course must have one (AC-4). What happens to them when this ships? | A) The release moves them to Draft; an admin writes an exam and sets them Live again · B) They stay Live with no exam until an admin writes one (an exception to AC-4) · C) They get a placeholder exam | A, because it's the only option where no learner ever sees a Live course without an exam (R6). Cost: those courses are hidden from learners until an admin writes their exam. The demo's seeded Live courses get real exams in the seed, so the demo isn't affected |
| Q2 | Learners who completed a course before exams existed: what do they see, and can they take the new exam? | A) They stay completed, with no score and no exam to take · B) They can take the exam once, which adds a score · C) Their completions are removed | A, because completion is their learning record and the admin counts read it; "completed, no score" is honest. B means a completed learner can still submit, which blurs AC-8 |
| Q3 | How is the percentage shown? 1 of 3 right is 33.33…% | A) A whole number, rounded half up (33%, 67%) · B) One decimal (33.3%) · C) Two decimals | A, because with at most five questions the only possible scores are a handful of values; decimals add noise. The raw counts are stored either way, so this can change later |
| Q4 | Can an admin change the exam of a course that is Live, and what happens to scores already given? | A) Yes: every save must still be a valid exam, the exam can't be removed while Live, and past scores stay as given · B) No: set the course to Draft first (learners lose access meanwhile) · C) Frozen once any learner has submitted | A, because fixing a typo in a question shouldn't hide the course. Past scores are stored as counts at submit time, so they never change (see TQ2) |
| Q5 | After submitting, what does the learner see? | A) Only their percentage (as AC-7 says) · B) Also which questions they got right · C) Also the correct answers | A, because it's what the spec asks, and with no retakes, showing the answers adds nothing the learner can act on. B or C later needs per-question answers stored |

### Technical questions
| # | Question | Options and trade-offs | Recommended |
|---|---|---|---|
| TQ1 | How are exam questions stored? | A) One new table, one row per question: course, position, question text, the four options as a 4-item text array, and the number of the correct option (the database itself enforces "four options, exactly one correct"; arrays need S1) · B) Three tables: exams, questions, options with a "correct" flag ("exactly one correct" can't be a simple constraint; more joins) · C) One JSON column on the course (no constraints; validation only in code) | A, because the four-options and exactly-one-correct rules (AC-3) are held by the database, not just code, and an exam is simply "the course's questions". If S1 fails, A with four option columns instead of an array |
| TQ2 | Where are the submission and score stored? | A) Two new columns on the existing completion row: correct answers and number of questions (the existing one-per-learner constraint gives "no retakes" for free; old completions have empty scores) · B) A new submissions table with its own one-per-learner constraint, written in the same transaction as the completion (two facts in sync; more to keep consistent) | A, because submitting the exam *is* completing the course (AC-6), so one row and one constraint (R9) cover both. Changing an existing table is listed under Major changes |
| TQ3 | What happens to today's Complete action? It's a public endpoint, so hiding the button isn't enough (R5) | A) Remove `completeCourseAction` and replace `completeCourse` with an exam submit that takes the answers · B) Keep it, but have the server refuse it for courses with an exam | A, because after Q1 every Live course has an exam, so B keeps code that only ever refuses. Two ways to complete a course means two things to keep in step |
| TQ4 | Is the exam saved whole or question by question? | A) One form, one save: the whole exam (1–5 questions) is checked and replaces the old one in one transaction · B) Like pages: add, edit and delete one question at a time; validity checked only at go-live | A, because every save is then a valid exam, which keeps a Live course valid after every write (R6) with one check. B needs a re-check on every question write and lets a Draft hold half an exam. Cost: a departure from the page editor pattern in `architecture.md` |

## Major changes
| Change | Why | Can it be undone? |
|---|---|---|
| New table for exam questions | AC-1 · Admin writes an exam for a course, TQ1 | Yes: the migration only adds; dropping the table removes exams |
| Two new score columns on the completion table; old rows have no score | AC-7 · The learner sees their score, TQ2 | Yes: the columns are nullable and only added |
| Live courses without an exam are moved to Draft by the release | AC-4 · A Live course has an exam, Q1 | Partly: an admin can set each one Live again once it has an exam; there's no automatic way back |
| Setting a course Live now also requires a valid exam | AC-4 · A Live course has an exam | Yes: one rule in the domain |
| The Complete button and its action are removed; submitting the exam is the only way to complete | AC-6 · Submitting the exam completes the course, TQ3 | Yes, by restoring them from git; no data involved |
| New admin page for writing a course's exam | AC-1 · Admin writes an exam for a course | Yes: a new route only |
| The seed's three Live courses get exams, and the browser tests that click Complete change to take the exam | AC-5 · The exam is the final screen | Yes: seed and test changes only |

## What changes
| Layer | What changes | Basis |
|---|---|---|
| Database | A new table of exam questions per course, and two score columns on completions | decide: TQ1 |
| Database (today) | Completions are one row per learner per course, held by a unique constraint; there's no score and no exam table yet | seen |
| Data | Admin: save a whole exam in one transaction that locks the course and refuses an invalid exam; removing the exam is refused while Live. Go-live also checks the exam. Learner: read a Live course's questions without the answer key; submit answers in one transaction that locks the Live course, scores on the server and inserts the completion once | seen |
| Domain | Rules for a valid exam (1–5 questions, 4 non-blank options, exactly 1 correct), "has a valid exam" added to the go-live rule, and the score as a percentage | seen |
| Actions | Admin: save exam (persona, zod, one data call). Learner: submit exam replaces complete course; the server checks one answer per question | decide: TQ3 |
| UI | Admin: an Exam section on the course page and a new exam form. Learner: the last page leads to the exam instead of a Complete button; after submitting, the result page shows the percentage; coming back shows the result, not the exam | decide: Q5 |

For learners, the course reads the same until the last page, which now leads to the exam. For admins, a course needs an exam before it can go Live. In the code, the one place a course ends (`FinishStep`) changes, the existing completion write grows answers and a score, and one new table appears.

## Spikes needed
| # | Question (and why reading can't answer it) | How to try it | Expected | Time box | If yes / if no | Result |
|---|---|---|---|---|---|---|
| S1 | Does a 4-item text array column with a check on its length work through the `postgres` client against both PGlite (local and tests) and Railway's Postgres? It depends on driver and PGlite behaviour, not on this repo's code | In a scratch data test, create a table with `options text[] check (array_length(options, 1) = 4)`, insert a JS array of four strings with the `sql` template, read it back, and try three strings | Four strings round-trip as a JS array; three are refused by the check | 20 min | Yes: TQ1 option A as designed · No: four option columns (`option_1` … `option_4`) instead of an array | Yes, per the developer (psawant75, 2026-12-12): the array works as designed, so TQ1 A stands |

## Risks
| Risk | What we do |
|---|---|
| The answer key reaches the learner's browser, in the exam's props | The learner read returns question and option text only, never the correct option (R8); its return type has no such field; a data test checks the read has no answer key |
| A learner completes a course or sets their own score without taking the exam, by calling an action directly | The complete action is removed (TQ3); the submit takes only answers, and the server scores them inside the transaction (R5); data tests submit for a Draft course and with a missing answer, and check nothing was stored |
| A double click or a second tab gives a learner two submissions, or a better score (AC-8) | The existing unique constraint on completions, with `on conflict do nothing`; the second submit keeps the first score (R9); a data test submits twice with different answers |
+5 more risks in the appendix

All three come down to "the server decides, the database enforces once", which is why each has its own data test.

## Assumptions: check these
- Any score completes the course; there is no pass mark (N4). If wrong, a pass-mark rule and a "not passed" state are added.
- The learner must answer every question before submitting; the server refuses a submit with a missing answer (AC-6 · Submitting the exam completes the course). If wrong, unanswered counts as wrong.
- Questions and options are plain text, at most 300 characters, not blank, shown in the order the admin wrote them. If wrong, a rich-text question needs sanitising (R10) or shuffling needs per-learner order.
- A learner's half-finished exam isn't saved; leaving starts again, like the pages today. If wrong, a progress table is added.
- If a course goes back to Draft and Live again, scores stay and there are still no retakes. If wrong, going to Draft would clear completions.
- A learner coming back to a course they've completed sees the result page (score, or "completed" with no score for Q2's learners), not the exam. If wrong, only the UI changes.

## Not doing
- A pass mark, per-question feedback, an admin reset of a learner's result, an admin "preview as learner": not asked for.
- Considered, not acting: `deletePage` in `lib/data/courses.ts` lets an admin delete the last page of a Live course (the known R6 gap). The exam writes don't copy it, but fixing it is a separate change.
- Considered, not acting: `updateCourseDetails` writes with no transaction or lock. Not touched by this feature.
- Considered, not acting: the seed's people use `@launchpadworks.example` emails, not `@example.org` as CLAUDE.md says. Still fictional; left as is.

## Changed since v1
- All questions answered with the recommendation (psawant75, 2026-12-12): Q1 A (Live courses without an exam move to Draft), Q2 A (old completions stay, no score), Q3 A (whole-number percentage, half up), Q4 A (exam editable while Live, every save valid, no removal while Live), Q5 A (percentage only). TQ1 A (one question table, options as a 4-item array), TQ2 A (score columns on `course_completions`), TQ3 A (Complete action removed), TQ4 A (exam saved whole).
- S1 reported by the developer: the 4-item array column works, so the fallback to four option columns isn't needed.
- Design approved by psawant75 on 2026-12-12. The reader test hasn't been run.

---
## Appendix: builder view

### Technical decisions
| Decision | Reason | Alternatives considered |
|---|---|---|
| The go-live rule takes the exam as a second input: `canGoLive(pageCount, questions)`; pages are checked first, so today's "Add at least one page…" message is unchanged for a course with no pages | One rule for "can be Live" (R3, `architecture.md` → Course status) | A sibling rule `canGoLiveExam`: two rules every Live write must remember to call |
| Exam rules in a new `lib/domain/exam.ts` (`validateExam`, `scorePercent`) with `exam.test.ts` | One file per area (conventions) | Adding to `course.ts`: it would grow two unrelated concerns |
| Admin exam writes in `lib/data/courses.ts` (`getExamForAdmin`, `saveExam`, `deleteExam`); learner reads and submit in `lib/data/learning.ts` (`getLiveExam`, `submitExam`) | The two personas stay separate halves; learner code never imports admin data functions (R7) | A shared `lib/data/exam.ts`: mixes an admin read that includes the answer key with learner code |
| `saveExam` copies `setCourseStatus`: one `sql.begin`, lock the course `for update`, `validateExam`, delete the course's questions, insert the new ones, bump `courses.updated_at` | The agreed guarded-write pattern (R2, R5) | Updating questions row by row: more code for the same result, since the whole exam is saved (TQ4) |
| `deleteExam` refuses while the course is Live, with the go-live reason | R6; doesn't copy `deletePage` | Allowing it and setting the course to Draft: changes status as a side effect |
| `submitExam` copies `completeCourse`: lock the Live course `for update`, read the questions, refuse unless there is exactly one answer per question and each is 0–3, score with `scorePercent`, insert into `course_completions` with `on conflict (course_id, learner_id) do nothing` | R2, R5, R9 | Check for an existing row in code, then insert: two submits both pass (R9) |
| Store `score_correct` and `score_total`, not the percentage; the percentage is computed on read | Rounding (Q3) can change without touching data | Storing the percentage: loses the counts |
| Nothing is stored until submit | `architecture.md` → "No progress is stored" | Saving answers as they go: new storage for no AC |
| Questions are deleted with their course (`on delete cascade`), like pages and completions | Same as `course_pages` | Refusing deletion: there's no course delete today |
| The exam form copies `PageForm` (controlled state, `useTransition`, inline `role="alert"`, toast on success); removing the exam copies `PageList`'s `AlertDialog` | Patterns in `architecture.md` | A new form style |
| The learner exam is a client component fed props built in `app/learn/courses/[slug]/page.tsx`, holding question ids, text and option text only | R8, copies how `CourseReader` props are built | Passing the question rows straight through |
| The release migration moves Live courses without questions to Draft (Q1 A) | One SQL update in the migration, plain text, no input (R11) | A script run by hand: easy to forget on the demo site |
| The admin hint "The last page ends with a Complete button." on the course page changes to say the course ends with the exam | It becomes false | — |
| Steering and code agree on every point code-explorer checked; no disagreement to record | — | — |

### How each AC is met
- AC-1 · Admin writes an exam for a course: `saveExamAction` → `saveExam` → `validateExam`; data test "AC-1 · saves an exam and reads it back"; browser test writes an exam on the course page.
- AC-2 · An exam has one to five questions: `validateExam` refuses 0 and 6, accepts 1 and 5 (unit tests); data test checks a 6-question save stores nothing.
- AC-3 · Each question has four options and exactly one correct: zod requires 4 options and a correct number 0–3; `validateExam` refuses blank options; the database checks the array length and range (TQ1); unit tests for 3 options and no correct option.
- AC-4 · A Live course has an exam: `canGoLive(pageCount, questions)` in `setCourseStatus`; `deleteExam` refuses while Live; unit test for each, data test sets a no-exam course Live and expects the reason.
- AC-5 · The exam is the final screen: `FinishStep` on the last page shows "Take the exam", which opens the exam screen from `getLiveExam`; browser test reads a seeded course to its end and sees the exam.
- AC-6 · Submitting the exam completes the course: `submitExamAction` → `submitExam` inserts the completion; data test "AC-6 · submitting records the completion", and one for a missing answer stored nothing.
- AC-7 · The learner sees their score: `scorePercent` (unit tests for 1/3 → 33, 2/3 → 67, 5/5 → 100); the done page shows it; browser test checks the percentage.
- AC-8 · No retakes: unique constraint on `course_completions`, `on conflict do nothing`; data test submits twice with different answers and the first score stays; the exam page redirects to the done page once completed.

### Evidence
| Claim | Where (path → name) | Verifier |
|---|---|---|
| Completions are one row per learner per course, enforced by a unique constraint; no score column | db/migrations/001_core.sql → course_completions | confirmed |
| The completion write locks the Live course `for update` and inserts with `on conflict do nothing`; it is the only app code that writes completions | lib/data/learning.ts → completeCourse | confirmed |
| The go-live write locks the course, counts pages and calls the rule in one transaction | lib/data/courses.ts → setCourseStatus | confirmed |
| The go-live rule takes only a page count | lib/domain/course.ts → canGoLive | confirmed |
| `FinishStep` is the one place a course ends and calls the complete action | components/app/finish-step.tsx → FinishStep, completeCourseAction | confirmed |
| The learner complete action calls `completeCourse`, then redirects to the done page when it succeeds; only the learner persona gates it | app/learn/actions.ts → completeCourseAction | confirmed |
| The admin action pattern: persona, input checks (zod for the id, `parseStatus` for the status), one data call, result | app/admin/actions.ts → setStatusAction | confirmed |
| The seed's three Live courses have no exam, on purpose | db/seed/seed.mjs → COURSES | confirmed |
| Browser tests click "Complete course" | e2e/lms.spec.ts → Complete course | confirmed |
| The data-test helper sets a course Live with one page and no exam | lib/data/learning.test.ts → liveCourse | confirmed |
| The done page shows the completion date, no score | app/learn/courses/[slug]/done/page.tsx → completedAt | confirmed |
| The learner page builds `CourseReader` props from selected fields, not whole rows (the pattern Risk 1 copies) | app/learn/courses/[slug]/page.tsx → CourseReader | confirmed |

### More risks
| Risk | What we do |
|---|---|
| An admin leaves a Live course without a valid exam | Every save is a whole, validated exam (TQ4); `deleteExam` refuses while Live (R6); data tests for both |
| Existing tests break: the `liveCourse` helper, `canGoLive` unit test and browser tests that set courses Live or click Complete | The tasks update them in the same change as the rule, citing AC-4 and AC-5; the seed gets exams for its Live courses |
| The release moves the deployed demo's Live courses to Draft, hiding them | Q1; the seed has exams, so a reset demo is unaffected; `/deploy-demo` notes which courses moved |
| Learners with an old completion hit a score of null on the done page | The done page shows "completed" without a score when the columns are empty (Q2); a data or browser test covers it |
| An admin edits the exam after learners submitted, so stored scores refer to old questions | Scores are stored as counts at submit time and never recomputed (Q4) |

### Details
- Migration `002_exam.sql` (R12, plus meanings in `steering/schema.md`):
  - `exam_questions (id serial pk, course_id int not null references courses on delete cascade, position int not null check (position > 0), prompt text not null, options text[] not null check (array_length(options, 1) = 4), correct_option int not null check (correct_option between 0 and 3), unique (course_id, position))`. If S1 fails: `option_1 … option_4 text not null`.
  - `alter table course_completions add column score_correct int, add column score_total int, add check ((score_correct is null) = (score_total is null)), add check (score_correct between 0 and score_total)`.
  - `update courses set status = 'draft' where status = 'live' and not exists (select 1 from exam_questions q where q.course_id = courses.id)` (Q1 A). On a fresh database the seed runs after migrations, so this touches nothing there.
- `validateExam(questions): RuleResult` in `lib/domain/exam.ts`: 1–5 questions; each prompt and option non-blank and at most 300 characters; exactly 4 options; correct option 0–3. `scorePercent(correct, total)`: `Math.round(correct * 100 / total)` (Q3 A).
- `canGoLive(pageCount, questions)` returns the page reason first, then "Add an exam before setting the course Live.", then `validateExam`'s reason.
- `saveExam(courseId, questions)`: `sql.begin` → `select … from courses where id = … for update` → `validateExam` → `delete from exam_questions where course_id = …` → insert each → update `courses.updated_at`. Since every saved exam is valid, a Live course stays valid (R6).
- `getLiveExam(slug, learnerId)`: joins `courses` on `status = 'live'` (R7); returns `{ id, position, prompt, options }[]` and `completedAt`; no `correct_option`.
- `submitExam(slug, learnerId, answers: { questionId, option }[])`: `sql.begin` → lock the Live course `for update` → read its questions → refuse unless the answers cover each question exactly once → count correct → insert completion with scores, `on conflict do nothing` → return `{ ok, alreadySubmitted }`.
- Actions: `saveExamAction(courseId, questions)` in `app/admin/actions.ts`; `submitExamAction(slug, answers)` in `app/learn/actions.ts` redirects to `/learn/courses/<slug>/done`. `completeCourseAction` and `completeCourse` are removed (TQ3).
- Routes: `app/admin/courses/[id]/exam/page.tsx` + `loading.tsx`; learner exam at `app/learn/courses/[slug]/exam/page.tsx` + `loading.tsx` (redirects to done when completed, AC-8).

### Rejected or corrected findings
- Verifier, nuance (not wrong): `setStatusAction` validates the id with zod but the status with the domain function `parseStatus`. The Evidence wording now says so; the new exam actions use zod for every argument (R4).
- Verifier, nuance: `completeCourseAction` redirects only when `completeCourse` returns true. Evidence wording updated; no design change.
