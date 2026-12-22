// Runs JavaScript solutions off the main thread. A fresh worker per run; the page terminates it on timeout.
import { runJs, show } from "./harness.js";
self.onmessage = (e) => {
  const { id, problem, code, tests } = e.data;
  const out = [];
  const fmt = (args) => args.map((a) => (typeof a === "string" ? a : show(a))).join(" ");
  const log = (...a) => out.push(fmt(a));
  globalThis.console = { ...console, log, info: log, warn: log, error: log, debug: log };
  try {
    const results = runJs(problem, code, tests);
    self.postMessage({ id, results, stdout: out.join("\n").slice(-4000) });
  } catch (err) {
    self.postMessage({ id, compileError: String(err && err.message ? err.message : err), stdout: out.join("\n").slice(-4000) });
  }
};
