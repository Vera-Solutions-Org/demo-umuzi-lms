# Conventions: where things go, what "done" means

> **Purpose:** where new files and spec documents go, how tests and commits are named, and what "done" means for a task.
> **Read by:** plan-tasks, build-feature, the check scripts (each skill's `scripts/`) · **Owner:** @eng-leads
> **Not here:** coding rules → `coding-rules.md` · how to write tests and test data → `.claude/rules/tests.md` · review output → `REVIEW.md`

<!-- Maintainers: the check scripts parse the formats below (AC headings, test names, task blocks, commit messages).
     Change a format here and in the script together. -->

## Where things go

| New… | Goes in |
|---|---|
| Page or route | `app/admin/**` or `app/learn/**`, with its own `loading.tsx` |
| Server Action | the persona's `actions.ts` (`app/admin/actions.ts`, `app/learn/actions.ts`) |
| Database reads and writes | `lib/data/<area>.ts` (`courses.ts` admin side, `learning.ts` learner side; a new area gets its own file) |
| Business rule | `lib/domain/<area>.ts` + `lib/domain/<area>.test.ts` (unit test) |
| Test of a read or write (once only, Live only, one transaction, refused when…) | `lib/data/<area>.test.ts` (data test: real Postgres, its own rows) |
| Component | `components/admin/` (admin only), `components/app/` (shared or learner); `components/ui/` is shadcn's |
| Schema change | `db/migrations/00N_<what>.sql`, and seed data in `db/seed/seed.mjs` if the demo needs it |

## Spec documents (one folder per feature)

`specs/<feature>/`, where `<feature>` is a short kebab-case name (`exam`):

| File | Written by | Holds |
|---|---|---|
| `one-pager.md` | people (before Build) | Problem, who it's for, needs `N1…`, out of scope |
| `acceptance-criteria.md` | people (before Build) | One block per behaviour: a heading `### AC-1 · <title>`, then Given / When / Then. Withdrawn ones keep their heading with `(withdrawn)` at the end. IDs are never renumbered |
| `mockups/` (optional) | people | Screens, for reference |
| `tech-design.md` | `/tech-design` | One doc, two layers. Approver view (above the appendix): business questions `Qn`, technical questions `TQn`, major changes, what changes per layer, spikes `Sn`, top risks. Builder view (appendix): routine technical decisions, how each AC is met, evidence with verifier verdicts. Cites `AC-n` and `Rn` |
| `tasks.md` | `/plan-tasks` | Ordered tasks; the checkboxes are the only record of done |
| `state.md` | every Build skill | Where the feature stands, ~15 lines, rewritten (not appended) after each step |
| `deploys.md` | `/deploy-demo` | One row per deploy to the demo site: when, branch and commit, migrations run, smoke result |
| `test-evidence.md` | `/build-feature` | One row per test: which task, which AC, how it failed first, when it passed |
| `review-findings.md` | `/review-code` | The last review's findings and the person's decision on each. Not `review.md`: the deny rule that protects the root `REVIEW.md` matches that name in any folder |
| `pr-description.md` | `/open-pr` (after a clean review, for one planned PR) | The PR body for the human reviewer: what to judge by hand (path + name), what's checked and how, decisions people made, Claude's review. Used with `gh pr create --body-file` |

### `state.md` (rewritten, never appended; ~15 lines)

```markdown
# State: <Feature>
> For a new session or a teammate. Rewritten after every step.

**Phase:** <one of the phases below> · tech design approved (<who>, <date>) · tasks approved (<who>, <date>)
**Branch:** <feature branch> · base <commit the branch started from>
**Progress:** <n> of <m> tasks done (from the checkboxes in tasks.md)
**Now:** <Tn · title, or the step in progress>
**Blocked on:** <nothing | what, and who can unblock it>
**Changed from the plan:** <one line per change, with who agreed, or "nothing">
**Next:** <the next command to run, e.g. /build-feature exam T4>
```

Leave a line out until it has something real, with no placeholder: **Progress** starts at "Tasks drafted" (when `tasks.md` exists), **Branch** at "Building". Why: `/build-feature` creates the branch when the Branch line has no commit, and `/review-code` reviews from that commit.

**Phases, in order, and who writes each** (the next skill checks for them, so use these exact words):

| Phase | Written by | The next step checks for it |
|---|---|---|
| Tech design drafted | `/tech-design` (draft ready) | — |
| Tech design approved | `/tech-design` (after the person approves) | `/plan-tasks` won't start without it |
| Tasks drafted | `/plan-tasks` (draft ready) | — |
| Tasks approved | `/plan-tasks` (after the person approves) | `/build-feature` won't start without it (or Building) |
| Building | `/build-feature` | — |
| Review | `/open-pr` (after the last PR opens) | — |
| Done | a person, when the PR merges | — |

## Naming

- **Tests name the acceptance criterion they prove:** `it("AC-3 · ignores a second submit", …)`. Tests that prove a rule rather than an AC name nothing special. Why: `check-ac-tests` finds every AC's tests by its ID.
- **One commit per task:** `T3: <task title>`, with `AC-n` IDs in the body. Why: a reviewer can read one task's diff at a time.
- **Test data:** see `.claude/rules/tests.md`.

## Done means

A task is done when all of these hold, in this order:
1. Its first test was **seen failing for the right reason**, and that's recorded in `test-evidence.md`.
2. `npm test`, `npm run typecheck` and `npm run lint` pass. If the task changed a screen, `npm run test:e2e` passes too.
3. Its **Works when** line in `tasks.md` is true, checked by running it.
4. Its box in `tasks.md` is ticked, `state.md` is rewritten, and the work is one commit `Tn: …`.

A **steering task** (a rule exception the tech design approved) has no test: it's done when a person approved the wording, then 4.
