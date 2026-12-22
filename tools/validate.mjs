// node tools/validate.mjs [course]   Check content/ against the schema and run every JavaScript reference solution
// (and the starter code, which must compile) through the same harness the browser uses.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runJs, compileJs } from "../assets/js/runner/harness.js";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const only = process.argv[2];
const COURSES = ["dsa", "sysdesign", "sql", "apis", "micro", "ai", "prod"].filter((c) => !only || c === only);
let errors = 0, checked = 0;
const err = (where, msg) => { errors++; console.log(`✗ ${where}: ${msg}`); };
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
for (const c of COURSES) {
  const lp = `content/lessons/${c}.json`, pp = `content/problems/${c}.json`;
  if (!fs.existsSync(path.join(ROOT, lp)) || !fs.existsSync(path.join(ROOT, pp))) { err(c, "missing lessons or problems file"); continue; }
  let lessons, problems;
  try { lessons = read(lp); problems = read(pp); } catch (e) { err(c, "invalid JSON: " + e.message); continue; }
  if (lessons.length !== 20) err(c, `expected 20 lessons, found ${lessons.length}`);
  const pids = new Set(problems.map((p) => p.id));
  if (pids.size !== problems.length) err(c, "duplicate problem ids");
  lessons.forEach((l, i) => {
    const w = `${c}/lesson ${i + 1}`;
    if (l.id !== `${c}-${String(i + 1).padStart(2, "0")}`) err(w, `id should be ${c}-${String(i + 1).padStart(2, "0")}, got ${l.id}`);
    for (const k of ["title", "summary"]) if (!l[k] || typeof l[k] !== "string") err(w, `missing ${k}`);
    if (!Array.isArray(l.keyPoints) || l.keyPoints.length < 3) err(w, "keyPoints needs 3+ items");
    if (!Array.isArray(l.quiz) || l.quiz.length < 3) err(w, "quiz needs 3+ questions");
    (l.quiz || []).forEach((q, j) => {
      if (!q.q || !Array.isArray(q.options) || q.options.length < 3 || q.options.length > 5) err(`${w} q${j + 1}`, "needs q and 3-5 options");
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.options || []).length) err(`${w} q${j + 1}`, "answer must index options");
      if (!q.why) err(`${w} q${j + 1}`, "missing why");
      if (new Set(q.options || []).size !== (q.options || []).length) err(`${w} q${j + 1}`, "duplicate options");
    });
    const a = l.assignment || {};
    if (!a.title || !a.brief || !Array.isArray(a.deliverables) || a.deliverables.length < 2 || !Array.isArray(a.rubric) || a.rubric.length < 2) err(w, "assignment needs title, brief, 2+ deliverables, 2+ rubric items");
    if (!pids.has(l.problem)) err(w, `problem ${l.problem} not found in ${pp}`);
  });
  for (const p of problems) {
    const w = `${c}/${p.id}`; checked++;
    for (const k of ["id", "title", "difficulty", "kind", "statement", "lesson"]) if (!p[k]) err(w, `missing ${k}`);
    if (!["Easy", "Medium", "Hard"].includes(p.difficulty)) err(w, "difficulty must be Easy, Medium or Hard");
    if (!Array.isArray(p.tests) || p.tests.length < 4) { err(w, "needs 4+ tests"); continue; }
    if (!p.tests.some((t) => t.sample)) err(w, "mark 1-3 tests as sample: true");
    if (p.kind === "sql") {
      if (!p.setup || !p.starter?.sql || !p.solution?.sql) err(w, "sql problems need setup, starter.sql, solution.sql");
      continue; // run by tools/validate.py
    }
    if (!["function", "class"].includes(p.kind)) { err(w, "kind must be function, class or sql"); continue; }
    const names = p.kind === "class" ? p.class : p.function;
    if (!names?.javascript || !names?.python) { err(w, `${p.kind} needs {javascript, python} names`); continue; }
    if (!p.starter?.javascript || !p.starter?.python || !p.solution?.javascript || !p.solution?.python) { err(w, "needs starter and solution in javascript and python"); continue; }
    if (p.kind === "function" && p.tests.some((t) => !Array.isArray(t.args))) err(w, "function tests need args: [...]");
    if (p.kind === "class" && p.tests.some((t) => !Array.isArray(t.ops) || !Array.isArray(t.expected) || t.ops.length !== t.expected.length)) err(w, "class tests need ops and expected of equal length");
    try { compileJs(p.starter.javascript, names.javascript); } catch (e) { err(w, "starter.javascript does not compile/define: " + e.message); }
    let res;
    try { res = runJs(p, p.solution.javascript, p.tests); } catch (e) { err(w, "solution.javascript failed to load: " + e.message); continue; }
    res.forEach((r, i) => { if (!r.ok) err(w, `JS solution fails test ${i + 1}: ${r.error || `got ${JSON.stringify(r.got)} expected ${JSON.stringify(r.expected)}`}`); });
  }
}
console.log(`${errors ? "✗" : "✓"} ${checked} problems checked, ${errors} errors`);
process.exit(errors ? 1 : 0);
