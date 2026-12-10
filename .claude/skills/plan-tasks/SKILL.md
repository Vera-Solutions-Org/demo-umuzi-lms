---
name: plan-tasks
description: Breaks an approved tech design into small, ordered tasks a person can review in minutes. Writes specs/[feature]/tasks.md, checks every acceptance criterion is covered, runs a cold-reader test, then stops for approval. Use after /tech-design is approved, or when someone says "plan the tasks", "break it down", "task list for [feature]".
argument-hint: [feature]
disable-model-invocation: true
---
# plan-tasks

Goal: `specs/$0/tasks.md`: an ordered list of small tasks, each one behaviour a person can review in about 5 minutes, together covering every acceptance criterion. Done when `check-tasks.mjs $0 --final` passes and the person approves the order and scope.

## Standing rules (all session)
- Plan only: no code, tests or migrations. Why: the person approves the plan before the build starts.
- Small tasks are for the person reading the diff, not for Claude: **one behaviour each, touching as many layers and files as that behaviour needs**, plus its test. Why: splitting one behaviour across tasks leaves half-built states nobody can check.
- **Too big → split, even when it's one behaviour.** If a task's estimated diff is over about 200 changed lines (Size L), split it by layer into parts of the same behaviour (e.g. "Database: one rating per learner", then "Server: save it only after they finish"), each with its own test. Why: past ~200 lines a reviewer stops reading and starts skimming. If it truly can't be split, add `**Can't split:** <why>` to the block.
- Two audiences in each block. The **title, What changes, Works when** stay in plain words for a functional reader: name the layer and the visible effect ("Backend: save the rating, refusing learners who haven't finished"). The **Tech** line gives the developer the technical keywords: what kind of change it is (new table + migration · unique constraint · transaction · server action · validation rule · client component · form · route · permission check · index · seed change · unit / data / browser test). **Never** file paths, class, function or component names, anywhere in the block. Why: the build step finds the files; names go stale and turn the plan into code nobody approved.
- Cite `AC-n · title` and `Rn`; never copy Given/When/Then text into tasks. Why: a copy drifts when the AC changes.
- **Best practices are referenced, not written out.** A task cites the rule (`R4`, test rule `T6`, `Q2`); the plan's **Rules referenced** table gives each cited code a one-line meaning taken from its source. Never paste a rule's full text or its how-to into a task. Why: the rule lives in one place and changes there; the legend lets a reader follow `R4` without opening another file.
- **Group by PR (outcome), never by layer.** No "Backend tasks" / "Frontend tasks" sections: the Layer column shows that. Why: a layer grouping breaks the build order and splits one behaviour across sections.

## 1. Context (loaded for you)
!`node .claude/scripts/print.mjs specs/$0/state.md specs/$0/tech-design.md specs/$0/acceptance-criteria.md`

!`node .claude/scripts/print.mjs steering/conventions.md steering/coding-rules.md`

If `state.md`'s Phase isn't "Tech design approved" (or "Tasks drafted", when revising), stop: run `/tech-design $0` first, or ask the person to approve it.

## 2. Steps
1. **Write** `specs/$0/tasks.md` from `${CLAUDE_SKILL_DIR}/template.md`, with `${CLAUDE_SKILL_DIR}/references/example-tasks.md` as the one worked example (a different feature: take the shape only).
   - **Order** so the app works after every task: storage → rules → server → screens, or a thin slice through all layers for one behaviour at a time when that reads better.
   - **Every task** fills every field of the template's task block, and its row gets a **Size**: `S` (up to ~80 changed lines), `M` (~80–200) or `L` (over ~200), with a rough count, e.g. `M · ~4 files, ~150 lines` (code and tests together). Split every L (standing rules).
   - **Every row** also gets a **Layer** (`Domain`, `DB`, `BE`, `UI`, `Seed`, `Steering`, joined by ` · `) and **Needs** (the earlier task ids it depends on, or `–`). A task may only need tasks above it; the checker refuses otherwise. Titles are the behaviour only, with no "Backend:" / "UI:" prefix, since the Layer column carries it.
   - **Works when** stays one sentence for one or two cases; with three or more, end the sentence after `**Works when:**` and list the cases as bullets (allowed and refused side by side).
   - **Every task must be provable by a test at its end**, of a kind from `.claude/rules/tests.md`. A task whose behaviour can only be seen through a screen that a later task builds is in the wrong order, or should be one vertical slice. Where the behaviour can be refused, its Works when names at least one refusal next to the allowed case ("a learner who finished can rate once; a second try is refused"), so both sides get a test (T7).
   - **Rule exceptions are tasks.** If the approved tech design accepts an exception to an `Rn` (or another steering change), add a steering task before the first task that relies on it: Tech `steering change (coding rules)`, What changes `- Steering: record the exception to Rn in the coding rules (what it allows, why, until when)`, Covers `—`, Size S, no test, flagged `**Needs a person:**` (a lead approves the wording). It's the one task with no test. Why: the team rule changes in the same PR as the code, reviewed like any other change, and the build never stops waiting for someone to edit steering by hand.
   - **Flag** a task that changes the database or decides who sees what with `**👤 Needs a person:**` and why (a migration someone runs, a rule worth a second look), and add 👤 to its Risk cell in the plan table.
   - **Group** tasks into PRs of about 400 changed lines or fewer. Each PR gets a `## PR n · <what it delivers>` heading above its tasks, with a one-line `>` reason: why these tasks belong together and why the PR comes at this point. Keep the paragraph under the plan table to the overall order only.
   - **Fill Rules referenced** with every `Rn`, test rule `Tn`, `Qn` and `TQn` the plan cites, and no others: one line each, from the rule's own wording in its source file.
2. **Check** with `node .claude/skills/plan-tasks/scripts/check-tasks.mjs $0`. Fix and rerun until ✓. If it warns about more than ~10 tasks, ask the person whether to split the feature; never merge tasks to fit.
3. **Reader test.** Start `doc-reader` on `specs/$0/tasks.md` (and `specs/$0/acceptance-criteria.md`) with these core questions: In what order do we build, and why? Pick any task: what changes, and how do we know it works? What must the reviewer judge by hand? Is any task too big to say in one sentence? Why a subagent: a fresh reader who didn't see this conversation finds what the plan assumes but doesn't say; you can't, because you know it. For each **blocks** spot: fix the plan, or reject it with the reason in the plan's closing notes; a spot that needs a person's decision goes back to the tech design, not into the plan. **Minor** spots: fix the quick ones and count the rest. At most 2 rounds; round 2 lists round 1's blocking spots so the reader says whether each is resolved. Put the result in Notes, counting both rounds: `- Reader test: <n>/4 core and <n>/<n> own questions answered from the doc · <n> blocking spots: <n> fixed, <n> rejected · <n> minor: <n> fixed`. Why Notes: it tells how the plan was checked, which the approver doesn't need before reading the plan.
4. **Final check:** `node .claude/skills/plan-tasks/scripts/check-tasks.mjs $0 --final` → ✓.
5. **Update `state.md`:** Phase "Tasks drafted", Progress "0 of [n]", Next "approve, then /build-feature $0".
6. **Stop for the person.** Show the plan table, the PR grouping and the reader-test line. On approval, set `state.md` to Phase "Tasks approved" with who approved and the date, and Next to `/build-feature $0`.

## Gotchas
- A task that "adds the table, the rules and the screen" for **two** behaviours is two tasks. If Works when needs "and", split it. One behaviour through three layers is one task, unless it's Size L.
- "Server action" or "client component" in the Tech line is fine; the name of the action or component is not.
- Test-writing rules and tasks are both called `Tn`. Write "test rule T3" for the rule, never bare "T3", so a reader doesn't take it for task T3.
- The checker holds every PR heading and its `>` reason line (PR 1's included) to the same plain wording as a task block: no paths or code names there either.
- The tech design's Not doing list is binding: a task that sneaks one in fails review (REVIEW.md S1).
- Browser tests depend on the seed (see `.claude/rules/tests.md`): if a task changes seeded behaviour, its What changes says so.

## Never
- Tick a checkbox here. Why: only `/build-feature` ticks them, after the task's tests pass.
