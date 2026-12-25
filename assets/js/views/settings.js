// Settings: who is learning (with a progress summary), profile, theme, editor, videos, and your data (backup, restore, reset).
import { esc, toast, modal, icon } from "../ui.js";
import { state, save, exportJson, importJson, resetAll, localDate } from "../store.js";
import { footer, cmark } from "./home.js";
import { COURSES } from "../data.js";
import { mountAccountCard, drawAccount } from "./account.js";
import { current, renameCurrent } from "../session.js";

export function settings() {
  const S = state(), pr = S.profile;
  const html = `
  <header class="page-head"><div><h1>Settings</h1><p class="sub">${current()?.kind === "cloud" ? "Your progress is saved to your account." : "Your progress is saved in this browser, in your profile. Nothing is sent anywhere."}</p></div></header>
  <div id="st-account"></div>
  <div class="settings">
    <section class="card set-sec"><div class="set-h">${icon("home")}<div><h2>You</h2><p class="muted small">How the app greets you and how it looks.</p></div></div>
      <label class="field">Your name<input type="text" id="st-name" value="${esc(pr.name)}" maxlength="${current()?.kind === "local" ? 40 : 60}" autocomplete="given-name"></label>
      <div class="flabel" id="th-l" style="margin-top:16px">Theme</div>
      <div class="theme-pick" role="group" aria-labelledby="th-l">${[["system", "System", "monitor"], ["light", "Light", "sun"], ["dark", "Dark", "moon"]].map(([v, n, ic]) => `<button type="button" data-theme-v="${v}" aria-pressed="${pr.theme === v}" class="${pr.theme === v ? "on" : ""}"><span class="tp-prev tp-${v}"><i></i><i></i><i></i></span><span>${icon(ic, "ic sm")} ${n}</span></button>`).join("")}</div>
    </section>
    <section class="card set-sec"><div class="set-h">${icon("book")}<div><h2>Your courses</h2><p class="muted small">Your weekly plan is built from these.</p></div></div>
      ${(S.courses || []).length ? `<ul class="set-courses">${COURSES.filter((c) => S.courses.includes(c.id)).map((c) => `<li style="--cc:${c.color}"><span class="crow-dot" aria-hidden="true"></span><a href="#/course/${c.id}">${esc(c.title)}</a></li>`).join("")}</ul>` : `<p class="sub">No courses chosen yet.</p>`}
      <div class="row" style="margin-top:12px"><a class="btn" href="#/choose">${icon("plus")} Change your courses</a></div>
    </section>
    <section class="card set-sec"><div class="set-h">${icon("code")}<div><h2>Code editor</h2><p class="muted small">Defaults for the coding problems.</p></div></div>
      <label class="field">Default language<select id="st-lang"><option value="javascript" ${pr.lang === "javascript" ? "selected" : ""}>JavaScript</option><option value="python" ${pr.lang === "python" ? "selected" : ""}>Python 3</option></select></label>
      <label class="field" style="margin-top:12px">Font size<select id="st-font">${[12, 13, 14, 15, 16, 18].map((n) => `<option ${+pr.fontSize === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <p class="muted small" style="margin:12px 0 0">JavaScript runs in your browser. Python (Pyodide) and SQL (sql.js) download once from a CDN the first time you run them, then work from the browser cache.</p>
    </section>
    <section class="card set-sec"><div class="set-h">${icon("video")}<div><h2>Videos</h2><p class="muted small">Every lesson has its own 2 to 3 minute video.</p></div></div>
      <label class="switch"><input type="checkbox" id="st-next" ${pr.autoNext ? "checked" : ""}><span class="sw" aria-hidden="true"></span><span><b>Play all: go on to the next video</b><span class="muted small">On a course's Play all page, the next lesson's video starts a few seconds after one ends. A lesson's own Watch step always stops at the end.</span></span></label>
    </section>
    <section class="card set-sec"><div class="set-h">${icon("download")}<div><h2>Backup</h2><p class="muted small">${current()?.kind === "cloud" ? "A copy of your account's progress as a file." : "Your profile's progress lives in this browser."}</p></div></div>
      <p class="sub">Download a backup of ${esc(pr.name)}'s progress now and then, or to move to another computer. Restoring replaces ${esc(pr.name)}'s progress (other profiles are not touched).</p>
      <div class="row"><button type="button" class="btn primary" id="st-export">${icon("download")} Download backup</button><label class="btn" for="st-import" style="cursor:pointer" tabindex="0" id="st-import-l">${icon("upload")} Restore from backup</label><input type="file" id="st-import" accept="application/json,.json" hidden></div>
    </section>
    <section class="card set-sec danger-zone"><div class="set-h">${icon("alert")}<div><h2>Start over</h2><p class="muted small">This cannot be undone.</p></div></div>
      <p class="sub">Clears every lesson, quiz, assignment, code attempt and check-in of ${esc(pr.name)}${current()?.kind === "cloud" ? ", in your account too" : ""}. Other profiles are not touched.</p>
      <button type="button" class="btn danger" id="st-reset">Reset all progress</button>
    </section>
  </div>
  <section class="card about"><img src="assets/favicon.svg" alt="" width="40" height="40"><div><h2>About</h2>
    <p class="sub" style="margin:0">InterviewMax teaches interview-grade engineering with a short narrated 3D video per lesson (three.js scenes, Kokoro voice), exercises, assignments and tested coding problems. Built by <a href="https://www.linkedin.com/in/manasnikte" target="_blank" rel="noopener noreferrer">Manas Nikte</a>, the same way as Job Autopilot. Source: <a href="https://github.com/ManasNikte/interviewmax" target="_blank" rel="noopener noreferrer">github.com/ManasNikte/interviewmax</a>.</p></div>
  </section>
  ${footer()}`;
  return { html, title: "Settings", mount(root) {
    root.querySelector("#st-name").addEventListener("change", async (e) => {
      try { await renameCurrent(e.target.value); drawAccount(); toast("Name saved"); } catch (err) { toast(err.message, "bad"); e.target.value = pr.name; }
    });
    root.querySelectorAll("[data-theme-v]").forEach((b) => b.addEventListener("click", () => {
      pr.theme = b.dataset.themeV; save(); document.documentElement.dataset.theme = pr.theme;
      root.querySelectorAll("[data-theme-v]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
    }));
    root.querySelector("#st-import-l").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); root.querySelector("#st-import").click(); } });
    root.querySelector("#st-next").addEventListener("change", (e) => { pr.autoNext = e.target.checked; save(); toast(e.target.checked ? "Play all goes on to the next video" : "Play all stops after each video"); });
    root.querySelector("#st-lang").addEventListener("change", (e) => { pr.lang = e.target.value; save(); toast("Default language saved"); });
    root.querySelector("#st-font").addEventListener("change", (e) => { pr.fontSize = +e.target.value; save(); toast("Font size saved"); });
    root.querySelector("#st-export").addEventListener("click", () => {
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([exportJson()], { type: "application/json" }));
      a.download = `interviewmax-${pr.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "backup"}-${localDate(new Date())}.json`; document.body.appendChild(a); a.click(); a.remove();
      toast("Backup downloaded");
    });
    root.querySelector("#st-import").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const name = pr.name; importJson(await f.text()); state().profile.name = name; save(); document.documentElement.dataset.theme = state().profile.theme; toast("Backup restored"); location.hash = "#/"; }
      catch (err) { toast(err.message || "That file could not be read.", "bad"); }
      e.target.value = "";
    });
    root.querySelector("#st-reset").addEventListener("click", () => modal(`<h2>Reset all progress?</h2><p class="sub">This clears all of ${esc(pr.name)}'s progress and cannot be undone. Download a backup first if you might want it back.</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-x>Cancel</button><button class="btn danger" data-y>Reset everything</button></div>`,
      (m, close) => { m.querySelector("[data-x]").onclick = close; m.querySelector("[data-y]").onclick = () => { resetAll(); close(); toast("Progress reset"); location.hash = "#/"; }; }));
    return mountAccountCard(root.querySelector("#st-account"));
  } };
}
