// Content loading and the weekly plan.
import { state, parseDate, localDate, mondayOf, lessonDone } from "./store.js";

export const COURSES = [
  { id: "dsa", title: "Data structures and algorithms", short: "DSA", unit: "20 patterns", color: "var(--c-dsa)",
    blurb: "The 20 patterns behind most coding interview questions: spot the cue, name the pattern, write the template." },
  { id: "sql", title: "SQL", short: "SQL", unit: "20 commands", color: "var(--c-sql)",
    blurb: "Twenty commands that answer nearly every data question, from SELECT to window functions and transactions." },
  { id: "apis", title: "APIs", short: "APIs", unit: "20 concepts", color: "var(--c-apis)",
    blurb: "One request, end to end: methods, status codes, auth, pagination, rate limits, webhooks and error design." },
  { id: "sysdesign", title: "System design", short: "System design", unit: "20 concepts", color: "var(--c-sysdesign)",
    blurb: "Scaling, caching, databases, queues and reliability: every fix buys one thing and costs another." },
  { id: "micro", title: "Microservices", short: "Microservices", unit: "20 concepts", color: "var(--c-micro)",
    blurb: "Boundaries, messaging, sagas, outbox, containers, tracing and safe deploys for distributed systems." },
  { id: "prod", title: "Production engineering", short: "Production", unit: "20 concepts", color: "var(--c-prod)",
    blurb: "What it takes to run real software: auth, integrations, Redis, queues, WebSockets, tests, Docker, Kubernetes, CI/CD and monitoring." },
  { id: "ai", title: "AI engineering", short: "AI engineering", unit: "20 concepts", color: "var(--c-ai)",
    blurb: "Build with LLMs: tokens and sampling, embeddings and vector search, RAG, tool use, agents, MCP servers, evals and fine-tuning." },
];
export const course = (id) => COURSES.find((c) => c.id === id);

const DB = { catalog: null, lessons: {}, problems: {}, byLesson: {}, byProblem: {} };
export const db = () => DB;

async function getJson(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}
export async function loadAll() {
  DB.catalog = await getJson("content/catalog.json");
  await Promise.all(COURSES.map(async (c) => {
    try { DB.lessons[c.id] = await getJson(`content/lessons/${c.id}.json`); } catch (e) { DB.lessons[c.id] = []; }
    try { DB.problems[c.id] = await getJson(`content/problems/${c.id}.json`); } catch (e) { DB.problems[c.id] = []; }
  }));
  for (const c of COURSES) {
    const entry = DB.catalog.courses.find((x) => x.id === c.id);
    const content = DB.lessons[c.id] || [];
    c.lessons = (entry?.lessons || []).map((fl) => {
      const lc = content.find((l) => l.id === fl.id) || {};
      const merged = { ...lc, ...fl, title: lc.title || fl.title, course: c.id };
      DB.byLesson[fl.id] = merged;
      return merged;
    });
    for (const p of DB.problems[c.id] || []) { p.course = c.id; DB.byProblem[p.id] = p; }
  }
  return DB;
}
export const lesson = (id) => DB.byLesson[id];
// lessons of a course whose own video is finished (the rest show "Video coming soon")
export const withVideo = (c) => (c.lessons || []).filter((l) => l.video && l.duration > 0);
export const problem = (id) => DB.byProblem[id];
export const allProblems = () => COURSES.flatMap((c) => DB.problems[c.id] || []);
export const allLessons = () => COURSES.flatMap((c) => c.lessons || []);
export function neighbours(id) {
  const l = lesson(id); const c = course(l.course); const i = c.lessons.findIndex((x) => x.id === id);
  return { prev: c.lessons[i - 1] || null, next: c.lessons[i + 1] || null, index: i };
}

// ---------- the weekly plan ----------
// Study order: DSA and SQL side by side first (self-contained), then APIs, system design, microservices.
// Only the courses this learner chose (state().courses) are in it; every course can still be browsed.
export function fullSequence() {
  const d = course("dsa").lessons, s = course("sql").lessons, out = [];
  for (let i = 0; i < 20; i += 5) out.push(...d.slice(i, i + 5), ...s.slice(i, i + 5));
  const rest = COURSES.map((c) => c.id).filter((id) => !["dsa", "sql"].includes(id)).flatMap((id) => course(id)?.lessons || []);
  return [...out, ...rest].filter(Boolean);
}
export function sequence() {
  const mine = new Set(state().courses || []);
  return fullSequence().filter((l) => mine.has(l.course));
}
export function plan() {
  const p = state().plan, seq = sequence(), per = Math.max(1, +p.perWeek || 10);
  const start = mondayOf(parseDate(p.start));
  const weeks = [];
  for (let i = 0; i * per < seq.length; i++) {
    const from = new Date(start); from.setDate(from.getDate() + 7 * i);
    const to = new Date(from); to.setDate(to.getDate() + 6);
    weeks.push({ i, from, to, lessons: seq.slice(i * per, (i + 1) * per) });
  }
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const cur = Math.floor(Math.round((now - start) / 864e5) / 7);   // count calendar days: DST weeks are not 7×24 h
  const wk = weeks[Math.max(0, Math.min(weeks.length - 1, cur))];
  const dueBefore = weeks.slice(0, Math.max(0, cur)).flatMap((w) => w.lessons);
  const overdue = dueBefore.filter((l) => !lessonDone(l.id));
  const done = seq.filter((l) => lessonDone(l.id)).length;
  return { weeks, cur, week: wk, beforeStart: cur < 0, finished: cur >= weeks.length, overdue, done, total: seq.length,
    weekDone: wk ? wk.lessons.filter((l) => lessonDone(l.id)).length : 0 };
}
export const weekKey = (d) => localDate(mondayOf(d));
// the next lesson to study: first unfinished lesson in plan order
export function nextLesson() {
  const last = state().last && lesson(state().last.lesson);
  if (last && !lessonDone(last.id)) return last;
  return sequence().find((l) => !lessonDone(l.id)) || null;
}
