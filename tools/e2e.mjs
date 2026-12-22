// node tools/e2e.mjs   End-to-end check in real headless Chrome:
//  1. every page (dashboard, courses, each full film, each lesson step, problems, planner, settings) renders with no page errors
//  2. every problem's reference solution is Accepted by the in-browser runners (JS worker, Pyodide, sql.js)
//  3. every starter is NOT accepted (so a learner can't pass by doing nothing)
// Needs Google Chrome and puppeteer-core (npm i puppeteer-core, or set PUPPETEER_CORE to its path).
import { spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_CORE || "puppeteer-core");
const CHROME = process.env.CHROME || ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));
const PORT = 8790 + Math.floor(Math.random() * 100);
const only = process.argv[2];

const server = spawn("python3", ["tools/serve.py", String(PORT)], { cwd: ROOT, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run"] });
let failures = 0;
const fail = (m) => { failures++; console.log("✗ " + m); };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on("response", (r) => { if (r.status() >= 400 && r.url().startsWith(`http://127.0.0.1:${PORT}`)) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle0" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle0" });

  // ---------- 1. every route ----------
  const cat = JSON.parse(fs.readFileSync(path.join(ROOT, "content/catalog.json"), "utf8"));
  const routes = ["#/", "#/courses", "#/practice", "#/planner", "#/settings"];
  for (const c of cat.courses) {
    routes.push(`#/course/${c.id}`, `#/course/${c.id}/film`);
    for (const l of c.lessons) for (const s of ["video", "quiz", "assignment", "code"]) routes.push(`#/lesson/${l.id}/${s}`);
  }
  for (const c of ["dsa", "sysdesign", "sql", "apis", "micro", "prod", "ai"]) {
    const f = path.join(ROOT, `content/problems/${c}.json`);
    if (fs.existsSync(f)) for (const p of JSON.parse(fs.readFileSync(f, "utf8"))) routes.push(`#/problem/${p.id}`);
  }
  for (const r of routes) {
    errors.length = 0;
    await page.evaluate((h) => { location.hash = h; }, r);
    await new Promise((res) => setTimeout(res, 120));
    const txt = await page.evaluate(() => document.querySelector("#view").innerText);
    if (/not found|Could not load/i.test(txt.slice(0, 200))) fail(`${r}: shows "${txt.slice(0, 80)}"`);
    if (errors.length) fail(`${r}: ${errors.join(" | ")}`);
  }
  console.log(`✓ ${routes.length} pages rendered`);

  // ---------- 2 + 3. every problem in the real browser runners ----------
  const res = await page.evaluate(async (only) => {
    const { run } = await import("./assets/js/runner/runner.js");
    const out = [];
    for (const c of ["dsa", "sysdesign", "sql", "apis", "micro", "prod", "ai"]) {
      if (only && c !== only) continue;
      let probs; try { probs = await (await fetch(`content/problems/${c}.json`)).json(); } catch (e) { continue; }
      for (const p of probs) {
        for (const lang of p.kind === "sql" ? ["sql"] : ["javascript", "python"]) {
          const good = await run(p, lang, p.solution[lang], "submit");
          const bad = await run(p, lang, p.starter[lang], "submit");
          out.push({ id: p.id, lang, good: good.verdict, goodNote: good.note || (good.results.find((x) => !x.ok) || {}).error || "", bad: bad.verdict });
        }
      }
    }
    return out;
  }, only || null);
  for (const r of res) {
    if (r.good !== "Accepted") fail(`${r.id} [${r.lang}] solution: ${r.good} ${r.goodNote}`);
    if (r.bad === "Accepted") fail(`${r.id} [${r.lang}] starter is accepted without any work`);
  }
  console.log(`✓ ${res.length} problem/language pairs run in the browser`);
} catch (e) {
  fail("e2e crashed: " + e.stack);
} finally {
  await browser.close(); server.kill();
}
console.log(failures ? `✗ ${failures} failures` : "✓ all end-to-end checks passed");
process.exit(failures ? 1 : 0);
