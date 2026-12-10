# Tasks: <Feature>
> <n> tasks · <m> PRs · Reader: tech lead, approve order and scope

## Plan at a glance
| # | Task | Layer | Needs | Covers | PR | Risk | Size |
|---|---|---|---|---|---|---|---|
| T1 | <one behaviour, in plain words, no layer prefix> | <Domain / DB / BE / UI / Seed, joined by " · "> | <earlier task ids, or –> | AC-1 | 1 | low / medium / high <add 👤 when the block has Needs a person> | S / M · ~<n> files, ~<n> lines |

👤 = needs a person to check or act (see the task's **Needs a person** line).

<1–2 plain-English lines: the overall order and why the app works after every task. Each PR's own reason goes under its heading below.>

### Rules referenced
Short meanings only. The full rules and their reasons live in the linked files.

| Code | Meaning | Source |
|---|---|---|
| <Rn, test rule Tn, Qn, TQn: only the codes this plan cites> | <one line, taken from the source, not invented> | <steering/coding-rules.md, .claude/rules/tests.md or the tech design> |

"Test rule Tn" is a test-writing rule, not one of this plan's tasks.

---
## PR 1 · <what this PR delivers, in plain words>
> <why these tasks belong together, and why this PR comes here in the order>

### T1 · <title>
**Layer:** <same as the table> · **Needs:** <same as the table> · **Tech:** <technical keywords, joined by " · ": kind of change, not names (new table + migration · transaction · server action · validation rule · client component · data test)>
**What changes**
- <Layer>: <the visible effect, in words>

**Works when:** <something a person can watch happen; with 3 or more cases, end the sentence here and list them>
- <case>
- <refusal case>

**Reviewer checks:** <the one thing to judge by hand, citing Rn>
- [ ] done

---
## Notes
- Not doing (tech design, binding): <copied as a list of names only, from the tech design>
- Reader test: <added after the doc-reader pass>
