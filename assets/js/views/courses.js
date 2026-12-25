// Course catalogue, one course's page (cover header + its lessons as a learning path), and Play all (its lesson videos as a playlist).
import { esc, icon, pct, fmtTime, fmtMin, miniRing, toast } from "../ui.js";
import { state, save, lessonDone, stepDone, stepsDone, markStep, STEPS, enrolled, setEnrolled, setCourses } from "../store.js";
import { certCard, mountCertCard } from "./cert.js";
import { lessonPlayer } from "../player.js";
import { COURSES, course, db, withVideo } from "../data.js";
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
  const vids = withVideo(c);
  return { done, n: ls.length, solved, nprobs: probs.length, acc, started, videos: vids.length, videoSec: vids.reduce((a, l) => a + l.duration, 0) };
};
const words = (n) => ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][n] || String(n);
const mosaic = (c, n, from = 0) => (c.lessons || []).slice(from, from + n).map((l) => img(l.poster)).join("");

export function courses() {
  const totalDone = COURSES.reduce((a, c) => a + courseStats(c).done, 0), totalN = COURSES.reduce((a, c) => a + (c.lessons || []).length, 0);
  const html = `
  <header class="page-head"><div><h1>Courses</h1><p class="sub" style="max-width:65ch">${words(COURSES.length)} courses, ${COURSES.reduce((a, c) => a + (c.lessons || []).length, 0)} lessons. Every lesson is a 2 to 3 minute narrated 3D video, four exercises, a hands-on assignment and a tested coding problem.</p></div>
    <div class="head-stat"><div><b>${totalDone}/${totalN}</b><span class="muted small">lessons complete</span></div></div></header>
  <div class="ccards">${COURSES.map((c, i) => {
    const s = courseStats(c);
    const next = (c.lessons || []).find((l) => !lessonDone(l.id));
    const nTopics = i === 0 ? 10 : 5, on = enrolled(c.id);
    return `<article class="ccard${i === 0 ? " feature" : ""}${on ? " mine" : ""}" style="--cc:${c.color}">
      <div class="ccard-cover" aria-hidden="true"><div class="mosaic">${mosaic(c, i === 0 ? 6 : 3, 1)}</div></div>
      <div class="ccard-b">
        <h2><a class="ccard-link" href="#/course/${c.id}">${esc(c.title)}</a></h2>
        <p class="ccard-meta">${cmark(c)}<span>${esc(c.unit)}</span>${on ? `<span class="badge done">${icon("check", "ic xs")} In my plan</span>` : ""}</p>
        <p class="sub">${esc(c.blurb)}</p>
        <ul class="ccard-topics">${(c.lessons || []).slice(0, nTopics).map((l) => `<li>${esc(l.title)}</li>`).join("")}${s.n > nTopics ? `<li class="more">and ${s.n - nTopics} more</li>` : ""}</ul>
        <dl class="meta"><div><dt>Videos</dt><dd>${s.videos}/${s.n}</dd></div><div><dt>Problems</dt><dd>${s.nprobs}</dd></div>${s.acc !== null ? `<div><dt>First-try quiz</dt><dd>${s.acc}%</dd></div>` : ""}</dl>
        <div class="ccard-end">
          <div class="ccard-foot"><span class="pbar"><i style="width:${pct(s.done, s.n)}%"></i></span><span class="tnum muted small">${s.done}/${s.n}</span></div>
          <div class="ccard-actions"><span class="ccard-cta">${s.n && s.done === s.n ? "Review the course" : s.started ? `Continue: ${esc(next?.title || "")}` : "Start the course"}</span>
            <button type="button" class="btn small enrol${on ? " on" : ""}" data-enrol="${c.id}" aria-pressed="${on}">${on ? `${icon("check")} In my plan` : `${icon("plus")} Add to my plan`}</button></div>
        </div>
      </div></article>`;
  }).join("")}</div>${footer()}`;
  return { html, title: "Courses", mount(root) {
    root.querySelectorAll("[data-enrol]").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.enrol, on = !enrolled(id); setEnrolled(id, on);
      const card = b.closest(".ccard"); card.classList.toggle("mine", on);
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
      b.innerHTML = on ? `${icon("check")} In my plan` : `${icon("plus")} Add to my plan`;
      const meta = card.querySelector(".ccard-meta"); meta.querySelector(".badge")?.remove();
      if (on) meta.insertAdjacentHTML("beforeend", `<span class="badge done">${icon("check", "ic xs")} In my plan</span>`);
      toast(on ? `${course(id).short} is in your weekly plan.` : `${course(id).short} is out of your weekly plan. Your progress in it is kept.`);
    }));
  } };
}

export function coursePage(id) {
  const c = course(id);
  if (!c) return { html: `<div class="empty-state">${hairline("box")}<h2>No course called “${esc(id)}”</h2><a class="btn primary" href="#/courses">See all courses</a></div>` };
  if (!c.lessons.length) return { html: `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/courses">Courses</a>${icon("chevR", "ic xs")}<span>${esc(c.short)}</span></nav><div class="empty-state">${hairline("box")}<h2>${esc(c.title)}</h2><p>This course is being prepared.</p></div>`, title: c.title };
  const s = courseStats(c);
  const next = c.lessons.find((l) => !lessonDone(l.id)) || c.lessons[0];
    const parts = [0, 5, 10, 15];
  const node = (l) => {
    const done = lessonDone(l.id), n = stepsDone(l.id), cur = l.id === next.id && !done;
    const stateLabel = done ? "Done" : cur ? (n ? "In progress" : "Up next") : n ? "In progress" : "";
    return `<li class="pnode${done ? " done" : ""}${cur ? " cur" : ""}${n && !done ? " started" : ""}">
      <span class="pdot" aria-hidden="true">${done ? icon("check") : l.n}</span>
      <a class="pcard" href="#/lesson/${l.id}/${firstOpenStep(l.id)}">
        <span class="pthumb">${img(l.poster)}<span class="pdur">${l.duration ? fmtTime(l.duration) : "Soon"}</span>${cur ? `<span class="pplay">${icon("play")}</span>` : ""}</span>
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
      <h1>${esc(c.title)}</h1>
      <p class="kicker after">${cmark(c)}<span>${esc(c.unit)}</span><span>${s.videos ? `${fmtMin(s.videoSec)} of video` : "Videos coming soon"}</span></p>
      <p class="cover-blurb">${esc(c.blurb)}</p>
      <div class="row cover-cta">
        <a class="btn primary lg" href="#/lesson/${next.id}/${firstOpenStep(next.id)}">${icon("play")} ${s.done === s.n ? "Start again" : s.started ? "Continue" : "Start"}: ${esc(next.title)}</a>
        ${s.videos ? `<a class="btn lg" href="#/course/${c.id}/play">${icon("video")} Play all${s.videos < s.n ? ` (${s.videos})` : ""}</a>` : ""}
        <button type="button" class="btn lg enrol${enrolled(c.id) ? " on" : ""}" data-enrol="${c.id}" aria-pressed="${enrolled(c.id)}">${enrolled(c.id) ? `${icon("check")} In my plan` : `${icon("plus")} Add to my plan`}</button>
      </div>
      <dl class="cover-stats">
        <div><dt>Lessons</dt><dd>${s.done}/${s.n}</dd></div>
        <div><dt>Problems solved</dt><dd>${s.solved}/${s.nprobs}</dd></div>
        <div><dt>First-try quiz</dt><dd>${s.acc === null ? "None yet" : s.acc + "%"}</dd></div>
        <div><dt>Videos ready</dt><dd>${s.videos}/${s.n}</dd></div>
      </dl>
      <span class="pbar cover-bar"><i style="width:${pct(s.done, s.n)}%"></i></span>
    </div>
    <div class="cover-mosaic" aria-hidden="true">${mosaic(c, 6, 0)}</div>
  </section>
  ${s.done === s.n ? certCard(c) : ""}
  <div class="path-wrap" style="--cc:${c.color}">
    
    ${parts.map((p, i) => {
      const seg = c.lessons.slice(p, p + 5), d = seg.filter((l) => lessonDone(l.id)).length;
      return `<section class="part"><div class="part-h"><h2>Part ${i + 1}</h2><span class="muted small">Lessons ${p + 1} to ${p + seg.length}</span><span class="spacer"></span><span class="muted small tnum">${d}/${seg.length} done</span></div>
        <ol class="path">${seg.map(node).join("")}</ol></section>`;
    }).join("")}
  </div>
  ${footer()}`;
  return { html, title: c.title, mount(root) {
    const b = root.querySelector("[data-enrol]");
    b?.addEventListener("click", () => {
      const on = !enrolled(c.id); setEnrolled(c.id, on);
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
      b.innerHTML = on ? `${icon("check")} In my plan` : `${icon("plus")} Add to my plan`;
      toast(on ? `${c.short} is in your weekly plan.` : `${c.short} is out of your weekly plan. Your progress in it is kept.`);
    });
    if (s.done === s.n) mountCertCard(root, c);
  } };
}

// "Choose your courses": shown to a new learner (from home) and from the plan and settings (#/choose).
export function chooseCourses(first = false) {
  const mine = new Set(state().courses || []);
  const live = COURSES.filter((x) => course(x.id)?.lessons?.length);
  const html = `
  <header class="page-head"><div><h1>${first ? "Choose your courses" : "Your courses"}</h1>
    <p class="sub">${first ? "Pick what you want to learn. Your weekly plan is built from these, in this order. You can change it any time, and new courses will show up here as they're added." : "Your weekly plan is built from the courses you pick. Progress in a course you drop is kept."}</p></div></header>
  <form class="choose" id="ch-f">
    <div class="choose-grid">${live.map((x) => { const c = course(x.id); return `
      <label class="choose-card" style="--cc:${x.color}">
        <input type="checkbox" name="c" value="${x.id}" ${mine.has(x.id) ? "checked" : ""}>
        <span class="choose-box">${icon("check")}</span>
        <span class="choose-main"><b>${esc(x.title)}</b><span class="kicker after">${cmark(x)}<span>${esc(x.unit)}</span><span>${c.lessons.length} lessons</span></span><span class="muted small">${esc(x.blurb)}</span></span>
      </label>`; }).join("")}</div>
    <p class="auth-msg small" id="ch-msg" role="alert"></p>
    <div class="row"><button class="btn primary lg" type="submit">${first ? "Build my plan" : "Save"}</button>${first ? "" : `<a class="btn ghost lg" href="#/plan">Cancel</a>`}</div>
  </form>`;
  return { html, title: first ? "Choose your courses" : "Your courses", mount(root) {
    const f = root.querySelector("#ch-f");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const picked = [...f.querySelectorAll("input[name=c]:checked")].map((i) => i.value);
      if (!picked.length) { root.querySelector("#ch-msg").textContent = "Pick at least one course."; return; }
      // keep the order of the catalog, earlier picks first
      setCourses(COURSES.map((x) => x.id).filter((id) => picked.includes(id)));
      toast(`Your plan has ${picked.length} course${picked.length === 1 ? "" : "s"}.`);
      location.hash = "#/";
    });
  } };
}

// Play all: the course's lesson videos one after another, as a playlist. Each video still counts toward its own
// lesson (80% watched) and resumes where it stopped; with "Play all: go on to the next video" on, the next video
// starts after a short countdown.
export function playAll(id, startId) {
  const c = course(id);
  const vids = c ? withVideo(c) : [];
  if (!c || !vids.length) return { html: `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/courses">Courses</a>${c ? `${icon("chevR", "ic xs")}<a href="#/course/${c.id}">${esc(c.short)}</a>` : ""}</nav><div class="empty-state">${hairline("box")}<h2>No videos to play yet</h2><p>${c ? "This course's lesson videos are still being made." : "There is no course with that name."}</p><a class="btn primary" href="${c ? `#/course/${c.id}` : "#/courses"}">${c ? "Back to the course" : "See all courses"}</a></div>`, title: c ? `${c.short}: play all` : "Play all" };
  const firstOpen = vids.find((l) => !stepDone(l.id, "video")) || vids[0];
  const l = vids.find((x) => x.id === startId) || firstOpen;
  const k = vids.indexOf(l), nx = vids[k + 1] || null;
  const total = vids.reduce((a, x) => a + x.duration, 0);
  const overlay = `<div class="over-in"><p class="over-h">${nx ? `Up next: lesson ${nx.n}` : "That was the last video"}</p><p class="over-s">${nx ? esc(nx.title) : `${esc(c.short)}: ${vids.length} video${vids.length === 1 ? "" : "s"} so far`}</p>
    <div class="row" style="justify-content:center">${nx ? `<button class="btn on-media" type="button" data-o="cancel" hidden>Stay here</button><a class="btn primary" href="#/course/${c.id}/play/${nx.id}" data-o="next">${icon("play", "ic sm")} Play next</a>` : `<a class="btn primary" href="#/course/${c.id}">Back to the course</a>`}<a class="btn on-media" href="#/lesson/${l.id}/quiz">Exercises for this lesson</a></div></div>`;
  const fp = lessonPlayer(l, { color: c.color, overlay, autoplay: !!startId,
    onWatched: (lid) => { if (!stepDone(lid, "video")) { markStep(lid, "video"); toast(`Lesson ${l.n} marked as watched`); const it = document.querySelector(`.ch[data-id="${lid}"]`); it?.querySelector(".ch-w")?.removeAttribute("hidden"); } } });
  const html = `
  <nav class="crumbs" aria-label="Breadcrumb"><a href="#/courses">Courses</a>${icon("chevR", "ic xs")}<a href="#/course/${c.id}">${esc(c.short)}</a>${icon("chevR", "ic xs")}<span aria-current="page">Play all</span></nav>
  <header class="page-head"><div><h1>Lesson ${l.n}: ${esc(l.title)}</h1><p class="kicker after">${cmark(c)}<span>${vids.length} of ${c.lessons.length} videos ready</span><span>${fmtMin(total)}</span></p></div>
    <div class="row"><a class="btn" href="#/lesson/${l.id}/${firstOpenStep(l.id)}">Open the lesson</a></div></header>
  <div class="film-layout">
    <div>${fp.html}</div>
    <section class="card chapters" aria-labelledby="ch-h"><div class="card-head"><h2 id="ch-h">Playlist</h2><span class="spacer"></span><span class="muted small">${k + 1} of ${vids.length}</span></div>
      <ol class="chlist">${vids.map((x) => `<li><a class="ch${x.id === l.id ? " on" : ""}" data-id="${x.id}" href="#/course/${c.id}/play/${x.id}"${x.id === l.id ? ' aria-current="true"' : ""}><span class="ch-n tnum">${x.n}</span><span class="ch-t">${esc(x.title)}</span><span class="ch-w"${stepDone(x.id, "video") ? "" : " hidden"}>${icon("check", "ic sm")}<span class="sr">watched</span></span><span class="ch-d tnum">${fmtTime(x.duration)}</span></a></li>`).join("")}</ol>
      ${vids.length < c.lessons.length ? `<p class="muted small ch-foot">${c.lessons.length - vids.length} more lesson video${c.lessons.length - vids.length === 1 ? " is" : "s are"} on the way.</p>` : ""}
    </section>
  </div>
  ${footer()}`;
  return { html, title: `${c.short}: play all`, mount(root) {
    const pl = fp.mount(root);
    let timer = 0;
    const nextA = root.querySelector('[data-o="next"]'), cancel = root.querySelector('[data-o="cancel"]');
    pl.video.addEventListener("ended", () => {
      if (!nx || !state().profile.autoNext || !nextA) return;
      let n = 5; cancel.hidden = false;
      const tick = () => { nextA.innerHTML = `${icon("play", "ic sm")} Next in ${n}`; if (n-- <= 0) location.hash = `#/course/${c.id}/play/${nx.id}`; else timer = setTimeout(tick, 1000); };
      tick();
    });
    cancel?.addEventListener("click", () => { clearTimeout(timer); cancel.hidden = true; nextA.innerHTML = `${icon("play", "ic sm")} Play next`; });
    pl.video.addEventListener("play", () => { clearTimeout(timer); if (cancel) cancel.hidden = true; if (nextA) nextA.innerHTML = `${icon("play", "ic sm")} Play next`; });
    root.querySelector(".ch.on")?.scrollIntoView({ block: "nearest" });
    return () => { clearTimeout(timer); pl.destroy(); };
  } };
}
