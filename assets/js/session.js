// Who is learning. Two modes, picked by assets/js/config.js:
// - Accounts (Supabase configured): the app opens on a sign-in / sign-up screen. Each account's progress is cached
//   in this browser under "im.u.<user id>" and synced to that account's own rows (assets/js/cloud.js).
// - Local profiles (not configured): a "Who's learning?" screen. Each profile (a name and an optional 4-digit PIN)
//   has its own record "im.p.<profile id>"; the list lives in "im.profiles". Everything stays in this browser.
// Exactly one record is open at a time (store.openRecord); switching closes it first, so progress never mixes.
import { esc, icon, modal, toast } from "./ui.js";
import { openRecord, closeRecord, peekRecord, LEGACY_KEY, state, save, replaceState, summary } from "./store.js";
import * as cloud from "./cloud.js";
import { mountCaptcha } from "./captcha.js";

const IDX = "im.profiles", CUR = "im.profile", MAX_PROFILES = 12;
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }, del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } } };
const ss = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } }, del: (k) => { try { sessionStorage.removeItem(k); } catch (e) { /* ignore */ } } };

let who = null;            // { kind: "local", id, name } | { kind: "cloud", user }
let onEnter = () => {}, onLeave = () => {};
export const current = () => who;
export const mode = () => (cloud.configured() ? "cloud" : "local");
export const initialOf = (s) => (String(s || "?").trim()[0] || "?").toUpperCase();
const COLORS = ["--c-dsa", "--c-sql", "--c-apis", "--c-sysdesign", "--c-micro", "--c-prod", "--c-ai"];
export const colorOf = (id) => `var(${COLORS[[...String(id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % COLORS.length]})`;
export const avatar = (name, id, cls = "avatar") => `<span class="${cls}" style="--av:${colorOf(id)}" aria-hidden="true">${esc(initialOf(name))}</span>`;

// ---------- local profiles ----------
function readIdx() {
  try { const d = JSON.parse(ls.get(IDX) || "null"); if (d && Array.isArray(d.list)) return d; } catch (e) { /* corrupt: rebuilt below */ }
  return null;
}
const writeIdx = (d) => ls.set(IDX, JSON.stringify(d));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const profiles = () => readIdx()?.list || [];
const recKey = (id) => `im.p.${id}`;
// first run with profiles: the old single-user record becomes the first profile (nothing is lost; lap.v1 itself
// is left in place untouched as a fallback)
function ensureIndex() {
  let d = readIdx();
  if (d) return d;
  d = { v: 1, list: [] };
  const raw = ls.get(LEGACY_KEY);
  if (raw) {
    let name = "Me";
    try { name = String(JSON.parse(raw)?.profile?.name || "Me").slice(0, 40); } catch (e) { /* keep "Me" */ }
    const id = newId();
    ls.set(recKey(id), raw);
    d.list.push({ id, name, pin: null, created: Date.now(), migrated: LEGACY_KEY });
    d.migratedFrom = LEGACY_KEY;
  }
  writeIdx(d);
  return d;
}
async function hashPin(id, pin) {
  const data = new TextEncoder().encode(`interviewmax:${id}:${pin}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function createProfile(name, pin) {
  const d = ensureIndex();
  if (d.list.length >= MAX_PROFILES) throw new Error(`This browser already has ${MAX_PROFILES} profiles. Delete one first.`);
  name = String(name || "").trim().slice(0, 40);
  if (!name) throw new Error("Add a name.");
  if (d.list.some((p) => p.name.toLowerCase() === name.toLowerCase())) throw new Error("There is already a profile with that name.");
  if (pin && !/^\d{4}$/.test(pin)) throw new Error("A PIN is 4 digits.");
  const id = newId();
  d.list.push({ id, name, pin: pin ? await hashPin(id, pin) : null, created: Date.now() });
  writeIdx(d);
  return id;
}
export const checkPin = async (p, pin) => !p.pin || (await hashPin(p.id, pin)) === p.pin;
export async function updateProfile(id, { name, pin }) {
  const d = ensureIndex(), p = d.list.find((x) => x.id === id);
  if (!p) return;
  if (name !== undefined) {
    name = String(name).trim().slice(0, 40);
    if (!name) throw new Error("Add a name.");
    if (d.list.some((x) => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) throw new Error("There is already a profile with that name.");
    p.name = name;
    if (who?.kind === "local" && who.id === id) { who.name = name; state().profile.name = name; save(); }
    else { const r = peekRecord(recKey(id)); if (r) { r.profile.name = name; ls.set(recKey(id), JSON.stringify(r)); } }
  }
  if (pin !== undefined) {
    if (pin && !/^\d{4}$/.test(pin)) throw new Error("A PIN is 4 digits.");
    p.pin = pin ? await hashPin(id, pin) : null;
    if (who?.kind === "local" && who.id === id) remember(p);
  }
  writeIdx(d);
}
export function deleteProfile(id) {
  const d = ensureIndex();
  d.list = d.list.filter((x) => x.id !== id);
  writeIdx(d);
  ls.del(recKey(id));
  if (ls.get(CUR) === id) ls.del(CUR);
  if (ss.get(CUR) === id) ss.del(CUR);
}
// a profile without a PIN is remembered across visits; one with a PIN only for this tab, so closing the tab locks it
function remember(p) {
  ss.set(CUR, p.id);
  if (p.pin) ls.del(CUR); else ls.set(CUR, p.id);     // next visit: the picker, not someone else's profile
}
function enterLocal(p) {
  closeRecord();
  openRecord(recKey(p.id), { name: p.name });
  if (state().profile.name !== p.name) { state().profile.name = p.name; save(); }
  who = { kind: "local", id: p.id, name: p.name };
  remember(p);
  const d = ensureIndex(); const x = d.list.find((y) => y.id === p.id); if (x) { x.lastUsed = Date.now(); writeIdx(d); }
  hideGate(); onEnter(who);
}
export function profileSummary(id) { const r = peekRecord(recKey(id)); return r ? summary(r) : null; }

// ---------- accounts ----------
function enterCloud(u) {
  if (who?.kind === "cloud" && who.user.id === u.id) return;
  closeRecord();
  openRecord(cloud.keyFor(u), { name: cloud.displayName(u) });
  who = { kind: "cloud", user: u };
  hideGate(); onEnter(who);
  cloud.attach(u).then(() => offerLegacy(u));
}
// progress from before accounts ("lap.v1") is offered once to whoever signs in first; never merged silently
function offerLegacy(u) {
  const raw = ls.get(LEGACY_KEY);
  if (!raw || ls.get("im.legacyClaimed") || ls.get(`im.legacyDismissed.${u.id}`)) return;
  let legacy; try { legacy = JSON.parse(raw); } catch (e) { return; }
  const n = Object.values(legacy?.lessons || {}).filter((l) => l.video || l.quiz?.passedAt || l.assignment?.doneAt || l.code).length;
  if (!n) return;
  modal(`<h2>Progress from before accounts</h2>
    <p class="sub">This browser has progress saved before sign-in was added: ${n} lesson${n === 1 ? "" : "s"} started${legacy.profile?.name ? `, under the name <b>${esc(legacy.profile.name)}</b>` : ""}. Is it yours?</p>
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-no>Not mine</button><button class="btn primary" data-yes>Add it to my account</button></div>`,
  (m, close) => {
    m.querySelector("[data-no]").onclick = () => { ls.set(`im.legacyDismissed.${u.id}`, "1"); close(); };
    m.querySelector("[data-yes]").onclick = () => {
      if (who?.kind !== "cloud" || who.user.id !== u.id) return close();
      replaceState(cloud.merge(state(), legacy)); ls.set("im.legacyClaimed", u.id); close(); toast("Added to your account"); window.dispatchEvent(new Event("lap:remote"));
    };
  });
}
function onAuthChange(u) {
  if (u && (who?.kind !== "cloud" || who.user.id !== u.id)) enterCloud(u);
  else if (!u && who) leave("Signed out.");
}
function leave(note = "") {
  save(); cloud.detach(); closeRecord(); who = null; onLeave(); showGate(note);
}

// ---------- public: boot, switch, sign out ----------
export async function boot({ enter, leave: onLeft } = {}) {
  onEnter = enter || onEnter; onLeave = onLeft || onLeave;
  if (mode() === "cloud") {
    let u = null, note = "";
    try { u = await cloud.init(onAuthChange); } catch (e) { note = "Can't reach the sign-in service. Check your connection and reload."; }
    // a magic link lands with tokens or an error in the address: tidy it so the router sees a normal page
    const h = location.hash;
    if (/access_token=|error_description=|type=magiclink/.test(h)) {
      const err = decodeURIComponent((h.match(/error_description=([^&]+)/) || [])[1] || "").replace(/\+/g, " ");
      if (err) note = err.endsWith(".") ? err : err + ".";
      history.replaceState(null, "", location.pathname + location.search + "#/");
    }
    if (u) enterCloud(u); else showGate(note);
    return;
  }
  const d = ensureIndex();
  const id = ss.get(CUR) || ls.get(CUR);
  const p = d.list.find((x) => x.id === id);
  if (p && (!p.pin || ss.get(CUR) === p.id)) enterLocal(p);
  else showGate();
}
export function switchProfile() { if (who) leave(); else showGate(); }
export async function signOutNow(everywhere = false) {
  if (who?.kind !== "cloud") return switchProfile();
  const key = cloud.keyFor(who.user);
  const flushed = await cloud.signOut(everywhere).catch(() => false);
  // cloud.signOut's auth event may already have left; make sure we did
  if (who) { save(); closeRecord(); who = null; onLeave(); }
  if (flushed) ls.del(key);        // everything is on the server: don't leave this account's progress in the browser
  showGate(flushed ? (everywhere ? "Signed out on every device." : "Signed out.") : "Signed out. Some changes had not synced yet; they are kept in this browser and sync when you sign in again.");
}
// rename the current learner (settings)
export async function renameCurrent(name) {
  name = String(name || "").trim().slice(0, 60);
  if (!name) throw new Error("Add a name.");
  if (who?.kind === "local") await updateProfile(who.id, { name });
  else { state().profile.name = name; save(); await cloud.saveProfile(name).catch(() => {}); }
}

// ---------- the gate screen ----------
let gate = null;
function hideGate() { gate?.remove(); gate = null; document.documentElement.classList.remove("gated"); }
function showGate(note = "") {
  document.querySelectorAll(".modal-back, .pal-back").forEach((m) => m.remove());
  document.documentElement.classList.add("gated");
  if (!gate) {
    gate = document.createElement("div"); gate.className = "gate"; gate.id = "gate";
    document.body.appendChild(gate);
  }
  document.title = mode() === "cloud" ? "Sign in, InterviewMax" : "Who's learning? InterviewMax";
  if (mode() === "cloud") authScreen("in", note); else pickScreen(note);
}
const brand = `<div class="gate-brand"><img class="logo" src="assets/favicon.svg" alt="" width="36" height="36"><div class="brand-text"><span class="brand-name">InterviewMax</span><span class="brand-tag">Built by <a href="https://www.linkedin.com/in/manasnikte" target="_blank" rel="noopener noreferrer">Manas Nikte</a></span></div></div>`;
const frame = (inner) => `<div class="gate-in">${brand}${inner}</div>`;
function paint(inner, focus) {
  gate.innerHTML = frame(inner);
  (gate.querySelector(focus || "[autofocus]") || gate.querySelector("input, button"))?.focus();
}

function pickScreen(note = "", manage = false) {
  const list = profiles();
  if (!list.length) return addScreen(true);
  const tile = (p) => {
    const s = profileSummary(p.id);
    const meta = s ? (s.lessons ? `${s.lessons} lesson${s.lessons === 1 ? "" : "s"} done` : s.activeDays ? "Started" : "New") : "New";
    return `<li><button type="button" class="pf-tile" data-id="${esc(p.id)}">${avatar(p.name, p.id, "avatar xl")}
      <span class="pf-name">${esc(p.name)}</span><span class="pf-meta">${p.pin ? `${icon("lock", "ic xs")} ` : ""}${manage ? "Edit" : meta}</span></button></li>`;
  };
  paint(`<h1 class="gate-h">Who's learning?</h1>
    ${note ? `<p class="notice" role="status">${icon("info")}<span>${esc(note)}</span></p>` : ""}
    <ul class="pf-grid">${list.map(tile).join("")}
      ${!manage && list.length < MAX_PROFILES ? `<li><button type="button" class="pf-tile pf-add" id="pf-add"><span class="avatar xl add" aria-hidden="true">${icon("plus")}</span><span class="pf-name">Add a profile</span><span class="pf-meta">Name and optional PIN</span></button></li>` : ""}</ul>
    <div class="row gate-actions"><button type="button" class="btn ghost small" id="pf-manage">${manage ? "Done" : `${icon("gear", "ic sm")} Manage profiles`}</button></div>
    <p class="gate-note">${icon("info", "ic sm")}<span>Profiles and their progress live only in this browser on this device. They are not accounts: anyone using this browser can see the names, and a PIN only stops someone opening your profile by accident. To move to another device, download a backup in Settings.</span></p>`, ".pf-tile");
  gate.querySelectorAll(".pf-tile[data-id]").forEach((b) => b.addEventListener("click", () => {
    const p = profiles().find((x) => x.id === b.dataset.id); if (!p) return pickScreen();
    if (manage) editScreen(p); else if (p.pin) pinScreen(p, () => enterLocal(p)); else enterLocal(p);
  }));
  gate.querySelector("#pf-add")?.addEventListener("click", () => addScreen(false));
  gate.querySelector("#pf-manage").addEventListener("click", () => pickScreen("", !manage));
}

const pinField = (id, label, auto = "off") => `<label class="field"><span>${label}</span><input id="${id}" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="${auto}" class="pin-in"></label>`;
function addScreen(first) {
  paint(`<h1 class="gate-h">${first ? "Welcome. Who's learning?" : "Add a profile"}</h1>
    <p class="gate-sub">${first ? "Make a profile to keep your progress. Each person on this browser can have their own." : "Each profile keeps its own lessons, quizzes, code and weekly plan."}</p>
    <form class="gate-form" id="pf-f" novalidate>
      <label class="field">Name<input id="pf-name" type="text" maxlength="40" autocomplete="given-name" required autofocus></label>
      ${pinField("pf-pin", `PIN <span class="muted small">(optional, 4 digits)</span>`, "new-password")}
      ${pinField("pf-pin2", "Repeat the PIN", "new-password")}
      <p class="auth-msg small" id="pf-msg" role="alert"></p>
      <div class="row">${first ? "" : `<button type="button" class="btn" id="pf-back">Back</button>`}<span class="spacer"></span><button class="btn primary" type="submit">Create profile</button></div>
    </form>
    <p class="gate-note">${icon("info", "ic sm")}<span>Saved only in this browser on this device. Nothing is sent anywhere.</span></p>`);
  const f = gate.querySelector("#pf-f"), msg = gate.querySelector("#pf-msg");
  const pin2 = gate.querySelector("#pf-pin2").closest(".field"); pin2.hidden = true;
  gate.querySelector("#pf-pin").addEventListener("input", (e) => { pin2.hidden = !e.target.value; });
  gate.querySelector("#pf-back")?.addEventListener("click", () => pickScreen());
  f.onsubmit = async (e) => {
    e.preventDefault();
    const name = gate.querySelector("#pf-name").value, pin = gate.querySelector("#pf-pin").value, pin2v = gate.querySelector("#pf-pin2").value;
    if (pin && pin !== pin2v) { msg.textContent = "The two PINs don't match."; return; }
    try { const id = await createProfile(name, pin); enterLocal(profiles().find((x) => x.id === id)); toast(`Hi ${name.trim()}. Your progress saves to this profile.`); }
    catch (err) { msg.textContent = err.message; }
  };
}
function pinScreen(p, then, title = `Hi ${p.name}`) {
  paint(`${avatar(p.name, p.id, "avatar xl center")}<h1 class="gate-h">${esc(title)}</h1><p class="gate-sub">Enter your 4-digit PIN.</p>
    <form class="gate-form narrow" id="pin-f" novalidate>${pinField("pin-v", "PIN", "current-password")}
      <p class="auth-msg small" id="pin-msg" role="alert"></p>
      <div class="row"><button type="button" class="btn" id="pin-back">Back</button><span class="spacer"></span><button class="btn primary" type="submit">Open</button></div></form>`, "#pin-v");
  const f = gate.querySelector("#pin-f"), inp = gate.querySelector("#pin-v"), msg = gate.querySelector("#pin-msg");
  gate.querySelector("#pin-back").onclick = () => pickScreen();
  const go = async () => { if (await checkPin(p, inp.value)) then(); else { msg.textContent = "That PIN doesn't match."; inp.value = ""; inp.focus(); } };
  inp.addEventListener("input", () => { if (inp.value.length === 4) go(); });
  f.onsubmit = (e) => { e.preventDefault(); go(); };
}
function editScreen(p) {
  const run = () => {
    const s = profileSummary(p.id) || summary(state());
    paint(`${avatar(p.name, p.id, "avatar xl center")}<h1 class="gate-h">Edit ${esc(p.name)}</h1>
      <p class="gate-sub">${s.lessons} lessons done, ${s.solved} problems solved, ${s.activeDays} active days.</p>
      <form class="gate-form" id="ed-f" novalidate>
        <label class="field">Name<input id="ed-name" type="text" maxlength="40" value="${esc(p.name)}" required></label>
        ${pinField("ed-pin", p.pin ? `New PIN <span class="muted small">(leave empty to keep it)</span>` : `PIN <span class="muted small">(optional, 4 digits)</span>`, "new-password")}
        ${p.pin ? `<label class="check-inline"><input type="checkbox" id="ed-nopin"> Remove the PIN</label>` : ""}
        <p class="auth-msg small" id="ed-msg" role="alert"></p>
        <div class="row"><button type="button" class="btn" id="ed-back">Back</button><span class="spacer"></span><button class="btn primary" type="submit">Save</button></div>
      </form>
      <div class="gate-danger"><div><b>Delete this profile</b><span class="muted small">Removes ${esc(p.name)} and all of their progress from this browser. This cannot be undone.</span></div><button type="button" class="btn danger" id="ed-del">Delete</button></div>`, "#ed-name");
    const msg = gate.querySelector("#ed-msg");
    gate.querySelector("#ed-back").onclick = () => pickScreen("", true);
    gate.querySelector("#ed-f").onsubmit = async (e) => {
      e.preventDefault();
      const pin = gate.querySelector("#ed-pin").value, nopin = gate.querySelector("#ed-nopin")?.checked;
      try { await updateProfile(p.id, { name: gate.querySelector("#ed-name").value, ...(nopin ? { pin: null } : pin ? { pin } : {}) }); toast("Profile saved"); pickScreen("", true); }
      catch (err) { msg.textContent = err.message; }
    };
    gate.querySelector("#ed-del").onclick = () => {
      paint(`<h1 class="gate-h">Delete ${esc(p.name)}?</h1><p class="gate-sub">This removes the profile and all of its progress (${s.lessons} lessons done, ${s.solved} problems solved) from this browser. It cannot be undone. Download a backup in Settings first if you might want it back.</p>
        <div class="row gate-actions"><button type="button" class="btn" id="dl-no" autofocus>Keep it</button><button type="button" class="btn danger" id="dl-yes">Delete for good</button></div>`, "#dl-no");
      gate.querySelector("#dl-no").onclick = () => pickScreen("", true);
      gate.querySelector("#dl-yes").onclick = () => { deleteProfile(p.id); toast(`Deleted ${p.name}`); pickScreen("", true); };
    };
  };
  // editing a PIN-protected profile needs its PIN first
  if (p.pin) pinScreen(p, run, `Edit ${p.name}`); else run();
}

// Must match the Supabase project's password policy (Authentication -> Sign In / Providers -> Email).
const PW_MIN = 10;
const PW_RULES = [
  { id: "len", label: `At least ${PW_MIN} characters`, test: (v) => v.length >= PW_MIN },
  { id: "low", label: "A lowercase letter", test: (v) => /[a-z]/.test(v) },
  { id: "up", label: "An uppercase letter", test: (v) => /[A-Z]/.test(v) },
  { id: "num", label: "A number", test: (v) => /[0-9]/.test(v) },
];
const pwOk = (v) => PW_RULES.every((r) => r.test(v));

function authScreen(tab = "in", note = "") {
  const up = tab === "up";
  paint(`<h1 class="gate-h">${up ? "Create your account" : "Sign in"}</h1>
    <p class="gate-sub">${up ? "Your lessons, quizzes, code and weekly plan are saved to your account and follow you to any device." : "Pick up where you left off, on any device."}</p>
    <div class="seg-ctl gate-tabs" role="tablist"><button type="button" role="tab" aria-selected="${!up}" class="${up ? "" : "on"}" data-tab="in">Sign in</button><button type="button" role="tab" aria-selected="${up}" class="${up ? "on" : ""}" data-tab="up">Create account</button></div>
    ${note ? `<p class="notice" role="status">${icon("info")}<span>${esc(note)}</span></p>` : ""}
    <form class="gate-form" id="au-f" novalidate>
      ${up ? `<label class="field">Name<input id="au-name" type="text" autocomplete="name" maxlength="60" required></label>` : ""}
      <label class="field">Email<input id="au-email" type="email" autocomplete="email" required autofocus></label>
      <label class="field"><span>Password</span><input id="au-pw" type="password" autocomplete="${up ? "new-password" : "current-password"}" ${up ? `minlength="${PW_MIN}" maxlength="72" aria-describedby="au-rules"` : ""} required></label>
      ${up ? `<ul class="pw-rules small" id="au-rules" aria-live="polite">${PW_RULES.map((r) => `<li data-rule="${r.id}">${esc(r.label)}</li>`).join("")}</ul>` : ""}
      <div class="captcha" id="au-cap"></div>
      <p class="auth-msg small" id="au-msg" role="alert"></p>
      <button class="btn primary lg" type="submit">${up ? "Create account" : "Sign in"}</button>
      ${up ? "" : `<div class="gate-or"><span>or</span></div><button class="btn lg" type="button" id="au-link">${icon("bolt", "ic sm")} Email me a sign-in link</button>`}
    </form>
    <p class="gate-note">${icon("lock", "ic sm")}<span>Each account sees only its own progress. Signing out removes your synced progress from this browser.${up ? " When you create an account we save your approximate city (from your internet connection, not GPS) so we can see where InterviewMax is used." : ""}</span></p>`, up ? "#au-name" : "#au-email");
  const f = gate.querySelector("#au-f"), msg = gate.querySelector("#au-msg");
  const val = (id) => gate.querySelector(id)?.value.trim() || "";
  const busy = (b) => f.querySelectorAll("button").forEach((x) => { x.disabled = b; });
  const cap = mountCaptcha(gate.querySelector("#au-cap"));
  gate.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => authScreen(b.dataset.tab)));
  const pw = gate.querySelector("#au-pw");
  if (up) pw.addEventListener("input", () => PW_RULES.forEach((r) => gate.querySelector(`[data-rule="${r.id}"]`)?.classList.toggle("ok", r.test(pw.value))));
  gate.querySelector("#au-link")?.addEventListener("click", async () => {
    if (!/^\S+@\S+\.\S+$/.test(val("#au-email"))) { msg.textContent = "Enter your email first."; gate.querySelector("#au-email").focus(); return; }
    busy(true); try { await cloud.magicLink(val("#au-email"), await cap.token()); msg.textContent = "Check your inbox: the link signs you in on this browser."; } catch (e) { msg.textContent = e.message; } cap.reset(); busy(false);
  });
  f.onsubmit = async (e) => {
    e.preventDefault(); msg.textContent = "";
    if (!f.checkValidity()) { msg.textContent = up ? "Add your name and a valid email." : "Enter your email and password."; return; }
    if (up && !pwOk(gate.querySelector("#au-pw").value)) { msg.textContent = "Choose a password that meets every rule below."; gate.querySelector("#au-pw").focus(); return; }
    busy(true);
    try {
      if (up) {
        const r = await cloud.signUp(val("#au-email"), gate.querySelector("#au-pw").value, val("#au-name"), await cap.token());
        if (r.needsConfirm) { authScreen("in", "Account created. Open the confirmation link we emailed you, then sign in."); return; }
      } else await cloud.signIn(val("#au-email"), gate.querySelector("#au-pw").value, await cap.token());
      // the auth event opens the account (enterCloud); nothing else to do here
    } catch (err) { msg.textContent = err.message; cap.reset(); busy(false); }
  };
}
