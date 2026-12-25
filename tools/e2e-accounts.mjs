// node tools/e2e-accounts.mjs   Accounts mode, end to end in headless Chrome, against an in-browser fake of Supabase
// (tools/fixtures/fake-supabase.js, served in place of the supabase-js CDN module; config.js is served with fake
// keys). Nothing is sent anywhere. Checks: sign-in screen, sign up, the one-time offer of pre-accounts progress,
// sign out clears the account's cache, a second account never sees the first one's progress, progress comes back
// from the "server" on the next sign-in, and rows are owned by the right user. Needs puppeteer-core like e2e.mjs.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_CORE || "puppeteer-core");
const CHROME = process.env.CHROME || ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => fs.existsSync(p));
const PORT = 8900 + Math.floor(Math.random() * 50);
const server = spawn("python3", ["tools/serve.py", String(PORT)], { cwd: ROOT, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.setRequestInterception(true);
const fake = fs.readFileSync(path.join(ROOT, "tools/fixtures/fake-supabase.js"), "utf8");
page.on("request", (r) => {
  if (r.url().endsWith("/geo") && r.url().includes("workers.dev")) return r.respond({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ city: "Testville", region: "Test", country: "US", lat: 42.4, lon: -71.1 }) });
  if (r.url().includes("cdn.jsdelivr.net/npm/@supabase")) return r.respond({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: fake });
  if (r.url().endsWith("/assets/js/config.js")) {
    const src = fs.readFileSync(path.join(ROOT, "assets/js/config.js"), "utf8").replace(/SUPABASE_URL = "[^"]*"/, 'SUPABASE_URL = "https://fake.supabase.test"').replace(/SUPABASE_ANON_KEY = "[^"]*"/, 'SUPABASE_ANON_KEY = "fake-anon"').replace(/TURNSTILE_SITE_KEY = "[^"]*"/, 'TURNSTILE_SITE_KEY = "1x00000000000000000000AA"') // Cloudflare's always-pass test key;
    return r.respond({ status: 200, contentType: "text/javascript", body: src });
  }
  r.continue();
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn)) return true; await sleep(100); } return false; };
let fails = 0; const check = (ok, msg) => { console.log((ok ? "✓ " : "✗ ") + msg); if (!ok) fails++; };
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle0" });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem("lap.v1", JSON.stringify({ version: 1, profile: { name: "Legacy" }, plan: {}, lessons: { "dsa-05": { video: 1 } }, problems: {}, activity: {}, reviews: {} })); });
await page.reload({ waitUntil: "networkidle0" });
check(await until(() => document.querySelector("#au-email")), "sign-in screen shows when signed out");
const signUp = async (name, email) => {
  await page.evaluate(() => document.querySelector('[data-tab="up"]').click());
  await until(() => document.querySelector("#au-name"));
  await page.type("#au-name", name); await page.type("#au-email", email); await page.type("#au-pw", "Password1234");
  await page.click("#au-f button[type=submit]");
  return until(() => !document.documentElement.classList.contains("gated") && document.querySelector(".sb-acct b"));
};
const signIn = async (email) => {
  await until(() => document.querySelector("#au-email"));
  await page.type("#au-email", email); await page.type("#au-pw", "Password1234");
  await page.click("#au-f button[type=submit]");
  return until(() => !document.documentElement.classList.contains("gated") && document.querySelector(".sb-acct b"));
};
const watched = (id) => page.evaluate(async (id) => { location.hash = `#/lesson/${id}/video`; await new Promise((r) => setTimeout(r, 400)); return document.querySelector('.stp[data-step="video"]').classList.contains("ok"); }, id);
const mark = (id) => page.evaluate(async (id) => { location.hash = `#/lesson/${id}/video`; await new Promise((r) => setTimeout(r, 400)); document.querySelector("#lv-mark").click(); await new Promise((r) => setTimeout(r, 2500)); }, id);
const signOut = async () => { await page.evaluate(async () => { location.hash = "#/settings"; await new Promise((r) => setTimeout(r, 400)); document.querySelector("#ac-out").click(); }); return until(() => document.querySelector("#au-email")); };

check(await signUp("Alice", "alice@example.test"), "Alice signs up and enters the app");
check(await until(() => document.querySelector(".modal h2")?.textContent.includes("before accounts")), "legacy progress offered to Alice");
await page.evaluate(() => document.querySelector("[data-yes]").click());
check(await watched("dsa-05"), "Alice accepted the legacy progress (dsa-05 watched)");
await mark("sql-02");
check(await watched("sql-02"), "Alice marked sql-02");
const keysA = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("im.u.")));
check(await signOut(), "Alice signs out: back to the sign-in screen");
check(await page.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith("im.u."))), `Alice's cache removed after a synced sign-out (was ${keysA})`);
check(await signUp("Bob", "bob@example.test"), "Bob signs up");
check(!(await page.evaluate(() => !!document.querySelector(".modal h2"))), "legacy progress not offered again to Bob");
check(!(await watched("sql-02")) && !(await watched("dsa-05")), "Bob does not see Alice's progress");
await mark("sql-03");
check(await signOut(), "Bob signs out");
check(await signIn("alice@example.test"), "Alice signs in again");
await sleep(800);
check(await watched("sql-02") && await watched("dsa-05"), "Alice's progress came back from the server");
check(!(await watched("sql-03")), "Alice does not see Bob's sql-03");
const name = await page.evaluate(() => document.querySelector(".sb-acct b").textContent);
check(name === "Alice", `sidebar shows ${name}`);
const db = await page.evaluate(() => JSON.parse(localStorage.getItem("fake.db")));
check(db.app_state.length === 2 && db.lesson_progress.every((r) => (r.lesson_id === "sql-03") === (db.users.find((u) => u.id === r.user_id).name === "Bob")), "server rows: one app_state per user, lesson rows owned by the right user");
// admin dashboard: Alice is the admin in the fake; she sees both learners, Bob would be refused by the server
await page.evaluate(() => { location.hash = "#/admin"; });
await sleep(2500);
const admin = await page.evaluate(() => ({ rows: document.querySelectorAll(".ad-row").length, link: !!document.querySelector('a[href="#/admin"]'), tiles: document.querySelectorAll(".ad-tile").length }));
if (process.env.SHOT_DIR) { await page.setViewport({ width: 1440, height: 1100 }); await sleep(1500); await page.screenshot({ path: path.join(process.env.SHOT_DIR, "admin.png"), fullPage: true }); }
check(admin.link && admin.rows === 2 && admin.tiles >= 6, `admin dashboard lists both learners (${JSON.stringify(admin)})`);
const located = await page.evaluate(() => JSON.parse(localStorage.getItem("fake.db") || "{}").profiles?.filter((p) => p.city === "Testville" && p.located_at).length || 0);
check(located >= 2, `approximate city saved once per new account (${located})`);
const caps = +(await page.evaluate(() => localStorage.getItem("fake.captchas") || 0));
check(caps >= 3, `every sign-in and sign-up sent a Turnstile token (${caps})`);
check(!errors.length, "no page errors " + errors.join(" | "));
await browser.close(); server.kill();
console.log(fails ? `✗ ${fails} failures` : "✓ accounts checks passed");
process.exit(fails ? 1 : 0);
