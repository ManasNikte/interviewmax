// The weekly plan: pace, study days, the week-by-week schedule, check-ins and a calendar file.
import { esc, icon, toast } from "../ui.js";
import { state, save, lessonDone, localDate, parseDate, mondayOf } from "../store.js";
import { plan, course, weekKey } from "../data.js";
import { checkIn, firstOpenStep, footer } from "./home.js";

const DAYS = [["Mon", 1], ["Tue", 2], ["Wed", 3], ["Thu", 4], ["Fri", 5], ["Sat", 6], ["Sun", 0]];
const fmt = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

export function planner() {
  if (!(state().courses || []).length) location.replace("#/choose");
  const S = state(), pl = plan(), P = S.plan;
  if (!pl.weeks.length) return { html: "" };
  const perSession = Math.ceil(P.perWeek / Math.max(1, P.days.length));
  const html = `
  <header class="page-head"><div><h1>Weekly plan</h1>
    <p class="sub" style="max-width:68ch">InterviewMax spreads the lessons of your courses (${S.courses.map((id) => esc(course(id)?.short || id)).join(", ")}) over weeks so you always know what “on track” means. <a href="#/choose">Change your courses</a></p></div>
    <div class="head-stat">${icon("week")}<div><b>${pl.weeks.length} weeks</b><span class="muted small">finishes ${fmt(pl.weeks.at(-1).to)}</span></div></div></header>
  <div class="plan-top">
    <section class="card">
      <div class="card-head"><h2>Your pace</h2></div>
      <div class="pace-grid">
        <div><div class="flabel" id="per-l">Lessons per week</div>
          <div class="seg-ctl" role="group" aria-labelledby="per-l">${[5, 7, 10, 15, 20].map((n) => `<button type="button" data-per="${n}" aria-pressed="${+P.perWeek === n}" class="${+P.perWeek === n ? "on" : ""}">${n}</button>`).join("")}</div>
          <div class="muted small" style="margin-top:6px" id="pl-len">${pl.weeks.length} weeks, finishes ${fmt(pl.weeks.at(-1).to)}</div></div>
        <label class="field">Plan starts (the Monday of that week)<input type="date" id="pl-start" value="${esc(P.start)}"></label>
        <div><div class="flabel" id="days-l">Study days</div>
          <div class="days" role="group" aria-labelledby="days-l">${DAYS.map(([n, v]) => `<label><input type="checkbox" value="${v}" ${P.days.includes(v) ? "checked" : ""}><span>${n}</span></label>`).join("")}</div></div>
        <div class="row" style="gap:12px;align-items:flex-start"><label class="field" style="flex:1">Minutes per session<input type="number" id="pl-min" min="15" max="240" step="5" value="${+P.minutes}"></label>
          <label class="field" style="flex:1">Start time<input type="text" id="pl-time" value="${esc(P.time)}" inputmode="numeric" pattern="[0-2][0-9]:[0-5][0-9]" placeholder="19:00"></label></div>
      </div>
    </section>
    <section class="card plan-track">
      <div class="card-head"><h2>Stay on track</h2></div>
      <div class="track-status ${pl.overdue.length ? "bad" : "ok"}">${icon(pl.overdue.length ? "alert" : "check")}<div><b>${pl.beforeStart ? `Your plan begins ${fmt(pl.weeks[0].from)}` : pl.finished ? "The plan's last week is over" : `Week ${pl.cur + 1}: ${pl.weekDone} of ${pl.week.lessons.length} lessons done`}</b><span>${pl.overdue.length ? `${pl.overdue.length} lesson${pl.overdue.length > 1 ? "s" : ""} overdue from earlier weeks.` : "Nothing overdue."}</span></div></div>
      <ul class="facts">
        <li>${icon("clock", "ic sm")}<span>Each study session is <b>${Math.round(+P.minutes)} minutes</b>. A lesson (video, exercises, assignment, code) takes about 45 to 75 minutes.</span></li>
        <li>${icon("week", "ic sm")}<span>At <b>${P.perWeek} lessons a week</b> on ${P.days.length} study day${P.days.length === 1 ? "" : "s"}, that is about ${perSession} lesson${perSession > 1 ? "s" : ""} a session.</span></li>
        <li>${icon("review", "ic sm")}<span>Lessons you finish come back for review after 3, 7 and 21 days.</span></li>
      </ul>
      <div class="row"><button type="button" class="btn primary" id="pl-ics">${icon("download")} Add study sessions to my calendar</button>${pl.cur >= 1 && !pl.finished ? `<button type="button" class="btn" id="pl-checkin">Check in on last week</button>` : ""}</div>
      <p class="muted small" style="margin:10px 0 0">Downloads an .ics file with a repeating event on your study days until the plan ends. Open it to add it to Apple, Google or Outlook Calendar.</p>
    </section>
  </div>
  <div class="sec-head"><h2>Week by week</h2></div>
  <ol class="weeks">${pl.weeks.map((w) => {
    const done = w.lessons.filter((l) => lessonDone(l.id)).length;
    const now = w.i === pl.cur; const past = w.i < pl.cur; const full = done === w.lessons.length;
    const rv = S.reviews[weekKey(w.from)];
    return `<li class="wk${now ? " now" : ""}${past ? " past" : ""}${full ? " full" : ""}${past && !full ? " late" : ""}">
      <div class="wk-dot" aria-hidden="true">${full ? icon("check", "ic sm") : w.i + 1}</div>
      <div class="wn">Week ${w.i + 1}${now ? ' <span class="now-l">this week</span>' : ""}<small>${fmt(w.from)} to ${fmt(w.to)}</small></div>
      <div class="wchips">${w.lessons.map((l) => `<a class="chipl${lessonDone(l.id) ? " done" : ""}" style="--cc:${course(l.course).color}" href="#/lesson/${l.id}/${firstOpenStep(l.id)}" title="${esc(course(l.course).short)}, lesson ${l.n}">${lessonDone(l.id) ? icon("check", "ic xs") : ""}${esc(l.title)}</a>`).join("")}</div>
      <div class="wk-p"><div class="pbar"><i style="width:${(done / w.lessons.length) * 100}%;background:${full ? "var(--good)" : past ? "var(--critical)" : "var(--accent)"}"></i></div><div class="muted small" style="margin-top:5px">${done}/${w.lessons.length}${rv && !rv.skipped ? ` · checked in (${+rv.confidence}/5)` : ""}</div></div>
    </li>`;
  }).join("")}</ol>
  ${Object.keys(S.reviews).length ? `<div class="sec-head"><h2>Check-ins</h2></div><div class="grid g2">${Object.entries(S.reviews).sort((a, b) => (a[0] < b[0] ? 1 : -1)).filter(([, r]) => !r.skipped).map(([k, r]) => `<div class="card checkin"><div class="row"><b>Week of ${fmt(parseDate(k))}</b><span class="spacer"></span><span class="badge">${+r.done}/${+r.planned} lessons</span><span class="conf-dots" title="Confidence ${+r.confidence} of 5" aria-label="Confidence ${+r.confidence} of 5">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= +r.confidence ? "on" : ""}"></i>`).join("")}</span></div>${r.well ? `<p style="margin:12px 0 4px"><b>Went well:</b> ${esc(r.well)}</p>` : ""}${r.hard ? `<p style="margin:4px 0 0"><b>Hard:</b> ${esc(r.hard)}</p>` : ""}</div>`).join("") || '<p class="muted">Only skipped check-ins so far.</p>'}</div>` : ""}
  ${footer()}`;

  return { html, title: "Weekly plan", mount(root) {
    const rerender = () => { const y = scrollY; root.innerHTML = planner().html; planner().mount(root); scrollTo(0, y); };
    root.querySelectorAll("[data-per]").forEach((b) => b.addEventListener("click", () => { S.plan.perWeek = +b.dataset.per; save(); rerender(); }));
    root.querySelector("#pl-start").addEventListener("change", (e) => { if (!e.target.value) return; S.plan.start = localDate(mondayOf(parseDate(e.target.value))); save(); rerender(); });
    root.querySelectorAll(".days input").forEach((x) => x.addEventListener("change", () => { const d = [...root.querySelectorAll(".days input:checked")].map((i) => +i.value); if (!d.length) { x.checked = true; toast("Keep at least one study day"); return; } S.plan.days = d; save(); rerender(); }));
    root.querySelector("#pl-min").addEventListener("change", (e) => { const v = Math.max(15, Math.min(240, +e.target.value || 60)); S.plan.minutes = v; save(); rerender(); });
    root.querySelector("#pl-time").addEventListener("change", (e) => { if (/^([01]\d|2[0-3]):[0-5]\d$/.test(e.target.value)) { S.plan.time = e.target.value; save(); toast("Start time saved"); } else { e.target.value = S.plan.time; toast("Use 24-hour time, like 19:00."); } });
    root.querySelector("#pl-ics").addEventListener("click", () => downloadIcs(pl));
    root.querySelector("#pl-checkin")?.addEventListener("click", () => checkIn(pl, weekKey(pl.weeks[pl.cur - 1].from)));
  } };
}

// RFC 5545: escape text values and fold lines longer than 75 octets
const icsText = (s) => String(s).replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
const fold = (line) => { const out = []; let cur = "", n = 0; for (const ch of line) { const b = new TextEncoder().encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ""; n = 0; } cur += ch; n += b; } out.push(cur); return out.join("\r\n "); };
function downloadIcs(pl) {
  const P = state().plan;
  const [hh, mm] = P.time.split(":").map(Number);
  const first = new Date(pl.weeks[0].from);
  const days = P.days.length ? P.days : [1, 2, 3, 4, 5];
  while (!days.includes(first.getDay())) first.setDate(first.getDate() + 1);
  first.setHours(hh, mm, 0, 0);
  const end = new Date(first.getTime() + P.minutes * 60000);
  const until = new Date(pl.weeks.at(-1).to); until.setHours(23, 59, 0, 0);
  const pad = (n) => String(n).padStart(2, "0");
  const loc = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const utc = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const BY = { 0: "SU", 1: "MO", 2: "TU", 3: "WE", 4: "TH", 5: "FR", 6: "SA" };
  const url = location.href.split("#")[0];
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//InterviewMax//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:im-${Date.now()}@interviewmax`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${loc(first)}`, `DTEND:${loc(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${days.map((d) => BY[d]).join(",")};UNTIL=${loc(until)}`,   // floating DTSTART → floating UNTIL (RFC 5545 3.3.10)
    "SUMMARY:InterviewMax: study session", fold(`DESCRIPTION:Open your dashboard and do the next lesson: ${icsText(url)}`),
    "BEGIN:VALARM", "TRIGGER:-PT10M", "ACTION:DISPLAY", "DESCRIPTION:Study session in 10 minutes", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "interviewmax-study-sessions.ics";
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Calendar file downloaded");
}
