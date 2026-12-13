| Task | AC | Test | Failed first (why) | Passed |
|---|---|---|---|---|
| T1 | AC-2 | AC-2 · accepts one question and five questions | Passed on the stub (it accepts everything); its red comes from the refusal tests beside it | 2026-12-13 |
| T1 | AC-2 | AC-2 · refuses an exam with no questions | Stub `validExam` returned `{ ok: true }` for an empty exam | 2026-12-13 |
| T1 | AC-2 | AC-2 · refuses an exam with six questions | Stub `validExam` returned `{ ok: true }` for six questions | 2026-12-13 |
| T1 | AC-3 | AC-3 · refuses a question with three options | Stub `validExam` returned `{ ok: true }` for three options | 2026-12-13 |
| T1 | AC-3 | AC-3 · refuses an empty option and a blank-only option | Stub `validExam` returned `{ ok: true }` for an empty option | 2026-12-13 |
| T1 | – | refuses a blank-only question text | Stub `validExam` returned `{ ok: true }` for a blank question | 2026-12-13 |
| T1 | AC-3 | AC-3 · accepts correct option 1 and 4, refuses 0, 5 and 2.5 | Stub `validExam` returned `{ ok: true }` for correct option 0 | 2026-12-13 |
| T1 | – | accepts a 300-character question and refuses 301 | Stub `validExam` returned `{ ok: true }` for a 301-character question | 2026-12-13 |
| T1 | – | accepts a 150-character option and refuses 151 | Stub `validExam` returned `{ ok: true }` for a 151-character option | 2026-12-13 |
| T2 | AC-2 | AC-2 · stores questions at positions 1 and 5 | Passed on the stub table (no checks); its red comes from the refusal tests beside it | 2026-12-13 |
| T2 | AC-2 | AC-2 · refuses a question at position 0 or 6 | Stub table had no position check: insert at 0 resolved instead of rejecting | 2026-12-13 |
| T2 | AC-2 | AC-2 · refuses a second question at the same position | Stub table had no unique (course, position): second insert resolved | 2026-12-13 |
| T2 | AC-3 | AC-3 · stores correct options 1 and 4 | Passed on the stub table (no checks); its red comes from the refusal tests beside it | 2026-12-13 |
| T2 | AC-3 | AC-3 · refuses correct option 0 or 5 | Stub table had no correct-option check: insert with 0 resolved | 2026-12-13 |
| T2 | AC-3 | AC-3 · refuses a question with a missing option | Stub table allowed a null option: insert resolved | 2026-12-13 |
| T2 | – | deletes a course's questions with the course | Stub table had no cascade: 1 question left after the course was deleted | 2026-12-13 |
| T2 | – | stores scores 0 and 100, and no score | Passed on the stub column; its red comes from the refusal test beside it | 2026-12-13 |
| T2 | – | refuses scores -1 and 101 | Stub column had no check: score -1 was stored | 2026-12-13 |
| T3 | AC-1 | AC-1 · saves a three-question exam and reads it back in order | Stub `getExamForAdmin` returned `[]` | 2026-12-13 |
| T3 | AC-1 | AC-1 · saving two questions over three leaves exactly the two | Stub `getExamForAdmin` returned `[]` | 2026-12-13 |
| T3 | AC-2 | AC-2 · saves a five-question exam | Stub `saveExam` stored nothing: 0 questions, expected 5 | 2026-12-13 |
| T3 | AC-2 | AC-2 · refuses six questions and keeps the old exam | Stub `saveExam` stored nothing, so there was no old exam to keep (expected length 2, got 0) | 2026-12-13 |
| T3 | AC-3 | AC-3 · refuses a question with an empty option and keeps the old exam | Stub `saveExam` stored nothing, so there was no old exam to keep (expected length 2, got 0) | 2026-12-13 |
| T3 | – | refuses a course that doesn't exist and stores nothing | Stub `saveExam` returned `{ ok: true }` for a missing course | 2026-12-13 |
| T13 | AC-3 | AC-3 · gives back a valid exam with its texts trimmed | Stub `acceptExam` gave back the exam untrimmed ("  Who do you call first?  ") | 2026-12-13 |
| T13 | AC-2 | AC-2 · refuses an invalid exam with the rule's reason and no exam | Stub `acceptExam` returned `{ ok: true, exam }` for six questions | 2026-12-13 |
| T4 | AC-1 | AC-1 · writes a two-question exam, saves it and sees it again after a refresh | No "Exam" link on the admin course page (timed out waiting for it) | 2026-12-13 |
| T4 | AC-3 | AC-3 · saving an exam with an empty option shows the reason and changes nothing | No "Exam" link on the admin course page (timed out waiting for it) | 2026-12-13 |
| T4 | AC-2 | AC-2 · the Add question button is disabled at five questions | No "Exam" link on the admin course page (timed out waiting for it) | 2026-12-13 |
| T5 | AC-4 | AC-4 · refuses a course with pages and no exam | `canGoLive(3, 0)` returned `{ ok: true }` (rule only counted pages) | 2026-12-13 |
| T5 | AC-4 | AC-4 · accepts a course with pages and a one-question exam | Passed before the change (the old rule accepted any course with pages); its red comes from the refusal test beside it | 2026-12-13 |
| T5 | AC-4 | AC-4 · a course with an exam but no pages still needs a page first | Passed before the change (the page check came first already); guards the order of the reasons | 2026-12-13 |
| T5 | AC-4 | AC-4 · a course with pages and no exam stays Draft | `setCourseStatus` returned `{ ok: true }` and set the course Live | 2026-12-13 |
| T5 | AC-4 | AC-4 · a course with pages and an exam goes Live | Passed before the change; its red comes from the refusal test beside it | 2026-12-13 |
| T5 | AC-4 | AC-4 · a course with an exam but no pages gets the page reason | Passed before the change (page check unchanged); guards the order of the reasons | 2026-12-13 |
| T5 | AC-4 | AC-4 · saving an empty exam on a Live course is refused and the course stays Live | Passed before the change: `validExam` already refuses an empty exam; the R6 re-check behind it is the agreed safety net | 2026-12-13 |
| T5 | AC-4 | AC-4 · saving six questions on a Live course is refused and the course stays Live | Passed before the change: `validExam` already refuses six questions | 2026-12-13 |
| T5 | AC-4 | AC-4 · saving a valid exam on a Live course replaces it and the course stays Live | Passed before the change; guards that the R6 re-check doesn't block a valid save | 2026-12-13 |
| T5 | AC-4 | creates a course with rich-text pages, sets it Live, and the learner sees it | "Add an exam before setting the course Live." never shown: the course went Live with no exam | 2026-12-13 |
| T6 | AC-4 | AC-4 · each seeded Live course has an exam in the exam editor | The seed had no exams: the editor opened Welcome to Launchpad Works with one blank question and no Question 2 | 2026-12-13 |
| T7 | AC-7 | AC-7 · scores 0 of 1, 1 of 2 and 5 of 5 as 0, 50 and 100 | Stub `examScore` returned 0 for 1 of 2 (expected 50) | 2026-12-13 |
| T7 | AC-7 | AC-7 · rounds 1 of 3 to 33 and 2 of 3 to 67 | Stub `examScore` returned 0 for 1 of 3 (expected 33) | 2026-12-13 |
| T7 | AC-7 | AC-7 · refuses 0 of 0 and more right answers than questions | Stub `examScore` returned 0 for 0 of 0 instead of throwing | 2026-12-13 |
| T8 | AC-5 | AC-5 · returns a Live course's questions in order with their options and no correct option | Stub `getLiveCourse` returned `exam: []` | 2026-12-13 |
| T8 | AC-7 | AC-7 · returns the learner's stored score | Stub `getLiveCourse` returned `scorePercent: null` for a stored 67 | 2026-12-13 |
| T8 | AC-7 | AC-7 · returns no score for a completion without one, or for no completion | Passed on the stub (it always gave null); its red comes from the stored-score test beside it | 2026-12-13 |
| T8 | AC-5 | AC-5 · returns nothing for a Draft course with an exam | Passed before the change (the Live filter in SQL was already there); guards R7 with questions present | 2026-12-13 |
| T9 | AC-6 | AC-6 · answering all three questions with two right records a completion with score 67 | Stub `submitExam` returned `{ ok: false, reason: "" }` | 2026-12-13 |
| T9 | AC-6 | AC-6 · refuses a missing answer and records no completion | Stub `submitExam` gave an empty reason, not "Answer every question before submitting." | 2026-12-13 |
| T9 | AC-6 | AC-6 · refuses an answer for a question the course doesn't have, or two for one question | Passed on the stub (it refuses everything); its red comes from the allowed tests beside it | 2026-12-13 |
| T9 | AC-6 | AC-6 · refuses option 0 or 5 and records no completion; accepts 1 and 4 | Stub `submitExam` refused options 1 and 4 too (expected score 33) | 2026-12-13 |
| T9 | AC-6 | AC-6 · refuses a Draft course and records no completion | Stub `submitExam` gave an empty reason, not "This course is no longer available." | 2026-12-13 |
| T9 | AC-6 | AC-6 · refuses a course with no questions and records no completion | Stub `submitExam` gave an empty reason, not "This course has no exam." | 2026-12-13 |
| T9 | AC-8 | AC-8 · a second submit with different answers keeps the first score | Stub `submitExam` recorded nothing: first submit returned `{ ok: false }` | 2026-12-13 |
| T10 | AC-5 | AC-5 · reads one page at a time and completes the course by submitting the exam on the last page | No exam on the last page: 0 question groups, expected 3 | 2026-12-13 |
| T12 | AC-7 | AC-7 · the done page shows the score of the submitted exam | Done page had no score: "Score 67%" not found | 2026-12-13 |
| T12 | AC-8 | AC-8 · reopening a submitted course shows its date and score and no Submit button | Completed state showed the date only: "· Score 67%" not found | 2026-12-13 |
| T12 | AC-7 | AC-7 · a seeded completion with no score shows only its date | Passed before the change (nothing showed a score yet); guards that a score-less completion shows none | 2026-12-13 |
