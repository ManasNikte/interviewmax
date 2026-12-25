// Boot, hash router, the sidebar, the phone tab bar, theme switching and global keyboard shortcuts.
import { $, esc, icon, modal, kbd, modKey, reducedMotion, toast } from "./ui.js";
import { state, save, onChange, lessonDone, isMemoryOnly } from "./store.js";
import { loadAll, COURSES, plan, allProblems } from "./data.js";
import { home } from "./views/home.js";
import { courses, coursePage, playAll, chooseCourses } from "./views/courses.js";
import { adminPage, isAdmin, checkAdmin, resetAdmin } from "./views/admin.js";
import { verifyPage } from "./views/cert.js";
import { lessonPage } from "./views/lesson.js";
import { practice, problemPage } from "./views/practice.js";
import { planner } from "./views/planner.js";
import { settings } from "./views/settings.js";
import { openPalette } from "./palette.js";
import { boot, current } from "./session.js";
import { mountSidebarAccount, drawAccount } from "./views/account.js";
import { hairline, wireHairlines } from "./hairline.js";

// broken poster images fall back to the placeholder (no inline onerror: the Content-Security-Policy forbids inline handlers)
document.addEventListener("error", (e) => {
  const t = e.target;
  if (t instanceof HTMLImageElement && t.dataset.fallback && !t.src.endsWith(t.dataset.fallback)) t.src = t.dataset.fallback;
}, true);

const view = $("#view");
const ROUTES = [
  [/^#?\/?$/, () => home()],
  [/^#\/courses$/, () => courses()],
  [/^#\/course\/(\w+)$/, (m) => coursePage(m[1])],
  [/^#\/course\/(\w+)\/(?:play|film)(?:\/([\w-]+))?$/, (m) => playAll(m[1], m[2])],
  [/^#\/lesson\/([\w-]+)(?:\/(video|quiz|assignment|code))?$/, (m) => lessonPage(m[1], m[2] || "video")],
  [/^#\/practice$/, () => practice()],
  [/^#\/problem\/([\w-]+)$/, (m) => problemPage(m[1])],
  [/^#\/planner$/, () => planner()],
  [/^#\/settings$/, () => settings()],
  [/^#\/choose$/, () => chooseCourses(!(state().courses || []).length)],
  [/^#\/admin$/, () => adminPage()],
];
let cleanup = null, lastPath = "";
function route() {
  if (!current()) return;            // nobody signed in: the gate screen is up
  const h = location.hash || "#/";
  cleanup?.(); cleanup = null;
  document.querySelectorAll(".modal-back").forEach((m) => m.remove());
  // only animate when the page (not just the lesson step) changes
  const path = h.replace(/\/(video|quiz|assignment|code)$/, "");
  const animate = path !== lastPath && !reducedMotion(); lastPath = path;
  for (const [re, fn] of ROUTES) {
    const m = h.match(re);
    if (m) {
      const out = fn(m);
      view.className = (out.wide ? "wide" : "") + (animate ? " enter" : "");
      view.innerHTML = out.html;
      cleanup = out.mount?.(view) || null;
      document.title = out.title ? `${out.title}, InterviewMax` : "InterviewMax";
      nav(); wireHairlines(view); if (!out.keepScroll) window.scrollTo(0, 0); view.focus({ preventScroll: true });
      return;
    }
  }
  view.className = ""; view.innerHTML = `<div class="empty-state"><div class="es-icon">${icon("search")}</div>${hairline("box")}<h2>Page not found</h2><p>That address does not match anything here.</p><a class="btn primary" href="#/">Go to your dashboard</a></div>`;
  nav();
}

function nav() {
  if (!current()) return;
  const h = location.hash || "#/";
  const on = (re) => (re.test(h) ? " on" : "");
  const cur = (re) => (re.test(h) ? ' aria-current="page"' : "");
  const pl = plan();
  const solved = allProblems().filter((p) => state().problems[p.id]?.solvedAt).length;
  const link = (href, label, ic, re, badge = "") => `<a class="sb-link${on(re)}"${cur(re)} href="${href}" title="${esc(label)}">${ic}<span class="sb-label">${esc(label)}</span>${badge}</a>`;
  $("#nav").innerHTML = `
    ${link("#/", "This week", icon("home"), /^#?\/?$/)}
    ${link("#/planner", "Weekly plan", icon("week"), /^#\/planner/, pl.overdue.length ? `<span class="sb-badge hot" title="Lessons from earlier weeks still open">${pl.overdue.length}</span>` : "")}
    ${link("#/practice", "Problems", icon("code"), /^#\/(practice|problem)/, `<span class="sb-badge">${solved}/${allProblems().length}</span>`)}
    <div class="sb-section"><span>My courses</span><a href="#/courses" class="sb-all${on(/^#\/courses$/)}">All</a></div>
    ${(state().courses || []).length ? "" : link("#/choose", "Choose courses", icon("plus"), /^#\/choose/)}
    ${COURSES.filter((c) => (state().courses || []).includes(c.id)).map((c) => {
      const done = (c.lessons || []).filter((l) => lessonDone(l.id)).length, nL = (c.lessons || []).length || 1;
      const re = new RegExp(`^#/(course/${c.id}(/play.*)?$|lesson/${c.id}-)`);
      const r = 7, k = done / nL, circ = 2 * Math.PI * r;
      const dot = `<svg class="sb-ring" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="${r}" fill="none" stroke="color-mix(in srgb, ${c.color} 25%, transparent)" stroke-width="3"/><circle cx="10" cy="10" r="${r}" fill="none" stroke="${c.color}" stroke-width="3" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - k)}" transform="rotate(-90 10 10)" stroke-linecap="round"/></svg>`;
      return link(`#/course/${c.id}`, c.short, dot, re, `<span class="sb-badge">${done}/${nL}</span>`);
    }).join("")}
    <div class="sb-section"><span>You</span></div>
    ${link("#/settings", "Settings", icon("gear"), /^#\/settings/)}
    ${isAdmin() ? link("#/admin", "Admin", icon("users"), /^#\/admin/) : ""}`;
  const wk = pl.week;
  const k = wk ? Math.min(1, pl.weekDone / wk.lessons.length) : 0;
  $("#sb-week").innerHTML = !pl.total ? `<a href="#/choose" class="sb-week-link"><b>No courses yet</b><span>Choose what to learn</span></a>` : pl.beforeStart ? `<b>Plan starts ${pl.weeks[0].from.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</b><span>You can start early.</span>`
    : pl.finished ? `<b>Plan complete</b><span>${pl.done}/${pl.total} lessons done.</span>`
    : `<a href="#/planner" class="sb-week-link"><b>Week ${pl.cur + 1} of ${pl.weeks.length}</b><span>${pl.weekDone} of ${wk.lessons.length} this week</span><span class="${pl.overdue.length ? "bad-t" : ""}">${pl.overdue.length ? `${pl.overdue.length} overdue` : "On track"}</span><i class="sb-week-bar"><i style="width:${k * 100}%"></i></i></a>`;
  // phone tab bar
  const tab = (href, label, ic, re) => `<a href="${href}" class="${on(re).trim()}"${cur(re)}>${icon(ic)}<span>${label}</span></a>`;
  $("#tabbar").innerHTML = tab("#/", "Week", "home", /^#?\/?$/) + tab("#/courses", "Courses", "book", /^#\/(courses|course|lesson)/) +
    tab("#/practice", "Problems", "code", /^#\/(practice|problem)/) + tab("#/planner", "Plan", "week", /^#\/planner/) + tab("#/settings", "Settings", "gear", /^#\/settings/);
  themeButtons();
}

// ---------- theme ----------
const THEMES = ["system", "light", "dark"];
function themeButtons() {
  const t = state().profile.theme;
  const ic = t === "light" ? "sun" : t === "dark" ? "moon" : "monitor";
  const label = `Theme: ${t}. Switch theme`;
  for (const b of [$("#sb-theme"), $("#tb-theme")]) { b.innerHTML = icon(ic); b.title = label; b.setAttribute("aria-label", label); }
}
export function setTheme(t) {
  state().profile.theme = t; save(); document.documentElement.dataset.theme = t; themeButtons();
  document.querySelectorAll("[data-theme-v]").forEach((x) => x.classList.toggle("on", x.dataset.themeV === t));
}
const cycleTheme = () => { const t = THEMES[(THEMES.indexOf(state().profile.theme) + 1) % 3]; setTheme(t); toast(`Theme: ${t === "system" ? "match the system" : t}`); };

// ---------- sidebar behaviour ----------
export function toggleRail() {
  const r = document.documentElement.classList.toggle("sb-rail");
  try { localStorage.setItem("lap.rail", r ? "1" : "0"); } catch (e) {}
  $("#sb-collapse").title = r ? "Expand the sidebar" : "Collapse the sidebar";
}
$("#sb-collapse").addEventListener("click", toggleRail);
$("#sb-theme").addEventListener("click", cycleTheme);
$("#tb-theme").addEventListener("click", cycleTheme);
$("#sb-search").addEventListener("click", () => openPalette());
$("#tb-search").addEventListener("click", () => openPalette());
$("#sb-help").addEventListener("click", () => shortcutsHelp());
$("#sb-kbd").textContent = `${modKey === "⌘" ? "⌘" : "Ctrl "}K`;

// ---------- keyboard shortcuts ----------
export function shortcutsHelp() {
  if (document.querySelector(".modal.keys")) return;
  const row = (k, d) => `<div class="key-row"><span>${d}</span><span>${k}</span></div>`;
  modal(`<div class="row" style="margin-bottom:6px"><h2 style="margin:0">Keyboard shortcuts</h2><span class="spacer"></span><button class="btn ghost icon-only" data-x aria-label="Close">${icon("x")}</button></div>
    <div class="keys-grid">
      <section><h3>Anywhere</h3>${row(kbd(`${modKey} K`), "Search and jump")}${row(kbd("?"), "This help")}${row(kbd("g d"), "Go to this week")}${row(kbd("g c"), "Go to courses")}${row(kbd("g p"), "Go to problems")}${row(kbd("g w"), "Go to the weekly plan")}${row(kbd("g s"), "Go to settings")}${row(kbd("t"), "Switch theme")}${row(kbd("["), "Collapse the sidebar")}</section>
      <section><h3>In a lesson</h3>${row(kbd("1 2 3 4"), "Watch, exercises, assignment, code")}${row(kbd("j") + kbd("k"), "Next / previous lesson")}${row(kbd("1–5"), "Pick an answer (exercises)")}${row(kbd("Enter"), "Check, then next question")}</section>
      <section><h3>Video player (when focused)</h3>${row(kbd("Space") + kbd("k"), "Play or pause")}${row(kbd("←") + kbd("→"), "Back or forward 5 s")}${row(kbd("j") + kbd("l"), "Back or forward 10 s")}${row(kbd("f"), "Full screen")}${row(kbd("m"), "Mute")}</section>
      <section><h3>Code editor</h3>${row(kbd(`${modKey} '`), "Run the sample tests")}${row(kbd(`${modKey} Enter`), "Submit")}${row(kbd(`${modKey} /`), "Comment a line")}</section>
      <section><h3>Problems</h3>${row(kbd("/"), "Search problems")}</section>
    </div>`, (m, close) => { m.querySelector("[data-x]").onclick = close; }, { wide: true, cls: "keys" });
}
let gPending = 0;
document.addEventListener("keydown", (e) => {
  if (!current()) return;            // the gate screen handles its own keys
  if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); return; }
  const t = e.target;
  if (e.metaKey || e.ctrlKey || e.altKey || t.closest?.("input, textarea, select, [contenteditable], .CodeMirror") || document.querySelector(".modal-back")) return;
  if (gPending && Date.now() - gPending < 1200) {
    const go = { d: "#/", c: "#/courses", p: "#/practice", w: "#/planner", s: "#/settings" }[e.key];
    gPending = 0; if (go) { e.preventDefault(); location.hash = go; } return;
  }
  if (e.key === "g") { gPending = Date.now(); return; }
  if (e.key === "?") { e.preventDefault(); shortcutsHelp(); return; }
  if (e.key === "t") { cycleTheme(); return; }
  if (e.key === "[" && innerWidth > 900) { toggleRail(); return; }
  if (e.key === "/" && !$("#pf-q")) { e.preventDefault(); openPalette(); }
});

document.addEventListener("click", (e) => {
  if (e.target.closest("[data-shortcuts]")) { e.preventDefault(); shortcutsHelp(); }
  else if (e.target.closest("[data-palette]")) { e.preventDefault(); openPalette(); }
});
window.addEventListener("hashchange", route);
onChange(() => nav());
// a pull from the cloud brought new progress: redraw, unless the learner is typing
window.addEventListener("lap:remote", () => { const a = document.activeElement; if (!a || !a.closest("input, textarea, select, .CodeMirror")) route(); });
// ?cert=<id>: the public verification page for a course certificate (no sign-in, nothing else of the app)
const certId = new URLSearchParams(location.search).get("cert");
if (certId) {
  loadAll().catch(() => {}).then(() => { const host = document.createElement("main"); host.id = "verify"; document.body.replaceChildren(host); verifyPage(host, certId.slice(0, 24)); });
} else loadAll().then(() => {
  mountSidebarAccount($("#sb-account"), $("#tb-me"));
  return boot({
    // a learner's record is open (first time, or after switching profile / signing in)
    enter() {
      document.documentElement.dataset.theme = state().profile.theme;
      lastPath = ""; route(); drawAccount();
      checkAdmin().then((yes) => { if (yes) { nav(); if (/^#\/admin/.test(location.hash)) route(); } });
      if (isMemoryOnly()) view.insertAdjacentHTML("afterbegin", `<div class="notice warn" style="margin-bottom:16px">${icon("alert")}<span>This browser is blocking storage, so progress will not be kept after you close the tab. Export a backup from Settings.</span></div>`);
    },
    // nobody is signed in any more: drop the page so nothing of the last learner stays on screen
    leave() { cleanup?.(); cleanup = null; lastPath = ""; view.innerHTML = ""; resetAdmin(); drawAccount(); },
  });
}).catch((e) => {
  console.error(e);
  view.innerHTML = `<div class="empty-state"><div class="es-icon">${icon("alert")}</div><h2>Could not load the courses</h2><p>${esc(e.message)}</p><p>Open the site through a web server (for example <code>python3 tools/serve.py</code> in the project folder) rather than as a file.</p></div>`;
});
export { route };
