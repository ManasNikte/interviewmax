// Runs SQL in sql.js (SQLite compiled to WebAssembly). Each test gets a fresh in-memory database.
const SQLJS = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";
let ready = null;
function boot() {
  ready ||= (async () => { importScripts(SQLJS + "sql-wasm.js"); return initSqlJs({ locateFile: (f) => SQLJS + f }); })().catch((err) => { ready = null; throw err; });
  return ready;
}
self.onmessage = async (e) => {
  if (e.data.warm) { try { await boot(); } catch (err) { /* reported on the next run */ } return; }
  const { id, problem, code, tests } = e.data;
  let SQL;
  try { SQL = await boot(); } catch (err) { self.postMessage({ id, loadError: "The SQL engine could not load: " + err + "." }); return; }
  self.postMessage({ id, started: true });
  const results = tests.map((t) => {
    const db = new SQL.Database();
    const t0 = performance.now();
    try {
      db.exec(problem.setup);
      if (t.setup) db.exec(t.setup);
      // run statement by statement; the LAST statement's result is the answer (even when it returns no rows)
      let last = { columns: [], rows: [] };
      for (const stmt of db.iterateStatements(code)) {
        const columns = stmt.getColumnNames(), rows = [];
        while (stmt.step()) rows.push(stmt.get());
        last = { columns, rows };
        stmt.free();
      }
      return { columns: last.columns, rows: last.rows, ms: Math.round((performance.now() - t0) * 100) / 100 };
    } catch (err) {
      return { error: String(err && err.message ? err.message : err) };
    } finally { db.close(); }
  });
  self.postMessage({ id, raw: results });
};
