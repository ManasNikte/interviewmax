// Lesson video sql-16 · Subqueries. Beat 1 reuses the film's subquery scene; beats 2-5 cover correlated subqueries
// (per-row re-run, the NULL department), the one-row rule, EXISTS vs NOT IN, and derived tables / faster rewrites.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, colLerp, label, keyTag, fx, tint, rod, setOpacity } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, tintRow, DEFCAM, rowY, cpos, EMP } from "../../kits/sql/kit.js";

const at = (lt, s, i, x) => lt(i) + x * (s.le(i) - lt(i));
const DC = [C.teal, C.violet, C.amber];
const AVG = ["121.7", "80", "70"];

// 2 · Correlated subquery: each row's own department average
const B2 = (() => {
  const g = new THREE.Group();
  const rows = [...EMP.map((r) => [r[1], r[2], r[3], AVG[r[2] - 1]]), ["Jay", null, 60, null]];
  const T = makeTable([["name", 1.3], ["dept_id", 1.25], ["salary", 1.2], ["dept avg", 1.5]], rows); T.g.position.set(6.1, 7.0, 0); g.add(T.g);
  const PASS = [true, false, false, false, true, true, false, false];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.2);
    reset(T, u, 0.6, 0.08);
    const ti = (i) => at(lt, s, 1, 0.3) + i * 0.5;
    const dk = S(at(lt, s, 2, 0.1), at(lt, s, 2, 0.3), u), pk = S(at(lt, s, 3, 0.1), at(lt, s, 3, 0.25), u), jk = S(at(lt, s, 4, 0.3), at(lt, s, 4, 0.45), u);
    T.head.cells[3].userData.a = S(ti(0) - 0.4, ti(0), u);
    T.rows.forEach((r, i) => {
      const run = S(ti(i), ti(i) + 0.2, u) * (1 - S(ti(i) + 0.35, ti(i) + 0.55, u));
      r.cells[3].userData.a = S(ti(i) + 0.1, ti(i) + 0.4, u);
      const d = rows[i][1];
      const base = colLerp(C.blue, d ? DC[d - 1] : C.dim, dk);
      tintRow(r, colLerp(colLerp(base, C.amber, run), PASS[i] ? C.teal : C.red, pk * (i === 7 ? 0 : 1)));
      if (!PASS[i] && i < 7) r.a *= 1 - 0.55 * pk;
    });
    const jay = T.rows[7]; jay.cells[3].userData.cls = jk > 0.5 ? "small red" : undefined;
    tintRow(jay, colLerp(C.blue, C.red, jk)); jay.a *= 1 - 0.55 * S(at(lt, s, 4, 0.8), at(lt, s, 4, 0.9), u);
    draw(T);
    panel("SELECT e.name, e.salary\nFROM employees e\nWHERE e.salary > (\n  SELECT AVG(x.salary)\n  FROM employees x\n  WHERE x.dept_id = e.dept_id);", S(0.4, 1.0, u));
    label("re-run for each row", V(9.9, 7.0 + rowY(Math.min(7, Math.max(0, (u - ti(0)) / 0.5))), 0.4), "tag amber", S(ti(0), ti(0) + 0.3, u) * (1 - S(ti(7) + 0.5, ti(7) + 0.9, u)));
    label("120 < 121.7", V(10.0, 7.0 + rowY(2), 0.4), "tag red", S(at(lt, s, 3, 0.55), at(lt, s, 3, 0.65), u) * (1 - S(lt(4), lt(4) + 0.3, u)));
    label("Ada, Eve, Finn ✓", V(10.0, 7.0 + rowY(4), 0.4), "tag teal", S(at(lt, s, 3, 0.3), at(lt, s, 3, 0.4), u) * (1 - S(lt(4), lt(4) + 0.3, u)));
    label("60 > NULL → not true", V(10.7, 7.0 + rowY(7), 0.4), "code red", jk);
    keyTag("Correlated: uses the outer row", S(at(lt, s, 1, 0.2), at(lt, s, 1, 0.2) + 0.8, u), "amber");
  } };
})();

// 3 · The one-row rule: 1 row → a value, 0 rows → NULL, several → error (PostgreSQL) or the first row (SQLite)
const B3 = (() => {
  const g = new THREE.Group();
  const A = makeTable([["salary", 1.2]], [[95]], { color: C.teal }); A.g.position.set(5.0, 6.4, 0); g.add(A.g);
  const B = makeTable([["salary", 1.2]], [], { color: C.blue }); B.g.position.set(7.6, 6.4, 0); g.add(B.g);
  const M = makeTable([["salary", 1.2]], [[150], [120], [95]], { color: C.blue }); M.g.position.set(10.2, 6.4, 0); g.add(M.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.4);
    reset(A, u, at(lt, s, 1, 0.3), 0.2); reset(B, u, lt(2) + 0.1); reset(M, u, lt(3) + 0.1, 0.2);
    const sq = S(at(lt, s, 3, 0.65), at(lt, s, 3, 0.75), u);
    tintRow(M.rows[0], colLerp(C.blue, C.amber, sq)); M.rows.slice(1).forEach((r) => { r.a *= 1 - 0.6 * sq; });
    draw(A); draw(B); draw(M);
    panel("SELECT name FROM employees\nWHERE salary > (\n  SELECT salary\n  FROM employees\n  WHERE …\n);", S(0.4, 1.0, u));
    label("1 row", V(5.0, 7.3, 0), "tag teal", S(at(lt, s, 1, 0.3), at(lt, s, 1, 0.4), u));
    label("→ 95 ✓", V(5.0, 6.4 + rowY(1.4), 0.4), "tag teal", S(at(lt, s, 1, 0.6), at(lt, s, 1, 0.7), u));
    label("0 rows", V(7.6, 7.3, 0), "tag blue", S(lt(2), lt(2) + 0.4, u));
    label("→ NULL", V(7.6, 6.4 + rowY(0.4), 0.4), "tag amber", S(at(lt, s, 2, 0.4), at(lt, s, 2, 0.6), u));
    label("3 rows", V(10.2, 7.3, 0), "tag red", S(lt(3), lt(3) + 0.4, u));
    label("PostgreSQL: ERROR", V(10.2, 6.4 + rowY(3.3), 0.4), "tag red", S(at(lt, s, 3, 0.2), at(lt, s, 3, 0.3), u));
    label("SQLite: 150, silently", V(10.2, 6.4 + rowY(4.2), 0.4), "tag amber", sq);
    fx("boom", V(10.2, 6.4 + rowY(1), 0.6), u, at(lt, s, 3, 0.2), { size: 1.1, pal: "smoke" });
    keyTag("As a value: at most one row", S(at(lt, s, 1, 0.7), at(lt, s, 1, 0.7) + 0.8, u), "teal");
  } };
})();

// 4 · EXISTS stops at the first match; NOT EXISTS finds Legal; NOT IN breaks on Jay's NULL
const B4 = (() => {
  const g = new THREE.Group();
  const D = makeTable([["id", 0.8], ["name", 1.3]], [[1, "Eng"], [2, "Sales"], [3, "Ops"], [4, "Legal"]], { color: C.violet, head: C.pink });
  D.g.position.set(5.1, 7.0, 0); g.add(D.g);
  const NAMES = ["Ada", "Ben", "Cy", "Dee", "Eve", "Finn", "Gus", "Jay"];
  const L = makeTable(NAMES.map((n) => [n, 0.72]), [[1, 1, 1, 2, 2, 3, 3, null]], { color: C.blue }); L.g.position.set(7.7, 2.4, 0); g.add(L.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 6.5);
    reset(D, u, 0.6, 0.1); reset(L, u, 1.0, 0.04);
    const hit = S(at(lt, s, 1, 0.65), at(lt, s, 1, 0.75), u) * (1 - S(lt(2), lt(2) + 0.3, u));
    tintRow(D.rows[0], colLerp(C.violet, C.teal, hit));
    const scan = (j) => S(at(lt, s, 2, 0.35) + j * 0.15, at(lt, s, 2, 0.35) + j * 0.15 + 0.15, u) * (1 - S(lt(3), lt(3) + 0.3, u));
    const legal = S(at(lt, s, 2, 0.35) + 1.4, at(lt, s, 2, 0.35) + 1.7, u), nin = S(at(lt, s, 3, 0.3), at(lt, s, 3, 0.4), u), lost = S(at(lt, s, 3, 0.75), at(lt, s, 3, 0.85), u);
    L.rows[0].cells.forEach((c, j) => { if (j < 7) tint(c, colLerp(colLerp(C.blue, C.teal, j === 0 ? hit : 0), C.dim, scan(j))); });
    L.rows[0].cells[7].userData.cls = nin > 0.5 ? "small red" : undefined;
    tintRow(D.rows[3], colLerp(colLerp(C.violet, C.teal, legal), C.red, lost));
    draw(D); draw(L);
    panel("SELECT d.name\nFROM departments d\nWHERE EXISTS (\n  SELECT 1 FROM employees e\n  WHERE e.dept_id = d.id);", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    panel("SELECT d.name\nFROM departments d\nWHERE NOT EXISTS (\n  SELECT 1 FROM employees e\n  WHERE e.dept_id = d.id);", S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "teal");
    panel("SELECT d.name\nFROM departments d\nWHERE d.id NOT IN (\n  SELECT dept_id\n  FROM employees);", S(lt(3) - 0.2, lt(3) + 0.3, u), "red");
    label("employees.dept_id", V(7.7, 3.15, 0), "tag blue", S(1.0, 1.5, u));
    label("Eng: first match → stop", V(8.4, 7.0 + rowY(0), 0.4), "tag teal", hit);
    label("Legal: no match → NOT EXISTS ✓", V(8.7, 7.0 + rowY(3), 0.4), "tag teal", legal * (1 - S(lt(3), lt(3) + 0.3, u)));
    label("NULL in the list", V(7.7 + 2.9, 2.4 + rowY(1.2), 0.4), "tag red", nin);
    label("NOT IN → 0 rows ✗", V(8.7, 7.0 + rowY(3), 0.4), "tag red", lost);
    fx("spark", V(7.7 - 2.88, 2.4 + rowY(0), 0.5), u, at(lt, s, 1, 0.65), { size: 1.0 });
    keyTag("NOT EXISTS is NULL-safe", S(at(lt, s, 3, 0.85), at(lt, s, 3, 0.85) + 0.8, u), "teal");
  } };
})();

// 5 · Derived table: compute each department's average once, join it back
const B5 = (() => {
  const g = new THREE.Group();
  const T = emp("name", "dept_id", "salary"); T.g.position.set(5.0, 6.8, 0); g.add(T.g);
  const A = makeTable([["dept_id", 1.25], ["avg_sal", 1.3]], [[1, "121.7"], [2, "80"], [3, "70"]], { color: C.amber }); A.g.position.set(9.6, 6.8, 0); g.add(A.g);
  const rods = EMP.map(() => { const r = rod(C.amber, 0.03, 0.9); g.add(r); return r; });
  const PASS = [true, false, false, false, true, true, false];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.8);
    reset(T, u, 0.6, 0.08); reset(A, u, at(lt, s, 1, 0.35), 0.3);
    const pk = S(at(lt, s, 2, 0.1), at(lt, s, 2, 0.2), u), fade = S(lt(3) - 0.2, lt(3) + 0.4, u);
    EMP.forEach((e, i) => {
      const a = cpos(T, T.rows[i], 2).add(V(0.62, 0, 0)), b = cpos(A, A.rows[e[2] - 1], 0).add(V(-0.64, 0, 0));
      const k = S(at(lt, s, 1, 0.7) + i * 0.12, at(lt, s, 1, 0.7) + i * 0.12 + 0.4, u);
      rods[i].userData.set(a, a.clone().lerp(b, k)); setOpacity(rods[i], (k > 0.02 ? 1 : 0) * (1 - fade) * (1 - 0.5 * pk));
      tintRow(T.rows[i], colLerp(C.blue, PASS[i] ? C.teal : C.red, pk)); if (!PASS[i]) T.rows[i].a *= 1 - 0.55 * pk;
    });
    draw(T, 1 - 0.5 * fade); draw(A, 1 - 0.5 * fade);
    panel("SELECT e.name, e.salary\nFROM employees e\nJOIN (SELECT dept_id,\n        AVG(salary) AS avg_sal\n      FROM employees\n      GROUP BY dept_id) a\n  ON a.dept_id = e.dept_id\nWHERE e.salary > a.avg_sal;",
      S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "amber");
    panel("SELECT name, salary FROM (\n  SELECT name, salary,\n    AVG(salary) OVER (\n      PARTITION BY dept_id) AS a\n  FROM employees)\nWHERE salary > a;", S(lt(3) - 0.2, lt(3) + 0.3, u), "teal");
    label("computed once: 3 averages", V(9.6, 6.8 + rowY(3.4), 0.4), "tag amber", S(at(lt, s, 1, 0.45), at(lt, s, 1, 0.55), u) * (1 - fade));
    label("3 averages → O(n)", V(9.6, 6.8 + rowY(4.4), 0.4), "code teal", S(at(lt, s, 2, 0.4), at(lt, s, 2, 0.5), u) * (1 - fade));
    label("one per row → up to O(n²)", V(9.6, 6.8 + rowY(5.3), 0.4), "code red", S(at(lt, s, 2, 0.65), at(lt, s, 2, 0.75), u) * (1 - fade));
    label("EXPLAIN QUERY PLAN SELECT …", V(9.8, 3.0, 0.6), "code violet", S(at(lt, s, 3, 0.65), at(lt, s, 3, 0.75), u));
    keyTag("Compute once per group, then join", S(at(lt, s, 2, 0.8), at(lt, s, 2, 0.8) + 0.8, u), "teal");
  } };
})();

lessonRun({
  course: "SQL", n: 16, title: "Subqueries", color: C.teal,
  takeaway: "One value means one row; correlated runs per row; NOT EXISTS beats NOT IN; join to scale.",
  beats: [
    { t: "A query inside a query", scene: FILM[16] },
    { t: "Correlated subqueries", scene: B2 },
    { t: "The one-row rule", scene: B3 },
    { t: "EXISTS and NOT IN", scene: B4 },
    { t: "Derived tables", scene: B5 },
  ],
});
