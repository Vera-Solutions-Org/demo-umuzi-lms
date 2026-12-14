| Task | AC | Test | Failed first (why) | Passed |
|---|---|---|---|---|
| T2 | AC-2 | AC-2 · accepts an exam with one question | Passed on the stub (allowed side; the stub accepts everything). Its refusal partners failed | 2026-12-14 |
| T2 | AC-2 | AC-2 · accepts an exam with five questions | Passed on the stub (allowed side). Its refusal partners failed | 2026-12-14 |
| T2 | AC-2 | AC-2 · refuses an exam with no questions | Stub returned ok: true for an empty exam | 2026-12-14 |
| T2 | AC-2 | AC-2 · refuses an exam with six questions | Stub returned ok: true for six questions | 2026-12-14 |
| T2 | AC-3 | AC-3 · accepts four options with exactly one correct | Passed on the stub (allowed side). Its refusal partners failed | 2026-12-14 |
| T2 | AC-3 | AC-3 · refuses a question with three options | Stub returned ok: true for three options | 2026-12-14 |
| T2 | AC-3 | AC-3 · refuses a question with five options | Stub returned ok: true for five options | 2026-12-14 |
| T2 | AC-3 | AC-3 · refuses a question with no correct option | Stub returned ok: true with no correct option | 2026-12-14 |
| T2 | AC-3 | AC-3 · refuses a question with two correct options | Stub returned ok: true with two correct options | 2026-12-14 |
| T2 | AC-3 | AC-3 · refuses the exam when only the second question is broken | Stub returned ok: true for a broken second question | 2026-12-14 |
| T2 | AC-2 | refuses a blank question text | Stub returned ok: true for blank and whitespace-only text | 2026-12-14 |
| T2 | AC-3 | refuses a blank option text | Stub returned ok: true for blank and whitespace-only option | 2026-12-14 |
| T2 | AC-2 | accepts a 300-character question and refuses 301 | Stub returned ok: true for 301 characters | 2026-12-14 |
| T2 | AC-3 | accepts a 150-character option and refuses 151 | Stub returned ok: true for 151 characters | 2026-12-14 |
| T3 | AC-7 | AC-7 · scores 0 of 5 as 0% | Passed on the stub (it returns 0; allowed side). Its siblings failed | 2026-12-14 |
| T3 | AC-7 | AC-7 · rounds 1 of 3 to 33% and 2 of 3 to 67% | Stub returned 0 instead of 33 | 2026-12-14 |
| T3 | AC-7 | AC-7 · rounds 1 of 8 up to 13% | Stub returned 0 instead of 13 | 2026-12-14 |
| T3 | AC-7 | AC-7 · scores a full mark as 100% | Stub returned 0 instead of 100 | 2026-12-14 |
| T3 | AC-7 | AC-7 · gives no score for zero questions | Stub returned 0 instead of null | 2026-12-14 |
| T3 | AC-7 | AC-7 · gives no score for counts that can't happen | Stub returned 0 instead of null | 2026-12-14 |
| T4 | AC-1 | AC-1 · saves an exam and reads it back in order | Stub stored nothing: read back [] instead of three questions | 2026-12-14 |
| T4 | AC-1 | AC-1 · saving again replaces the old questions | Stub stored nothing: read back [] instead of the new question | 2026-12-14 |
| T4 | AC-1 | AC-1 · stores the text trimmed | Stub stored nothing: no row to read | 2026-12-14 |
| T4 | AC-2 | AC-2 · accepts five questions and refuses six, keeping the stored exam | Stub returned ok: true for six questions | 2026-12-14 |
| T4 | AC-2 | AC-2 · refuses saving no questions on a Live course, so its exam stays | Stub returned ok: true for no questions | 2026-12-14 |
| T4 | AC-3 | AC-3 · refuses a question with two correct options and stores nothing | Stub returned ok: true for two correct options | 2026-12-14 |
| T4 | AC-3 | AC-3 · refuses a question with three options and stores nothing | Stub returned ok: true for three options | 2026-12-14 |
| T4 | AC-1 | AC-1 · refuses a course that doesn't exist and stores nothing | Stub returned ok: true for a missing course | 2026-12-14 |
