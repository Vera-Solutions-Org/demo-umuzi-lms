// node .claude/skills/review-code/scripts/collect-diff.mjs <feature> [base=main]
// Writes the committed diff of this branch against <base> to .claude/tmp/review-<feature>.diff for the reviewer,
// and prints what a person needs first: the PR under review (when the plan has several), the range, the changed files,
// and which existing tests changed.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { section, tableRows } from "../../../scripts/lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const [feature, baseArg] = process.argv.slice(2);
if (!feature || !/^[a-z0-9-]+$/.test(feature)) {
  console.error("Usage: collect-diff.mjs <feature> [base]");
  process.exit(2);
}
// Base: the argument, else where the PR under review starts (below), else the commit /build-feature recorded on
// state.md's Branch line, else main.
let stateBase = null;
try {
  stateBase = /\*\*Branch:\*\*.*?base\s+`?([0-9a-f]{7,40})/.exec(readFileSync(path.join(ROOT, "specs", feature, "state.md"), "utf8"))?.[1] ?? null;
} catch {}

// PR groups. When tasks.md plans several PRs, every task is built in order on the one feature branch, and
// /open-pr marks where each opened PR ends with a branch `<feature>-pr-<n>`. The PR under review is the first
// planned PR without that branch; it starts where the PR before it ends. Why: each PR is reviewed while it's small.
const branchExists = (name) => spawnSync("git", ["rev-parse", "--verify", "--quiet", `refs/heads/${name}`], { cwd: ROOT }).status === 0;
let prBase = null;
let prLines = [];
if (!baseArg) {
  let tasks = "";
  try {
    tasks = readFileSync(path.join(ROOT, "specs", feature, "tasks.md"), "utf8").replace(/\r\n/g, "\n");
  } catch {}
  // Only the plan table itself: the "### Rules referenced" table sits in the same section.
  const planText = (section(tasks, "Plan at a glance") ?? "").split(/^### /m)[0];
  const header = planText.split("\n").find((l) => /^\|\s*#\s*\|/.test(l)) ?? "";
  const prCol = header.split("|").slice(1, -1).map((c) => c.trim().toLowerCase()).indexOf("pr");
  const prOf = new Map(
    prCol < 0
      ? []
      : tableRows(planText)
          .filter((row) => /^T\d+$/.test(row[0]) && Number.parseInt(row[prCol], 10) > 0)
          .map((row) => [row[0], Number.parseInt(row[prCol], 10)]),
  );
  const prs = [...new Set(prOf.values())].sort((a, b) => a - b);
  if (prs.length > 1) {
    const ticked = new Set([...tasks.matchAll(/^### (T\d+) · [\s\S]*?^- \[(x| )\] done/gm)].filter((m) => m[2] === "x").map((m) => m[1]));
    const n = prs.find((p) => !branchExists(`${feature}-pr-${p}`));
    if (n === undefined) {
      console.log(`Every planned PR (${prs.length}) already has its PR branch (${feature}-pr-<n>). Nothing new to review; pass a base to review a range again.`);
      process.exit(0);
    }
    const ids = [...prOf].filter(([, p]) => p === n).map(([id]) => id);
    const open = ids.filter((id) => !ticked.has(id));
    const prev = prs[prs.indexOf(n) - 1];
    if (prev !== undefined) prBase = `${feature}-pr-${prev}`;
    prLines = [
      `PR under review: PR ${n} of ${prs.length} · ${ids.join(", ")}`,
      ...(open.length ? [`NOT FINISHED: ${open.join(", ")} not ticked yet. This PR isn't fully built.`] : []),
      `When it's clean, /open-pr ${feature} marks its end with the branch ${feature}-pr-${n} and opens it against ${prev !== undefined ? `${feature}-pr-${prev}` : "the branch the feature started from"}.`,
    ];
  }
}
const base = baseArg || prBase || stateBase || "main";
if (!/^[\w./-]+$/.test(base)) {
  console.error(`Not a valid base: ${base}`);
  process.exit(2);
}
const git = (...args) => {
  const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.stderr.trim()}`);
  return r.stdout;
};

let from;
try {
  from = git("merge-base", "HEAD", base).trim();
} catch {
  console.error(`Can't find the base "${base}". Pass the branch the feature started from: /review-code ${feature} <base>.`);
  process.exit(1);
}
const head = git("rev-parse", "--short", "HEAD").trim();
// Spec documents and the lockfile aren't code to review.
const scope = ["--", ".", ":(exclude)specs/**", ":(exclude)package-lock.json"];
const diff = git("diff", "--find-renames", from, "HEAD", ...scope);
if (!diff.trim()) {
  for (const l of prLines) console.log(l);
  console.log(`No committed changes between ${base} (${from.slice(0, 7)}) and HEAD (${head}). Nothing to review.`);
  process.exit(0);
}
const out = path.join(ROOT, ".claude", "tmp", `review-${feature}.diff`);
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, diff);

const status = git("diff", "--name-status", "--find-renames", from, "HEAD", ...scope).trim().split("\n");
const numstat = new Map(git("diff", "--numstat", from, "HEAD", ...scope).trim().split("\n").map((l) => {
  const [a, d, f] = l.split("\t");
  return [f, `+${a} -${d}`];
}));
const isTest = (f) => /\.test\.ts$|^e2e\//.test(f);
const changedTests = status.filter((l) => /^[MDR]/.test(l) && isTest(l.split("\t").at(-1)));
const dirty = git("status", "--porcelain", "--untracked-files=no").trim();

for (const l of prLines) console.log(l);
console.log(`Range: ${base} (${from.slice(0, 7)}) → HEAD (${head})`);
console.log(`Diff for the reviewer: ${path.relative(ROOT, out).split(path.sep).join("/")} (${diff.split("\n").length} lines)`);
console.log(`Changed files (${status.length}):`);
for (const l of status) {
  const f = l.split("\t").at(-1);
  console.log(`  ${l.split("\t")[0].padEnd(4)} ${f}  ${numstat.get(f) ?? ""}`);
}
console.log(`Existing tests changed or deleted: ${changedTests.length ? changedTests.map((l) => l.replace("\t", " ")).join(", ") : "none"}`);
if (dirty) console.log("Note: there are uncommitted changes; they are NOT in this review. Commit them first to include them.");
// The rubric shouldn't change in the branch it judges: flag it so a person reviews that change on its own.
if (status.some((l) => l.split("\t").slice(1).includes("REVIEW.md"))) {
  console.log("WARNING: this branch changes REVIEW.md, the rules this review uses. Show the person, and get that change reviewed separately.");
}
