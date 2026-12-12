# <Feature>: <what it does, in one line>
> **Review tier: <Senior review needed | Routine: peer review>** · <the reasons, from the status: 👤 tasks, migration, changed existing tests, CI or config, escalated findings; or "none of these">
> Branch <branch> → <base branch> · PR <n> of <m>: T<n>, T<n> (only when the plan has several PRs) · <n> tasks · <n> commits · <n> files, +<n> −<n> lines · Spec: specs/<feature>/
> Checked: verify ✓ · typecheck ✓ · lint ✓ · e2e ✓ · <n>/<n> ACs have a test seen failing first · Claude review: <n> findings, <n> accepted, <n> rejected · Claims verified: <from the tech design>

## What and why
<2–3 lines, from the tech design's In short. Who gets what, and the one thing that changes for existing users.>

## Review these by hand
Where your judgement is needed. Everything else is in "Checked for you" or "Safe to skim", with its evidence.

| # | What to judge | Where | Why a person | From |
|---|---|---|---|---|
| H1 | <the question to answer, e.g. "Is 'once' enforced by the database, not just the app?"> | <path · function or component name> | <rule Rn, or what breaks if wrong> | T<n> Reviewer checks / Needs a person / Major change / review finding |

## Decisions people made
| ID | Decision | Who, when |
|---|---|---|
| Q1 | <the answer chosen, in one line> | <name, date> |

## Major changes
| Change | Can it be undone? |
|---|---|
| <new table, changed rule, existing behaviour changed…> | yes / partly / no: <how> |

## Checked for you
| AC | Proven by | Seen failing first |
|---|---|---|
| AC-1 · <title> | <test name> (<unit / data / browser>) | yes: <why it failed> |

Other checks: <commands run and their result>. Full evidence: `specs/<feature>/test-evidence.md`.

## Safe to skim
| Task | What changed | Why it's safe |
|---|---|---|
| T<n> · <title> | <one line> | <follows an existing pattern · covered by <tests> · no data or permission change> |

## Claude's review
<n> findings kept after verification, <n> dropped (<why, one line>).
| Finding | Decision | Result |
|---|---|---|
| <path · rule · what was wrong> | accepted / revised / rejected / escalated | <fixed in T<n> · reason rejected · who has it> |

## Not in this PR
- <from the tech design's Not doing, including bugs found but left alone, with where they're noted>

## Try it
<2–4 steps from the Works when lines, on `npm run dev:local`.>
