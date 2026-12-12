---
name: open-pr
description: Opens the next planned PR of a reviewed feature as a draft on GitHub. Checks it's ready (its tasks ticked, the review clean and up to date, nothing uncommitted), writes the description for the senior developer (decisions to judge, what to review by hand, what's already verified and how), shows it, and only after the person says yes pushes the PR branch and opens the PR. Use after /review-code comes back clean, or when someone says "open the PR", "/open-pr [feature]".
argument-hint: [feature]
disable-model-invocation: true
---
# open-pr

Goal: the next planned PR of `specs/$0/` open on GitHub as a draft, with a description that sends the senior developer's five minutes to what needs judgement and shows the evidence for the rest, and `state.md` pointing at the next step. This skill writes the description and publishes. It doesn't change code, and it doesn't review: `/review-code` did that.

## Standing rules (all session)
- **Publish only after the person says yes** to the description and the exact commands. Why: a push and a PR reach shared systems and notify people (the ask rules prompt too).
- **Gather, don't invent.** Every line of the description comes from a file named below. A missing source is "not recorded in <file>", never rebuilt. Why: the reviewer trusts this page; a reconstruction looks like a fact somebody checked.
- **Only this PR.** Its tasks (and their fix tasks), its range of commits, its decisions. Why: the reviewer judges one small story, not the feature.

## 1. Context (loaded for you)
!`node .claude/skills/open-pr/scripts/pr-status.mjs $0`

!`node .claude/scripts/print.mjs specs/$0/state.md specs/$0/tasks.md specs/$0/test-evidence.md specs/$0/review-findings.md specs/$0/tech-design.md`

## 2. Steps
1. **Ready?** If the status above ends in NOT READY, stop: list each ✗ with what fixes it (`/build-feature $0`, `/review-code $0`, a commit, a base branch to push). Write nothing.
2. **Run the checks now:** `npm run verify`, `npm run typecheck`, `npm run lint`, and `npm run test:e2e` if the status says "Screens changed: yes". Put the real result in the Checked line (✗ if one fails). If one fails, stop and tell the person; go on only if they say so.
3. **Write the description** to `specs/$0/pr-description.md` from `${CLAUDE_SKILL_DIR}/pr-template.md`, for the PR in the status only. Each section from its source:
   - Title ← the PR's `## PR <n>` heading in `tasks.md`. Review tier line ← the status's Review tier, word for word with its reasons; never raise or lower it yourself. Why: the tier decides whose time the PR takes (a senior for risk, a peer for routine), so it comes from facts, not from the author. Header line ← the status (head → base, PR n of m, tasks, commits, size).
   - What and why ← the PR heading's `>` line, then one line from the tech design's In short for context.
   - Review these by hand (aim for 7 or fewer, riskiest first) ← this PR's tasks' Reviewer checks and Needs a person, the tech design's Major changes and rule exceptions these tasks deliver, any escalated finding, the reviewer's Unsure list, and every `state.md` "Changed from the plan" item no one has agreed. **Where** is path + function or component name, never line numbers. Over 7: group related items under one question; never drop one.
   - Decisions people made ← the `Qn` / `TQn` these tasks cite, with who and when. Major changes ← the ones these tasks deliver, with "Can it be undone?".
   - Checked for you ← `test-evidence.md` rows of these tasks: one row per AC, its tests (kind from the test file: `lib/domain` unit, `lib/data` data, `e2e` browser) and why each failed first. An AC with no test seen failing first goes under Review these by hand instead.
   - Safe to skim ← routine tasks here, with why they're safe. Claude's review ← `review-findings.md`. Not in this PR ← the later PRs' headings in one line, plus the tech design's Not doing. Try it ← these tasks' Works when lines.
4. **Show the person**, in the chat: the review tier first ("Senior review needed: <reasons>" or "Routine: a peer can review this"), then the decisions to judge (one line each, with "can be undone?"), the Review these by hand list, one line for what's verified ("<n> ACs proven by a test seen failing first; verify, typecheck, lint ✓"), and the path. Say "`/view-doc specs/$0/pr-description.md pr` shows it as a reviewer's checklist page." Then ask once, with the exact commands: "Push HEAD as `$0-pr-<n>` and open a draft PR against `<base>`?"
5. **On yes, publish**, in this order, and stop at the first failure:
   1. Commit the description: `git add specs/$0/pr-description.md` and `git commit -m "PR <n>: description"`. Why: the PR carries its own description.
   2. `git push origin HEAD:refs/heads/$0-pr-<n>` (no `-u`: the feature branch keeps tracking itself).
   3. `git switch -c $0-pr-<n>`, then `git switch $0`. This local branch marks where the PR ends; `/review-code` and `/build-feature` read it.
   4. `gh pr create --draft --base <base> --head $0-pr-<n> --title "<title>" --body-file specs/$0/pr-description.md`. Print the PR link.
   If the person says no, or the push fails, stop there: nothing is marked, and the next run starts again from step 1.
6. **Set `state.md`** and commit it (`specs/$0: PR <n> opened`): Now "PR <n> opened as a draft: <link>". If later PRs still have unticked tasks: Phase "Building", Next "`/clear`, then `/build-feature $0` (PR <n+1>)". After the last PR: Phase "Review", Next "the senior developer reviews each PR; a person merges them in order".

## Gotchas
- The PRs are stacked: each opens against the one before, and GitHub retargets it when the one under it merges. An opened PR's branch isn't rewritten; changes the human reviewer asks for go in as fix tasks in the PR being built now.
- `gh` not signed in (`gh auth status` fails): ask the person to run `gh auth login` in their own terminal, then run `/open-pr $0` again.
- `pr-description.md` is replaced by the next PR's description; the opened PR on GitHub keeps its own copy.

## Never
- Merge (`gh pr merge`), force-push, or push to the base branch. Why: merging is the human reviewer's call, after their review.
- Edit code or tests here. Why: changes go through `/build-feature` and `/review-code`, so what's opened is what was reviewed.
- Open a PR the status says is NOT READY, or one other than the PR the status names.
