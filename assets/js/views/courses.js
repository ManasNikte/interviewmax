// Course catalogue and one course's page (cover header + its lessons as a learning path), and the full-film view.
import { esc, icon, pct, fmtTime, fmtMin, miniRing, toast } from "../ui.js";
import { state, save, lessonDone, stepDone, stepsDone, markStep, STEPS } from "../store.js";
import { filmPlayer } from "../player.js";
import { COURSES, course, db, lesson } from "../data.js";
import { firstOpenStep, footer, img, STEP_NAMES, cmark } from "./home.js";
import { hairline } from "../hairline.js";

const courseStats = (c) => {
  const S = state(), ls = c.lessons || [];
  const done = ls.filter((l) => lessonDone(l.id)).length;
  const probs = db().problems[c.id] || [];
  const solved = probs.filter((p) => S.problems[p.id]?.solvedAt).length;
  const qs = ls.map((l) => S.lessons[l.id]?.quiz).filter((q) => q && q.of);
  const acc = qs.length ? Math.round((qs.reduce((a, q) => a + (q.first ?? q.best), 0) / qs.reduce((a, q) => a + q.of, 0)) * 100) : null;
  const started = ls.some((l) => stepsDone(l.id));
  return { done, n: ls.length, solved, nprobs: probs.length, acc, started, filmMin: c.film ? Math.round(c.film.duration / 60) : 0 };
};
const words = (n) => ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][n] || String(n);
const mosaic = (c, n, from = 0) => (c.lessons || []).slice(from, from + n).map((l) => img(l.poster)).join("");

export function courses() {
  const totalDone = COURSES.reduce((a, c) => a + courseStats(c).done, 0), totalN = COURSES.reduce((a, c) => a + (c.lessons || []).length, 0);
  const html = `
  <header class="page-head"><div><h1>Courses</h1><p class="sub" style="max-width:65ch">${words(COURSES.length)} courses, ${COURSES.reduce((a, c) => a + (c.lessons || []).length, 0)} lessons. Every lesson is a narrated 3D film scene, four exercises, a hands-on assignment and a tested coding problem.</p></div>
    <div class="head-stat">${miniRing(totalDone, totalN, "var(--accent)", 44, `${totalDone} of ${totalN} lessons`)}<div><b>${totalDone}/${totalN}</b><span class="muted small">lessons complete</span></div></div></header>
  <div class="ccards">${COURSES.map((c, i) => {
    const s = courseStats(c);
    const next = (c.lessons || []).find((l) => !lessonDone(l.id));
    const nTopics = i === 0 ? 10 : 5;
    return `<a class="ccard${i === 0 ? " feature" : ""}" href="#/course/${c.id}" style="--cc:${c.color}">
      <div class="ccard-cover" aria-hidden="true"><div class="mosaic">${mosaic(c, i === 0 ? 6 : 3, 1)}</div></div>
      <div class="ccard-b">
        <p class="kicker">${cmark(c)}<span>${esc(c.unit)}</span></p>
        <h2>${esc(c.title)}</h2>
        <p class="sub">${esc(c.blurb)}</p>
        <ul class="ccard-topics">${(c.lessons || []).slice(0, nTopics).map((l) => `<li>${esc(l.title)}</li>`).join("")}${s.n > nTopics ? `<li class="more">and ${s.n - nTopics} more</li>` : ""}</ul>
        <dl class="meta"><div><dt>Film</dt><dd>${s.filmMin} min</dd></div><div><dt>Problems</dt><dd>${s.nprobs}</dd></div>${s.acc !== null ? `<div><dt>First-try quiz</dt><dd>${s.acc}%</dd></div>` : ""}</dl>
        <div class="ccard-foot"><span class="pbar"><i style="width:${pct(s.done, s.n)}%"></i></span><span class="tnum muted small">${s.done}/${s.n}</span></div>
        <span class="ccard-cta">${s.n && s.done === s.n ? "Review the course" : s.started ? `Continue: ${esc(next?.title || "")}` : "Start the course"}</span>
      </div></a>`;
  }).join("")}</div>${footer()}`;
  return { html, title: "Courses" };
}

export function coursePage(id) {
  const c = course(id);
  if (!c) return { html: `<div class="empty-state">${hairline("box")}<h2>No course called “${esc(id)}”</h2><a class="btn primary" href="#/courses">See all courses</a></div>` };
  if (!c.lessons.length) return { html: `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/courses">Courses</a>${icon("chevR", "ic xs")}<span>${esc(c.short)}</span></nav><div class="empty-state">${hairline("box")}<h2>${esc(c.title)}</h2><p>This course is being prepared.</p></div>`, title: c.title };
  const s = courseStats(c);
  const next = c.lessons.find((l) => !lessonDone(l.id)) || c.lessons[0];
  const total = c.lessons.reduce((a, l) => a + (l.end - l.start), 0);
  const parts = [0, 5, 10, 15];
  const node = (l) => {
    const done = lessonDone(l.id), n = stepsDone(l.id), cur = l.id === next.id && !done;
    const stateLabel = done ? "Done" : cur ? (n ? "In progress" : "Up next") : n ? "In progress" : "";
    return `<li class="pnode${done ? " done" : ""}${cur ? " cur" : ""}${n && !done ? " started" : ""}">
      <span class="pdot" aria-hidden="true">${done ? icon("check") : l.n}</span>
      <a class="pcard" href="#/lesson/${l.id}/${firstOpenStep(l.id)}">
        <span class="pthumb">${img(l.poster)}<span class="pdur">${fmtTime(l.end - l.start)}</span>${cur ? `<span class="pplay">${icon("play")}</span>` : ""}</span>
        <span class="pmain"><span class="pk"><span>Lesson ${l.n}</span>${stateLabel ? `<span class="ps ${done ? "ok" : cur ? "cur" : ""}">${stateLabel}</span>` : ""}</span>
          <span class="pt">${esc(l.title)}</span><span class="psum">${esc(l.summary || "")}</span>
          <span class="psteps">${STEPS.map((st) => `<span class="${stepDone(l.id, st) ? "on" : ""}">${icon(stepDone(l.id, st) ? "check" : "dot", "ic sm")}${STEP_NAMES[st]}<span class="sr">${stepDone(l.id, st) ? " done" : " to do"}</span></span>`).join("")}</span></span>
        <span class="pgo">${icon("chevR")}</span>
      </a></li>`;
  };
  const html = `
  <nav class="crumbs" aria-label="Breadcrumb"><a href="#/courses">Courses</a>${icon("chevR", "ic xs")}<span aria-current="page">${esc(c.short)}</span></nav>
  <section class="cover" style="--cc:${c.color}">
    <div class="cover-in">
      <p class="kicker">${cmark(c)}<span>${esc(c.unit)}</span><span>${fmtMin(total)} of film</span></p>
      <h1>${esc(c.title)}</h1>
      <p class="cover-blurb">${esc(c.blurb)}</p>
      <div class="row cover-cta">
        <a class="btn primary lg" href="#/lesson/${next.id}/${firstOpenStep(next.id)}">${icon("play")} ${s.done === s.n ? "Start again" : s.started ? "Continue" : "Start"}: ${esc(next.title)}</a>
        ${c.film ? `<a class="btn lg" href="#/course/${c.id}/film">${icon("film")} Full film</a>` : ""}
      </div>
      <dl class="cover-stats">
        <div><dt>Lessons</dt><dd>${s.done}/${s.n}</dd></div>
        <div><dt>Problems solved</dt><dd>${s.solved}/${s.nprobs}</dd></div>
        <div><dt>First-try quiz</dt><dd>${s.acc === null ? "None yet" : s.acc + "%"}</dd></div>
        <div><dt>Film</dt><dd>${s.filmMin} min</dd></div>
      </dl>
      <span class="pbar cover-bar"><i style="width:${pct(s.done, s.n)}%"></i></span>
    </div>
    <div class="cover-mosaic" aria-hidden="true">${mosaic(c, 6, 0)}</div>
  </section>
  <div class="path-wrap" style="--cc:${c.color}">
    
    ${parts.map((p, i) => {
      const seg = c.lessons.slice(p, p + 5), d = seg.filter((l) => lessonDone(l.id)).length;
      return `<section class="part"><div class="part-h"><h2>Part ${i + 1}</h2><span class="muted small">Lessons ${p + 1} to ${p + seg.length}</span><span class="spacer"></span><span class="muted small tnum">${d}/${seg.length} done</span></div>
        <ol class="path">${seg.map(node).join("")}</ol></section>`;
    }).join("")}
  </div>
  ${footer()}`;
  return { html, title: c.title };
}

// The whole course film with a chapter list; resumes where you left off.
export function courseFilm(id) {
  const c = course(id);
  if (!c || !c.film) return { html: `<div class="empty-state">${hairline("box")}<h2>No film for “${esc(id)}” yet</h2><a class="btn primary" href="#/courses">See all courses</a></div>` };
  const S = state();
  const resume = +S.film[c.id] || 0;
  const fp = filmPlayer(c, { startAt: resume > 1 && resume < c.film.duration - 2 ? resume : 0,
    onWatched: (lid) => { if (!stepDone(lid, "video")) { markStep(lid, "video"); toast(`Lesson ${lesson(lid).n} marked as watched`); } },
    onTime: (t, force) => { if (force || Math.abs(t - (S.film[c.id] || 0)) > 5) { S.film[c.id] = Math.round(t * 10) / 10; save(); } },
  });
  const chapters = [
    { t: c.film.intro?.start ?? 0, label: "Introduction", n: "", d: (c.film.intro?.end ?? c.lessons[0].start) - (c.film.intro?.start ?? 0) },
    ...c.lessons.map((l) => ({ t: l.start, label: l.title, n: l.n, d: l.end - l.start, id: l.id })),
    ...(c.film.recap ? [{ t: c.film.recap.start, label: "Recap", n: "", d: c.film.recap.end - c.film.recap.start }] : []),
  ];
  const html = `
  <nav class="crumbs" aria-label="Breadcrumb"><a href="#/courses">Courses</a>${icon("chevR", "ic xs")}<a href="#/course/${c.id}">${esc(c.short)}</a>${icon("chevR", "ic xs")}<span aria-current="page">Full film</span></nav>
  <header class="page-head"><div><p class="kicker">${cmark(c)}<span>${Math.round(c.film.duration / 60)} min</span></p><h1>${esc(c.title)}: the full film</h1></div></header>
  <div class="film-layout">
    <div>${fp.html}</div>
    <section class="card chapters" aria-labelledby="ch-h"><div class="card-head"><h2 id="ch-h">Chapters</h2><span class="spacer"></span><span class="muted small">${resume > 1 ? `Resumed at ${fmtTime(resume)}` : ""}</span></div>
      <ol class="chlist">${chapters.map((x, i) => `<li><button type="button" class="ch" data-t="${x.t}" data-i="${i}"><span class="ch-n tnum">${x.n}</span><span class="ch-t">${esc(x.label)}</span>${x.id && stepDone(x.id, "video") ? `${icon("check", "ic sm")}<span class="sr">watched</span>` : ""}<span class="ch-d tnum">${fmtTime(x.t)}</span></button></li>`).join("")}</ol>
    </section>
  </div>
  ${footer()}`;
  return { html, title: `${c.short} full film`, mount(root) {
    let cur = -1;
    const items = [...root.querySelectorAll(".ch")];
    const pl = fp.mount(root);
    const mark = (t) => {
      let i = 0; chapters.forEach((x, k) => { if (t >= x.t - 0.05) i = k; });
      if (i === cur) return; cur = i;
      items.forEach((b, k) => { b.classList.toggle("on", k === i); if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    };
    pl.video.addEventListener("timeupdate", () => mark(pl.video.currentTime));
    pl.video.addEventListener("loadedmetadata", () => mark(pl.video.currentTime));
    mark(resume);
    root.querySelector(".chlist").addEventListener("click", (e) => { const b = e.target.closest(".ch"); if (b) pl.seekTo(+b.dataset.t + (b.dataset.i === "0" ? 0 : 0.6), true); });
    return () => { S.film[c.id] = Math.round(pl.video.currentTime * 10) / 10; save(); pl.destroy(); };
  } };
}
