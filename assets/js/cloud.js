// Accounts through Supabase (only when assets/js/config.js has SUPABASE_URL and SUPABASE_ANON_KEY): email + password
// or a magic link, and each account's progress in its own rows (row-level security: docs/supabase.sql).
// The signed-in account's record is cached in this browser under "im.u.<user id>" (assets/js/session.js opens it);
// every change is pushed a moment later and the newest copy is pulled when the tab regains focus. Two devices of the
// same account never overwrite each other's progress: records are merged (a step done on either stays done).
// Every pull and push checks that the open record belongs to the signed-in user, so accounts never mix.
import { SUPABASE_URL, SUPABASE_ANON_KEY, MEDIA_BASE } from "./config.js";
import { state, onChange, replaceState, recordKey, mergeRanges } from "./store.js";

export const configured = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);
const LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
let lastCourses = null;
let sb = null, user = null, rev = 0, status = "off", lastError = "", pushT = null, pulling = false, applying = false;
const lastRows = new Map();          // lesson_id -> JSON of the last pushed row (push only what changed)
const listeners = new Set();
export const onStatus = (f) => { listeners.add(f); return () => listeners.delete(f); };
const setStatus = (s, err = "") => { status = s; lastError = err; listeners.forEach((f) => f()); };
export const info = () => ({ configured: configured(), user, status, error: lastError });
export const keyFor = (u) => `im.u.${u.id}`;
const mine = () => !!user && recordKey() === keyFor(user);

async function client() {
  if (!configured()) throw new Error("Cloud sync is not set up.");
  if (!sb) { const { createClient } = await import(LIB); sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }); }
  return sb;
}
const redirect = () => location.origin + location.pathname;
const friendly = (e) => {
  const m = String(e?.message || e || "Something went wrong");
  if (/fetch|network/i.test(m)) return "Can't reach the server. Check your connection and try again.";
  if (/Invalid login/i.test(m)) return "That email and password don't match.";
  if (/rate limit|too many|429/i.test(m) || e?.status === 429) return "Too many attempts from this network. Wait a few minutes and try again.";
  if (/weak|password should|characters/i.test(m)) return "That password is too weak. Use at least 10 characters with lowercase, uppercase and a number.";
  if (/captcha/i.test(m)) return "The bot check didn't pass. Wait a moment and try again.";
  if (/Email not confirmed/i.test(m)) return "Confirm your email first: open the link we sent you, then sign in.";
  if (/already registered|already exists/i.test(m)) return "Couldn't create that account. If you already have one, sign in instead.";
  return m;
};

// ---------- auth ----------
export async function signUp(email, password, name, captchaToken) {
  const c = await client();
  const { data, error } = await c.auth.signUp({ email, password, options: { data: { display_name: name || "" }, emailRedirectTo: redirect(), captchaToken } });
  if (error) throw new Error(friendly(error));
  return { needsConfirm: !data.session };
}
export async function signIn(email, password, captchaToken) {
  const c = await client();
  const { error } = await c.auth.signInWithPassword({ email, password, options: { captchaToken } });
  if (error) throw new Error(friendly(error));
}
export async function magicLink(email, captchaToken) {
  const c = await client();
  const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect(), captchaToken } });
  if (error) throw new Error(friendly(error));
}
// push what is pending, then sign out; resolves to true when everything reached the server
export async function signOut(everywhere = false) {
  const c = await client();
  clearTimeout(pushT);
  if (mine()) await push();
  const flushed = status !== "error";
  await c.auth.signOut({ scope: everywhere ? "global" : "local" }).catch(() => {});
  detach(); setStatus("signed-out");
  return flushed;
}
// call a Supabase SQL function (admin dashboard, certificates)
export async function rpc(name, args = {}) {
  const c = await client();
  const { data, error } = await c.rpc(name, args);
  if (error) throw new Error(friendly(error));
  return data;
}
export async function saveProfile(displayName) {
  if (!user) return;
  const c = await client();
  await c.from("profiles").upsert({ id: user.id, display_name: displayName.slice(0, 80), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
}

// ---------- merging two copies of the record ----------
const minT = (a, b) => (a && b ? Math.min(a, b) : a || b || undefined);
function mergeLesson(a = {}, b = {}) {
  const o = { ...b, ...a };
  o.video = minT(a.video, b.video); o.code = minT(a.code, b.code); o.completedAt = minT(a.completedAt, b.completedAt);
  if (a.quiz || b.quiz) {
    const qa = a.quiz || {}, qb = b.quiz || {};
    const keep = qa.passedAt && (!qb.passedAt || qa.passedAt <= qb.passedAt) ? qa : qb.passedAt ? qb : (qa.tries || 0) >= (qb.tries || 0) ? qa : qb;
    o.quiz = { ...(keep === qa ? qb : qa), ...keep, tries: Math.max(qa.tries || 0, qb.tries || 0) };
  }
  if (a.assignment || b.assignment) {
    const sa = a.assignment || {}, sb2 = b.assignment || {};
    const keep = sa.doneAt && !sb2.doneAt ? sa : sb2.doneAt && !sa.doneAt ? sb2 : (String(sa.notes || "").length >= String(sb2.notes || "").length ? sa : sb2);
    o.assignment = { ...keep };
  }
  for (const k of ["video", "code", "completedAt"]) if (o[k] === undefined) delete o[k];
  return o;
}
function mergeProblem(a = {}, b = {}) {
  return { ...b, ...a, attempts: Math.max(a.attempts || 0, b.attempts || 0), solvedAt: minT(a.solvedAt, b.solvedAt),
    solvedLangs: [...new Set([...(a.solvedLangs || []), ...(b.solvedLangs || [])])], code: { ...(b.code || {}), ...(a.code || {}) } };
}
const mergeMap = (a = {}, b = {}, f) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = k in a && k in b ? f(a[k], b[k]) : a[k] ?? b[k]; return o; };
// local wins for settings when it was saved later; progress is the union of both
export function merge(local, remote) {
  if (!remote) return local; if (!local) return remote;
  const newer = (local.savedAt || 0) >= (remote.savedAt || 0) ? local : remote;
  return { ...remote, ...local, profile: newer.profile, plan: newer.plan, last: newer.last,
    created: Math.min(local.created || Date.now(), remote.created || Date.now()),
    lessons: mergeMap(local.lessons, remote.lessons, mergeLesson),
    problems: mergeMap(local.problems, remote.problems, mergeProblem),
    activity: mergeMap(local.activity, remote.activity, Math.max),
    reviews: mergeMap(local.reviews, remote.reviews, (x) => x),
    pos: newer === local ? { ...(remote.pos || {}), ...(local.pos || {}) } : { ...(local.pos || {}), ...(remote.pos || {}) },
    seen: mergeMap(local.seen, remote.seen, (a, b) => mergeRanges([...a, ...b])),
    savedAt: Math.max(local.savedAt || 0, remote.savedAt || 0) };
}

// ---------- pull / push ----------
async function pull() {
  if (!mine() || pulling) return; pulling = true;
  const me = user;
  try {
    const c = await client();
    const { data, error } = await c.from("app_state").select("state, rev").eq("user_id", me.id).maybeSingle();
    if (error) throw error;
    if (user !== me || !mine()) return;           // signed out or switched account while this was in flight
    if (data && data.rev !== rev) {
      const merged = merge(state(), data.state);
      rev = data.rev;
      const same = (x) => JSON.stringify({ ...x, savedAt: 0 });
      const before = same(state());
      applying = true; try { replaceState(merged); } finally { applying = false; }
      if (same(state()) !== before) window.dispatchEvent(new Event("lap:remote"));
    }
    setStatus("synced");
    if (!data || JSON.stringify({ ...state(), savedAt: 0 }) !== JSON.stringify({ ...data.state, savedAt: 0 })) schedulePush(50);
  } catch (e) { setStatus("error", friendly(e)); } finally { pulling = false; }
}
function rowsFrom(S, me) {
  const lessons = [], courses = new Set();
  for (const [id, l] of Object.entries(S.lessons || {})) {
    if (!/^[a-z0-9-]{1,40}$/.test(id)) continue;
    const steps = { video: !!l.video, quiz: !!l.quiz?.passedAt, assignment: !!l.assignment?.doneAt, code: !!l.code };
    if (!Object.values(steps).some(Boolean)) continue;
    courses.add(id.split("-")[0]);
    lessons.push({ user_id: me.id, lesson_id: id, steps, completed_at: l.completedAt ? new Date(l.completedAt).toISOString() : null });
  }
  return { lessons, courses: [...courses] };
}
async function push() {
  if (!mine() || pulling) return;
  const me = user, S = state();                  // this user's record, captured before any await
  const still = () => user === me && mine();
  setStatus("syncing");
  try {
    const c = await client();
    if (rev === 0) {
      const { data, error } = await c.from("app_state").insert({ user_id: me.id, state: S, rev: 1 }).select("rev").maybeSingle();
      if (error && error.code === "23505") { await pull(); return; }   // another device created it first: merge, then retry
      if (error) throw error; if (!still()) return; rev = data.rev;
    } else {
      const { data, error } = await c.from("app_state").update({ state: S, rev: rev + 1 }).eq("user_id", me.id).eq("rev", rev).select("rev");
      if (error) throw error;
      if (!still()) return;
      if (!data.length) { await pull(); return; }                       // someone else saved in between: merge first
      rev = data[0].rev;
    }
    // the queryable tables: courses taken and per-lesson progress (only rows that changed)
    const { lessons } = rowsFrom(S, me);
    const changed = lessons.filter((r) => lastRows.get(r.lesson_id) !== JSON.stringify(r));
    if (changed.length) { const { error } = await c.from("lesson_progress").upsert(changed); if (error) throw error; changed.forEach((r) => lastRows.set(r.lesson_id, JSON.stringify(r))); }
    // enrollments = the courses this learner chose (state().courses); sent only when the choice changed
    const chosen = (S.courses || []).filter((x) => /^[a-z0-9-]{1,32}$/.test(x)), key = chosen.join(",");
    if (key !== lastCourses) {
      if (chosen.length) { const { error } = await c.from("enrollments").upsert(chosen.map((course_id) => ({ user_id: me.id, course_id })), { ignoreDuplicates: true }); if (error) throw error; }
      let del = c.from("enrollments").delete().eq("user_id", me.id);
      if (chosen.length) del = del.not("course_id", "in", `(${chosen.join(",")})`);
      const { error } = await del; if (error) throw error;
      if (still()) lastCourses = key;
    }
    if (still()) setStatus("synced");
  } catch (e) { if (still()) setStatus("error", friendly(e)); }
}
function schedulePush(ms = 1500) { clearTimeout(pushT); pushT = setTimeout(push, ms); }
export const syncNow = () => (mine() ? pull().then(() => push()) : Promise.resolve());

// ---------- session ----------
let authCb = () => {}, started = false, token = null;
// the signed-in learner's current access token (kept fresh by supabase-js) and account, for the video player
export const accessToken = () => token;
export const currentUser = () => user;
// start the client and report the current session's user (or null); later sign-ins and sign-outs (this tab, another
// tab, a magic link) call onAuth(user)
export async function init(onAuth) {
  authCb = onAuth || authCb;
  if (!configured()) { setStatus("off"); return null; }
  const c = await client();
  if (!started) {
    started = true;
    onChange(() => { if (!applying && mine()) schedulePush(); });
    c.auth.onAuthStateChange((ev, session) => {
      token = session?.access_token || null;
      const u = session?.user || null;
      if ((u?.id || null) !== (user?.id || null) && !(ev === "INITIAL_SESSION")) setTimeout(() => authCb(u), 0);
    });
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && mine()) pull(); });
    window.addEventListener("online", () => mine() && syncNow());
  }
  const { data } = await c.auth.getSession();
  token = data.session?.access_token || null;
  const u = data.session?.user || null;
  setStatus(u ? "syncing" : "signed-out");
  return u;
}
// the record for u is open (session.js): start syncing it
export async function attach(u) {
  user = u; rev = 0; lastRows.clear(); lastCourses = null; setStatus("syncing");
  await pull();
  saveLocation(u).catch(() => {});
}
// once per account: the approximate city of the connection (the media worker reads it from Cloudflare's edge; city
// level, coordinates rounded to ~10 km, never GPS, no IP address kept), so the owner can see where InterviewMax is used
async function saveLocation(u) {
  const c = await client();
  const { data } = await c.from("profiles").select("located_at").eq("id", u.id).maybeSingle();
  if (!data || data.located_at || user !== u) return;
  const r = await fetch(MEDIA_BASE + "/geo", { cache: "no-store" });
  if (!r.ok) return;
  const g = await r.json();
  const clip = (x, n) => (typeof x === "string" && x ? x.slice(0, n) : null);
  const num = (x, lim) => (Number.isFinite(+x) && Math.abs(+x) <= lim && x !== null ? Math.round(+x * 10) / 10 : null);
  if (user !== u) return;
  await c.from("profiles").update({ city: clip(g.city, 80), region: clip(g.region, 80), country: clip(g.country, 2),
    lat: num(g.lat, 90), lon: num(g.lon, 180), located_at: new Date().toISOString() }).eq("id", u.id);
}
export function detach() { clearTimeout(pushT); user = null; rev = 0; lastRows.clear(); }
export const displayName = (u) => u?.user_metadata?.display_name || (u?.email || "").split("@")[0] || "there";
