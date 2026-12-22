// All progress lives in one localStorage record (single user, no server). Export/import keeps a backup.
const KEY = "lap.v1";
const today = () => localDate(new Date());
export function localDate(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
export function parseDate(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function mondayOf(d) { const x = new Date(d); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); x.setHours(0, 0, 0, 0); return x; }

const fresh = () => ({
  version: 1,
  profile: { name: "Manas", theme: "system", lang: "javascript", fontSize: 14, pauseAtEnd: true },
  plan: { start: localDate(mondayOf(new Date())), perWeek: 10, days: [1, 2, 3, 4, 5], minutes: 60, time: "19:00" },
  lessons: {}, problems: {}, activity: {}, reviews: {}, film: {}, last: null, created: Date.now(),
});
let S;
let memoryOnly = false;
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { memoryOnly = true; }
  try { S = JSON.parse(raw || "null"); } catch (e) {
    // a corrupt record: keep a copy so nothing is lost, then start clean
    S = null; try { localStorage.setItem(KEY + ".corrupt-" + Date.now(), raw); } catch (e2) { /* ignore */ }
  }
  S = sanitize(S && typeof S === "object" ? S : {});
}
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
    pauseAtEnd: pr.pauseAtEnd !== false };   // optional (added later): pause the film at the end of each lesson's scene
  // optional (added later): last position in each course's full film, in seconds
  const film = Object.fromEntries(Object.entries(obj(d.film)).filter(([k, v]) => /^\w+$/.test(k) && Number.isFinite(+v) && +v >= 0).map(([k, v]) => [k, +v]));
  return { ...f, ...d, profile, plan, lessons: obj(d.lessons), problems: obj(d.problems), activity: obj(d.activity), reviews: obj(d.reviews), film, version: 1 };
}
load();
const subs = new Set();
export const state = () => S;
export const isMemoryOnly = () => memoryOnly;
export function save() {
  S.savedAt = Date.now();   // newest-wins for settings when two devices sync (assets/js/cloud.js)
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { memoryOnly = true; }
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

// ---------- streak & activity ----------
export function streak() {
  let n = 0; const d = new Date();
  if (!S.activity[today()]) d.setDate(d.getDate() - 1);    // today not studied yet: the streak still counts up to yesterday
  while (S.activity[localDate(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- backup ----------
export function exportJson() { return JSON.stringify(S, null, 2); }
export function importJson(text) {
  let d;
  try { d = JSON.parse(text); } catch (e) { throw new Error("That file is not valid JSON."); }
  if (!d || typeof d !== "object" || typeof d.lessons !== "object" || typeof d.plan !== "object") throw new Error("This file is not a Learning Auto Pilot backup.");
  replaceState(d);   // validate everything before anything is saved
}
// The one entry point for swapping in a whole record (backup restore, or a future sync layer pulling from the cloud).
// A sync layer can push with onChange(() => push(exportJson())) and pull with replaceState(remoteRecord).
export function replaceState(d) { S = sanitize(d && typeof d === "object" ? d : {}); save(); }
export function resetAll() { S = fresh(); save(); }
export { today, mondayOf };
