// Dashboard ("This week"): the next lesson, the week day by day, courses, reviews and study activity.
import { esc, icon, ring, miniRing, pct, modal, toast, fmtTime, modKey } from "../ui.js";
import { hairline } from "../hairline.js";
import { chooseCourses } from "./courses.js";
import { state, save, lessonDone, stepDone, stepsDone, STEPS, streak, localDate } from "../store.js";
import { COURSES, course, plan, nextLesson, allLessons, allProblems, weekKey } from "../data.js";

// spaced review: due 3, 7 and 21 days after the lesson was finished (counted from the last review)
export function reviewDue(x) {
  if (!x?.completedAt) return false;
  const r = x.reviews || 0; if (r >= 3) return false;
  const since = (Date.now() - (x.reviewedAt || x.completedAt)) / 864e5;
  return since >= [3, 4, 14][r];
}
export const firstOpenStep = (id) => STEPS.find((s) => !stepDone(id, s)) || "video";
export const STEP_NAMES = { video: "Watch", quiz: "Exercises", assignment: "Assignment", code: "Code" };
export const stepDots = (id) => `<span class="steps" role="img" aria-label="${stepsDone(id)} of 4 steps done" title="${STEPS.map((s) => `${STEP_NAMES[s]}: ${stepDone(id, s) ? "done" : "to do"}`).join(", ")}">${STEPS.map((s) => `<i class="${stepDone(id, s) ? "on" : ""}"></i>`).join("")}</span>`;
export const footer = () => `<footer class="site"><span class="foot-brand"><img src="assets/favicon.svg" alt="" width="16" height="16"><span>InterviewMax</span><span>Built by <a href="https://www.linkedin.com/in/manasnikte" target="_blank" rel="noopener noreferrer">Manas Nikte</a></span></span><span class="foot-links"><a href="https://github.com/ManasNikte" target="_blank" rel="noopener noreferrer">GitHub</a><a href="https://www.linkedin.com/in/manasnikte" target="_blank" rel="noopener noreferrer">LinkedIn</a><a href="#" data-shortcuts>Shortcuts <kbd>?</kbd></a></span></footer>`;
export const img = (src, cls = "", alt = "") => `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" data-fallback="assets/poster-missing.svg">`;
// a course mark: small colour square + short name (identity, not decoration)
export const cmark = (c) => `<span class="cmark" style="--cc:${c.color}"><i aria-hidden="true"></i>${esc(c.short)}</span>`;
const dayName = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// spread a week's lessons over its study days, in order (the plan itself is weekly; this is a suggestion per day)
export function weekDays(w, days) {
  const study = [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d));
  const per = Math.ceil(w.lessons.length / Math.max(1, study.length));
  return DOW.map((name, i) => {
    const d = new Date(w.from); d.setDate(d.getDate() + i);
    const k = study.indexOf(d.getDay());
    return { name, d, study: k >= 0, lessons: k >= 0 ? w.lessons.slice(k * per, (k + 1) * per) : [] };
  });
}
// longest run of consecutive active days
function bestStreak(act) {
  const days = Object.keys(act).filter((k) => act[k] > 0).sort();
  let best = 0, run = 0, prev = null;
  for (const k of days) {
    const d = new Date(k + "T12:00:00");
    run = prev && Math.round((d - prev) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d;
  }
  return best;
}

export function home() {
  if (!(state().courses || []).length) return chooseCourses(true);   // a new learner picks their courses first
  const S = state(), pl = plan(), nx = nextLesson();
  const lessons = allLessons(), probs = allProblems();
  const solved = probs.filter((p) => S.problems[p.id]?.solvedAt).length;
  const quizzes = lessons.map((l) => S.lessons[l.id]?.quiz).filter((q) => q && q.of);
  const acc = quizzes.length ? Math.round((quizzes.reduce((a, q) => a + (q.first ?? q.best), 0) / quizzes.reduce((a, q) => a + q.of, 0)) * 100) : null;
  const wk = pl.week, today = new Date(); today.setHours(0, 0, 0, 0);
  const st = streak();
  const title = pl.beforeStart ? "Before your plan" : pl.finished ? "Plan complete" : `Week ${pl.cur + 1} of ${pl.weeks.length}`;
  const due = lessons.filter((l) => reviewDue(S.lessons[l.id]));
  const nc = nx && course(nx.course);
  const prevWeek = pl.cur >= 1 && !pl.beforeStart ? pl.weeks[Math.min(pl.cur, pl.weeks.length) - 1] : null;
  const prevDone = prevWeek ? prevWeek.lessons.filter((l) => lessonDone(l.id)).length : null;

  // ---------- hero: the one next thing ----------
  const heroSteps = nx ? STEPS.map((s) => {
    const done = stepDone(nx.id, s), cur = !done && s === firstOpenStep(nx.id);
    return `<li class="${done ? "done" : cur ? "cur" : ""}"><i></i><span>${STEP_NAMES[s]}</span><span class="sr">${done ? "done" : cur ? "next" : "to do"}</span></li>`;
  }).join("") : "";
  const hero = nx ? `
  <section class="hero" style="--cc:${nc.color}" aria-labelledby="hero-t">
    <a class="hero-art" href="#/lesson/${nx.id}/${firstOpenStep(nx.id)}" tabindex="-1" aria-hidden="true">
      ${img(nx.poster)}
      <span class="hero-play">${icon("play")}</span>
      <span class="hero-dur">${nx.duration ? fmtTime(nx.duration) : "Video soon"}</span>
    </a>
    <div class="hero-body">
      <h2 class="hero-title" id="hero-t">${esc(nx.title)}</h2>
      <p class="kicker after">${cmark(nc)}<span>lesson ${nx.n} of ${nc.lessons.length}</span></p>
      <p class="hero-sum">${esc(nx.summary || nx.transcript?.slice(0, 200) || "")}</p>
      <ol class="hero-steps" aria-label="${stepsDone(nx.id)} of 4 steps done">${heroSteps}</ol>
      <div class="row hero-cta">
        <a class="btn primary lg" href="#/lesson/${nx.id}/${firstOpenStep(nx.id)}">${icon("play")} ${stepsDone(nx.id) ? `Continue with ${STEP_NAMES[firstOpenStep(nx.id)].toLowerCase()}` : "Start lesson"}</a>
        <a class="btn ghost" href="#/course/${nc.id}">View course</a>
      </div>
    </div>
  </section>` : `
  <section class="hero hero-done"><div class="hero-body">${hairline("summit")}<h2 class="hero-title">Every lesson is complete</h2><p class="hero-sum">Keep the skills warm: retake reviews as they come due, and solve problems in your other language.</p><div class="row"><a class="btn primary lg" href="#/practice">Open problems</a></div></div></section>`;

  // ---------- this week: goal ----------
  const left = wk ? wk.lessons.length - pl.weekDone : 0;
  const upNext = wk ? wk.lessons.filter((l) => !lessonDone(l.id) && (!nx || l.id !== nx.id)).slice(0, 3) : [];
  const goal = wk ? `
  <section class="card goal" aria-labelledby="goal-h">
    <div class="goal-top">${ring(pl.weekDone, wk.lessons.length, "var(--accent)", "lessons done this week")}
      <div><h2 class="goal-h" id="goal-h">${pl.weekDone >= wk.lessons.length ? "Week goal reached" : `${left} lesson${left === 1 ? "" : "s"} to go`}</h2>
      <p class="muted small">${pl.beforeStart ? `Starts ${dayName(wk.from)}` : `By ${wk.to.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}`}</p>
      ${prevDone !== null ? `<p class="muted small">Last week: ${prevDone} of ${prevWeek.lessons.length}</p>` : ""}</div></div>
    ${upNext.length ? `<div class="goal-next"><p class="label">Then</p>${upNext.map((l) => `<a href="#/lesson/${l.id}/${firstOpenStep(l.id)}"><span>${esc(l.title)}</span>${cmark(course(l.course))}</a>`).join("")}</div>` : ""}
    <dl class="goal-stats">
      <div><dt>Streak</dt><dd>${st} day${st === 1 ? "" : "s"}</dd></div>
      <div><dt>First-try quiz</dt><dd>${acc === null ? "None yet" : acc + "%"}</dd></div>
      <div><dt>Lessons</dt><dd>${pl.done}/${pl.total}</dd></div>
      <div><dt>Problems</dt><dd>${solved}/${probs.length}</dd></div>
    </dl>
  </section>` : "";

  // ---------- the week, day by day ----------
  const days = wk ? weekDays(wk, S.plan.days) : [];
  const strip = wk ? `
  <section class="card week" aria-labelledby="wk-h">
    <div class="card-head"><h2 id="wk-h">Week ${wk.i + 1}, day by day</h2><span class="muted small">${dayName(wk.from)} to ${dayName(wk.to)}</span><span class="spacer"></span><a class="btn ghost small" href="#/planner">Open plan</a></div>
    <div class="days-strip">${days.map((d) => {
      const isToday = +d.d === +today, past = d.d < today;
      const done = d.lessons.filter((l) => lessonDone(l.id)).length, behind = past && done < d.lessons.length;
      return `<div class="day${isToday ? " today" : ""}${d.study ? "" : " rest"}${behind ? " behind" : ""}">
        <p class="day-h"><span>${d.name}</span> <b>${d.d.getDate()}</b>${isToday ? '<span class="sr"> (today)</span>' : ""}</p>
        <p class="day-n">${d.study ? `${done} of ${d.lessons.length} done${behind ? ", behind" : ""}` : "Rest"}</p>
        <div class="day-ls">${d.lessons.map((l) => { const c = course(l.course); return `<a class="dl${lessonDone(l.id) ? " done" : ""}" href="#/lesson/${l.id}/${firstOpenStep(l.id)}" style="--cc:${c.color}" title="${esc(c.short)}: ${esc(l.title)}">${lessonDone(l.id) ? icon("check", "ic sm") : `<i aria-hidden="true"></i>`}<span>${esc(l.title)}</span>${lessonDone(l.id) ? '<span class="sr"> (done)</span>' : ""}</a>`; }).join("")}</div>
      </div>`;
    }).join("")}</div>
  </section>` : "";

  // ---------- my courses: the ones this learner chose (all courses are a click away) ----------
  const mine = COURSES.filter((c) => (S.courses || []).includes(c.id));
  const others = COURSES.filter((c) => !(S.courses || []).includes(c.id) && (c.lessons || []).length).length;
  const coursesHtml = `
  <section class="card clist" aria-labelledby="co-h">
    <div class="card-head"><h2 id="co-h">My courses</h2><span class="spacer"></span><a class="btn ghost small" href="#/choose">Change</a></div>
    <ul class="crows">${mine.map((c) => {
      const d = (c.lessons || []).filter((l) => lessonDone(l.id)).length, n = (c.lessons || []).length;
      const nxt = (c.lessons || []).find((l) => !lessonDone(l.id));
      return `<li><a class="crow" href="#/course/${c.id}" style="--cc:${c.color}">
        <span class="crow-dot" aria-hidden="true"></span>
        <span class="crow-t"><b>${esc(c.title)}</b><span class="muted small">${nxt ? `Next: ${esc(nxt.title)}` : "Complete"}</span></span>
        <span class="crow-bar"><span class="pbar"><i style="width:${pct(d, n)}%"></i></span></span>
        <span class="crow-n" aria-label="${d} of ${n} lessons done">${d}/${n}</span></a></li>`;
    }).join("")}</ul>
    ${others ? `<a class="clist-more" href="#/courses">${icon("plus", "ic sm")} Browse ${others} more course${others === 1 ? "" : "s"}</a>` : ""}
  </section>`;

  // ---------- reviews ----------
  const reviews = `
  <section class="card" aria-labelledby="rv-h">
    <div class="card-head"><h2 id="rv-h">Reviews due</h2>${due.length ? `<span class="count">${due.length}</span>` : ""}</div>
    ${due.length ? `<p class="muted small" style="margin:0 0 8px">Retake these quizzes to lock the ideas in. Lessons come back 3, 7 and 21 days after you finish them.</p><ul class="rlist">${due.slice(0, 5).map((l) => { const c = course(l.course); return `<li><a class="rrow" href="#/lesson/${l.id}/quiz">${img(l.poster)}<span class="t"><b>${esc(l.title)}</b><span class="muted small">${cmark(c)} review ${(S.lessons[l.id].reviews || 0) + 1} of 3</span></span><span class="btn small">Review</span></a></li>`; }).join("")}</ul>${due.length > 5 ? `<p class="muted small" style="margin-top:8px">And ${due.length - 5} more</p>` : ""}`
    : `<div class="mini-empty">${hairline("stack")}<div><b>Nothing to review right now</b><span>Finished lessons come back here 3, 7 and 21 days later, so the ideas stick.</span></div></div>`}
  </section>`;

  // ---------- activity heatmap: last 16 weeks, columns are weeks (Mon at top) ----------
  const WEEKS = 16;
  const start = new Date(today); start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7);
  const cells = []; let active = 0;
  for (let i = 0; i < WEEKS * 7; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const n = d > today ? -1 : S.activity[localDate(d)] || 0;
    if (n > 0) active++;
    cells.push({ d, n });
  }
  const lvl = (n) => (n < 0 ? "fut" : n === 0 ? "" : n < 3 ? "l1" : n < 6 ? "l2" : n < 12 ? "l3" : "l4");
  const months = []; for (let w = 0; w < WEEKS; w++) { const d = cells[w * 7].d; const m = d.toLocaleDateString(undefined, { month: "short" }); if (w === 0 || d.getDate() <= 7) months.push(`<span style="grid-column:${w + 2}">${m}</span>`); }
  const heat = `
  <section class="card" aria-labelledby="ac-h">
    <div class="card-head"><h2 id="ac-h">Study activity</h2><span class="spacer"></span><span class="muted small">Last 16 weeks</span></div>
    <div class="heat-wrap">
      <div class="heat-months" aria-hidden="true">${months.join("")}</div>
      <div class="heat" role="img" aria-label="${active} active days in the last 16 weeks">${["Mon", "", "Wed", "", "Fri", "", ""].map((d) => `<b aria-hidden="true">${d}</b>`).join("")}${cells.map((c) => `<i class="${lvl(c.n)}${+c.d === +today ? " now" : ""}" title="${c.n < 0 ? "" : `${c.d.toDateString()}: ${c.n ? c.n + " study action" + (c.n === 1 ? "" : "s") : "no study"}`}"></i>`).join("")}</div>
    </div>
    <div class="heat-foot"><dl class="hstats"><div><dt>Streak</dt><dd>${st}</dd></div><div><dt>Best</dt><dd>${bestStreak(S.activity)}</dd></div><div><dt>Active days</dt><dd>${active}</dd></div></dl>
      <span class="legend" aria-hidden="true">Less <i></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> More</span></div>
  </section>`;

  const html = `
  <header class="page-head">
    <div><h1>${title}</h1><p class="sub"><span>${today.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span>${pl.beforeStart ? `<span>Starts ${dayName(pl.weeks[0].from)}</span>` : pl.finished ? "" : `<span class="state ${pl.overdue.length ? "bad" : "ok"}">${pl.overdue.length ? `${pl.overdue.length} overdue` : "On track"}</span>`}</p></div>
    <div class="row head-actions"><span class="streak" title="Days in a row with study activity">${icon("flame")} ${st}-day streak</span>
</div>
  </header>
  ${pl.overdue.length ? `<div class="overdue" role="alert">
    ${icon("alert")}
    <div class="od-text"><b>${pl.overdue.length} lesson${pl.overdue.length > 1 ? "s" : ""} from earlier weeks ${pl.overdue.length > 1 ? "are" : "is"} still open</b><span>${pl.overdue.slice(0, 3).map((l) => esc(l.title)).join(", ")}${pl.overdue.length > 3 ? ` and ${pl.overdue.length - 3} more` : ""}. Finish them first, or slow your pace in the weekly plan.</span></div>
    <a class="btn" href="#/lesson/${pl.overdue[0].id}/${firstOpenStep(pl.overdue[0].id)}">Catch up</a></div>` : ""}
  <div class="dash-top">${hero}${goal}</div>
  ${strip}
  <div class="dash-bottom"><div class="dash-side">${coursesHtml}${heat}</div><div class="dash-side">${reviews}</div></div>
  ${footer()}`;

  return { html, title: "This week", mount() {
    // weekly check-in: once a new week starts, ask about the last one
    let t;
    if (pl.cur >= 1 && !pl.finished) {
      const lastKey = weekKey(pl.weeks[pl.cur - 1].from);
      if (!S.reviews[lastKey]) t = setTimeout(() => checkIn(pl, lastKey), 400);
    }
    return () => clearTimeout(t);
  } };
}

export function checkIn(pl, key) {
  const w = pl.weeks.find((x) => weekKey(x.from) === key) || pl.weeks[Math.max(0, pl.cur - 1)];
  const done = w.lessons.filter((l) => lessonDone(l.id)).length;
  modal(`<h2>Week ${w.i + 1} check-in</h2>
    <p class="sub">You finished <b>${done} of ${w.lessons.length}</b> planned lessons. Two minutes of reflection keeps the plan honest.</p>
    <label class="field" style="margin-top:16px">What went well?<textarea id="ci-well" rows="2"></textarea></label>
    <label class="field" style="margin-top:12px">What was hard, or got in the way?<textarea id="ci-hard" rows="2"></textarea></label>
    <div class="field" style="margin-top:12px"><span id="ci-conf-l">How confident do you feel about last week's topics?</span>
      <div class="conf" role="radiogroup" aria-labelledby="ci-conf-l">${[["1", "Lost"], ["2", "Shaky"], ["3", "Okay"], ["4", "Solid"], ["5", "Could teach it"]].map(([v, n]) => `<label><input type="radio" name="ci-conf" value="${v}" ${v === "3" ? "checked" : ""}><span><b>${v}</b>${n}</span></label>`).join("")}</div></div>
    <div class="row" style="justify-content:flex-end;margin-top:20px"><button class="btn ghost" data-skip>Skip</button><button class="btn primary" data-save>Save check-in</button></div>`,
  (m, close) => {
    const store = (skipped) => { state().reviews[key] = { well: m.querySelector("#ci-well").value, hard: m.querySelector("#ci-hard").value, confidence: +(m.querySelector('[name="ci-conf"]:checked')?.value || 3), done, planned: w.lessons.length, skipped, at: Date.now() }; save(); close(); if (!skipped) toast("Check-in saved"); };
    m.querySelector("[data-skip]").onclick = () => store(true);
    m.querySelector("[data-save]").onclick = () => store(false);
  });
}
