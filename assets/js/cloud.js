// Optional cloud sync through Supabase: an account per learner, and their profile, courses and progress in Postgres.
// The browser keeps working offline from localStorage ("lap.v1"); when signed in, every change is pushed a moment
// later and the newest copy is pulled when the tab regains focus. Two devices never overwrite each other's progress:
// records are merged (a step done on either device stays done). Tables and security rules: docs/supabase.sql.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { state, onChange, replaceState, save } from "./store.js";

export const configured = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);
const LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
let sb = null, user = null, rev = 0, status = "off", lastError = "", pushT = null, pulling = false, applying = false;
const lastRows = new Map();          // lesson_id -> JSON of the last pushed row (push only what changed)
const listeners = new Set();
export const onStatus = (f) => { listeners.add(f); return () => listeners.delete(f); };
const setStatus = (s, err = "") => { status = s; lastError = err; listeners.forEach((f) => f()); };
export const info = () => ({ configured: configured(), user, status, error: lastError });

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
  return m;
};

// ---------- auth ----------
export async function signUp(email, password, name) {
  const c = await client();
  const { data, error } = await c.auth.signUp({ email, password, options: { data: { display_name: name || "" }, emailRedirectTo: redirect() } });
  if (error) throw new Error(friendly(error));
  return { needsConfirm: !data.session };
}
export async function signIn(email, password) {
  const c = await client();
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(friendly(error));
}
export async function magicLink(email) {
  const c = await client();
  const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect() } });
  if (error) throw new Error(friendly(error));
}
export async function signOut() {
  const c = await client(); await c.auth.signOut();
  user = null; rev = 0; lastRows.clear(); setStatus("signed-out");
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
    film: mergeMap(local.film, remote.film, Math.max),
    savedAt: Math.max(local.savedAt || 0, remote.savedAt || 0) };
}

// ---------- pull / push ----------
async function pull() {
  if (!user || pulling) return; pulling = true;
  try {
    const c = await client();
    const { data, error } = await c.from("app_state").select("state, rev").eq("user_id", user.id).maybeSingle();
    if (error) throw error;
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
function rowsFrom(S) {
  const lessons = [], courses = new Set();
  for (const [id, l] of Object.entries(S.lessons || {})) {
    if (!/^[a-z0-9-]{1,40}$/.test(id)) continue;
    const steps = { video: !!l.video, quiz: !!l.quiz?.passedAt, assignment: !!l.assignment?.doneAt, code: !!l.code };
    if (!Object.values(steps).some(Boolean)) continue;
    courses.add(id.split("-")[0]);
    lessons.push({ user_id: user.id, lesson_id: id, steps, completed_at: l.completedAt ? new Date(l.completedAt).toISOString() : null });
  }
  return { lessons, courses: [...courses] };
}
async function push() {
  if (!user || pulling) return;
  setStatus("syncing");
  try {
    const c = await client(); const S = state();
    if (rev === 0) {
      const { data, error } = await c.from("app_state").insert({ user_id: user.id, state: S, rev: 1 }).select("rev").maybeSingle();
      if (error && error.code === "23505") { await pull(); return; }   // another device created it first: merge, then retry
      if (error) throw error; rev = data.rev;
    } else {
      const { data, error } = await c.from("app_state").update({ state: S, rev: rev + 1 }).eq("user_id", user.id).eq("rev", rev).select("rev");
      if (error) throw error;
      if (!data.length) { await pull(); return; }                       // someone else saved in between: merge first
      rev = data[0].rev;
    }
    // the queryable tables: courses taken and per-lesson progress (only rows that changed)
    const { lessons, courses } = rowsFrom(S);
    const changed = lessons.filter((r) => lastRows.get(r.lesson_id) !== JSON.stringify(r));
    if (changed.length) { const { error } = await c.from("lesson_progress").upsert(changed); if (error) throw error; changed.forEach((r) => lastRows.set(r.lesson_id, JSON.stringify(r))); }
    if (courses.length) { const { error } = await c.from("enrollments").upsert(courses.map((course_id) => ({ user_id: user.id, course_id })), { ignoreDuplicates: true }); if (error) throw error; }
    setStatus("synced");
  } catch (e) { setStatus("error", friendly(e)); }
}
function schedulePush(ms = 1500) { clearTimeout(pushT); pushT = setTimeout(push, ms); }
export const syncNow = () => (user ? pull().then(() => push()) : Promise.resolve());

// ---------- start ----------
export async function start() {
  if (!configured()) { setStatus("off"); return; }
  onChange(() => { if (!applying && user) schedulePush(); });
  try {
    const c = await client();
    const { data } = await c.auth.getSession();
    user = data.session?.user || null; setStatus(user ? "syncing" : "signed-out");
    if (user) await pull();
    c.auth.onAuthStateChange((ev, session) => {
      const u = session?.user || null;
      if (u && (!user || u.id !== user.id)) { user = u; rev = 0; lastRows.clear(); setStatus("syncing"); pull().then(() => { const n = u.user_metadata?.display_name; if (n && state().profile.name === "Manas" && n !== "Manas") { state().profile.name = n; save(); } }); }
      if (!u && user) { user = null; rev = 0; setStatus("signed-out"); }
    });
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && user) pull(); });
    window.addEventListener("online", () => user && syncNow());
  } catch (e) { setStatus("error", friendly(e)); }
}
