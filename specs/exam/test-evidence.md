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
