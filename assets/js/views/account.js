// Who is learning, in the chrome: the sidebar chip (name, sync state, switch / sign out), the phone top-bar avatar,
// and the "Who's learning" card at the top of Settings with a progress summary.
import { esc, icon, toast } from "../ui.js";
import { state, summary } from "../store.js";
import { info, onStatus, syncNow } from "../cloud.js";
import { current, mode, avatar, switchProfile, signOutNow, profiles } from "../session.js";
import { allLessons, allProblems, COURSES } from "../data.js";
import { lessonDone, parseDate } from "../store.js";

const STATUS = { off: "Saved on this device", "signed-out": "Not signed in", syncing: "Syncing", synced: "Synced", error: "Sync paused" };
const idOf = (w) => (w.kind === "local" ? w.id : w.user.id);
const subline = (w) => (w.kind === "local" ? "Local profile" : STATUS[info().status] || "");

let sb = null, tb = null;
export function drawAccount() {
  const w = current();
  if (sb) {
    sb.hidden = !w;
    sb.innerHTML = w ? `<div class="sb-acct-row"><a href="#/settings" class="sb-acct" title="Settings: ${esc(state().profile.name)}">${avatar(state().profile.name, idOf(w))}<span><b>${esc(state().profile.name)}</b><span class="muted small">${esc(subline(w))}</span></span></a>
      <button type="button" class="sb-icon" id="sb-switch" title="${w.kind === "local" ? "Switch profile" : "Sign out"}" aria-label="${w.kind === "local" ? "Switch profile" : "Sign out"}">${icon(w.kind === "local" ? "users" : "logout")}</button></div>` : "";
    sb.querySelector("#sb-switch")?.addEventListener("click", () => (w.kind === "local" ? switchProfile() : signOutNow()));
  }
  if (tb) {
    tb.hidden = !w;
    if (w) { tb.innerHTML = avatar(state().profile.name, idOf(w)); tb.title = `${state().profile.name}: settings`; tb.setAttribute("aria-label", `${state().profile.name}: settings and ${w.kind === "local" ? "profiles" : "account"}`); }
  }
}
export function mountSidebarAccount(sbEl, tbEl) {
  sb = sbEl; tb = tbEl;
  onStatus(drawAccount);
  drawAccount();
}

// the card at the top of Settings
export function mountAccountCard(el) {
  if (!el) return () => {};
  const draw = () => {
    const w = current(); if (!w) { el.innerHTML = ""; return; }
    const S = state(), s = summary(S, allLessons().map((l) => l.id));
    const solved = allProblems().filter((p) => S.problems[p.id]?.solvedAt).length;
    const total = allLessons().length;
    const perCourse = COURSES.map((c) => ({ c, d: (c.lessons || []).filter((l) => lessonDone(l.id)).length, n: (c.lessons || []).length })).filter((x) => x.d);
    const i = info();
    const who = w.kind === "local"
      ? `<p class="sub">This is <b>${esc(S.profile.name)}</b>'s local profile. Progress is saved in this browser only${profiles().length > 2 ? `, separately from the other ${profiles().length - 1} profiles here` : profiles().length === 2 ? ", separately from the other profile here" : ""}.</p>`
      : `<p class="sub">Signed in as <b>${esc(w.user.email || S.profile.name)}</b>. Your progress is saved to your account${i.status === "error" ? `, but syncing is paused: ${esc(i.error)}` : " and follows you to any device"}.</p>`;
    el.innerHTML = `<section class="card set-sec acct-card"><div class="acct-top">${avatar(S.profile.name, idOf(w), "avatar lg")}<div><h2>${esc(S.profile.name)}</h2><p class="muted small">${w.kind === "local" ? "Local profile on this browser" : esc(STATUS[i.status] || "")}</p></div>
        <span class="spacer"></span><div class="row">${w.kind === "cloud" ? `<button type="button" class="btn" id="ac-sync">${icon("reset")} Sync now</button><button type="button" class="btn" id="ac-out">${icon("logout")} Sign out</button><button type="button" class="btn" id="ac-out-all" title="Ends every session of this account, on every device">${icon("lock")} Sign out everywhere</button>` : `<button type="button" class="btn" id="ac-switch">${icon("users")} Switch or manage profiles</button>`}</div></div>
      ${who}
      <dl class="acct-stats">
        <div><dt>Lessons done</dt><dd>${s.lessons}<span>/${total}</span></dd></div>
        <div><dt>Videos watched</dt><dd>${s.videos}</dd></div>
        <div><dt>Exercises passed</dt><dd>${s.quizzes}</dd></div>
        <div><dt>Assignments</dt><dd>${s.assignments}</dd></div>
        <div><dt>Problems solved</dt><dd>${solved}<span>/${allProblems().length}</span></dd></div>
        <div><dt>Active days</dt><dd>${s.activeDays}</dd></div>
      </dl>
      ${perCourse.length ? `<ul class="acct-courses">${perCourse.map(({ c, d, n }) => `<li style="--cc:${c.color}"><span>${esc(c.short)}</span><span class="pbar"><i style="width:${(d / n) * 100}%"></i></span><span class="tnum muted small">${d}/${n}</span></li>`).join("")}</ul>` : `<p class="muted small" style="margin:0">No lessons finished yet${s.lastActive ? `; last studied ${esc(parseDate(s.lastActive).toLocaleDateString(undefined, { month: "short", day: "numeric" }))}` : ""}.</p>`}
    </section>`;
    el.querySelector("#ac-switch")?.addEventListener("click", () => switchProfile());
    el.querySelector("#ac-out")?.addEventListener("click", () => signOutNow());
    el.querySelector("#ac-out-all")?.addEventListener("click", () => { if (confirm("Sign out of this account on every device, this one included?")) signOutNow(true); });
    el.querySelector("#ac-sync")?.addEventListener("click", async () => { await syncNow(); toast(info().status === "synced" ? "Synced" : "Sync paused: " + info().error, info().status === "synced" ? "good" : "bad"); });
  };
  draw();
  return onStatus(draw);
}
export { mode };
