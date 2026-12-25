// node tools/screenshots.mjs [name …]   README screenshots (docs/screenshots/*.png) with demo progress loaded into a
// local profile "Manas" (plus a second profile "Priya" for the "Who's learning?" shot).
// Desktop light + dark, and phone (390 px). Pass shot names to take only those; SHOT_OUT=dir writes elsewhere.
import { spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_CORE || "puppeteer-core");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 8899 + Math.floor(Math.random() * 50);
const OUT = process.env.SHOT_OUT || path.join(ROOT, "docs/screenshots"); fs.mkdirSync(OUT, { recursive: true });
const server = spawn("python3", ["tools/serve.py", String(PORT)], { cwd: ROOT, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
// screenshots use local profiles (demo data), whatever accounts setting config.js has
await page.setRequestInterception(true);
page.on("request", (r) => {
  if (r.url().endsWith("/assets/js/config.js")) {
    const src = fs.readFileSync(path.join(ROOT, "assets/js/config.js"), "utf8").replace(/SUPABASE_URL = "[^"]*"/, 'SUPABASE_URL = ""').replace(/SUPABASE_ANON_KEY = "[^"]*"/, 'SUPABASE_ANON_KEY = ""');
    return r.respond({ status: 200, contentType: "text/javascript", body: src });
  }
  r.continue();
});
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle0" });
// demo progress: two weeks in, a few lessons finished, some problems solved
await page.evaluate(() => {
  const d = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return x; };
  const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const mon = d(7); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const S = { version: 2, profile: { name: "Manas", theme: "light", lang: "javascript", fontSize: 14 },
    plan: { start: iso(mon), perWeek: 10, days: [1, 2, 3, 4, 5], minutes: 60, time: "19:00" }, lessons: {}, problems: {}, activity: {}, reviews: {}, created: Date.now() };
  const done = ["dsa-01", "dsa-02", "dsa-03", "dsa-04", "dsa-05", "sql-01", "sql-02", "sql-03", "sql-04", "sql-05", "dsa-06", "sql-06"];
  done.forEach((id, i) => { S.lessons[id] = { video: 1, quiz: { of: 4, best: 4, first: i % 3 ? 4 : 3, passedAt: 1 }, assignment: { doneAt: 1, notes: "…" }, code: 1, completedAt: Date.now() - (12 - i) * 864e5 }; });
  window.__done = done;
  S.lessons["dsa-07"] = { video: 1, quiz: { of: 4, best: 4, first: 4, passedAt: 1 } };
  for (let i = 0; i < 40; i++) { if (i % 4 !== 3) S.activity[iso(d(i))] = 3 + ((i * 7) % 11); }
  S.reviews[iso(mon)] = { well: "Two pointers finally clicked.", hard: "Window functions.", confidence: 4, done: 10, planned: 10, at: Date.now() };
  localStorage.clear();
  localStorage.setItem("im.profiles", JSON.stringify({ v: 1, list: [{ id: "demo", name: "Manas", pin: null, created: Date.now() }, { id: "demo2", name: "Priya", pin: null, created: Date.now() }] }));
  localStorage.setItem("im.p.demo", JSON.stringify(S));
  localStorage.setItem("im.profile", "demo");
});
// mark the finished lessons' problems solved (ids come from the content files)
await page.evaluate(async () => {
  const S = JSON.parse(localStorage.getItem("im.p.demo"));
  for (const c of ["dsa", "sql"]) {
    const ps = await (await fetch(`content/problems/${c}.json`)).json();
    for (const p of ps) if (S.lessons[p.lesson]?.completedAt) S.problems[p.id] = { code: {}, attempts: 2, solvedAt: Date.now(), lang: c === "sql" ? "sql" : "python", history: [] };
  }
  localStorage.setItem("im.p.demo", JSON.stringify(S));
});
// [name, hash, width, height, theme, phone?, extra action]
const shots = [
  ["dashboard", "#/", 1440, 1240, "light"], ["dashboard-dark", "#/", 1440, 1240, "dark"],
  ["courses", "#/courses", 1440, 1100, "light"], ["course", "#/course/dsa", 1440, 1100, "light"], ["course-dark", "#/course/sql", 1440, 1100, "dark"],
  ["lesson-video", "#/lesson/sql-04/video", 1440, 1000, "dark"], ["play-all", "#/course/sql/play", 1440, 1000, "light"], ["profiles", "#/", 1440, 900, "light", false, "switch"], ["exercises", "#/lesson/dsa-07/quiz", 1440, 900, "light", false, "quiz"],
  ["assignment", "#/lesson/dsa-07/assignment", 1440, 1000, "light"],
  ["code", "#/problem/dsa-01-pair-sum", 1440, 900, "light", false, "run"], ["code-dark", "#/problem/dsa-01-pair-sum", 1440, 900, "dark", false, "run"],
  ["planner", "#/planner", 1440, 1000, "light"], ["problems", "#/practice", 1440, 1000, "dark"], ["palette", "#/", 1440, 900, "dark", false, "palette"],
  ["phone-dashboard", "#/", 390, 844, "light", true], ["phone-lesson", "#/lesson/dsa-07/quiz", 390, 844, "dark", true],
  ["settings", "#/settings", 1440, 1000, "light"], ["choose", "#/choose", 1440, 1000, "light"], ["lesson-video-light", "#/lesson/dsa-08/video", 1440, 1000, "light"],
  ["phone-course", "#/course/dsa", 390, 844, "light", true], ["phone-planner", "#/planner", 390, 844, "light", true], ["phone-code", "#/problem/dsa-01-pair-sum", 390, 844, "light", true],
  ["phone-assignment", "#/lesson/dsa-07/assignment", 390, 844, "light", true], ["phone-courses", "#/courses", 390, 844, "dark", true],
];
// SHOTS='[["name","#/hash",w,h,"theme",phone,action], …]' replaces the list above (e.g. for portfolio images)
if (process.env.SHOTS) shots.splice(0, shots.length, ...JSON.parse(process.env.SHOTS));
const only = process.argv.slice(2);
for (const [name, hash, w, h, theme, phone, act] of shots) {
  if (only.length && !only.includes(name)) continue;
  await page.setViewport({ width: w, height: h, deviceScaleFactor: phone ? 2 : 1, isMobile: !!phone, hasTouch: !!phone });
  // write the theme from a page without the app (the app would save its in-memory copy over it), then load fresh
  await page.goto(`http://127.0.0.1:${PORT}/assets/favicon.svg`);
  await page.evaluate((t) => { const S = JSON.parse(localStorage.getItem("im.p.demo")); S.profile.theme = t; localStorage.setItem("im.p.demo", JSON.stringify(S)); localStorage.setItem("im.theme", t); localStorage.setItem("im.profile", "demo"); }, theme);
  await page.goto(`http://127.0.0.1:${PORT}/${hash}`, { waitUntil: "networkidle0" });
  await page.evaluate(() => document.querySelector(".modal-back")?.remove());
  await new Promise((r) => setTimeout(r, name.includes("code") ? 2500 : 900));
  if (act === "quiz") { await page.click(".qopt[data-j='1']"); await page.click("#qz-check"); await new Promise((r) => setTimeout(r, 600)); }
  if (act === "run") {
    await page.click('.lang-sw [data-lang="javascript"]').catch(() => {});
    await page.evaluate(async (id) => { const ps = await (await fetch("content/problems/dsa.json")).json(); const p = ps.find((x) => x.id === id); document.querySelector(".CodeMirror")?.CodeMirror.setValue(p.solution.javascript); }, hash.split("/").pop());
    await page.click('[data-act="submit"]'); await new Promise((r) => setTimeout(r, 2500)); }
  if (act === "switch") { await page.click("#sb-switch"); await new Promise((r) => setTimeout(r, 400)); }
  if (act === "palette") { await page.keyboard.down("Control"); await page.keyboard.press("k"); await page.keyboard.up("Control"); await page.type("#pal-q", "win"); await new Promise((r) => setTimeout(r, 400)); }
  await page.evaluate(() => document.querySelectorAll(".toast").forEach((t) => t.remove()));
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: !!process.env.FULL });
  console.log("shot", name);
}
await browser.close(); server.kill();
