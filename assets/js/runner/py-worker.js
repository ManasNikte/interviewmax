// Runs Python solutions in Pyodide (CPython compiled to WebAssembly). Loaded once and kept warm between runs.
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
let ready = null;
function boot() {
  ready ||= (async () => {
    importScripts(PYODIDE + "pyodide.js");
    const py = await loadPyodide({ indexURL: PYODIDE });
    const src = await (await fetch("harness.py")).text();
    py.FS.writeFile("/home/pyodide/harness.py", src);
    py.runPython("import sys\nsys.path.insert(0, '/home/pyodide')\nimport harness");
    return py;
  })().catch((err) => { ready = null; throw err; });   // a failed load can be retried
  return ready;
}
self.onmessage = async (e) => {
  if (e.data.warm) { try { await boot(); } catch (err) { /* reported on the next run */ } return; }
  const { id, problem, code, tests } = e.data;
  let py;
  try { py = await boot(); } catch (err) { self.postMessage({ id, loadError: "Python could not start: " + String(err && err.message ? err.message : err) + "." }); return; }
  self.postMessage({ id, started: true });
  try {
    const run = py.globals.get("harness").run;
    const text = run(JSON.stringify(problem), code, JSON.stringify(tests));
    run.destroy?.();
    const results = JSON.parse(text);
    self.postMessage({ id, results, stdout: (results[0] && results[0].stdout) || "" });
  } catch (err) {
    self.postMessage({ id, runError: String(err && err.message ? err.message : err).split("\n").slice(-3).join("\n") });
  }
};
