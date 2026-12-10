# Tasks: Course feedback
> 4 tasks · 2 PRs · Reader: tech lead, approve order and scope

<!-- A worked example of the format for a made-up feature. Take its shape, not its content. -->

## Plan at a glance
| # | Task | Layer | Needs | Covers | PR | Risk | Size |
|---|---|---|---|---|---|---|---|
| T1 | A rating must be a whole number from 1 to 5 | Domain | – | AC-2 | 1 | low | S · ~2 files, ~60 lines |
| T2 | Store a learner's rating, once, only after they finish | DB · BE | T1 | AC-1, AC-3 | 1 | high 👤 | M · ~4 files, ~170 lines |
| T3 | Learner rates a course on the "done" page | BE · UI | T2 | AC-1 | 2 | medium | M · ~4 files, ~140 lines |
| T4 | Admin sees the average and the comments | BE · UI | T2 | AC-4 | 2 | low | M · ~4 files, ~120 lines |

👤 = needs a person to check or act (see the task's **Needs a person** line).

The rule comes first so the server can use it, and storage comes before any screen, so the app works after every task.

### Rules referenced
Short meanings only. The full rules and their reasons live in the linked files.

| Code | Meaning | Source |
|---|---|---|
| R3 | Business rules are pure functions with a unit test; callers don't re-decide | steering/coding-rules.md |
| R5 | The server enforces every rule; the UI only hides | 〃 |
| R8 | A client component gets only what its viewer may see | 〃 |
| R9 | "Only once" is a unique constraint, with the conflict handled on purpose | 〃 |
| R10 | Rich text is sanitised on save and again on render | 〃 |
| Q2 | Admins see comments without learner names | tech design |
| Q3 | The average is shown to one decimal | 〃 |

---
## PR 1 · Ratings are stored safely
> The risky part (who may rate, and only once), proven by data tests before any screen exists. T2 is one behaviour across the database and the server, so it stays one task; it's under ~200 lines.

### T1 · A rating must be a whole number from 1 to 5
**Layer:** Domain · **Needs:** – · **Tech:** validation rule (no database) · unit test
**What changes**
- Domain: a rule that accepts 1–5 and a comment of up to 500 characters, and gives a reason otherwise.

**Works when:** the rule's tests show
- 1 and 5 accepted
- 0, 6 and 2.5 refused
- a 501-character comment refused

**Reviewer checks:** the limits match AC-2 exactly (R3).
- [ ] done

### T2 · Store a learner's rating, once, only after they finish
**Layer:** DB · BE · **Needs:** T1 · **Tech:** new table + migration · unique constraint · transaction · server-side completion check · data test
**What changes**
- Database: a ratings table with one rating per learner per course.
- Backend: save a rating in one transaction that first checks the learner finished the course; a second rating is ignored.

**Works when:** the data tests show
- a learner who finished can rate once
- a second try is refused with a reason
- a learner who hasn't finished is refused with a reason

**Reviewer checks:** "once" is a database constraint and completion is re-checked on the server (R9, R5).
**👤 Needs a person:** the new table means running the database migration; check what it changes before saying yes.
- [ ] done

---
## PR 2 · Learners rate, admins read
> The two screens on top of the stored ratings, each proven by a browser test.

### T3 · Learner rates a course on the "done" page
**Layer:** BE · UI · **Needs:** T2 · **Tech:** server action · client component with a form · text-only rendering · browser test
**What changes**
- UI: a 1–5 picker and an optional comment box on the page shown after finishing a course; a thank-you message after saving.

**Works when:** after completing a course, the learner picks 4 stars, saves, and sees the thank-you message; refreshing shows their rating.

**Reviewer checks:** the comment is shown as text, never as HTML (R10).
- [ ] done

### T4 · Admin sees the average and the comments
**Layer:** BE · UI · **Needs:** T2 · **Tech:** read query with an average · server component · loading state · browser test
**What changes**
- Backend: read the average (shown as decided in Q3) and the comments for a course.
- UI: a feedback panel on the admin's course page; "No ratings yet" when empty.

**Works when:** the admin opens a rated course and sees the average and each comment without names.

**Reviewer checks:** no learner names reach the admin page (Q2; R8).
- [ ] done

---
## Notes
- Not doing (tech design, binding): editing a rating, rating reminders, public ratings.
- Reader test: 4/4 core and 3/3 own questions answered from the doc · 1 blocking spot: 1 fixed · 2 minor: 2 fixed
