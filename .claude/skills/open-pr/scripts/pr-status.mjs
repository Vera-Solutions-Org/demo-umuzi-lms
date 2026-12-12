// node .claude/skills/open-pr/scripts/pr-status.mjs <feature>
// Which planned PR opens next, what's in it, what it opens against, and whether it's ready: every task ticked,
// nothing from a later PR built, nothing uncommitted, and a review that covers HEAD. Facts only; the skill decides.
// Always exits 0 (it's injected into the skill, and a failed injected command aborts the skill); READY / NOT READY
// on the last line says the result.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { section, tableRows } from "../../../scripts/lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const feature = process.argv[2] ?? "";
const say = (l = "") => console.log(l);
if (!/^[a-z0-9-]+$/.test(feature)) {
  say("Usage: pr-status.mjs <feature>  (lower-case, e.g. exam)");
  say("NOT READY");
  process.exit(0);
}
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

const state = read("state.md");
const tasks = read("tasks.md");
if (!state || !tasks) {
  say(`specs/${feature}/${!state ? "state.md" : "tasks.md"} is missing: there's no planned feature "${feature}" to open a PR for.`);
  say("NOT READY");
  process.exit(0);
}
const branchLine = /\*\*Branch:\*\*\s*`?([\w./-]+)`?.*?base\s+`?([0-9a-f]{7,40})/.exec(state);
if (!branchLine) {
  say("state.md has no Branch line with a base commit: nothing has been built yet (/build-feature records it).");
  say("NOT READY");
  process.exit(0);
}
const [, featureBranch, stateBase] = branchLine;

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

const n = prs.find((p) => !hasBranch(`${feature}-pr-${p}`));
if (n === undefined) {
  say(`Every planned PR (${prs.length}) already has its PR branch (${feature}-pr-<n>): nothing left to open.`);
  say("NOT READY");
  process.exit(0);
}
const prev = prs[prs.indexOf(n) - 1];
const ids = [...prOf].filter(([, p]) => p === n).map(([id]) => id);
const headBranch = `${feature}-pr-${n}`;
const rangeBase = prev !== undefined ? `${feature}-pr-${prev}` : stateBase;
const from = git("merge-base", "HEAD", rangeBase).out;

// What the PR opens against on GitHub: the PR before it (stacked), or for PR 1 the branch the feature started from.
let baseBranch;
let baseNote = "";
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
  if (!baseBranch) baseNote = candidates.length ? `several branches hold the base commit (${candidates.join(", ")}): ask the person which one` : "no other branch holds the base commit: ask the person which branch to open against";
}
if (baseBranch && !onOrigin(baseBranch)) baseNote = `${baseBranch} isn't on origin yet: it must be pushed first (or the person names another base)`;

say(`Feature: ${feature} · building on ${featureBranch} · current branch: ${git("branch", "--show-current").out || "(detached)"}`);
say(`PR to open: PR ${n} of ${prs.length}${titleOf(n) ? ` · ${titleOf(n)}` : ""} · ${ids.join(", ")}`);
say(`Head branch to create and push: ${headBranch} (at HEAD)`);
say(`Opens against: ${baseBranch ?? "UNKNOWN"}${baseNote ? `  (${baseNote})` : ""}`);
say(`Range: ${rangeBase} (${from.slice(0, 7)}) → HEAD (${git("rev-parse", "--short", "HEAD").out})`);
const scope = ["--", ".", ":(exclude)specs/**", ":(exclude)context/**", ":(exclude)design/**", ":(exclude)package-lock.json"];
say(`Size: ${git("diff", "--shortstat", from, "HEAD", ...scope).out || "no code changes"} (specs and lockfile not counted)`);
const changed = git("diff", "--name-only", from, "HEAD", ...scope).out.split("\n").filter(Boolean);
say(`Screens changed: ${changed.some((f) => /^(src\/)?(app|components)\//.test(f)) ? "yes" : "no"}`);
say("Commits:");
for (const l of git("log", "--reverse", "--format=%h %s", `${from}..HEAD`).out.split("\n").filter(Boolean)) say(`  ${l}`);

// Review tier, from facts only (Ship/Show/Ask): a senior reviews what carries risk; a peer reviews the rest.
// Why from facts: the tier decides whose time is spent, so it can't be a judgement call by the author or Claude.
const planRow = (id) => tableRows(planText).find((row) => row[0] === id) ?? [];
const reasons = [];
const risky = ids.filter((id) => planRow(id).some((c) => c.includes("👤")));
if (risky.length) reasons.push(`needs a person: ${risky.join(", ")}`);
const status = git("diff", "--name-status", "--find-renames", from, "HEAD", ...scope).out.split("\n").filter(Boolean);
const migrations = changed.filter((f) => /(^|\/)migrations?\/|\.sql$/.test(f));
if (migrations.length) reasons.push(`database migration: ${migrations.join(", ")}`);
const testsChanged = status.filter((l) => /^[MDR]/.test(l) && /\.(test|spec)\.tsx?$|^e2e\//.test(l.split("\t").at(-1))).map((l) => l.split("\t").at(-1));
if (testsChanged.length) reasons.push(`existing tests changed or deleted: ${testsChanged.join(", ")}`);
const pipeline = changed.filter((f) => /^\.github\/|^render\.yaml$|^package\.json$|(vitest|playwright|eslint)\.config|^\.claude\//.test(f));
if (pipeline.length) reasons.push(`CI, config or harness changed: ${pipeline.join(", ")}`);
const escalated = (read("review-findings.md") ?? "").split("\n").filter((l) => /^\|.*\bescalate/i.test(l)).length;
if (escalated) reasons.push(`${escalated} review finding(s) escalated`);
say(
  reasons.length
    ? `Review tier: SENIOR REVIEW NEEDED (${reasons.join("; ")})`
    : "Review tier: ROUTINE, peer review (no 👤 task, migration, changed existing test, CI or config change, or escalated finding)",
);

// Ready?
const checks = [];
const check = (ok, good, bad) => checks.push(ok ? `  ✓ ${good}` : `  ✗ ${bad}`);
const open = ids.filter((id) => !ticked.has(id));
check(!open.length, `every task in PR ${n} is ticked`, `not built yet: ${open.join(", ")} (run /build-feature ${feature})`);
const later = [...prOf].filter(([id, p]) => p > n && ticked.has(id)).map(([id]) => id);
check(!later.length, "nothing from a later PR is built yet", `later PRs' tasks are already built (${later.join(", ")}), so HEAD holds more than PR ${n}: ask the person how to split`);
check(git("branch", "--show-current").out === featureBranch, `on the feature branch ${featureBranch}`, `not on ${featureBranch}: switch to it first`);
check(!git("status", "--porcelain", "--untracked-files=no").out, "no uncommitted changes", "uncommitted changes: commit or drop them first, so the PR is exactly what was reviewed");
const findings = read("review-findings.md");
const reviewHead = findings && /head\s+`?([0-9a-f]{7,40})/i.exec(findings)?.[1];
if (!reviewHead) {
  check(false, "", `no review on record (specs/${feature}/review-findings.md): run /review-code ${feature}`);
} else {
  const covers = git("merge-base", "--is-ancestor", from, reviewHead).ok && git("rev-parse", reviewHead).out !== git("rev-parse", from).out;
  const since = git("diff", "--name-only", reviewHead, "HEAD", ...scope).out;
  check(covers, `the last review covers PR ${n} (head ${reviewHead.slice(0, 7)})`, `the last review (head ${reviewHead.slice(0, 7)}) is from before PR ${n}: run /review-code ${feature}`);
  check(!since, "no code changed since that review", `code changed since the review (${since.split("\n").length} files): run /review-code ${feature} again`);
  check(/^Accepted:\s*\d+\s+of\s+\d+/m.test(findings), "every finding has a decision recorded", "the review's decisions aren't recorded (no \"Accepted: n of m\" line): finish /review-code first");
}
check(Boolean(baseBranch) && !baseNote, `base branch ${baseBranch} is on origin`, `base branch: ${baseNote || "unknown"}`);
say("Ready to open:");
for (const c of checks) say(c);
say(checks.some((c) => c.includes("✗")) ? "NOT READY" : "READY");
