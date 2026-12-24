// Lesson video sql-13 · Aggregates. Beat 1 reuses the film's aggregates scene; beats 2-5 cover the three COUNTs,
// NULL skipping (AVG, COALESCE, REAL), the empty input (one row, NULL sums, COALESCE / TOTAL) and bare columns.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, colLerp, label, keyTag, fx, tint } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, tintRow, DEFCAM, rowY, drop } from "../../kits/sql/kit.js";

const at = (lt, s, i, x) => lt(i) + x * (s.le(i) - lt(i));

// 2 · Three kinds of COUNT
const B2 = (() => {
  const g = new THREE.Group();
  const T = emp("name", "dept_id", "manager_id"); T.g.position.set(4.4, 6.8, 0); g.add(T.g);
  const DC = [C.teal, C.violet, C.amber];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.2);
    reset(T, u, 0.6, 0.1);
    const c1 = (i) => S(at(lt, s, 1, 0.3) + i * 0.18, at(lt, s, 1, 0.3) + i * 0.18 + 0.3, u);
    const c2 = (i) => S(at(lt, s, 2, 0.45) + i * 0.15, at(lt, s, 2, 0.45) + i * 0.15 + 0.3, u);
    const c3 = S(at(lt, s, 3, 0.3), at(lt, s, 3, 0.5), u);
    const fade1 = S(lt(2) - 0.2, lt(2) + 0.3, u), fade2 = S(lt(3) - 0.2, lt(3) + 0.3, u);
    T.rows.forEach((r, i) => {
      tint(r.cells[0], colLerp(C.blue, C.teal, c1(i) * (1 - fade1)));
      if (i > 0) tint(r.cells[2], colLerp(C.blue, C.teal, c2(i) * (1 - fade2)));
      tint(r.cells[1], colLerp(C.blue, DC[[1, 1, 1, 2, 2, 3, 3][i] - 1], c3));
    });
    T.rows[0].cells[2].userData.cls = S(at(lt, s, 2, 0.3), at(lt, s, 2, 0.4), u) > 0.5 && u < lt(3) ? "small red" : undefined;
    draw(T);
    panel("SELECT COUNT(*),\n  COUNT(manager_id),\n  COUNT(DISTINCT dept_id)\nFROM employees;", S(0.4, 1.0, u));
    const x = 9.0;
    label("COUNT(*) = 7 rows", V(x, 6.8 + rowY(1), 0.4), "code teal", S(at(lt, s, 1, 0.3) + 1.4, at(lt, s, 1, 0.3) + 1.8, u));
    label("COUNT(manager_id) = 6", V(x, 6.8 + rowY(3), 0.4), "code teal", S(at(lt, s, 2, 0.45) + 1.2, at(lt, s, 2, 0.45) + 1.6, u));
    label("Ada: NULL, skipped", V(x, 6.8 + rowY(0), 0.4), "tag red", S(at(lt, s, 2, 0.3), at(lt, s, 2, 0.4), u) * (1 - fade2));
    label("COUNT(DISTINCT dept_id) = 3", V(x, 6.8 + rowY(5), 0.4), "code violet", S(at(lt, s, 3, 0.7), at(lt, s, 3, 0.8), u));
    keyTag("Has a manager: COUNT(manager_id)", S(at(lt, s, 4, 0.5), at(lt, s, 4, 0.5) + 0.8, u), "teal");
  } };
})();

// 3 · NULLs are skipped: AVG of 100, NULL, 200
const B3 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["salary", 1.4]], [[100], [null], [200]]); T.g.position.set(4.4, 6.2, 0); g.add(T.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.6);
    reset(T, u, lt(1) + 0.3, 0.6);
    const skip = S(at(lt, s, 2, 0.15), at(lt, s, 2, 0.3), u), zero = S(at(lt, s, 3, 0.45), at(lt, s, 3, 0.55), u) * (1 - S(lt(4) - 0.3, lt(4) + 0.3, u));
    const nul = T.rows[1].cells[0];
    nul.userData.a = 1 - 0.6 * skip * (1 - zero);
    nul.userData.txt = zero > 0.5 ? "0" : undefined; nul.userData.cls = zero > 0.5 ? "num s" : skip > 0.3 ? "small red" : undefined;
    [0, 2].forEach((i) => tintRow(T.rows[i], colLerp(C.blue, C.teal, skip)));
    draw(T);
    panel("SELECT AVG(salary)\nFROM employees;", S(lt(2) - 0.4, lt(2) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    panel("SELECT AVG(COALESCE(salary, 0))\nFROM employees;", S(lt(3) - 0.2, lt(3) + 0.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)), "amber");
    panel("SELECT AVG(salary)\nFROM employees;\n-- 150.0 (a REAL)", S(lt(4) - 0.2, lt(4) + 0.3, u), "violet");
    const x = 8.6;
    label("NULL: skipped", V(6.6, 6.2 + rowY(1), 0.4), "tag red", skip * (1 - zero));
    label("(100 + 200) / 2 values = 150", V(x, 6.2 + rowY(0), 0.4), "code teal", S(at(lt, s, 2, 0.6), at(lt, s, 2, 0.7), u));
    label("COALESCE(NULL, 0) → 0", V(6.9, 6.2 + rowY(1), 0.4), "tag amber", zero);
    label("(100 + 0 + 200) / 3 = 100", V(x, 6.2 + rowY(2), 0.4), "code amber", S(at(lt, s, 3, 0.8), at(lt, s, 3, 0.9), u) * (1 - S(lt(4) - 0.3, lt(4) + 0.3, u)));
    label("AVG → 150.0, a REAL", V(x, 6.2 + rowY(3.4), 0.4), "code violet", S(at(lt, s, 4, 0.4), at(lt, s, 4, 0.5), u));
    keyTag("AVG skips NULLs", S(at(lt, s, 2, 0.8), at(lt, s, 2, 0.8) + 0.8, u), "teal");
  } };
})();

// 4 · Empty input: one row, COUNT 0, the rest NULL
const B4 = (() => {
  const g = new THREE.Group();
  const T = emp("name", "dept_id"); T.g.position.set(3.9, 6.6, 0); g.add(T.g);
  const R = makeTable([["COUNT(*)", 1.4], ["SUM", 1.1], ["AVG", 1.1], ["MAX", 1.1]], [[0, null, null, null]], { color: C.teal });
  R.g.position.set(8.5, 5.6, 0); g.add(R.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.0);
    reset(T, u, 0.6, 0.1); reset(R, u, at(lt, s, 2, 0.4), 0.15);
    const no = S(at(lt, s, 1, 0.35), at(lt, s, 1, 0.45), u);
    T.rows.forEach((r, i) => { tint(r.cells[1], colLerp(C.blue, C.red, no)); drop(r, S(at(lt, s, 1, 0.7) + i * 0.06, at(lt, s, 1, 0.7) + i * 0.06 + 1.2, u)); });
    const r0 = R.rows[0];
    r0.cells[0].userData.a = S(at(lt, s, 3, 0.05), at(lt, s, 3, 0.2), u);
    [1, 2, 3].forEach((j) => { r0.cells[j].userData.a = S(at(lt, s, 3, 0.35) + j * 0.1, at(lt, s, 3, 0.5) + j * 0.1, u); });
    const co = S(at(lt, s, 4, 0.2), at(lt, s, 4, 0.3), u);
    r0.cells[1].userData.txt = co > 0.5 ? "0" : undefined; r0.cells[1].userData.cls = co > 0.5 ? "num s" : "small red";
    [2, 3].forEach((j) => { r0.cells[j].userData.cls = "small red"; });
    draw(T); draw(R);
    panel("SELECT COUNT(*), SUM(salary),\n       AVG(salary), MAX(salary)\nFROM employees\nWHERE dept_id = 4;", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    panel("SELECT COALESCE(SUM(salary), 0),\n       TOTAL(salary)\nFROM employees\nWHERE dept_id = 4;", S(lt(4) - 0.2, lt(4) + 0.3, u), "teal");
    label("no row has dept_id 4", V(3.9, 6.6 + rowY(3), 1.4), "tag red", no * (1 - S(at(lt, s, 1, 0.7), at(lt, s, 1, 0.8), u)));
    label("0 rows in", V(3.9, 4.0, 0.4), "tag red", S(s.le(1), s.le(1) + 0.5, u));
    label("still exactly 1 row out", V(8.5, 6.55, 0), "tag teal", S(at(lt, s, 2, 0.6), at(lt, s, 2, 0.7), u));
    label("SUM over nothing is NULL, not 0", V(8.5, 5.6 + rowY(1.5), 0.4), "code red", S(at(lt, s, 3, 0.6), at(lt, s, 3, 0.7), u) * (1 - co));
    label("COALESCE(SUM, 0) → 0   ·   TOTAL → 0.0", V(8.5, 5.6 + rowY(1.5), 0.4), "code teal", co);
    fx("poof", V(3.9, 6.6 + rowY(3), 0.6), u, at(lt, s, 1, 0.75), { size: 1.6 });
    keyTag("SUM of no rows = NULL", S(at(lt, s, 3, 0.75), at(lt, s, 3, 0.75) + 0.8, u), "amber");
  } };
})();

// 5 · Bare columns next to an aggregate
const B5 = (() => {
  const g = new THREE.Group();
  const T = emp("name", "salary"); T.g.position.set(3.9, 6.6, 0); g.add(T.g);
  const R = makeTable([["name", 1.3], ["MAX(salary)", 1.9]], [["?", 150]], { color: C.teal }); R.g.position.set(8.4, 5.9, 0); g.add(R.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.0);
    reset(T, u, 0.6, 0.1); reset(R, u, at(lt, s, 1, 0.3), 0.2);
    const mx = S(at(lt, s, 1, 0.2), at(lt, s, 1, 0.3), u), sq = S(at(lt, s, 2, 0.55), at(lt, s, 2, 0.65), u);
    const lim = S(at(lt, s, 3, 0.55), at(lt, s, 3, 0.7), u);
    tint(T.rows[0].cells[1], colLerp(C.blue, C.teal, mx)); tintRow(T.rows[0], colLerp(C.blue, C.teal, lim));
    T.rows.forEach((r, i) => { if (i > 0) r.a *= 1 - 0.75 * lim; });
    const nm = R.rows[0].cells[0];
    nm.userData.txt = sq > 0.5 ? "Ada" : "?"; nm.userData.cls = sq > 0.5 ? "num s" : "num s";
    tint(nm, colLerp(C.amber, C.teal, sq));
    draw(T); draw(R, 1 - S(lt(3) - 0.3, lt(3) + 0.2, u));
    panel("SELECT name, MAX(salary)\nFROM employees;", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "amber");
    panel("SELECT name, salary\nFROM employees\nORDER BY salary DESC\nLIMIT 1;", S(lt(3) - 0.2, lt(3) + 0.3, u), "teal");
    label("which name?", V(8.4 - 0.98, 5.9 + rowY(1), 0.4), "tag amber", S(at(lt, s, 1, 0.75), at(lt, s, 1, 0.85), u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    const pg = S(at(lt, s, 2, 0.05), at(lt, s, 2, 0.15), u);
    label("PostgreSQL: ERROR, name must be grouped or aggregated", V(9.2, 3.4, 0.4), "code red", pg * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("SQLite: Ada, from the max row", V(8.4, 5.9 + rowY(1.4), 0.4), "tag teal", sq * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("LIMIT 1 → Ada, 150 ✓", V(7.2, 6.6 + rowY(0), 0.4), "tag teal", S(at(lt, s, 3, 0.75), at(lt, s, 3, 0.85), u));
    fx("boom", V(9.2, 3.4, 0.4), u, at(lt, s, 2, 0.05), { size: 1.0, pal: "smoke" });
    keyTag("No bare columns beside aggregates", S(at(lt, s, 3, 0.3), at(lt, s, 3, 0.3) + 0.8, u), "amber");
  } };
})();

lessonRun({
  course: "SQL", n: 13, title: "Aggregates", color: C.teal,
  takeaway: "COUNT(*) counts rows, the rest skip NULLs, and an empty input still returns one row.",
  beats: [
    { t: "Many rows, one value", scene: FILM[13] },
    { t: "Three kinds of COUNT", scene: B2 },
    { t: "NULLs are skipped", scene: B3 },
    { t: "Empty input, one row", scene: B4 },
    { t: "Bare columns", scene: B5 },
  ],
});
