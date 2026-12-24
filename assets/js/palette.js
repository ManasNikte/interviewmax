// Command palette (⌘K / Ctrl+K): jump to any page, course, lesson or problem, or run an action.
import { esc, icon, reducedMotion } from "./ui.js";
import { state, save, lessonDone, stepsDone } from "./store.js";
import { COURSES, course, allLessons, allProblems, nextLesson } from "./data.js";
import { firstOpenStep } from "./views/home.js";
import { current, switchProfile, signOutNow } from "./session.js";

const norm = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^\w\s/.-]/g, "");
// score: every query word must appear; prefix-of-title and word-start matches rank higher
function score(item, words) {
  const t = norm(item.title), h = norm(item.title + " " + (item.hint || "") + " " + (item.keys || ""));
  let s = 0;
  for (const w of words) {
    const i = h.indexOf(w); if (i < 0) return -1;
    s += t.startsWith(w) ? 30 : new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(t) ? 18 : t.includes(w) ? 10 : 3;
  }
  return s + (item.boost || 0);
}

function items() {
  const S = state(), out = [];
  const nx = nextLesson();
  const pages = [
    ["This week", "#/", "home", "dashboard home today"], ["All courses", "#/courses", "book", "catalogue"], ["Problems", "#/practice", "code", "practice leetcode"],
    ["Weekly plan", "#/planner", "week", "schedule calendar ics pace"], ["Settings", "#/settings", "gear", "backup restore theme name profile account progress"]];
  if (nx) out.push({ group: "Suggested", title: `Continue: ${nx.title}`, hint: `${course(nx.course).short}, lesson ${nx.n}`, href: `#/lesson/${nx.id}/${firstOpenStep(nx.id)}`, ic: "play", boost: 5 });
  for (const [t, href, ic, keys] of pages) out.push({ group: "Pages", title: t, href, ic, keys, boost: 4 });
  for (const c of COURSES) {
    const d = (c.lessons || []).filter((l) => lessonDone(l.id)).length;
    out.push({ group: "Courses", title: c.title, hint: `${d}/${(c.lessons || []).length} lessons`, href: `#/course/${c.id}`, color: c.color, keys: c.short, boost: 3 });
  }
  for (const l of allLessons()) {
    const c = course(l.course);
    out.push({ group: "Lessons", title: l.title, hint: `${c.short}, lesson ${l.n}`, href: `#/lesson/${l.id}/${firstOpenStep(l.id)}`, color: c.color, done: lessonDone(l.id), steps: stepsDone(l.id), keys: c.title });
  }
  for (const p of allProblems()) {
    const c = course(p.course), st = S.problems[p.id];
    out.push({ group: "Problems", title: p.title, hint: `${c.short}, ${p.difficulty.toLowerCase()}`, href: `#/problem/${p.id}`, ic: "code", done: !!st?.solvedAt, keys: p.difficulty + " " + c.title });
  }
  const theme = (t, label) => ({ group: "Actions", title: label, ic: t === "light" ? "sun" : t === "dark" ? "moon" : "monitor", keys: "theme appearance mode",
    run: () => { S.profile.theme = t; save(); document.documentElement.dataset.theme = t; } });
  out.push(theme("light", "Use the light theme"), theme("dark", "Use the dark theme"), theme("system", "Match the system theme"));
  out.push({ group: "Actions", title: "Keyboard shortcuts", ic: "keyboard", keys: "help keys ?", run: () => import("./main.js").then((m) => m.shortcutsHelp()) });
  out.push(current()?.kind === "cloud"
    ? { group: "Actions", title: "Sign out", ic: "logout", keys: "log out account user", run: () => signOutNow() }
    : { group: "Actions", title: "Switch profile", ic: "users", keys: "profile user who learner change", run: () => switchProfile() });
  out.push({ group: "Actions", title: "Download a backup of my progress", ic: "download", keys: "export json", href: "#/settings" });
  return out;
}

let open = false;
export function openPalette() {
  if (open) return; open = true;
  const prev = document.activeElement;
  const all = items();
  const back = document.createElement("div"); back.className = "pal-back";
  back.innerHTML = `<div class="pal" role="dialog" aria-modal="true" aria-label="Search and jump">
    <div class="pal-in">${icon("search")}<input type="text" id="pal-q" placeholder="Search" aria-label="Search lessons, problems, courses and pages" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list"><kbd>esc</kbd></div>
    <div class="pal-list" id="pal-list" role="listbox"></div>
    <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div></div>`;
  document.body.appendChild(back);
  if (!reducedMotion()) back.classList.add("anim");
  const q = back.querySelector("#pal-q"), list = back.querySelector("#pal-list");
  let shown = [], sel = 0;
  const draw = () => {
    const words = norm(q.value).split(/\s+/).filter(Boolean);
    if (!words.length) shown = all.filter((x) => x.group !== "Lessons" && x.group !== "Problems").concat(all.filter((x) => x.group === "Lessons" && !x.done && x.steps).slice(0, 4));
    else shown = all.map((x) => [x, score(x, words)]).filter((x) => x[1] >= 0).sort((a, b) => b[1] - a[1]).slice(0, 40).map((x) => x[0]);
    // keep groups together, in order of their best hit
    const order = [...new Set(shown.map((x) => x.group))];
    shown = order.flatMap((g) => shown.filter((x) => x.group === g).slice(0, words.length ? 8 : 10));
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    let html = "", g = "";
    shown.forEach((x, i) => {
      if (x.group !== g) { g = x.group; html += `<div class="pal-g" role="presentation">${esc(g === "Lessons" && !words.length ? "In progress" : g)}</div>`; }
      const lead = x.color ? `<i class="pal-dot" style="background:${x.color}"></i>` : icon(x.ic || "arrow");
      html += `<div class="pal-item${i === sel ? " on" : ""}" role="option" id="pal-o${i}" aria-selected="${i === sel}" data-i="${i}">${lead}<span class="pal-t">${esc(x.title)}</span>${x.hint ? `<span class="pal-h">${esc(x.hint)}</span>` : ""}${x.done ? `<span class="pal-ok">${icon("check")}</span>` : ""}</div>`;
    });
    list.innerHTML = html || `<div class="pal-empty">Nothing matches “${esc(q.value)}”</div>`;
    q.setAttribute("aria-activedescendant", shown.length ? `pal-o${sel}` : "");
  };
  const move = (d) => { sel = (sel + d + shown.length) % Math.max(1, shown.length); list.querySelectorAll(".pal-item").forEach((el, i) => { el.classList.toggle("on", i === sel); el.setAttribute("aria-selected", i === sel); }); list.querySelector(".pal-item.on")?.scrollIntoView({ block: "nearest" }); q.setAttribute("aria-activedescendant", `pal-o${sel}`); };
  const close = () => { open = false; back.remove(); prev?.focus?.({ preventScroll: true }); };
  const go = (x) => { if (!x) return; close(); if (x.run) x.run(); if (x.href) location.hash = x.href; };
  q.addEventListener("input", () => { sel = 0; draw(); });
  q.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { e.preventDefault(); go(shown[sel]); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab") e.preventDefault();
  });
  list.addEventListener("click", (e) => { const el = e.target.closest(".pal-item"); if (el) go(shown[+el.dataset.i]); });
  list.addEventListener("mousemove", (e) => { const el = e.target.closest(".pal-item"); if (el && +el.dataset.i !== sel) { sel = +el.dataset.i - 0; move(0); } });
  back.addEventListener("mousedown", (e) => { if (e.target === back) close(); });
  draw(); q.focus();
}
