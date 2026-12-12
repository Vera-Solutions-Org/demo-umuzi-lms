| Task | AC | Test | Failed first (why) | Passed |
|---|---|---|---|---|
| T1 | AC-2 | AC-2 · accepts one question | Passed against the stub (it accepts everything); paired with the refusals below, which failed | 2026-12-12 |
| T1 | AC-2 | AC-2 · accepts five questions | Passed against the stub (it accepts everything); paired with "refuses six questions", which failed | 2026-12-12 |
| T1 | AC-2 | AC-2 · refuses an exam with no questions | 2026-12-12: stub `validateExam` returned `{ ok: true }` for an empty exam | 2026-12-12 |
| T1 | AC-2 | AC-2 · refuses six questions | 2026-12-12: stub returned `{ ok: true }` for six questions | 2026-12-12 |
| T1 | AC-3 | AC-3 · refuses a question with three options | 2026-12-12: stub returned `{ ok: true }` for three options | 2026-12-12 |
| T1 | AC-3 | AC-3 · refuses a question with five options | 2026-12-12: stub returned `{ ok: true }` for five options | 2026-12-12 |
| T1 | AC-3 | AC-3 · refuses a blank option | 2026-12-12: stub returned `{ ok: true }` for a whitespace-only option | 2026-12-12 |
| T1 | AC-3 | AC-3 · refuses a question with no correct option picked | 2026-12-12: stub returned `{ ok: true }` with `correctOption: null` | 2026-12-12 |
| T1 | AC-3 | AC-3 · refuses a correct option that isn't one of the four | 2026-12-12: stub returned `{ ok: true }` for -1, 4 and 1.5 | 2026-12-12 |
| T1 | – | refuses a blank question | 2026-12-12: stub returned `{ ok: true }` for a whitespace-only question | 2026-12-12 |
| T1 | – | accepts a question of 300 characters and refuses 301 | 2026-12-12: stub returned `{ ok: true }` for 301 characters | 2026-12-12 |
| T1 | – | accepts an option of 300 characters and refuses 301 | 2026-12-12: stub returned `{ ok: true }` for 301 characters | 2026-12-12 |
| T2 | AC-1 | AC-1 · saves an exam and reads it back | 2026-12-12: stub `getExamForAdmin` returned `[]` after the save | 2026-12-12 |
| T2 | AC-1 | AC-1 · saving again replaces the old questions | 2026-12-12: stub `getExamForAdmin` returned `[]` | 2026-12-12 |
| T2 | AC-2 | AC-2 · saves an exam of five questions | 2026-12-12: stub `saveExam` stored nothing (0 rows, expected 5) | 2026-12-12 |
| T2 | AC-2 | AC-2 · refuses six questions and keeps the old exam | 2026-12-12: stub `saveExam` returned `{ ok: true }` for six questions | 2026-12-12 |
| T2 | AC-3 | AC-3 · refuses a blank option and stores nothing | 2026-12-12: stub `saveExam` returned `{ ok: true }` for a blank option | 2026-12-12 |
| T2 | – | refuses a course that doesn't exist | 2026-12-12: stub `saveExam` returned `{ ok: true }` for a missing course | 2026-12-12 |
| T2 | AC-3 | AC-3 · the database refuses a question without exactly four options | 2026-12-12: table without its checks accepted three and five options | 2026-12-12 |
| T2 | AC-3 | AC-3 · the database refuses a correct option outside the four | 2026-12-12: table without its checks accepted 4 and -1 | 2026-12-12 |
| T2 | – | the database refuses two questions at the same position | 2026-12-12: table without its unique constraint accepted a second question at position 1 | 2026-12-12 |
| T13 | AC-3 | AC-3 · the database refuses a question with an empty option list | 2026-12-13: the 002 check accepted `{}` (`array_length` of an empty array is NULL, so the check passed) | 2026-12-13 |
| T13 | AC-3 | AC-3 · the database refuses a question with an empty option slot | 2026-12-13: the 002 check accepted `{A,NULL,C,D}` (length 4, NULL elements not checked) | 2026-12-13 |
