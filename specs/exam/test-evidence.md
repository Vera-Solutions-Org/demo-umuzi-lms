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
