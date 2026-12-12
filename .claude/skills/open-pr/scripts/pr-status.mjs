// node .claude/skills/open-pr/scripts/pr-status.mjs <feature> [head base]
// Planned mode (no head/base): the next planned PR of the feature, stacked on the one before.
// Custom mode (head and base branches given): a PR from <head> into <base>; its tasks are the `Tn: …` commits in between.
// Prints what's in the PR, what it opens against, its review tier, and whether it's ready: every task ticked, nothing
// uncommitted, and a review that covers the whole range. Facts only; the skill decides.
// Always exits 0 (it's injected into the skill, and a failed injected command aborts the skill); READY / NOT READY
// on the last line says the result.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { section, tableRows } from "../../../scripts/lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const [feature = "", headArg, baseArg] = process.argv.slice(2);
const say = (l = "") => console.log(l);
const stop = (why) => {
  say(why);
  say("NOT READY");
  process.exit(0);
};
if (!/^[a-z0-9-]+$/.test(feature)) stop("Usage: pr-status.mjs <feature> [head-branch base-branch]  (feature lower-case, e.g. exam)");
if (headArg && !baseArg) stop("Custom mode needs both branches: /open-pr <feature> <head-branch> <base-branch>.");
for (const b of [headArg, baseArg]) if (b && !/^[\w./-]+$/.test(b)) stop(`Not a valid branch name: ${b}`);

const git = (...args) => {
  const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim() };
};
const read = (f) => {
  try {
    return readFileSync(path.join(ROOT, "specs", feature, f), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return null;
  }
};
const hasBranch = (name) => git("rev-parse", "--verify", "--quiet", `refs/heads/${name}`).ok;
const onOrigin = (name) => git("rev-parse", "--verify", "--quiet", `refs/remotes/origin/${name}`).ok;
const sameCommit = (a, b) => git("rev-parse", a).out === git("rev-parse", b).out;
const isAncestor = (a, b) => git("merge-base", "--is-ancestor", a, b).ok;

const state = read("state.md");
const tasks = read("tasks.md");
if (!state || !tasks) stop(`specs/${feature}/${!state ? "state.md" : "tasks.md"} is missing: there's no planned feature "${feature}" to open a PR for.`);
const branchLine = /\*\*Branch:\*\*\s*`?([\w./-]+)`?.*?base\s+`?([0-9a-f]{7,40})/.exec(state);
if (!branchLine) stop("state.md has no Branch line with a base commit: nothing has been built yet (/build-feature records it).");
const [, featureBranch, stateBase] = branchLine;
const current = git("branch", "--show-current").out;

// The plan: task → PR, PR → heading. A plan without a PR column is one PR.
const planText = (section(tasks, "Plan at a glance") ?? "").split(/^### /m)[0];
const header = planText.split("\n").find((l) => /^\|\s*#\s*\|/.test(l)) ?? "";
const prCol = header.split("|").slice(1, -1).map((c) => c.trim().toLowerCase()).indexOf("pr");
const prOf = new Map(
  tableRows(planText)
    .filter((row) => /^T\d+$/.test(row[0]))
    .map((row) => [row[0], prCol < 0 ? 1 : Number.parseInt(row[prCol], 10) || 1]),
);
const prs = [...new Set(prOf.values())].sort((a, b) => a - b);
const titleOf = (n) => new RegExp(`^## PR ${n} · (.+)$`, "m").exec(tasks)?.[1].trim() ?? null;
const ticked = new Set([...tasks.matchAll(/^### (T\d+) · [\s\S]*?^- \[(x| )\] done/gm)].filter((m) => m[2] === "x").map((m) => m[1]));

const checks = [];
const check = (ok, good, bad) => checks.push(ok ? `  ✓ ${good}` : `  ✗ ${bad}`);
const notes = [];
let headRef; // what the PR's head points at
let from; // where its range starts
let ids; // its tasks
let baseBranch; // what it opens against on GitHub
let baseNote = "";
let n = null;

if (!headArg) {
  // Planned mode: the first planned PR without its <feature>-pr-<n> branch, stacked on the one before.
  n = prs.find((p) => !hasBranch(`${feature}-pr-${p}`));
  if (n === undefined) stop(`Every planned PR (${prs.length}) already has its PR branch (${feature}-pr-<n>): nothing left to open. To open a PR between two branches, give them: /open-pr ${feature} <head> <base>.`);
  const prev = prs[prs.indexOf(n) - 1];
  ids = [...prOf].filter(([, p]) => p === n).map(([id]) => id);
  headRef = "HEAD";
  from = git("merge-base", "HEAD", prev !== undefined ? `${feature}-pr-${prev}` : stateBase).out;
  if (prev !== undefined) {
    baseBranch = `${feature}-pr-${prev}`;
  } else {
    // Local and origin branches that hold the base commit, by name (origin/x counts as x).
    const candidates = [
      ...new Set(
        git("branch", "--all", "--format=%(refname:short)", "--contains", stateBase)
          .out.split("\n")
          .map((b) => b.trim().replace(/^origin\//, ""))
          .filter((b) => b && b !== "HEAD" && b !== "origin" && b !== featureBranch && !b.startsWith(`${feature}-pr-`)),
      ),
    ];
    baseBranch = ["main", "master"].find((b) => candidates.includes(b)) ?? (candidates.length === 1 ? candidates[0] : null);
    if (!baseBranch) baseNote = candidates.length ? `several branches hold the base commit (${candidates.join(", ")}): ask the person which one, or give it: /open-pr ${feature} ${featureBranch} <base>` : "no other branch holds the base commit: ask the person which branch to open against";
  }
  say(`Mode: planned PR ${n} of ${prs.length}${titleOf(n) ? ` · ${titleOf(n)}` : ""} · ${ids.join(", ")}`);
  say(`Head branch to create and push: ${feature}-pr-${n} (at HEAD, on ${featureBranch})`);
  const open = ids.filter((id) => !ticked.has(id));
  check(!open.length, `every task in PR ${n} is ticked`, `not built yet: ${open.join(", ")} (run /build-feature ${feature})`);
  const later = [...prOf].filter(([id, p]) => p > n && ticked.has(id)).map(([id]) => id);
  check(!later.length, "nothing from a later PR is built yet", `later PRs' tasks are already built (${later.join(", ")}), so HEAD holds more than PR ${n}: open a custom PR (/open-pr ${feature} <head> <base>) or ask the person how to split`);
  check(current === featureBranch, `on the feature branch ${featureBranch}`, `not on ${featureBranch}: switch to it first`);
} else {
  // Custom mode: the PR is exactly <base>..<head>; its tasks are the task commits in between.
  if (!hasBranch(headArg)) stop(`No local branch "${headArg}" to open a PR from.`);
  const baseRef = hasBranch(baseArg) ? baseArg : onOrigin(baseArg) ? `origin/${baseArg}` : null;
  if (!baseRef) stop(`No branch "${baseArg}", locally or on origin, to open a PR against.`);
  headRef = headArg;
  baseBranch = baseArg;
  from = git("merge-base", headArg, baseRef).out;
  if (sameCommit(from, headArg)) stop(`${headArg} has nothing that ${baseArg} doesn't already have: no PR to open.`);
  const subjects = git("log", "--reverse", "--format=%s", `${from}..${headArg}`).out.split("\n");
  ids = [...new Set(subjects.map((s) => /^(T\d+):/.exec(s)?.[1]).filter(Boolean))];
  const spans = [...new Set(ids.map((id) => prOf.get(id)).filter(Boolean))].sort((a, b) => a - b);
  say(`Mode: custom PR ${headArg} → ${baseArg} · ${ids.length ? ids.join(", ") : "no task commits"}${prs.length > 1 && spans.length ? ` · spans planned PR${spans.length > 1 ? "s" : ""} ${spans.join(", ")}` : ""}`);
  if (spans.length === 1 && titleOf(spans[0])) say(`Title from the plan: ${titleOf(spans[0])}`);
  say(`Head branch to push: ${headArg} (as it is; no ${feature}-pr-<n> branch, since this isn't one planned PR)`);
  check(ids.length > 0, `${ids.length} task commit(s) in the range`, `no "Tn: …" commits between ${baseArg} and ${headArg}: nothing from specs/${feature}/tasks.md to describe`);
  const open = ids.filter((id) => !ticked.has(id));
  check(!open.length, "every task in the range is ticked", `committed but not ticked: ${open.join(", ")}`);
  for (const p of spans) {
    const missing = [...prOf].filter(([id, q]) => q === p && !ids.includes(id)).map(([id]) => id);
    if (missing.length) notes.push(`planned PR ${p} is only partly in this range (not included: ${missing.join(", ")})`);
  }
  if (headArg !== featureBranch && !headArg.startsWith(`${feature}-`)) notes.push(`${headArg} isn't this feature's branch (${featureBranch})`);
}
if (baseBranch && !onOrigin(baseBranch)) baseNote = `${baseBranch} isn't on origin yet: it must be pushed first (or the person names another base)`;

say(`Opens against: ${baseBranch ?? "UNKNOWN"}${baseNote ? `  (${baseNote})` : ""}`);
say(`Range: ${from.slice(0, 7)} → ${headRef} (${git("rev-parse", "--short", headRef).out})`);
const scope = ["--", ".", ":(exclude)specs/**", ":(exclude)context/**", ":(exclude)design/**", ":(exclude)package-lock.json"];
say(`Size: ${git("diff", "--shortstat", from, headRef, ...scope).out || "no code changes"} (specs and lockfile not counted)`);
const changed = git("diff", "--name-only", from, headRef, ...scope).out.split("\n").filter(Boolean);
say(`Screens changed: ${changed.some((f) => /^(src\/)?(app|components)\//.test(f)) ? "yes" : "no"}`);
say("Commits:");
for (const l of git("log", "--reverse", "--format=%h %s", `${from}..${headRef}`).out.split("\n").filter(Boolean)) say(`  ${l}`);

// Review tier, from facts only (Ship/Show/Ask): a senior reviews what carries risk; a peer reviews the rest.
// Why from facts: the tier decides whose time is spent, so it can't be a judgement call by the author or Claude.
const planRow = (id) => tableRows(planText).find((row) => row[0] === id) ?? [];
const reasons = [];
const risky = ids.filter((id) => planRow(id).some((c) => c.includes("👤")));
if (risky.length) reasons.push(`needs a person: ${risky.join(", ")}`);
const status = git("diff", "--name-status", "--find-renames", from, headRef, ...scope).out.split("\n").filter(Boolean);
const migrations = changed.filter((f) => /(^|\/)migrations?\/|\.sql$/.test(f));
if (migrations.length) reasons.push(`database migration: ${migrations.join(", ")}`);
const testsChanged = status.filter((l) => /^[MDR]/.test(l) && /\.(test|spec)\.tsx?$|^e2e\//.test(l.split("\t").at(-1))).map((l) => l.split("\t").at(-1));
if (testsChanged.length) reasons.push(`existing tests changed or deleted: ${testsChanged.join(", ")}`);
const pipeline = changed.filter((f) => /^\.github\/|^render\.yaml$|^package\.json$|(vitest|playwright|eslint)\.config|^\.claude\//.test(f));
if (pipeline.length) reasons.push(`CI, config or harness changed: ${pipeline.join(", ")}`);
const findings = read("review-findings.md");
const escalated = (findings ?? "").split("\n").filter((l) => /^\|.*\bescalate/i.test(l)).length;
if (escalated) reasons.push(`${escalated} review finding(s) escalated`);
say(
  reasons.length
    ? `Review tier: SENIOR REVIEW NEEDED (${reasons.join("; ")})`
    : "Review tier: ROUTINE, peer review (no 👤 task, migration, changed existing test, CI or config change, or escalated finding)",
);

// Ready? (the mode-specific checks are above)
if (headRef === "HEAD" || headArg === current) {
  check(!git("status", "--porcelain", "--untracked-files=no").out, "no uncommitted changes", "uncommitted changes: commit or drop them first, so the PR is exactly what was reviewed");
}
const reviewHead = findings && /head\s+`?([0-9a-f]{7,40})/i.exec(findings)?.[1];
const reviewBase = findings && /Base\s+`?([0-9a-f]{7,40})/.exec(findings)?.[1];
if (!reviewHead) {
  check(false, "", `no review on record (specs/${feature}/review-findings.md): run /review-code ${feature}`);
} else {
  // The review must start at or before this PR's first commit and reach its last one.
  const startsInTime = reviewBase ? isAncestor(reviewBase, from) : isAncestor(from, reviewHead) && !sameCommit(from, reviewHead);
  const since = git("diff", "--name-only", reviewHead, headRef, ...scope).out;
  check(startsInTime, `the last review covers the start of this range (base ${reviewBase?.slice(0, 7) ?? "?"})`, `the last review (base ${reviewBase?.slice(0, 7) ?? "?"}) starts after this range does, so it covers only part of it: run /review-code ${feature} ${from.slice(0, 7)}`);
  check(!since, `no code changed since that review (head ${reviewHead.slice(0, 7)})`, `code changed since the review (${since.split("\n").length} files): run /review-code ${feature}${headArg ? ` ${from.slice(0, 7)}` : ""} again`);
  check(/^Accepted:\s*\d+\s+of\s+\d+/m.test(findings), "every finding has a decision recorded", "the review's decisions aren't recorded (no \"Accepted: n of m\" line): finish /review-code first");
}
check(Boolean(baseBranch) && !baseNote, `base branch ${baseBranch} is on origin`, `base branch: ${baseNote || "unknown"}`);
say("Ready to open:");
for (const c of checks) say(c);
for (const x of notes) say(`  ! ${x}`);
say(checks.some((c) => c.includes("✗")) ? "NOT READY" : "READY");
