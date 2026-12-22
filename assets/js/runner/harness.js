// Test harness shared by the browser (Web Worker) and Node (tools/validate.mjs).
// A problem is one of three kinds:
//   function: call problem.function.javascript(...args) and compare with expected
//   class:    run ops like [["LRUCache", 2], ["put", 1, 1], ["get", 1]] and compare the list of return values
//   sql:      handled by sql-runner.js (rows compared with compareRows below)

// ---------- comparison ----------
const isNum = (x) => typeof x === "number";
export function canon(x) {
  // JSON-like normal form: undefined -> null, -0 -> 0, Map/Set -> arrays, typed arrays -> arrays
  if (x === undefined || x === null) return null;
  if (isNum(x)) return Object.is(x, -0) ? 0 : x;
  if (x instanceof Set) return [...x].map(canon);
  if (x instanceof Map) return Object.fromEntries([...x].map(([k, v]) => [String(k), canon(v)]));
  if (ArrayBuffer.isView(x)) return Array.from(x);
  if (Array.isArray(x)) return x.map(canon);
  if (typeof x === "object") { const o = {}; for (const k of Object.keys(x).sort()) o[k] = canon(x[k]); return o; }
  return x;
}
const key = (x) => JSON.stringify(x);
export function equal(a, b, mode = "exact", tol = 1e-6) {
  a = canon(a); b = canon(b);
  if (mode === "unordered" && Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    const sa = a.map(key).sort(), sb = b.map(key).sort();
    return sa.every((v, i) => v === sb[i]) || deepEq(sortDeep(a), sortDeep(b), tol);
  }
  if (mode === "nested-unordered") return deepEq(sortDeep(a, true), sortDeep(b, true), tol);
  return deepEq(a, b, mode === "float" ? tol : 0);
}
function sortDeep(x, inner = false) {
  if (!Array.isArray(x)) return x;
  const y = x.map((v) => (inner ? sortDeep(v, true) : v));
  return y.slice().sort((p, q) => (key(p) < key(q) ? -1 : key(p) > key(q) ? 1 : 0));
}
function deepEq(a, b, tol) {
  if (isNum(a) && isNum(b)) return tol ? Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)) : a === b;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((v, i) => deepEq(v, b[i], tol));
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    return ka.every((k) => deepEq(a[k], b[k], tol));
  }
  return a === b;
}
// rows from SQL: arrays of arrays; ordered or as a multiset
export function compareRows(got, want, ordered) {
  if (got.length !== want.length) return false;
  if (got.some((r) => r.length !== (want[0] || r).length)) return false;
  const norm = (rows) => rows.map((r) => r.map((v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v)));
  const g = norm(got), w = norm(want);
  if (ordered) return deepEq(g, w, 1e-6);
  const s = (rows) => rows.map(key).sort();
  const sg = s(g), sw = s(w);
  return sg.every((v, i) => v === sw[i]);
}
export const show = (x) => { try { const s = JSON.stringify(canon(x)); return s === undefined ? String(x) : s; } catch (e) { return String(x); } };
const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

// ---------- JavaScript ----------
// Compile user code and return the function or class named `name`.
export function compileJs(code, name) {
  // eslint-disable-next-line no-new-func
  const f = new Function(`"use strict";\n${code}\n;return (typeof ${name} !== "undefined") ? ${name} : undefined;`);
  const got = f();
  if (got === undefined) throw new Error(`Define ${name} in your code.`);
  return got;
}
// Run every test; returns [{ok, got, expected, error, ms, input}]
export function runJs(problem, code, tests) {
  const name = problem.kind === "class" ? problem.class.javascript : problem.function.javascript;
  const target = compileJs(code, name);
  return tests.map((t) => {
    const t0 = (globalThis.performance || Date).now();
    try {
      let got;
      if (problem.kind === "class") {
        const [[, ...ctorArgs], ...calls] = clone(t.ops);
        const inst = new target(...ctorArgs);
        got = [null];
        for (const [m, ...args] of calls) {
          if (typeof inst[m] !== "function") throw new Error(`${name} has no method ${m}()`);
          const r = inst[m](...args); got.push(r === undefined ? null : r);
        }
      } else {
        got = target(...clone(t.args));
      }
      const ok = equal(got, t.expected, problem.compare || "exact");
      return { ok, got: canon(got), expected: t.expected, ms: (globalThis.performance || Date).now() - t0 };
    } catch (e) {
      return { ok: false, error: String(e && e.message ? e.message : e), expected: t.expected, ms: 0 };
    }
  });
}
// a short readable description of a test's input, for the results panel
export function describeInput(problem, t) {
  if (problem.kind === "class") return t.ops.map(([m, ...a]) => `${m}(${a.map(show).join(", ")})`).join(" → ");
  const names = problem.params || [];
  return (t.args || []).map((a, i) => (names[i] ? `${names[i]} = ` : "") + show(a)).join(", ");
}
