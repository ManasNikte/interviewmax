// One lesson, Coursera-style: 1 video, 2 exercises, 3 assignment, 4 code challenge, with a sticky stepper.
import { esc, icon, md, inline, fmtTime, toast, modal, ring } from "../ui.js";
import { state, save, L, stepDone, stepsDone, markStep, unmarkStep, lessonDone, setLast } from "../store.js";
import { lesson, course, problem, neighbours, nextLesson } from "../data.js";
import { workspace } from "./workspace.js";
import { lessonPlayer, hasVideo, WATCHED_SHARE } from "../player.js";
import { firstOpenStep, reviewDue, img, cmark } from "./home.js";

const STEP = [["video", "Watch", "video"], ["quiz", "Exercises", "quiz"], ["assignment", "Assignment", "task"], ["code", "Code", "code"]];
const nextStep = (s) => STEP[STEP.findIndex((x) => x[0] === s) + 1]?.[0];

// after any step is marked: a finished lesson gets a quiet confirmation dialog (steps just tick in the stepper)
function afterStep(id, wasDone) {
  if (!wasDone && lessonDone(id)) setTimeout(() => lessonComplete(id), 300);
}
function lessonComplete(id) {
  const l = lesson(id), c = course(l.course), nb = neighbours(id);
  const done = c.lessons.filter((x) => lessonDone(x.id)).length;
  const nx = nb.next && !lessonDone(nb.next.id) ? nb.next : nextLesson();
  modal(`<div class="done-modal" style="--cc:${c.color}">
    <div class="done-badge">${icon("check")}</div>
    <h2>Lesson complete</h2>
    <p class="kicker after">${cmark(c)}<span>lesson ${l.n} of ${c.lessons.length}</span></p>
    <p class="sub"><b>${esc(l.title)}</b>: video, exercises, assignment and code all done. It will come back for a quick review in 3 days.</p>
    <div class="done-prog"><div class="pbar"><i style="width:${(done / c.lessons.length) * 100}%;background:${c.color}"></i></div><span class="muted small">${done} of ${c.lessons.length} lessons in ${esc(c.short)}</span></div>
    <div class="row" style="justify-content:center;margin-top:18px">
      <button class="btn ghost" data-x>Stay here</button>
      ${nx ? `<a class="btn primary" href="#/lesson/${nx.id}/${firstOpenStep(nx.id)}" data-x>Next: ${esc(nx.title)}</a>` : `<a class="btn primary" href="#/" data-x>Back to this week</a>`}
    </div></div>`, (m, close) => m.querySelectorAll("[data-x]").forEach((b) => b.addEventListener("click", close)));
}

export function lessonPage(id, step) {
  const l = lesson(id);
  if (!l) return { html: `<div class="empty-state"><div class="es-icon">${icon("book")}</div><h2>Lesson not found</h2><a class="btn primary" href="#/courses">See all courses</a></div>` };
  const c = course(l.course), nb = neighbours(id), p = problem(l.problem);
  setLast(id, step);
  const q0 = l.quiz || [];
  const sub = { video: hasVideo(l) ? `${fmtTime(l.duration)} video` : "Video soon", quiz: `${q0.length} questions`, assignment: "Hands-on", code: p ? (p.kind === "sql" ? "SQL" : "JS or Python") : "" };
  const stepLink = (s, label, ic, i) => `<a class="stp${s === step ? " on" : ""}${stepDone(id, s) ? " ok" : ""}" href="#/lesson/${id}/${s}" data-step="${s}"${s === step ? ' aria-current="step"' : ""}>
      <span class="stp-i">${icon(ic)}${icon("check", "ic ok-i")}</span><span class="stp-t"><b><span class="stp-n">${i + 1}.</span> ${label}</b><small data-sub="${esc(sub[s])}">${stepDone(id, s) ? "Done" : esc(sub[s])}</small></span></a>`;
  const nextHref = (s) => { const n = nextStep(s); return n ? `#/lesson/${id}/${n}` : nb.next ? `#/lesson/${nb.next.id}/${firstOpenStep(nb.next.id)}` : `#/course/${c.id}`; };
  const nextLabel = (s) => { const n = nextStep(s); return n ? `Next: ${STEP.find((x) => x[0] === n)[1].toLowerCase()}` : nb.next ? `Next lesson` : "Back to the course"; };
  const keyPoints = `<section class="card kp"><div class="card-head"><h2>Key points</h2></div>${l.summary ? `<p class="lead">${esc(l.summary)}</p>` : ""}<ol class="points">${(l.keyPoints || []).map((k) => `<li><span>${esc(k)}</span></li>`).join("")}</ol></section>`;
  let body = "", mountStep = () => {};

  const markBtn = (cls = "btn") => `<button type="button" class="${cls}" id="lv-mark">${stepDone(id, "video") ? "Watched (undo)" : "Mark as watched"}</button>`;
  if (step === "video" && !hasVideo(l)) {
    body = `<div class="theatre"><div class="player soon">${img(l.poster, "soon-img")}<div class="soon-card"><span class="soon-badge">${icon("clock", "ic sm")} Video coming soon</span><p>This lesson's video is still being made. The key points below cover what it will teach, and the other steps are ready now.</p></div></div>
      <div class="th-bar">${markBtn("btn on-media")}<span class="spacer"></span><a class="btn primary" href="${nextHref("video")}">${esc(nextLabel("video"))}</a></div></div>
      <div class="lesson-cols">${keyPoints}</div>`;
    mountStep = (root) => { root.querySelector("#lv-mark").onclick = (e) => { if (stepDone(id, "video")) { unmarkStep(id, "video"); e.currentTarget.textContent = "Mark as watched"; } else { const w = lessonDone(id); markStep(id, "video"); e.currentTarget.textContent = "Watched (undo)"; afterStep(id, w); } refreshNav(root); }; };
  } else if (step === "video") {
    const overlay = `<div class="over-in"><div class="over-badge">${icon("check")}</div><p class="over-h">End of the video</p><p class="over-s">${esc(l.title)}</p>
      <div class="row" style="justify-content:center"><button class="btn on-media" type="button" data-o="rewatch">${icon("reset", "ic sm")} Watch again</button><a class="btn primary" href="#/lesson/${id}/quiz">Next: exercises</a></div></div>`;
    const fp = lessonPlayer(l, { color: c.color, overlay,
      onWatched: (lid) => {
        if (stepDone(lid, "video")) return;
        const w = lessonDone(lid); markStep(lid, "video");
        const b = document.querySelector("#lv-mark"); if (b) b.textContent = "Watched (undo)"; refreshNav(document); toast("Video marked as watched"); afterStep(id, w);
      },
      onChapter: (ch) => { document.querySelectorAll(".chips .chip").forEach((b) => { const on = +b.dataset.i === ch.i; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); } });
    const chapters = l.chapters || [];
    // the transcript, grouped under its chapters; every caption line seeks the video
    const lines = l.transcript || [];
    const groups = chapters.map((ch, k) => ({ ch, k, lines: lines.filter((x) => x.t >= ch.t - 0.05 && (k + 1 >= chapters.length || x.t < chapters[k + 1].t - 0.05)) }));
    body = `${fp.html}
    <nav class="chips" aria-label="Chapters">${chapters.map((ch, k) => `<button type="button" class="chip" data-t="${ch.t}" data-i="${k}"><span class="tnum">${fmtTime(ch.t)}</span>${esc(ch.title)}</button>`).join("")}</nav>
    <div class="th-bar">${markBtn()}<span class="muted small">Marked automatically once you have watched ${Math.round(WATCHED_SHARE * 100)}% of the video. Skip around freely.</span><span class="spacer"></span><a class="btn primary" href="${nextHref("video")}">${esc(nextLabel("video"))}</a></div>
    <div class="lesson-cols">${keyPoints}
      <section class="card tr"><div class="card-head"><h2>Transcript</h2><span class="spacer"></span><span class="muted small">Select a line to jump there</span></div><div class="transcript">${groups.map((g) => `<h3 class="tr-ch">${esc(g.ch.title)}</h3>${g.lines.map((x) => `<button type="button" class="tr-line" data-t="${x.t}"><span class="tnum">${fmtTime(x.t)}</span><span>${esc(x.text)}</span></button>`).join("")}`).join("")}</div></section>
    </div>`;
    mountStep = (root) => {
      const pl = fp.mount(root);
      pl.video.id = "lv";
      root.querySelector('[data-o="rewatch"]').onclick = () => pl.rewatch();
      root.querySelectorAll(".chip, .tr-line").forEach((b) => b.addEventListener("click", () => { pl.seekTo(+b.dataset.t + (+b.dataset.t > 0 ? 0.05 : 0), true); pl.wrap.scrollIntoView({ block: "nearest", behavior: "smooth" }); }));
      const trl = [...root.querySelectorAll(".tr-line")];
      let curLine = -1;
      pl.video.addEventListener("timeupdate", () => {
        const t = pl.video.currentTime; let k = -1; trl.forEach((b, i) => { if (t >= +b.dataset.t - 0.1) k = i; });
        if (k !== curLine) { trl[curLine]?.classList.remove("on"); curLine = k; trl[k]?.classList.add("on"); }
      });
      root.querySelector("#lv-mark").onclick = (e) => {
        if (stepDone(id, "video")) { unmarkStep(id, "video"); pl.resetSeen(); e.currentTarget.textContent = "Mark as watched"; } else { const w = lessonDone(id); markStep(id, "video"); e.currentTarget.textContent = "Watched (undo)"; afterStep(id, w); }
        refreshNav(root);
      };
      return () => pl.destroy();
    };
  }

  if (step === "quiz") {
    const q = q0; const rec = L(id).quiz || {};
    const isReview = reviewDue(L(id));
    body = `
    <section class="card quiz" id="qz" aria-live="polite">
      ${rec.passedAt ? `<div class="notice good">${icon("check")}<span><b>Passed</b>, best ${rec.best} of ${rec.of}${isReview ? ". Review round: answering everything right again pushes this lesson's next review further out." : ". Retake it any time."}</span></div>` : isReview ? `<div class="notice">${icon("review")}<span>Review round: answering everything right again pushes this lesson's next review further out.</span></div>` : ""}
      <div class="qz-body"></div>
    </section>`;
    mountStep = (root) => {
      const box = root.querySelector(".qz-body");
      let i = 0, pick = null, checked = false; const ans = [];
      const L8 = "ABCDE";
      const prog = () => `<div class="qz-prog" aria-hidden="true">${q.map((_, k) => `<i class="${k < ans.length ? (ans[k] === q[k].answer ? "r" : "w") : k === i ? "cur" : ""}"></i>`).join("")}</div>`;
      const drawQ = () => {
        const x = q[i];
        box.innerHTML = `${prog()}
          <div class="qz-k">Question ${i + 1} of ${q.length}</div>
          <h2 class="qz-q" id="qz-q">${esc(x.q)}</h2>
          <div class="qz-opts" role="radiogroup" aria-labelledby="qz-q">${x.options.map((o, j) => `<button type="button" class="qopt" role="radio" aria-checked="false" data-j="${j}"><span class="ql">${L8[j]}</span><span class="qt">${esc(o)}</span><span class="qm"></span></button>`).join("")}</div>
          <div class="qz-why" hidden></div>
          <div class="row qz-actions"><span class="muted small qz-tip">Press ${x.options.map((_, j) => j + 1).join(" ")} to choose, Enter to check</span><span class="spacer"></span><button type="button" class="btn primary" id="qz-check" disabled>Check answer</button></div>`;
        pick = null; checked = false;
        box.querySelectorAll(".qopt").forEach((b) => b.addEventListener("click", () => choose(+b.dataset.j)));
        box.querySelector("#qz-check").addEventListener("click", primary);
        box.querySelector(".qopt").focus({ preventScroll: true });
      };
      const choose = (j) => {
        if (checked || j >= q[i].options.length) return;
        pick = j;
        box.querySelectorAll(".qopt").forEach((b) => { const on = +b.dataset.j === j; b.classList.toggle("sel", on); b.setAttribute("aria-checked", on); });
        box.querySelector("#qz-check").disabled = false;
      };
      const primary = () => {
        if (pick === null) return;
        if (!checked) {
          checked = true; ans.push(pick);
          const x = q[i], ok = pick === x.answer;
          box.querySelectorAll(".qopt").forEach((b) => { const j = +b.dataset.j; b.disabled = true; b.classList.toggle("right", j === x.answer); b.classList.toggle("wrong", j === pick && !ok); b.querySelector(".qm").innerHTML = j === x.answer ? icon("check") : j === pick ? icon("x") : ""; });
          const w = box.querySelector(".qz-why"); w.hidden = false; w.className = `qz-why ${ok ? "ok" : "no"}`;
          w.innerHTML = `<b>${ok ? "Right." : "Not quite."}</b> ${esc(x.why)}`;
          box.querySelector(".qz-prog").outerHTML = prog();
          const btn = box.querySelector("#qz-check"); btn.textContent = i + 1 < q.length ? "Next question" : "See results"; btn.focus({ preventScroll: true });
          box.querySelector(".qz-tip").textContent = ok ? "Correct" : "Read why, then carry on";
          return;
        }
        if (i + 1 < q.length) { i++; drawQ(); } else finish();
      };
      const finish = () => {
        const right = ans.filter((a, k) => a === q[k].answer).length;
        const r = L(id); const prev = r.quiz || {};
        const passed = right === q.length;
        const data = { of: q.length, best: Math.max(prev.best || 0, right), first: prev.first ?? right, tries: (prev.tries || 0) + 1 };
        let reviewed = false;
        if (passed) {
          data.passedAt = prev.passedAt || Date.now();
          if (reviewDue(r)) { r.reviews = (r.reviews || 0) + 1; r.reviewedAt = Date.now(); reviewed = true; }
        }
        const was = lessonDone(id);
        markStep(id, "quiz", data); refreshNav(root);
        box.innerHTML = `<div class="qz-res ${passed ? "pass" : ""}">
          <div class="qz-ring">${ring(right, q.length, passed ? "var(--good)" : "var(--warning)", `${right} of ${q.length} right`)}</div>
          <div><h2>${passed ? (reviewed ? "Review done" : "Exercises passed") : `${right} of ${q.length} right`}</h2>
          <p class="sub">${passed ? "Every answer right. On to the next step." : "Get all of them right to pass. Read the explanations for the ones you missed, then try again."}</p>
          <div class="row">${passed ? `<a class="btn primary" id="qz-next" href="${nextHref("quiz")}">${esc(nextLabel("quiz"))}</a><button class="btn ghost" type="button" id="qz-reset">Retake</button>` : `<button class="btn primary" type="button" id="qz-reset">Try again</button><a class="btn ghost" id="qz-next" href="${nextHref("quiz")}" hidden>${esc(nextLabel("quiz"))}</a>`}</div></div></div>
          <ol class="qz-review">${q.map((x, k) => { const ok = ans[k] === x.answer; return `<li class="${ok ? "ok" : "no"}"><span class="qr-i">${icon(ok ? "check" : "x")}</span><div><b>${esc(x.q)}</b>${ok ? "" : `<div class="small">You chose: ${esc(x.options[ans[k]])}</div><div class="small">Right answer: <b>${esc(x.options[x.answer])}</b></div><div class="small muted">${esc(x.why)}</div>`}</div></li>`; }).join("")}</ol>`;
        box.querySelector("#qz-reset").onclick = () => { i = 0; ans.length = 0; drawQ(); };
        (box.querySelector("#qz-next:not([hidden])") || box.querySelector("#qz-reset")).focus({ preventScroll: true });
        if (passed) { toast(reviewed ? "Review done" : "Exercises passed"); afterStep(id, was); }
      };
      const onKey = (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input, textarea, select") || document.querySelector(".modal-back, .pal-back")) return;
        if (!box.querySelector(".qopt")) return;
        const n = "12345".indexOf(e.key), a = "abcde".indexOf(e.key.toLowerCase());
        if (n >= 0 || (a >= 0 && e.key.length === 1)) { e.preventDefault(); e.stopPropagation(); choose(n >= 0 ? n : a); }
        else if (e.key === "Enter" && !e.target.closest("a") && (pick !== null)) { e.preventDefault(); primary(); }
      };
      document.addEventListener("keydown", onKey, true);
      drawQ();
      return () => document.removeEventListener("keydown", onKey, true);
    };
  }

  if (step === "assignment") {
    const a = l.assignment || { title: "", brief: "", deliverables: [], rubric: [] };
    const rec = L(id).assignment || {};
    const checks = rec.checks || [];
    body = `
    <div class="asg">
      <section class="card asg-brief">
        <div class="asg-top"><h2 class="asg-title">${esc(a.title)}</h2>${a.minutes ? `<span class="chip">${icon("clock", "ic sm")} About ${a.minutes} min</span>` : ""}</div>
        <div class="md">${md(a.brief)}</div>
        ${a.steps?.length ? `<h3>Do this</h3><ol class="asg-steps">${a.steps.map((x) => `<li>${inline(x)}</li>`).join("")}</ol>` : ""}
        <h3>${a.steps?.length ? "Hand in" : "What to produce"}</h3>
        <p class="muted small asg-hint">Tick each one once it's in your answer. All of them are needed to submit.</p>
        <div class="checks">${a.deliverables.map((x, i) => `<label class="check"><input type="checkbox" data-i="${i}" ${checks[i] ? "checked" : ""}><span class="cbx">${icon("check")}</span><span>${inline(x)}</span></label>`).join("")}</div>
        <details class="asg-check"${rec.doneAt ? " open" : ""}>
          <summary><h3>Check your work</h3><span class="muted small">Open once you've finished: these give the answers away.</span></summary>
          <div class="checks rubric">${a.rubric.map((x, j) => { const i = a.deliverables.length + j; return `<label class="check"><input type="checkbox" data-i="${i}" ${checks[i] ? "checked" : ""}><span class="cbx">${icon("check")}</span><span>${inline(x)}</span></label>`; }).join("")}</div>
        </details>
      </section>
      <section class="card asg-work">
        <div class="card-head"><h2><label for="as-notes">Your work</label></h2><span class="spacer"></span>${rec.doneAt ? `<span class="badge done">${icon("check", "ic sm")} Submitted</span>` : ""}</div>
        <p class="muted small" style="margin:-4px 0 10px">Saved as you type. Plain-text tables and lists are fine; for a diagram, describe it in words or paste a link to it.</p>
        ${a.template ? `<button type="button" class="btn small asg-tpl" id="as-tpl"${(rec.notes || "").trim() ? " hidden" : ""}>${icon("list", "ic sm")} Start from the template</button>` : ""}
        <textarea id="as-notes" rows="14"${a.template ? ' class="mono"' : ""} placeholder="Your answer, design or notes">${esc(rec.notes || "")}</textarea>
        <div class="asg-meta"><span id="as-count"></span><span id="as-saved"></span></div>
        <div class="row" style="margin-top:12px"><button class="btn primary" id="as-done" type="button">${rec.doneAt ? "Update submission" : "Submit assignment"}</button><span class="muted small" id="as-msg" role="status"></span><span class="spacer"></span><a class="btn ghost" href="${nextHref("assignment")}">${esc(nextLabel("assignment"))}</a></div>
      </section>
    </div>`;
    mountStep = (root) => {
      const notes = root.querySelector("#as-notes"); let t;
      const tpl = root.querySelector("#as-tpl");
      tpl?.addEventListener("click", () => { if (!notes.value.trim()) { notes.value = a.template; notes.dispatchEvent(new Event("input")); } tpl.hidden = true; notes.focus(); notes.setSelectionRange(0, 0); });
      const boxes = [...root.querySelectorAll(".check input")];   // captured once: the view may change before a timer fires
      const count = root.querySelector("#as-count"), saved = root.querySelector("#as-saved");
      const words = () => { const n = notes.value.trim() ? notes.value.trim().split(/\s+/).length : 0; count.textContent = `${n} word${n === 1 ? "" : "s"}`; };
      const store = () => { const r = L(id); r.assignment = { ...r.assignment, notes: notes.value, checks: boxes.map((x) => x.checked) }; save(); if (saved.isConnected) saved.textContent = `Saved ${new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`; };
      words();
      notes.addEventListener("input", () => { words(); saved.textContent = "Saving…"; clearTimeout(t); t = setTimeout(store, 400); });
      boxes.forEach((x) => x.addEventListener("change", store));
      root.querySelector("#as-done").onclick = () => {
        store();
        const msg = root.querySelector("#as-msg");
        const del = boxes.slice(0, a.deliverables.length);
        if (!del.every((x) => x.checked)) { msg.textContent = "Tick each deliverable once you have produced it."; msg.className = "small warn-t"; return; }
        if (notes.value.trim().length < 20) { msg.textContent = "Write your work (or a link to it) in the box first."; msg.className = "small warn-t"; notes.focus(); return; }
        const was = lessonDone(id);
        markStep(id, "assignment", { doneAt: L(id).assignment?.doneAt || Date.now() });
        msg.textContent = "Submitted"; msg.className = "small ok-t"; root.querySelector("#as-done").textContent = "Update submission"; refreshNav(root); toast("Assignment submitted");
        afterStep(id, was);
      };
      return () => { clearTimeout(t); store(); };
    };
  }

  if (step === "code") {
    if (!p) body = `<div class="empty-state"><div class="es-icon">${icon("code")}</div><h2>No coding problem yet</h2><p>This lesson's coding problem is not available yet.</p></div>`;
    else {
      const ws = workspace(p, { embedded: true, onSolved: () => { const w = lessonDone(id); markStep(id, "code"); refreshNav(document); afterStep(id, w); } });
      body = `<div class="code-head"><span class="sub">Solve it in ${p.kind === "sql" ? "SQL" : "JavaScript or Python"}. Submitting an accepted answer completes this step.</span><span class="spacer"></span><a class="btn ghost small" href="#/problem/${p.id}">${icon("expand", "ic sm")} Full screen</a><a class="btn small primary" href="${nextHref("code")}">${esc(nextLabel("code"))}</a></div>${ws.html}`;
      if (state().problems[p.id]?.solvedAt && !stepDone(id, "code")) markStep(id, "code");
      mountStep = (root) => ws.mount(root.querySelector(".ws"));
    }
  }

  const navCard = (x, dir) => x ? `<a class="nb-card ${dir}" href="#/lesson/${x.id}/${firstOpenStep(x.id)}">${dir === "prev" ? icon("chevL") : ""}${img(x.poster)}<span><small>${dir === "prev" ? "Previous" : "Next"}, lesson ${x.n}</small><b>${esc(x.title)}</b></span>${dir === "next" ? icon("chevR") : ""}</a>` : "<span></span>";
  const html = `
  <nav class="crumbs" aria-label="Breadcrumb"><a href="#/courses">Courses</a>${icon("chevR", "ic xs")}<a href="#/course/${c.id}">${esc(c.short)}</a>${icon("chevR", "ic xs")}<span aria-current="page">Lesson ${l.n}</span></nav>
  <header class="lesson-head" style="--cc:${c.color}">
    <div><h1>${esc(l.title)}</h1><p class="kicker after">${cmark(c)}<span>lesson ${l.n} of ${c.lessons.length}</span></p></div>
    <div class="row lh-right">
      <span id="lh-done">${lessonDone(id) ? `<span class="badge done">${icon("check", "ic sm")} Lesson complete</span>` : ""}</span>
      <div class="lnav" role="group" aria-label="Lessons">
        ${nb.prev ? `<a class="btn ghost icon-only" href="#/lesson/${nb.prev.id}/${firstOpenStep(nb.prev.id)}" title="Previous: ${esc(nb.prev.title)} (k)" aria-label="Previous lesson: ${esc(nb.prev.title)}" data-prev>${icon("chevL")}</a>` : `<span class="btn ghost icon-only" aria-disabled="true">${icon("chevL")}</span>`}
        <span class="lnav-n">${l.n}/${c.lessons.length}</span>
        ${nb.next ? `<a class="btn ghost icon-only" href="#/lesson/${nb.next.id}/${firstOpenStep(nb.next.id)}" title="Next: ${esc(nb.next.title)} (j)" aria-label="Next lesson: ${esc(nb.next.title)}" data-next>${icon("chevR")}</a>` : `<span class="btn ghost icon-only" aria-disabled="true">${icon("chevR")}</span>`}
      </div>
    </div>
  </header>
  <nav class="stepper" aria-label="Lesson steps" style="--cc:${c.color}">${STEP.map(([s, lab, ic], i) => stepLink(s, lab, ic, i)).join("")}
    <span class="stp-prog" aria-label="${stepsDone(id)} of 4 steps done"><i style="width:${stepsDone(id) * 25}%"></i></span></nav>
  <section class="lesson-body step-${step}">${body}</section>
  <nav class="nb" aria-label="Previous and next lesson">${navCard(nb.prev, "prev")}${navCard(nb.next, "next")}</nav>`;
  return { html, title: l.title, keepScroll: false, mount(root) {
    const off = mountStep(root);
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea, select, .CodeMirror, .theatre") || document.querySelector(".modal-back, .pal-back")) return;
      const k = "1234".indexOf(e.key);
      if (k >= 0 && step !== "quiz") { location.hash = `#/lesson/${id}/${STEP[k][0]}`; return; }
      if (e.key === "j" && nb.next) location.hash = `#/lesson/${nb.next.id}/${firstOpenStep(nb.next.id)}`;
      if (e.key === "k" && nb.prev) location.hash = `#/lesson/${nb.prev.id}/${firstOpenStep(nb.prev.id)}`;
    };
    document.addEventListener("keydown", onKey);
    return () => { off?.(); document.removeEventListener("keydown", onKey); };
  } };
}
function refreshNav(root) {
  root.querySelectorAll?.(".stepper .stp").forEach((a) => {
    const s = a.dataset.step, id = a.getAttribute("href").split("/")[2];
    const ok = stepDone(id, s);
    if (ok !== a.classList.contains("ok")) { a.classList.toggle("ok", ok); if (ok) { a.classList.add("pop"); setTimeout(() => a.classList.remove("pop"), 600); } a.querySelector("small").textContent = ok ? "Done" : a.querySelector("small").dataset.sub || "To do"; }
    const bar = root.querySelector(".stp-prog i"); if (bar) bar.style.width = stepsDone(id) * 25 + "%";
    const d = root.querySelector("#lh-done"); if (d) d.innerHTML = lessonDone(id) ? `<span class="badge done">${icon("check", "ic sm")} Lesson complete</span>` : "";
  });
}
