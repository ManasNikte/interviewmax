// Runs a problem's tests in the right sandbox and returns a LeetCode-style verdict.
// One run at a time per language: starting a run while another is in flight cancels the old one (its worker is
// terminated), and every message carries a run id so a late reply can never be scored against another problem.
import { compareRows } from "./harness.js";
const LIMIT = { javascript: 5000, python: 10000, sql: 5000 };
const BOOT_LIMIT = 60000;                       // Pyodide / sql.js download + start
const workers = {}, inflight = {};
let seq = 0;
function make(lang) {
  if (lang === "javascript") return new Worker(new URL("./js-worker.js", import.meta.url), { type: "module" });
  if (lang === "python") return new Worker(new URL("./py-worker.js", import.meta.url));
  return new Worker(new URL("./sql-worker.js", import.meta.url));
}
function drop(lang) { workers[lang]?.terminate(); delete workers[lang]; }
// warm up Python or SQL in the background so the first Run is fast
export function warm(lang) {
  if (lang === "javascript" || workers[lang]) return;
  workers[lang] = make(lang); workers[lang].postMessage({ warm: true });
}
export function run(problem, lang, code, mode, onStatus = () => {}) {
  const tests = mode === "run" ? problem.tests.filter((t) => t.sample) : problem.tests;
  if (inflight[lang]) inflight[lang]({ verdict: "Cancelled", results: [], note: "A newer run replaced this one." }, true);
  return new Promise((resolve) => {
    const id = ++seq;
    const w = lang === "javascript" ? make(lang) : (workers[lang] ||= make(lang));
    let timer = null, done = false; const t0 = performance.now();
    const finish = (r, kill) => {
      if (done) return; done = true; clearTimeout(timer);
      if (inflight[lang] === finish) delete inflight[lang];
      w.removeEventListener("message", onMsg); w.removeEventListener("error", onErr);
      if (lang === "javascript") w.terminate(); else if (kill) drop(lang);
      resolve({ ...r, tests, ms: Math.round(performance.now() - t0) });
    };
    inflight[lang] = finish;
    const arm = (ms, msg) => { clearTimeout(timer); timer = setTimeout(() => finish({ verdict: "Time Limit Exceeded", results: [], note: msg }, true), ms); };
    const tle = `Stopped after ${LIMIT[lang] / 1000} s. Look for an infinite loop or a slower-than-needed algorithm.`;
    if (lang === "javascript") arm(LIMIT[lang], tle);
    else { onStatus(lang === "python" ? "Starting Python (the first run downloads it, about 10 s)…" : "Starting SQLite…"); arm(BOOT_LIMIT, "The code engine did not start within 60 s. Check your internet connection and try again."); }
    const onErr = (e) => finish({ verdict: "Runtime Error", results: [], note: e.message || "The runner crashed." }, true);
    const onMsg = (e) => {
      const d = e.data;
      if (d.id !== id) return;                  // a reply to an older, cancelled run
      if (d.started) { onStatus("Running…"); arm(LIMIT[lang], tle); return; }
      if (d.loadError) return finish({ verdict: "Runner unavailable", results: [], note: d.loadError + " The Python and SQL engines load from a CDN the first time: check your connection and run again." }, true);
      if (d.runError) return finish({ verdict: "Runtime Error", results: [], note: d.runError, stdout: d.stdout });
      if (d.compileError) return finish({ verdict: "Compile Error", results: [], note: d.compileError, stdout: d.stdout });
      let results = d.results;
      if (d.raw) results = d.raw.map((r, i) => (r.error ? { ok: false, error: r.error, expected: tests[i]?.expected } :
        { ok: !!tests[i] && compareRows(r.rows, tests[i].expected.rows, !!problem.ordered), got: r, expected: tests[i]?.expected, ms: r.ms }));
      if (!Array.isArray(results) || results.length !== tests.length) return finish({ verdict: "Runtime Error", results: [], note: "The runner returned an unexpected result. Run again." }, true);
      const err = results.find((r) => r.error);
      const verdict = results.every((r) => r.ok) ? "Accepted" : err && !results.some((r) => !r.ok && !r.error) ? "Runtime Error" : "Wrong Answer";
      finish({ verdict, results, stdout: d.stdout || "" });
    };
    w.addEventListener("message", onMsg); w.addEventListener("error", onErr);
    w.postMessage({ id, problem: strip(problem), code, tests });
  });
}
const strip = (p) => ({ kind: p.kind, function: p.function, class: p.class, compare: p.compare, setup: p.setup, ordered: p.ordered, params: p.params });
