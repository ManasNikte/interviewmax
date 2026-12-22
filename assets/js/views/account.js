// Account: sign in / sign up for cloud sync, the sidebar account chip and the Settings card.
import { esc, icon, modal, toast } from "../ui.js";
import { state, save } from "../store.js";
import { info, onStatus, signIn, signUp, magicLink, signOut, syncNow, saveProfile } from "../cloud.js";

const STATUS = { off: "Saved on this device", "signed-out": "Not signed in", syncing: "Syncing", synced: "Synced", error: "Sync paused" };
const initial = (s) => (String(s || "?").trim()[0] || "?").toUpperCase();

export function openAuth(mode = "in") {
  modal(`<h2>${mode === "up" ? "Create your account" : "Sign in"}</h2>
    <p class="muted small">Your courses and progress are saved to your account and follow you to any device.</p>
    <form id="au-f" class="auth-form" novalidate>
      ${mode === "up" ? `<label class="field">Name<input id="au-name" type="text" autocomplete="name" maxlength="60" value="${esc(state().profile.name === "Manas" ? "" : state().profile.name)}" required></label>` : ""}
      <label class="field">Email<input id="au-email" type="email" autocomplete="email" required></label>
      <label class="field">Password<input id="au-pw" type="password" autocomplete="${mode === "up" ? "new-password" : "current-password"}" minlength="8" required></label>
      <p class="auth-msg small" id="au-msg" role="alert"></p>
      <div class="row"><button class="btn primary" type="submit">${mode === "up" ? "Create account" : "Sign in"}</button>
        ${mode === "in" ? `<button class="btn" type="button" id="au-link">Email me a sign-in link</button>` : ""}</div>
      <p class="small muted">${mode === "up" ? `Have an account? <a href="#" id="au-sw">Sign in</a>` : `New here? <a href="#" id="au-sw">Create an account</a>`}</p>
    </form>`, (box, close) => {
    const msg = box.querySelector("#au-msg"), f = box.querySelector("#au-f");
    const val = (id) => box.querySelector(id)?.value.trim() || "";
    const busy = (b) => f.querySelectorAll("button").forEach((x) => { x.disabled = b; });
    box.querySelector("#au-sw").onclick = (e) => { e.preventDefault(); close(); openAuth(mode === "up" ? "in" : "up"); };
    box.querySelector("#au-link")?.addEventListener("click", async () => {
      if (!val("#au-email")) { msg.textContent = "Enter your email first."; return; }
      busy(true); try { await magicLink(val("#au-email")); msg.textContent = "Check your inbox for a sign-in link."; } catch (e) { msg.textContent = e.message; } busy(false);
    });
    f.onsubmit = async (e) => {
      e.preventDefault(); msg.textContent = "";
      if (!f.checkValidity()) { msg.textContent = mode === "up" ? "Add your name, a valid email and a password of 8 or more characters." : "Enter your email and password."; return; }
      busy(true);
      try {
        if (mode === "up") {
          const name = val("#au-name"); state().profile.name = name; save();
          const r = await signUp(val("#au-email"), box.querySelector("#au-pw").value, name);
          if (r.needsConfirm) { msg.textContent = "Account created. Confirm your email from the link we sent, then sign in."; busy(false); return; }
        } else await signIn(val("#au-email"), box.querySelector("#au-pw").value);
        close(); toast("Signed in. Your progress is syncing.");
      } catch (err) { msg.textContent = err.message; busy(false); }
    };
    box.querySelector(mode === "up" ? "#au-name" : "#au-email").focus();
  });
}

// the chip in the sidebar footer
export function mountSidebarAccount(el) {
  if (!el) return;
  const draw = () => {
    const i = info();
    if (!i.configured) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = i.user
      ? `<a href="#/settings" class="sb-acct"><span class="avatar" aria-hidden="true">${esc(initial(state().profile.name))}</span><span><b>${esc(state().profile.name)}</b><span class="muted small">${STATUS[i.status] || ""}</span></span></a>`
      : `<button type="button" class="btn sb-signin">${icon("lock")} Sign in to sync</button>`;
    el.querySelector(".sb-signin")?.addEventListener("click", () => openAuth("in"));
  };
  onStatus(draw); draw();
}

// the card at the top of Settings
export function mountAccountCard(el) {
  if (!el) return () => {};
  const draw = () => {
    const i = info();
    if (!i.configured) {
      el.innerHTML = `<section class="card set-sec"><div class="set-h">${icon("lock")}<div><h2>Account and sync</h2><p class="muted small">Not set up on this copy of the site.</p></div></div>
        <p class="sub">Progress is saved in this browser. To sync accounts, courses and progress across devices, connect a free Supabase project: run <code>docs/supabase.sql</code> and put its URL and anon key in <code>assets/js/config.js</code>.</p></section>`;
      return;
    }
    el.innerHTML = i.user
      ? `<section class="card set-sec"><div class="set-h">${icon("lock")}<div><h2>Account and sync</h2><p class="muted small">${esc(STATUS[i.status] || "")}${i.error ? `: ${esc(i.error)}` : ""}</p></div></div>
          <p class="sub">Signed in as <b>${esc(i.user.email || "")}</b>. Your profile, courses and progress are saved to your account.</p>
          <div class="row"><button type="button" class="btn" id="ac-sync">${icon("reset")} Sync now</button><button type="button" class="btn" id="ac-out">Sign out</button></div></section>`
      : `<section class="card set-sec"><div class="set-h">${icon("lock")}<div><h2>Account and sync</h2><p class="muted small">Not signed in</p></div></div>
          <p class="sub">Sign in to keep your courses and progress in the cloud and pick up on any device. Progress you've made here is merged into your account.</p>
          <div class="row"><button type="button" class="btn primary" id="ac-in">Sign in</button><button type="button" class="btn" id="ac-up">Create account</button></div></section>`;
    el.querySelector("#ac-in")?.addEventListener("click", () => openAuth("in"));
    el.querySelector("#ac-up")?.addEventListener("click", () => openAuth("up"));
    el.querySelector("#ac-sync")?.addEventListener("click", async () => { await syncNow(); toast(info().status === "synced" ? "Synced" : "Sync paused: " + info().error, info().status === "synced" ? "good" : "bad"); });
    el.querySelector("#ac-out")?.addEventListener("click", async () => { await signOut(); toast("Signed out. Progress stays on this device."); });
  };
  draw();
  return onStatus(draw);
}
export { saveProfile };
