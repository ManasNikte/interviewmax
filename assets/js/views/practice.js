// Problem list (LeetCode-style) and the full-screen problem workspace.
import { esc, icon, pct } from "../ui.js";
import { state, markStep } from "../store.js";
import { COURSES, course, allProblems, problem, lesson } from "../data.js";
import { workspace } from "./workspace.js";
import { footer, cmark } from "./home.js";
import { hairline } from "../hairline.js";

let F = { q: "", course: "", diff: "", status: "" };
const statusOf = (st) => (st?.solvedAt ? "solved" : st?.attempts ? "tried" : "todo");

export function practice() {
  const S = state(), list = allProblems();
  const solved = list.filter((p) => S.problems[p.id]?.solvedAt);
  const by = (d) => list.filter((p) => p.difficulty === d).length, sb = (d) => solved.filter((p) => p.difficulty === d).length;
  const seg = (key, opts) => `<div class="chips" role="group" aria-label="${key}">${opts.map(([v, n, extra = ""]) => `<button type="button" class="fchip${F[key] === v ? " on" : ""}" data-f="${key}" data-v="${v}" aria-pressed="${F[key] === v}"${extra}>${n}</button>`).join("")}</div>`;
  const r = 34, circ = 2 * Math.PI * r;
  const html = `
  <header class="page-head"><div><h1>Problems</h1><p class="sub" style="max-width:64ch">One coding problem per lesson, tested like LeetCode: <b>Run</b> checks the samples, <b>Submit</b> runs the hidden tests.</p></div>
    <button type="button" class="btn" id="pf-rand">${icon("shuffle")} Pick one for me</button></header>
  <section class="pstats card">
    <div class="ps-ring"><svg viewBox="0 0 80 80" width="96" height="96" role="img" aria-label="${solved.length} of ${list.length} solved"><circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--track)" stroke-width="7"/><circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--good)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - solved.length / Math.max(1, list.length))}" transform="rotate(-90 40 40)"/></svg><div><b>${solved.length}</b><span>of ${list.length} solved</span></div></div>
    <div class="ps-diff">${[["Easy", "easy"], ["Medium", "medium"], ["Hard", "hard"]].map(([d, k]) => `<div class="psd ${k}"><div class="row"><span>${d}</span><span class="spacer"></span><b>${sb(d)}</b><span class="muted">/ ${by(d)}</span></div><div class="pbar"><i style="width:${pct(sb(d), by(d))}%"></i></div></div>`).join("")}</div>
    <div class="ps-courses">${COURSES.map((c) => { const ps = list.filter((p) => p.course === c.id), s = ps.filter((p) => S.problems[p.id]?.solvedAt).length; return `<div class="psc" style="--cc:${c.color}"><span>${esc(c.short)}</span><div class="pbar"><i style="width:${pct(s, ps.length)}%"></i></div><b>${s}/${ps.length}</b></div>`; }).join("")}</div>
  </section>
  <section class="card plist">
    <div class="filters">
      <div class="search">${icon("search")}<input type="search" id="pf-q" placeholder="Search" aria-label="Search problems" value="${esc(F.q)}"><kbd>/</kbd></div>
      ${seg("course", [["", "All courses"], ...COURSES.map((c) => [c.id, `<i class="dot" style="background:${c.color}"></i>${esc(c.short)}`])])}
    </div>
    <div class="filters second">
      ${seg("status", [["", "Any status"], ["todo", "To do"], ["tried", "Attempted"], ["solved", "Solved"]])}
      ${seg("diff", [["", "Any difficulty"], ["Easy", "Easy"], ["Medium", "Medium"], ["Hard", "Hard"]])}
      <span class="spacer"></span><span class="muted small" id="pf-n" aria-live="polite"></span>
    </div>
    <div class="scroll"><table class="ptable"><thead><tr><th class="st"><span class="sr">Status</span></th><th>Title</th><th>Course</th><th class="hide-sm">Lesson</th><th>Difficulty</th></tr></thead><tbody id="pf-rows"></tbody></table></div>
  </section>${footer()}`;
  return { html, title: "Problems", mount(root) {
    const filtered = () => {
      const q = F.q.toLowerCase();
      return list.filter((p) => (!q || (p.title + " " + p.statement).toLowerCase().includes(q)) && (!F.course || p.course === F.course) && (!F.diff || p.difficulty === F.diff) && (!F.status || statusOf(S.problems[p.id]) === F.status));
    };
    const draw = () => {
      const rows = filtered();
      root.querySelector("#pf-n").textContent = `${rows.length} problem${rows.length === 1 ? "" : "s"}`;
      root.querySelector("#pf-rows").innerHTML = rows.map((p) => {
        const st = S.problems[p.id], c = course(p.course), l = lesson(p.lesson), s = statusOf(st);
        return `<tr data-href="#/problem/${p.id}"><td class="st">${s === "solved" ? `<span class="ok-dot" title="Solved">${icon("check")}</span>` : s === "tried" ? '<span class="try-dot" title="Attempted"></span>' : '<span class="todo-dot" title="To do"></span>'}</td>
          <td><a href="#/problem/${p.id}" class="pt-link">${esc(p.title)}</a>${st?.attempts ? `<span class="muted small attempts">${st.attempts} submission${st.attempts === 1 ? "" : "s"}</span>` : ""}</td>
          <td>${cmark(c)}</td>
          <td class="muted hide-sm">${l ? esc(l.title) : ""}</td>
          <td><span class="badge ${p.difficulty.toLowerCase()}">${p.difficulty}</span></td></tr>`;
      }).join("") || `<tr><td colspan="5"><div class="empty-state small">${hairline("box")}<h3>No problems match</h3><p>Try a different search, or clear the filters.</p><button type="button" class="btn" id="pf-clear">Clear filters</button></div></td></tr>`;
      root.querySelector("#pf-clear")?.addEventListener("click", () => { F = { q: "", course: "", diff: "", status: "" }; root.querySelector("#pf-q").value = ""; syncChips(); draw(); });
    };
    const syncChips = () => root.querySelectorAll(".fchip").forEach((b) => { const on = F[b.dataset.f] === b.dataset.v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    draw();
    root.querySelector("#pf-q").addEventListener("input", (e) => { F.q = e.target.value; draw(); });
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".fchip"); if (b) { F[b.dataset.f] = b.dataset.v; syncChips(); draw(); return; }
      const tr = e.target.closest("tr[data-href]"); if (tr && !e.target.closest("a")) location.hash = tr.dataset.href;
    });
    root.querySelector("#pf-rand").addEventListener("click", () => {
      const pool = filtered().filter((p) => !S.problems[p.id]?.solvedAt); const from = pool.length ? pool : list;
      location.hash = `#/problem/${from[Math.floor(Math.random() * from.length)].id}`;
    });
    const onKey = (e) => { if (e.key === "/" && !e.target.closest("input, textarea, select") && !document.querySelector(".modal-back, .pal-back")) { e.preventDefault(); root.querySelector("#pf-q").focus(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  } };
}

export function problemPage(id) {
  const p = problem(id);
  if (!p) return { html: `<div class="empty-state"><div class="es-icon">${icon("code")}</div><h2>Problem not found</h2><a class="btn primary" href="#/practice">See all problems</a></div>` };
  const l = lesson(p.lesson), c = course(p.course);
  const list = allProblems(), i = list.findIndex((x) => x.id === id), prev = list[i - 1], next = list[i + 1];
  const ws = workspace(p, { onSolved: () => { if (l) markStep(l.id, "code"); } });
  const bar = `<div class="pbar-top" style="--cc:${c.color}">
    <a class="btn ghost small" href="#/practice">All problems</a>
    <span class="pb-sep"></span>
    ${l ? `<a class="pb-from" href="#/lesson/${l.id}/code">${cmark(c)}<span class="pb-l">${esc(l.title)}</span></a>` : ""}
    <span class="spacer"></span>
    <div class="lnav">${prev ? `<a class="btn ghost small icon-only" href="#/problem/${prev.id}" aria-label="Previous problem: ${esc(prev.title)}" title="Previous: ${esc(prev.title)}">${icon("chevL", "ic sm")}</a>` : ""}<span class="lnav-n">${i + 1}/${list.length}</span>${next ? `<a class="btn ghost small icon-only" href="#/problem/${next.id}" aria-label="Next problem: ${esc(next.title)}" title="Next: ${esc(next.title)}">${icon("chevR", "ic sm")}</a>` : ""}</div>
    ${l ? `<a class="btn small" href="#/lesson/${l.id}/video">${icon("video", "ic sm")} <span class="hide-sm">Watch the lesson</span></a>` : ""}
  </div>`;
  return { html: bar + ws.html, wide: true, title: p.title, mount(root) { return ws.mount(root.querySelector(".ws")); } };
}
