// Progress for whoever is learning: one localStorage record per learner. The record that is open depends on who is
// signed in (assets/js/session.js): a local profile ("im.p.<profile id>") or a cloud account's local cache
// ("im.u.<user id>"). Nothing reads or writes progress until a record is open, so two learners never share one.
// "lap.v1" is the single-user record from before profiles; session.js migrates it into the first profile.
export const LEGACY_KEY = "lap.v1";
const today = () => localDate(new Date());
export function localDate(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
export function parseDate(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function mondayOf(d) { const x = new Date(d); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); x.setHours(0, 0, 0, 0); return x; }

const fresh = (name = "there") => ({
  version: 2,
  profile: { name, theme: "system", lang: "javascript", fontSize: 14, autoNext: true },
  plan: { start: localDate(mondayOf(new Date())), perWeek: 10, days: [1, 2, 3, 4, 5], minutes: 60, time: "19:00" },
  courses: [], lessons: {}, problems: {}, activity: {}, reviews: {}, pos: {}, seen: {}, last: null, created: Date.now(),
});
let S;
let KEY = null;
let memoryOnly = false;
function readKey(key) {
  let raw = null;
  try { raw = localStorage.getItem(key); } catch (e) { memoryOnly = true; return null; }
  if (raw == null) return null;
  try { const d = JSON.parse(raw); return d && typeof d === "object" ? d : null; } catch (e) {
    // a corrupt record: keep a copy so nothing is lost, then start clean
    try { localStorage.setItem(key + ".corrupt-" + Date.now(), raw); } catch (e2) { /* ignore */ }
    return null;
  }
}
const lessonId = /^[a-z0-9]+-\d{2}$/;
// seconds of a lesson video that were actually played, as merged [from, to) ranges of whole seconds
export function mergeRanges(rs) {
  const v = (Array.isArray(rs) ? rs : []).filter((r) => Array.isArray(r) && r.length === 2 && Number.isInteger(r[0]) && Number.isInteger(r[1]) && r[0] >= 0 && r[1] > r[0] && r[1] < 36000)
    .map((r) => [r[0], r[1]]).sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const r of v) { const l = out[out.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else out.push(r); }
  return out;
}
export const rangesLength = (rs) => (rs || []).reduce((a, r) => a + (r[1] - r[0]), 0);
// coerce a stored or imported record to the shape the app expects (bad values fall back to defaults)
function sanitize(d) {
  const f = fresh(), obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  const p = { ...f.plan, ...obj(d.plan) }, pr = { ...f.profile, ...obj(d.profile) };
  const plan = {
    start: /^\d{4}-\d{2}-\d{2}$/.test(p.start) && !isNaN(parseDate(p.start)) ? p.start : f.plan.start,
    perWeek: Math.min(20, Math.max(1, Math.round(+p.perWeek) || 10)),
    days: Array.isArray(p.days) ? [...new Set(p.days.map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x <= 6))] : f.plan.days,
    minutes: Math.min(240, Math.max(15, Math.round(+p.minutes) || 60)),
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(p.time) ? p.time : f.plan.time,
  };
  if (!plan.days.length) plan.days = f.plan.days;
  const profile = { name: String(pr.name || "there").slice(0, 60), theme: ["system", "light", "dark"].includes(pr.theme) ? pr.theme : "system",
    lang: ["javascript", "python"].includes(pr.lang) ? pr.lang : "javascript", fontSize: Math.min(22, Math.max(11, +pr.fontSize || 14)),
    autoNext: pr.autoNext !== false };   // "Play all": go on to the next lesson's video when one ends
  // resume position (seconds) and the seconds actually played, per lesson video
  const pos = Object.fromEntries(Object.entries(obj(d.pos)).filter(([k, v]) => lessonId.test(k) && Number.isFinite(+v) && +v >= 0).map(([k, v]) => [k, +v]));
  const seen = Object.fromEntries(Object.entries(obj(d.seen)).filter(([k]) => lessonId.test(k)).map(([k, v]) => [k, mergeRanges(v)]).filter(([, v]) => v.length));
  const { film, ...rest } = d;          // v1 kept positions in whole course films, which no longer exist
  // the courses this learner chose (in the order chosen). Records from before the choice existed enrol the courses
  // they already have progress in; a new learner starts with none and picks on the "Choose your courses" screen.
  const courseId = /^[a-z0-9]{1,16}$/;
  let courses = Array.isArray(d.courses) ? [...new Set(d.courses.filter((c) => typeof c === "string" && courseId.test(c)))] : null;
  if (!courses) courses = [...new Set(Object.keys(obj(d.lessons)).filter((k) => lessonId.test(k)).map((k) => k.split("-")[0]))];
  return { ...f, ...rest, profile, plan, courses, lessons: obj(d.lessons), problems: obj(d.problems), activity: obj(d.activity), reviews: obj(d.reviews), pos, seen, version: 2 };
}
S = sanitize({});   // a throwaway record until a learner's record is opened (views never run before that)
const subs = new Set();
export const state = () => S;
export const isMemoryOnly = () => memoryOnly;
export const recordKey = () => KEY;
// open a learner's record (creating it with `name` if it does not exist yet); `seed` is used instead when given
export function openRecord(key, { name, seed } = {}) {
  KEY = key;
  const d = seed || readKey(key);
  S = sanitize(d || fresh(name));
  if (!d || seed) save(); else rememberTheme();
  return S;
}
export function closeRecord() { KEY = null; S = sanitize({}); }
// read someone's record without opening it (profile picker summaries)
export function peekRecord(key) { const d = readKey(key); return d ? sanitize(d) : null; }
export const blankRecord = (name) => sanitize(fresh(name));
function rememberTheme() { try { localStorage.setItem("im.theme", S.profile.theme); } catch (e) { /* ignore */ } }
export function save() {
  if (!KEY) return;          // no learner open: nothing to save to
  S.savedAt = Date.now();   // newest-wins for settings when two devices sync (assets/js/cloud.js)
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { memoryOnly = true; }
  rememberTheme();
  subs.forEach((f) => f());
}
export const onChange = (f) => subs.add(f);
export function touch() { const d = today(); S.activity[d] = (S.activity[d] || 0) + 1; }

// ---------- lessons ----------
export const L = (id) => (S.lessons[id] ||= {});
export function stepDone(id, step) {
  const l = S.lessons[id]; if (!l) return false;
  if (step === "video") return !!l.video;
  if (step === "quiz") return !!l.quiz?.passedAt;
  if (step === "assignment") return !!l.assignment?.doneAt;
  if (step === "code") return !!l.code;
  return false;
}
export const STEPS = ["video", "quiz", "assignment", "code"];
export const lessonDone = (id) => STEPS.every((s) => stepDone(id, s));
export const stepsDone = (id) => STEPS.filter((s) => stepDone(id, s)).length;
export function markStep(id, step, data = {}) {
  const l = L(id);
  if (step === "video") l.video = l.video || Date.now();
  if (step === "quiz") l.quiz = { ...l.quiz, ...data };
  if (step === "assignment") l.assignment = { ...l.assignment, ...data };
  if (step === "code") l.code = l.code || Date.now();
  if (lessonDone(id) && !l.completedAt) l.completedAt = Date.now();
  touch(); save();
}
export function unmarkStep(id, step) {
  const l = L(id);
  if (step === "video") delete l.video;
  if (step === "assignment" && l.assignment) delete l.assignment.doneAt;
  if (!lessonDone(id)) delete l.completedAt;
  save();
}
export const setLast = (lesson, step) => { S.last = { lesson, step, at: Date.now() }; save(); };

// ---------- problems ----------
export const P = (id) => (S.problems[id] ||= { code: {}, attempts: 0 });
export function recordRun(id, lang, verdict, submit) {
  const p = P(id); p.lang = lang;
  if (submit) { p.attempts = (p.attempts || 0) + 1; p.lastVerdict = verdict; if (verdict === "Accepted") { p.solvedAt ||= Date.now(); p.solvedLangs = [...new Set([...(p.solvedLangs || []), lang])]; } }
  touch(); save();
}

// ---------- the courses a learner chose ----------
export const enrolled = (c) => (S.courses || []).includes(c);
export function setEnrolled(c, on) {
  const cur = S.courses || [];
  S.courses = on ? (cur.includes(c) ? cur : [...cur, c]) : cur.filter((x) => x !== c);
  touch(); save();
}
export function setCourses(list) { S.courses = [...new Set(list)]; touch(); save(); }

// ---------- streak & activity ----------
export function streak() {
  let n = 0; const d = new Date();
  if (!S.activity[today()]) d.setDate(d.getDate() - 1);    // today not studied yet: the streak still counts up to yesterday
  while (S.activity[localDate(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- a short summary (settings, profile picker) ----------
export function summary(R = S, lessonIds = null) {
  const ls = Object.entries(R.lessons || {}).filter(([id]) => !lessonIds || lessonIds.includes(id));
  const steps = (k) => ls.filter(([, l]) => (k === "video" ? l.video : k === "quiz" ? l.quiz?.passedAt : k === "assignment" ? l.assignment?.doneAt : l.code)).length;
  const days = Object.keys(R.activity || {}).filter((k) => R.activity[k] > 0).sort();
  return { lessons: ls.filter(([, l]) => l.completedAt).length, videos: steps("video"), quizzes: steps("quiz"), assignments: steps("assignment"),
    code: steps("code"), solved: Object.values(R.problems || {}).filter((p) => p.solvedAt).length, activeDays: days.length, lastActive: days[days.length - 1] || null };
}

// ---------- backup ----------
export function exportJson() { return JSON.stringify(S, null, 2); }
export function importJson(text) {
  let d;
  try { d = JSON.parse(text); } catch (e) { throw new Error("That file is not valid JSON."); }
  if (!d || typeof d !== "object" || typeof d.lessons !== "object" || typeof d.plan !== "object") throw new Error("This file is not an InterviewMax backup.");
  replaceState(d);   // validate everything before anything is saved
}
// The one entry point for swapping in a whole record (backup restore, or a future sync layer pulling from the cloud).
// A sync layer can push with onChange(() => push(exportJson())) and pull with replaceState(remoteRecord).
export function replaceState(d) { S = sanitize(d && typeof d === "object" ? d : {}); save(); }
export function resetAll() { S = sanitize(fresh(S.profile.name)); save(); }
export { today, mondayOf };
