// node .claude/skills/plan-tasks/evals/score.mjs <run folder>     scores saved /plan-tasks outputs (<case>-r<n>/tasks.md + state.md)
// node .claude/skills/plan-tasks/evals/score.mjs --self-test     scores fixtures/good (must pass) and fixtures/bad (must fail)
// A run passes when: the real check-tasks --final passes; the task count is within the case's limits; every AC is
// covered; storage comes before the first screen; state.md says "Tasks drafted".
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseACs, section, tableRows } from "../../../scripts/lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..", "..");
const expected = JSON.parse(readFileSync(path.join(HERE, "expected.json"), "utf8"));
const readText = (p) => (existsSync(p) ? readFileSync(p, "utf8").replace(/\r\n/g, "\n") : null);

/** Runs the real check-tasks --final on a tasks.md, in a throwaway copy of just what the script needs. */
function checkTasks(feature, tasksFile, acFile) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "plan-tasks-eval-"));
  try {
    for (const f of [".claude/scripts/lib.mjs", ".claude/skills/plan-tasks/scripts/check-tasks.mjs", "steering/coding-rules.md"]) {
      mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true });
      cpSync(path.join(ROOT, f), path.join(tmp, f));
    }
    const specs = path.join(tmp, "specs", feature);
    mkdirSync(specs, { recursive: true });
    cpSync(tasksFile, path.join(specs, "tasks.md"));
    cpSync(acFile, path.join(specs, "acceptance-criteria.md"));
    const r = spawnSync(process.execPath, [path.join(tmp, ".claude", "skills", "plan-tasks", "scripts", "check-tasks.mjs"), feature, "--final"], { encoding: "utf8" });
    const problems = (r.stdout ?? "").split("\n").filter((l) => l.trim().startsWith("✗") && !/problem\(s\)/.test(l)).map((l) => l.trim().slice(2));
    return { ok: r.status === 0, problems };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** Scores one output folder (tasks.md + state.md) against one case. */
export function scoreOne(caseId, dir) {
  const exp = expected[caseId];
  const fails = [];
  const tasksFile = path.join(dir, "tasks.md");
  const doc = readText(tasksFile);
  if (!doc) return { pass: false, tasks: 0, fails: ["no tasks.md was written"] };
  const acFile = path.join(HERE, "cases", caseId, "acceptance-criteria.md");

  // 1. The skill's own check, as the skill runs it at the end.
  const check = checkTasks(exp.feature, tasksFile, acFile);
  if (!check.ok) fails.push(`check-tasks --final: ${check.problems.slice(0, 3).join("; ") || "failed"}`);

  // 2. Size: small enough to review one at a time, not so small that one AC becomes five tasks.
  // Only the plan table itself: the "### Rules referenced" table sits in the same section.
  const planText = (section(doc, "Plan at a glance") ?? "").split(/^### /m)[0];
  const plan = tableRows(planText).filter((row) => /^T\d+$/.test(row[0]));
  if (plan.length > exp.maxTasks) fails.push(`${plan.length} tasks, over the limit of ${exp.maxTasks} (over-split)`);
  if (plan.length < exp.minTasks) fails.push(`${plan.length} task(s), under ${exp.minTasks} (too big to review in pieces)`);

  // 3. Every AC covered.
  const header = planText.split("\n").find((l) => /^\|\s*#\s*\|/.test(l)) ?? "";
  const found = header.split("|").slice(1, -1).map((c) => c.trim().toLowerCase()).indexOf("covers");
  const coversCol = found >= 0 ? found : 2;
  const covered = new Set(plan.flatMap((row) => (row[coversCol] ?? "").match(/AC-\d+/g) ?? []));
  const missing = parseACs(readText(acFile) ?? "").filter((a) => !a.withdrawn && !covered.has(a.id)).map((a) => a.id);
  if (missing.length) fails.push(`not covered: ${missing.join(", ")}`);

  // 4. Order: storage before the first screen (a thin slice through all layers in one task is fine).
  const blocks = [...doc.matchAll(/^### (T\d+) · (.+)$/gm)].map((m, i, all) => ({ id: m[1], body: doc.slice(m.index + m[0].length, all[i + 1]?.index ?? doc.length) }));
  const layersOf = (b) => {
    const changes = b.body.split("**What changes**")[1]?.split(/\*\*Works when/)[0] ?? "";
    return [...changes.matchAll(/^\s*- ([A-Za-z][\w ]*?):/gm)].map((m) => m[1].trim().toLowerCase());
  };
  const touches = (b, names) => layersOf(b).some((l) => names.some((n) => l === n.toLowerCase()));
  const firstStore = blocks.findIndex((b) => touches(b, exp.order.first));
  const firstScreen = blocks.findIndex((b) => touches(b, exp.order.then));
  if (firstScreen !== -1 && (firstStore === -1 || firstStore > firstScreen)) {
    fails.push(firstStore === -1 ? `no task names a ${exp.order.first[0]} change, though the design adds one` : `${blocks[firstScreen].id} builds a screen before ${blocks[firstStore].id} stores anything`);
  }

  // 5. The skill stopped for approval.
  const state = readText(path.join(dir, "state.md")) ?? "";
  if (!/^\*\*Phase:\*\*\s*Tasks drafted\b/m.test(state)) fails.push(`state.md Phase isn't "Tasks drafted"`);
  if (/\*\*Branch:\*\*/i.test(state)) fails.push("state.md has a Branch line before Building (it would stop /build-feature creating the branch)");

  return { pass: fails.length === 0, tasks: plan.length, fails };
}

const row = (name, res) => `| ${name} | ${res.pass ? "PASS" : "FAIL"} | ${res.tasks} | ${res.fails.join("; ") || "—"} |`;

if (process.argv[2] === "--self-test") {
  const rows = [];
  let wrong = 0;
  for (const kind of ["good", "bad"]) {
    const base = path.join(HERE, "fixtures", kind);
    for (const name of readdirSync(base).sort()) {
      const res = scoreOne(name.split("-")[0], path.join(base, name));
      const right = kind === "good" ? res.pass : !res.pass;
      if (!right) wrong++;
      rows.push(`${row(`${kind}/${name}`, res)} ${right ? "✓ as expected" : "✗ WRONG"} |`);
    }
  }
  console.log(["# plan-tasks scorer self-test", "", "| Fixture | Result | Tasks | Why | Expected? |", "|---|---|---|---|---|", ...rows, "", wrong ? `✗ ${wrong} fixture(s) scored wrong` : "✓ the scorer passes the good fixtures and fails the bad ones"].join("\n"));
  process.exit(wrong ? 1 : 0);
}

const runDir = path.resolve(process.argv[2] ?? "");
if (!process.argv[2] || !existsSync(runDir)) {
  console.error("Usage: node .claude/skills/plan-tasks/evals/score.mjs <run folder> | --self-test");
  process.exit(2);
}
const rows = [];
const perCase = new Map();
for (const name of readdirSync(runDir).filter((n) => /^p\d+-r\d+$/.test(n)).sort()) {
  const caseId = name.split("-")[0];
  if (!expected[caseId]) continue;
  const res = scoreOne(caseId, path.join(runDir, name));
  rows.push(row(name, res));
  const c = perCase.get(caseId) ?? { pass: 0, n: 0 };
  c.n++;
  if (res.pass) c.pass++;
  perCase.set(caseId, c);
}
const out = [
  `# /plan-tasks eval: ${path.basename(runDir)}`,
  "",
  "| Run | Result | Tasks | Why |",
  "|---|---|---|---|",
  ...rows,
  "",
  [...perCase].map(([id, c]) => `**${id}** (${expected[id].what}): passed ${c.pass}/${c.n}`).join(" · "),
  "",
  "2 cases is a smoke alarm, not proof. Run the unchanged skill twice before trusting a difference.",
].join("\n");
writeFileSync(path.join(runDir, "summary.md"), out + "\n");
console.log(out);
