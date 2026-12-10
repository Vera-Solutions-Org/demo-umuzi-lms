// node .claude/skills/plan-tasks/scripts/check-tasks.mjs <feature> [--final]
// Checks specs/<feature>/tasks.md: format, AC coverage, no copied AC text, no paths or code names in task blocks.
// --final also requires the reader-test line (in Notes, or under the title in older plans).
// Plan table columns are found by header name, so Layer / Needs columns can sit anywhere.
import { LINE_REF, PLACEHOLDER, featureArg, findVague, parseACs, parseRuleIds, read, reporter, section, tableRows } from "../../../scripts/lib.mjs";

// The reader-test line with real numbers: "- Reader test: …" in Notes, or "> Reader test: …" under the title.
const READER_TEST = /^(?:> |- )Reader test: .*\d+\/\d+/m;
const READER_TEST_LINE = /^(?:> |- )Reader test:.*$/m;
// File paths and code names: none in task blocks, PR headings or their reason lines.
const CODEY = /`[^`]+`|\b(?:app|lib|components|db|e2e|specs|steering)\/[\w./[\]-]+|\b[\w-]+\.(?:tsx?|mjs|sql)\b/g;

const feature = featureArg("node .claude/skills/plan-tasks/scripts/check-tasks.mjs <feature> [--final]");
const final = process.argv.includes("--final");
const file = `specs/${feature}/tasks.md`;
const r = reporter(`check-tasks · ${file}`);

const doc = read(file);
if (!doc) {
  r.fail(`${file} doesn't exist yet. Write it from the template first.`);
  r.done();
}
const acDoc = read(`specs/${feature}/acceptance-criteria.md`);
if (!acDoc) r.fail(`specs/${feature}/acceptance-criteria.md is missing, so coverage can't be checked`);
const acs = parseACs(acDoc ?? "");
if (acDoc && !acs.length) r.fail(`no acceptance criteria found in specs/${feature}/acceptance-criteria.md: each needs a heading like "### AC-1 · <title>"`);
const live = acs.filter((a) => !a.withdrawn);

// 1. Plan table and task blocks match.
// Only the plan table itself: the "### Rules referenced" table sits in the same section.
const planText = (section(doc, "Plan at a glance") ?? "").split(/^### /m)[0];
const plan = tableRows(planText);
const planHeader = planText.split("\n").find((l) => /^\|\s*#\s*\|/.test(l)) ?? "";
const planCols = planHeader.split("|").slice(1, -1).map((c) => c.trim().toLowerCase());
const col = (name) => planCols.indexOf(name);
const planIds = plan.map((row) => row[0]).filter((id) => /^T\d+$/.test(id));
r.check(planIds.length > 0, `plan table lists ${planIds.length} task(s)`, `no tasks in the "## Plan at a glance" table (first column T1, T2, …)`);
// A block runs to the next task, or to the next "## " heading (a PR, Review fixes or Notes), whichever comes first.
const blocks = [...doc.matchAll(/^### (T\d+) · (.+)$/gm)].map((m, i, all) => {
  const rest = doc.slice(m.index + m[0].length, all[i + 1]?.index ?? doc.length);
  const next = rest.search(/^## /m);
  return { id: m[1], title: m[2], body: next === -1 ? rest : rest.slice(0, next) };
});
const blockIds = blocks.map((b) => b.id);
const noBlock = planIds.filter((id) => !blockIds.includes(id));
const notInPlan = blockIds.filter((id) => !planIds.includes(id));
r.check(!noBlock.length && !notInPlan.length, "every planned task has a block, and every block is in the plan", `mismatch: in plan without a block: ${noBlock.join(", ") || "none"}; block not in plan: ${notInPlan.join(", ") || "none"}`);

// 2. Each block has its fields and one checkbox.
for (const b of blocks) {
  const missing = ["**Tech:**", "**What changes**", "**Works when:**", "**Reviewer checks:**"].filter((f) => !b.body.includes(f));
  const boxes = (b.body.match(/^- \[( |x)\] done\s*$/gm) ?? []).length;
  if (missing.length) r.fail(`${b.id}: missing ${missing.join(", ")}`);
  if (boxes !== 1) r.fail(`${b.id}: needs exactly one "- [ ] done" checkbox (found ${boxes})`);
  if (/^- \[x\] done/m.test(b.body) && !process.argv.includes("--allow-done")) r.fail(`${b.id}: is ticked, but only /build-feature ticks a task (after its tests pass)`);
  // 3. Readable by a person: layers and visible effects, no paths or code names (the build step finds the files).
  const codey = b.body.match(CODEY);
  if (codey) r.fail(`${b.id}: file paths or code names in the task block (${[...new Set(codey)].slice(0, 3).join(", ")}). Name the layer and the visible effect instead`);
  // 3b. The Tech line: keywords for the developer, kinds of change only. camelCase / PascalCase words or "name()" are code names.
  // Tech may start the line, or follow "**Layer:** … · **Needs:** … · " on the same line.
  const tech = /^(?:.*· )?\*\*Tech:\*\*(.*)$/m.exec(b.body)?.[1].trim() ?? null;
  if (tech !== null && !tech) r.fail(`${b.id}: the Tech line is empty. List the kinds of change (e.g. new table + migration · server action · data test)`);
  const names = tech?.match(/\b[a-z]+[A-Z]\w*|\b[A-Z][a-z]+[A-Z]\w*|\b\w+\(\)/g);
  if (names) r.fail(`${b.id}: code names in the Tech line (${[...new Set(names)].slice(0, 3).join(", ")}). Say the kind of change ("server action"), not its name`);
}
if (blocks.length) r.ok(`${blocks.length} task block(s) checked for fields, checkbox, Tech line and plain wording`);

// 3a. Sections after the plan (each "## PR n" heading with its ">" reason line, Review fixes, Notes), up to their first task:
// the same plain wording as a task block. Without this, PR 1's reason line sits outside every block and is never checked.
const sections = [...doc.matchAll(/^## (.+)$/gm)].filter((m) => !/^Plan at a glance/.test(m[1])).map((m, i, all) => {
  const rest = doc.slice(m.index, all[i + 1]?.index ?? doc.length);
  const firstTask = rest.search(/^### /m);
  return { name: m[1].trim(), text: firstTask === -1 ? rest : rest.slice(0, firstTask) };
});
for (const s of sections) {
  const codey = s.text.match(CODEY);
  if (codey) r.fail(`"${s.name}": file paths or code names in the heading or its reason line (${[...new Set(codey)].slice(0, 3).join(", ")}). Say what the PR delivers in plain words`);
}

// 3c. Size: every plan row says S, M or L; an L must be split, or say why it can't be.
const sizeCol = col("size");
if (sizeCol < 0) r.fail(`the plan table has no Size column (S / M / L, e.g. "M · ~4 files, ~150 lines")`);
else {
  const noSize = plan.filter((row) => /^T\d+$/.test(row[0]) && !/^[SML]\b/.test(row[sizeCol] ?? "")).map((row) => row[0]);
  r.check(!noSize.length, "every task has a size (S / M / L)", `no S / M / L size for: ${noSize.join(", ")}`);
  const large = plan.filter((row) => /^T\d+$/.test(row[0]) && /^L\b/.test(row[sizeCol] ?? "")).map((row) => row[0]);
  const unexplained = large.filter((id) => !blocks.find((b) => b.id === id)?.body.includes("**Can't split:**"));
  r.check(!unexplained.length, "no Size L task left unsplit without a reason", `Size L (over ~200 lines): ${unexplained.join(", ")}. Split by layer into parts of the same behaviour, each with its test, or add "**Can't split:** <why>"`);
}

// 4. Coverage: every live AC has a task; every cited AC exists.
const coversCol = col("covers") >= 0 ? col("covers") : 2;
const covers = new Map(plan.map((row) => [row[0], row[coversCol] ?? ""]));
const covered = new Set([...covers.values()].flatMap((c) => c.match(/AC-\d+/g) ?? []));
const uncovered = live.filter((a) => !covered.has(a.id)).map((a) => `${a.id} · ${a.title}`);
r.check(!uncovered.length, `all ${live.length} acceptance criteria are covered by a task`, `not covered by any task: ${uncovered.join("; ")}`);
const known = new Set(live.map((a) => a.id));
const unknown = [...new Set(doc.match(/\bAC-\d+\b/g) ?? [])].filter((id) => !known.has(id));
r.check(!unknown.length, "every cited AC exists", `cited ACs that don't exist (or are withdrawn): ${unknown.join(", ")}`);
const ruleIds = new Set(parseRuleIds(read("steering/coding-rules.md") ?? ""));
const badRules = [...new Set(doc.match(/\bR\d+\b/g) ?? [])].filter((id) => !ruleIds.has(id));
r.check(!badRules.length, "cited coding rules exist", `cited rules not in steering/coding-rules.md: ${badRules.join(", ")}`);

// 4b. Needs: a task may only depend on tasks listed before it, so the order in the plan is a build order.
const needsCol = col("needs");
if (needsCol >= 0) {
  const ids = plan.map((row) => row[0]).filter((id) => /^T\d+$/.test(id));
  const bad = [];
  for (const row of plan.filter((row) => /^T\d+$/.test(row[0]))) {
    for (const dep of (row[needsCol] ?? "").match(/\bT\d+\b/g) ?? []) {
      if (!ids.includes(dep)) bad.push(`${row[0]} needs ${dep}, which isn't in the plan`);
      else if (ids.indexOf(dep) >= ids.indexOf(row[0])) bad.push(`${row[0]} needs ${dep}, which comes later`);
    }
  }
  r.check(!bad.length, "every Needs points to an earlier task", `Needs out of order: ${bad.join("; ")}. Reorder, or fix the dependency`);
}

// 5. One owner per fact: AC text lives in acceptance-criteria.md only.
const copied = doc.split("\n").filter((l) => /^\s*(?:[-*]\s*)?(?:\*\*)?(Given|When|Then)\b/.test(l));
r.check(!copied.length, "no Given/When/Then text copied in", `Given/When/Then lines copied from the ACs (cite the AC ID and title instead): ${copied.length}`);

// 6. Size and wording.
if (planIds.length > 10) r.warn(`${planIds.length} tasks: over ~10. Ask the person whether to split the feature (never merge tasks to fit)`);
const header = doc.match(/^> (\d+) tasks?/m);
if (header && Number(header[1]) !== planIds.length) r.warn(`header says ${header[1]} tasks, the plan lists ${planIds.length}`);
const lineRefs = doc.match(LINE_REF) ?? [];
r.check(!lineRefs.length, "no line-number references", `line references: ${lineRefs.join(", ")}`);
const vague = findVague(doc);
r.check(!vague.length, "no vague words", `vague words: ${vague.join(", ")}. Say what exactly`);
// The reader-test line keeps its placeholder until the doc-reader pass; --final checks it below.
const placeholders = doc.replace(READER_TEST_LINE, "").match(PLACEHOLDER) ?? [];
r.check(!placeholders.length, "no template placeholders left", `template placeholders still in the doc: ${[...new Set(placeholders)].slice(0, 3).join(", ")}`);
if (final) r.check(READER_TEST.test(doc), "reader-test line recorded", `no "- Reader test: <n>/<n> …" line with real numbers in Notes: run the doc-reader pass and record it`);

r.done();
