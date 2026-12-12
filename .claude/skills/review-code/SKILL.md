---
name: review-code
description: Reviews a feature branch, one planned PR at a time when the task plan has several, with a fresh-eyes reviewer against REVIEW.md, then verifies every finding (real rule, changed line), shows a ranked, capped table and records the person's accept / revise / reject / escalate on each. Accepted findings become fix tasks; when nothing is left to fix, it hands over to /open-pr. Use after /build-feature, or when someone says "review the code", "review [feature]", "/review-code [feature]".
argument-hint: [feature] [base, default where the PR under review starts, else the branch base in state.md]
disable-model-invocation: true
---
# review-code

Goal: a review a person can act on in about 5 minutes: verdict first, existing tests that changed, findings that each cite a rule and a changed line, the dropped ones on one line, and the person's decision on each finding recorded in `specs/$0/review-findings.md`. This skill doesn't fix anything.

## Standing rules (all session)
- Find, then filter, in separate steps: the reviewer reports everything that breaks a rule; the verify script drops what isn't on a changed line or doesn't cite a real rule. Why: a reviewer told to "only report important things" follows it literally and leaves real bugs out.
- The person decides each finding. Don't argue a finding away, and don't fix it here.
- An empty findings table is a good result. Say so plainly.

## 1. Context (loaded for you)
!`node .claude/scripts/print.mjs REVIEW.md specs/$0/state.md`

## 2. Steps
<!-- Maintainers: scripts run by repo path, not ${CLAUDE_SKILL_DIR}, so the allow rules in settings.json match and there's no prompt. -->
1. **Collect the diff:** `node .claude/skills/review-code/scripts/collect-diff.mjs $0 $1`. The base is `$1` if given. Otherwise, when `tasks.md` groups tasks into several PRs, the script reviews the first PR that has no `$0-pr-<n>` branch yet, from where the PR before it ends, and prints "PR under review"; if it also prints NOT FINISHED, stop and name the open tasks (go on only if the person says so). Otherwise the base is the commit on `state.md`'s Branch line (where `/build-feature` started the branch), else `main`. It writes the diff to `.claude/tmp/review-$0.diff` and prints the changed files and any existing tests that changed. If there's nothing to review, stop. If it notes uncommitted changes, tell the person they aren't in the review. If it warns that `REVIEW.md` changed, show that first.
2. **Start `code-reviewer`.** Its task message contains: the feature name `$0`, the diff path and its line count, the changed-file list from step 1, and **the full text of REVIEW.md as printed above, copied verbatim** (that's its rubric; a summary would drift). Wait for its report.
3. **Save the report** verbatim to `specs/$0/review-findings.md`, laid out as `${CLAUDE_SKILL_DIR}/template.md`.
4. **Verify:** `node .claude/skills/review-code/scripts/check-findings.mjs $0`. Paste its output under `## Verification`.
5. **Show the person**, in this order: the verdict; existing tests changed or deleted; the kept findings as a table (`file:line` · rule · what's wrong · severity · fix), must fix first; one line "Dropped: N (why)"; the Unsure list.
6. **Ask for a decision on each kept finding:** accept (fix it), revise (fix it differently: say how), reject (wrong or not worth it: say why), escalate (needs someone else). Record them in the Decisions table and the `Accepted: <n> of <m>` line. Why record it: the accept rate tells you over time whether the reviewer earns its place.
7. **Hand back.** No accepted or revised findings: go to step 8. Otherwise, append each accepted or revised finding to `specs/$0/tasks.md` as a small fix task (next free `Tn` · `Fix: <finding in plain words>`, one row in the plan table with its PR (the PR under review, so it's fixed before that PR is opened) and Size, the usual block fields including the Tech line, worded as the person decided it in this conversation, unticked), then set Phase "Building" and Next `/build-feature $0`. No re-plan and no new approval: the design and tasks are already approved, and these are small corrections the person just decided.
8. **Clean: hand over to `/open-pr`.** Nothing is left to fix (no findings, or every one rejected or escalated). Make sure `review-findings.md` has its `Accepted: <n> of <m>` line (`Accepted: 0 of 0` for an empty table) and its header's head commit, because `/open-pr` checks both. Commit it (`git add specs/$0/review-findings.md`, `git commit -m "PR <n>: review"`). Set `state.md` Next: "`/clear`, then `/open-pr $0`" and tell the person: "`/open-pr $0` writes the PR description (decisions to judge, what to review by hand, what's verified) and opens the PR once you say yes." Don't write the description, create branches or push here. Why: reviewing and publishing are separate decisions, and the description is written from the files at the moment the PR opens.

## Gotchas
- The reviewer can't see this conversation, and that's the point: don't add your own view of the code to its task message.
- A finding on code this diff didn't touch is dropped as pre-existing even if it's a real bug. Note it for a separate ticket; it doesn't belong in this review.
- To compare with Anthropic's built-in reviewer on the same rules, run `/code-review`; it reads `REVIEW.md` too.

## Never
- Push, write the PR description or open the PR. Why: `/open-pr` does that, after the person's yes.
- Edit code in this skill (adding fix tasks to `tasks.md` in step 7 is fine). Why: fixes are their own small task, built test-first and reviewed like any other.
- Change `REVIEW.md` to make a finding go away. Why: the rubric is the judge; it changes in its own reviewed PR (edits are denied by settings).
