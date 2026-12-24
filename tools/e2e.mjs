// node tools/e2e.mjs   End-to-end check in real headless Chrome:
//  0. the "Who's learning?" screen: create two local profiles, progress stays separate, an old "lap.v1" record is migrated
//  1. every page (dashboard, courses, each course's Play all, each lesson step, problems, planner, settings) renders
//     with no page errors
//  1b. lesson videos: a lesson with a finished video loads it, its length matches the catalog and seeking works;
//     a lesson without one shows "Video coming soon" and no player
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
  // These checks run in local-profiles mode: serve config.js with the Supabase values blanked, whatever they are.
  await page.setRequestInterception(true);
  page.on("request", (r) => {
    if (r.url().endsWith("/assets/js/config.js")) {
      const src = fs.readFileSync(path.join(ROOT, "assets/js/config.js"), "utf8").replace(/SUPABASE_URL = "[^"]*"/, 'SUPABASE_URL = ""').replace(/SUPABASE_ANON_KEY = "[^"]*"/, 'SUPABASE_ANON_KEY = ""');
      return r.respond({ status: 200, contentType: "text/javascript", body: src });
    }
    r.continue();
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  // a missing local video copy (videos/ is not in git) is expected: the player falls back to the release
  page.on("response", (r) => { if (r.status() >= 400 && r.url().startsWith(`http://127.0.0.1:${PORT}`) && !r.url().includes("/videos/lessons/")) errors.push(`${r.status()} ${r.url()}`); });
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const until = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn)) return true; await sleep(100); } return false; };
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle0" });

  // ---------- 0. profiles ----------
  // an old single-user record becomes the first profile
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem("lap.v1", JSON.stringify({ version: 1, profile: { name: "Old me", theme: "light" }, plan: {}, lessons: { "dsa-01": { video: 1 } }, problems: {}, activity: {}, reviews: {}, film: { dsa: 12 } })); });
  await page.reload({ waitUntil: "networkidle0" });
  if (!(await until(() => document.querySelector(".pf-tile[data-id]")))) fail("profiles: the picker did not show the migrated profile");
  else {
    const t = await page.evaluate(() => document.querySelector(".pf-tile[data-id]").innerText);
    if (!/Old me/.test(t)) fail(`profiles: migrated profile is "${t}"`);
  }
  // two fresh profiles: progress made in one never shows in the other
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: "networkidle0" });
  const addProfile = async (name, pin) => {
    if (!(await until(() => document.querySelector("#pf-name") || document.querySelector("#pf-add")))) throw new Error("no add-profile form");
    if (await page.$("#pf-add")) await page.click("#pf-add");
    await page.type("#pf-name", name);
    if (pin) { await page.type("#pf-pin", pin); await page.type("#pf-pin2", pin); }
    await page.click("#pf-f button[type=submit]");
    if (!(await until(() => !document.documentElement.classList.contains("gated") && document.querySelector(".sb-acct b")))) throw new Error(`could not open profile ${name}`);
  };
  const stepsOf = (id) => page.evaluate(async (id) => { location.hash = `#/lesson/${id}/video`; await new Promise((r) => setTimeout(r, 300)); return { who: document.querySelector(".sb-acct b")?.textContent, watched: document.querySelector('.stp[data-step="video"]').classList.contains("ok") }; }, id);
  try {
    await addProfile("Ada");
    await page.evaluate(async () => { location.hash = "#/lesson/sql-02/video"; await new Promise((r) => setTimeout(r, 300)); document.querySelector("#lv-mark").click(); });
    const a1 = await stepsOf("sql-02");
    if (a1.who !== "Ada" || !a1.watched) fail(`profiles: Ada could not mark sql-02 watched (${JSON.stringify(a1)})`);
    await page.click("#sb-switch");
    await addProfile("Grace", "4321");
    const g1 = await stepsOf("sql-02");
    if (g1.who !== "Grace" || g1.watched) fail(`profiles: Grace sees Ada's progress (${JSON.stringify(g1)})`);
    await page.click("#sb-switch");
    await until(() => document.querySelectorAll(".pf-tile[data-id]").length === 2);
    await page.evaluate(() => [...document.querySelectorAll(".pf-tile[data-id]")].find((b) => b.innerText.includes("Ada")).click());
    await until(() => !document.documentElement.classList.contains("gated"));
    const a2 = await stepsOf("sql-02");
    if (a2.who !== "Ada" || !a2.watched) fail(`profiles: Ada's progress is gone after switching back (${JSON.stringify(a2)})`);
    // Grace has a PIN: a wrong one is refused
    await page.click("#sb-switch");
    await until(() => document.querySelectorAll(".pf-tile[data-id]").length === 2);
    await page.evaluate(() => [...document.querySelectorAll(".pf-tile[data-id]")].find((b) => b.innerText.includes("Grace")).click());
    await until(() => document.querySelector("#pin-v"));
    await page.type("#pin-v", "0000"); await sleep(300);
    if (!(await page.evaluate(() => document.documentElement.classList.contains("gated")))) fail("profiles: a wrong PIN opened Grace's profile");
    await page.evaluate(() => { document.querySelector("#pin-v").value = ""; });
    await page.type("#pin-v", "4321");
    if (!(await until(() => !document.documentElement.classList.contains("gated")))) fail("profiles: the right PIN did not open Grace's profile");
    const g2 = await stepsOf("sql-02");
    if (g2.who !== "Grace" || g2.watched) fail(`profiles: wrong record after PIN (${JSON.stringify(g2)})`);
    console.log("✓ profiles: migration, two profiles kept apart, PIN");
  } catch (e) { fail("profiles: " + e.message); }

  // ---------- 1. every route ----------
  const cat = JSON.parse(fs.readFileSync(path.join(ROOT, "content/catalog.json"), "utf8"));
  const routes = ["#/", "#/courses", "#/practice", "#/planner", "#/settings"];
  for (const c of cat.courses) {
    routes.push(`#/course/${c.id}`);
    if (c.lessons.some((l) => l.video)) routes.push(`#/course/${c.id}/play`);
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

  // ---------- 1b. lesson videos ----------
  const lessons = cat.courses.flatMap((c) => c.lessons);
  for (const l of lessons.filter((x) => x.video)) {
    if (!fs.existsSync(path.join(ROOT, "videos/lessons", l.video))) { console.log(`· ${l.id}: no local copy in videos/lessons (run tools/build_catalog.py); skipped`); continue; }
    const r = await page.evaluate(async (id) => {
      location.hash = `#/lesson/${id}/video`;
      const wait = (f, ms) => new Promise((res) => { const t0 = Date.now(); const k = () => (f() ? res(true) : Date.now() - t0 > ms ? res(false) : setTimeout(k, 100)); k(); });
      await new Promise((res) => setTimeout(res, 200));
      const v = document.querySelector("#lv");
      if (!v) return { err: "no video element" };
      if (!(await wait(() => v.readyState >= 1, 10000))) return { err: "metadata did not load: " + (v.error?.code || "timeout") };
      const d = v.duration; v.currentTime = d * 0.6;
      const ok = await wait(() => !v.seeking && Math.abs(v.currentTime - d * 0.6) < 1, 8000);
      return { d, seeked: ok, src: v.currentSrc, ticks: document.querySelectorAll(".track .tick").length, chips: document.querySelectorAll(".chips .chip").length };
    }, l.id);
    if (r.err) fail(`${l.id} video: ${r.err}`);
    else {
      if (Math.abs(r.d - l.duration) > 1) fail(`${l.id} video: ${r.d.toFixed(1)} s, catalog says ${l.duration}`);
      if (!r.seeked) fail(`${l.id} video: seeking to 60% did not land`);
      if (r.chips !== l.chapters.length || r.ticks !== l.chapters.length - 1) fail(`${l.id} video: ${r.chips} chapters, ${r.ticks} ticks for ${l.chapters.length} chapters`);
    }
  }
  const noVid = lessons.find((x) => !x.video);
  if (noVid) {
    const r = await page.evaluate(async (id) => { location.hash = `#/lesson/${id}/video`; await new Promise((res) => setTimeout(res, 300)); return { soon: /Video coming soon/.test(document.querySelector("#view").innerText), player: !!document.querySelector("video") }; }, noVid.id);
    if (!r.soon || r.player) fail(`${noVid.id}: expected "Video coming soon" and no player, got ${JSON.stringify(r)}`);
  }
  console.log(`✓ lesson videos: ${lessons.filter((x) => x.video).length} with video checked, "coming soon" checked`);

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
