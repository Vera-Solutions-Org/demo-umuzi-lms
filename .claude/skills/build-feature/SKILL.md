---
name: build-feature
description: Builds the next task (or a named one) of an approved task list, test first. Writes a failing test named after the acceptance criterion, sees it fail, makes it pass, runs the checks, ticks the task, rewrites state.md and commits. One task per run. Use when someone says "build the next task", "build T3", or "/build-feature [feature]".
argument-hint: [feature] [task, e.g. T3]
disable-model-invocation: true
---
# build-feature

Goal: one task from `specs/$0/tasks.md` done, as "Done means" in `steering/conventions.md` defines it. This skill owns the order of the work; the formats and the definition of done live in `conventions.md`, and how to write tests in `.claude/rules/tests.md`.

## Standing rules (all session)
- **Test first:** see the test fail before writing the code. Why: a test that never failed proves nothing.
- **One task per run, and only that task.** No drive-by fixes, no items from the tech design's Not doing list. If you spot something else, note it in `state.md` under Changed from the plan as a suggestion. Why: the reviewer checks "this task and nothing more" (REVIEW.md S1).
- **Database commands need a person's yes**, as `.claude/rules/database.md` says (it loads when you write the migration).
- The coding rules and T1–T6 apply to every line. Refer to them by ID in commit messages and notes.

## 1. Context (loaded for you)
!`node .claude/scripts/print.mjs specs/$0/state.md specs/$0/tasks.md specs/$0/acceptance-criteria.md specs/$0/tech-design.md`

!`node .claude/scripts/print.mjs steering/coding-rules.md steering/architecture.md steering/conventions.md .claude/rules/tests.md`

The tech design holds the decisions the person made (Business questions, Technical questions, Changed since), the spike results, the routine decisions under the appendix's Technical decisions, and the Not doing list: follow them; don't decide those questions again.

If `state.md`'s Phase isn't "Tasks approved" or "Building", stop and say so. Pick the task: `$1` if given, else the first unchecked one. When the plan table has a PR column, "first" means the first unchecked task of the lowest-numbered PR that still has one, so a PR's review fixes (added at the end of the file) come before the next PR's tasks. Say which task you're building, which ACs it covers and which PR it's in.

**PR gate** (when the plan groups tasks into several PRs): if a PR before this task's PR has every task ticked but no PR branch yet (`git log -1 --format=%h $0-pr-<n>` fails), stop and say: "PR <n> (T…, T…) is built. Run `/clear`, then `/review-code $0`: it reviews just that PR and writes its description. Then come back for <task>." Build it anyway only if the person says so. Why: a PR is reviewed while it's small (a few hundred lines), and the next PR is built on reviewed code.

**First task only:** if `state.md` has no Branch line, or the line has no commit hash after `base`, create the feature branch with `git switch -c $0` and fill in the Branch line (base: `git log -1 --format=%h` before switching). `/review-code` reviews everything since that base. Every PR's tasks go on this one branch, in order; `/review-code` marks where each reviewed PR ends with a `$0-pr-<n>` branch, so don't create those here.

**Steering task** (its What changes starts with `Steering:`): skip steps 1–6. Write the change in the named steering file, worded as the tech design approved it, and show the diff. Stop for the person to approve the wording, then finish as in Done means 4 (no test, so no `test-evidence.md` row and no AC check).

## 2. Steps
1. **Find the code** for this task's layers with Grep and Glob, starting from the patterns to copy in `steering/architecture.md`. Print the paths you'll read before reading them. If the task changes the database, read `steering/schema.md` too.
2. **Write the failing test(s):** kind and place from `.claude/rules/tests.md`, name from Naming in `conventions.md`. Both sides (T7): the allowed case, each way it's refused, and each limit on both sides; a refusal test also checks nothing was stored. Before writing, list them in one line ("allowed: …; refused: …; limits: …") so the person can see what's covered. Above each test, one comment line (two at most) saying what it's for: `// <Allowed | Refused | Limit>: <the scenario>. Checks that <function> <does what, for whom> (AC-n).`, e.g. `// Refused: a sixth question. Checks that saving an exam rejects it and keeps the stored exam unchanged (AC-2).` Why: a reader sees the test's purpose and which side of the behaviour it covers (T7) without reading its setup; the test name and the code say the rest, so no longer comment. If the function the test calls doesn't exist yet, add it as an empty stub (its real signature, a body that does nothing or returns a neutral value), so the test fails on the behaviour, not on a missing name. Why: "function not found" is a red that proves nothing; step 4 writes the real code inside that stub.
3. **Run it and see it fail** (`npm test`, or `npx playwright test <file>`). Add a row to `specs/$0/test-evidence.md`, creating it with the header `| Task | AC | Test | Failed first (why) | Passed |` if it's missing. Use the exact test title; `check-ac-tests` matches on it.
4. **Make it pass** with the smallest change that follows the rules and the approved design. Schema changes follow R12 and are applied as in the standing rules.
5. **Run the checks** in Done means 2 and fill in the Passed column.
6. **Check Works when** (Done means 3) by doing it, in the test or the running app on `npm run dev:local`, and say what you saw.
7. **Finish** as in Done means 4, with Phase "Building" in `state.md`. Commit only this task's files.
8. **Stop and report**, in this shape, so the person knows what to look at and what they can skip:
   - **Built:** the task in one line, the paths changed, and the test that went red → green (with why it failed first).
   - **Proven by tests, no need to check by hand:** one bullet per behaviour: what it proves → the test name and kind (unit, data, browser). Then one line for the checks that passed (tests, typecheck, lint; browser tests if a screen changed).
   - **Check these yourself, riskiest first:** what tests can't prove, from the task's Reviewer checks and Needs a person, plus a migration, what a person can see, or a rule you leaned on. Each one: what to judge, where (path · function or component, never line numbers) and why a person (rule ID). Say which matter most. If nothing needs judgement, say so. Why: the person's attention goes to judgement, not to re-checking what a test already proved.

   Suggest `/clear` before the next task; `state.md` is where the next session picks up. **If this was the last unticked task of its PR,** add **What to check in PR <n>: <its heading>** with the same two lists for the whole PR, gathered from every task in it (`tasks.md`'s Reviewer checks and Needs a person, `test-evidence.md`, `git log` for the paths), and say that the `$0-pr-<n>` branch doesn't exist until `/review-code` marks where the PR ends and writes its description, and that opening it on GitHub is a separate step the person says yes to. Make the next step `/clear` then `/review-code $0` (in the report and in `state.md`'s Next), not the next task.

## Gotchas
- The Stop hook runs `npm test` (unit + data) whenever code changed. If it sends you back, fix the code, not the test (T3).
- Route types (`PageProps<"/…">`) for a new page exist only after `next typegen`, which `npm run typecheck` runs first. Don't chase "Cannot find name PageProps" by hand.
- Landing page on every visit means an empty database: start `npm run dev:local` (it seeds the first time).
- `/rewind` undoes file edits but not a migration that has run or a commit. Undo those with a person.

## 3. Checks (print the result)
- `node .claude/skills/build-feature/scripts/check-ac-tests.mjs $0 --only <this task's AC IDs, comma-separated>` → ✓ each AC has a test that names it and was seen failing first. On ✗, add the missing test or evidence row; don't tick the task.
- Done means 1–4 hold.

## Never
- Tick a box whose tests haven't passed. Why: the checkboxes are the only record of done.
- Run `db:reset`, `git push` or a deploy. Why: they throw away data or reach shared systems; a person does those (ask rules enforce it).
