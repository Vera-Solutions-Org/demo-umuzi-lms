# PR mode: the reviewer's page for a pull request

The reader is the senior developer reviewing the PR. They want to know three things fast: **where must I judge, what was already checked (and how do I know), and what did people already decide?** The page is a working checklist they tick through, with the evidence one click away. Same rule as everywhere in this skill: nothing is added, dropped or reworded; the markdown decides what goes where.

## Layout, top to bottom
1. **Header:** the title, then the Review tier line as a large badge with its reasons beside it (amber for "Senior review needed", calm for "Routine: peer review"), then the other `>` lines as a strip of badges: branch → base, tasks, commits, size; then one badge per check in the Checked line (green for ✓, red for ✗, so a failure is the first thing they see).
2. **Progress bar:** "<n> of <m> reviewed", counting the Review these by hand items ticked. When all are ticked, show "All by-hand items reviewed" (it changes nothing else).
3. **What and why**, as written.
4. **Review these by hand**, the main block. One card per `H<n>` row: a checkbox, the question to judge in bold, Where (path · name, in monospace, with a copy button), Why a person, and From as a small tag. Cards are open by default.
5. **Decisions people made** and **Major changes**: compact tables; the "Can it be undone?" answer as a badge (yes / partly / no; "no" in a warning colour).
6. **Checked for you**, folded under a `<details>` whose summary is the count ("12 ACs proven by a test seen failing first, all checks green"). Inside: the table, with "Seen failing first" as a badge, and the Other checks line.
7. **Safe to skim**, folded, summary "<n> routine tasks".
8. **Claude's review**, folded, summary "<n> findings: <a> accepted, <r> rejected".
9. **Not in this PR** and **Try it**, folded, summaries "<n> items" and "<n> steps".

Every folded section's summary is a count taken from the markdown, never a judgement ("all fine").

## Interaction (inline script only, no network)
- Checkboxes remember their state in `localStorage`, keyed by the page title and the `H<n>` id. Wrap every read and write in try/catch; the page must work without storage.
- A filter row above the by-hand cards: All · Not reviewed yet.
- "Expand all" / "Collapse all" for the folded sections.
- A copy button on each Where cell copies the path and name.
- Everything also works with JavaScript off: checkboxes still tick, sections still fold (plain `<details>`).

## Look
Inline CSS only, light and dark readable (colour tokens on `:root`, redefined under `prefers-color-scheme: dark`), body background set, readable at phone width with no sideways scroll. Calm colours; green / amber / red only for status.

## Save
`specs/<feature>/pr-description.html`, next to the markdown, and print the path. Then SKILL.md step 4 (artifact) applies as usual.
