// Lesson video sql-17 · CTE (WITH). Beat 1 reuses the film's CTE scene; beats 2-5 cover chained CTEs (payroll share),
// a recursive walk with depth and its stopping rule, cycles and their guards, and where a CTE lives (one statement,
// views, inline vs materialised). Every frame is a pure function of (u, lt).
import { THREE, C, S, V, colLerp, label, keyTag, fx, tint, rod, arrow, cell, glassBox, setOpacity, pop, at as place } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, reset, draw, panel, tintRow, DEFCAM, rowY, cpos, RH } from "../../kits/sql/kit.js";

const at = (lt, s, i, x) => lt(i) + x * (s.le(i) - lt(i));
const LC = [C.teal, C.violet, C.amber];

// 2 · Chaining steps: dept_pay → total → share
const B2 = (() => {
  const g = new THREE.Group();
  const P = makeTable([["dept", 1.1], ["pay", 1.0]], [["Eng", 365], ["Sales", 160], ["Ops", 140]], { color: C.violet }); P.g.position.set(5.9, 5.8, 0); g.add(P.g);
  const T = makeTable([["t", 1.0]], [[665]], { color: C.amber }); T.g.position.set(8.3, 5.8, 0); g.add(T.g);
  const R = makeTable([["dept", 1.1], ["share", 1.2]], [["Eng", "54.9%"], ["Sales", "24.1%"], ["Ops", "21.1%"]], { color: C.teal }); R.g.position.set(10.7, 5.8, 0); g.add(R.g);
  const r1 = P.rows.map(() => { const r = rod(C.amber, 0.03, 0.9); g.add(r); return r; });
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.8);
    reset(P, u, at(lt, s, 1, 0.3), 0.3); reset(T, u, at(lt, s, 2, 0.6), 0.2); reset(R, u, at(lt, s, 3, 0.3), 0.3);
    P.rows.forEach((r, i) => {
      const a = cpos(P, r, 1).add(V(0.52, 0, 0)), b = cpos(T, T.rows[0], 0).add(V(-0.52, 0, 0));
      const k = S(at(lt, s, 2, 0.3) + i * 0.1, at(lt, s, 2, 0.3) + i * 0.1 + 0.5, u);
      r1[i].userData.set(a, a.clone().lerp(b, k)); setOpacity(r1[i], (k > 0.02 ? 1 : 0) * (1 - S(lt(3), lt(3) + 0.5, u)));
    });
    const hi = S(at(lt, s, 3, 0.55), at(lt, s, 3, 0.65), u);
    tintRow(R.rows[0], colLerp(C.teal, C.amber, hi));
    draw(P); draw(T); draw(R);
    panel("WITH dept_pay AS (\n  SELECT dept_id,\n    SUM(salary) AS pay\n  FROM employees\n  GROUP BY dept_id),\ntotal AS (\n  SELECT SUM(pay) AS t\n  FROM dept_pay)\nSELECT dept_id,\n  pay * 100.0 / t AS share\nFROM dept_pay, total;", S(0.4, 1.0, u));
    label("1 · dept_pay", V(5.9, 6.55, 0), "tag violet", S(at(lt, s, 1, 0.1), at(lt, s, 1, 0.2), u));
    label("2 · total", V(8.3, 6.55, 0), "tag amber", S(lt(2), lt(2) + 0.4, u));
    label("3 · final SELECT", V(10.7, 6.55, 0), "tag teal", S(lt(3), lt(3) + 0.4, u));
    label("365 / 665 ≈ 55%", V(10.7, 5.8 + rowY(3.3), 0.4), "code amber", hi);
    label("nested: reads inside out", V(8.3, 2.4, 0.4), "tag red", S(at(lt, s, 4, 0.1), at(lt, s, 4, 0.2), u));
    label("named steps: top to bottom ✓", V(8.3, 1.8, 0.4), "tag teal", S(at(lt, s, 4, 0.45), at(lt, s, 4, 0.55), u));
    keyTag("Later CTEs read earlier ones", S(at(lt, s, 2, 0.8), at(lt, s, 2, 0.8) + 0.8, u), "teal");
  } };
})();

// 3 · Recursive walk with depth: anchor, rounds, stop on an empty round
const B3 = (() => {
  const g = new THREE.Group();
  const D = [["Ada", 0], ["Ben", 1], ["Dee", 1], ["Finn", 1], ["Cy", 2], ["Eve", 2], ["Gus", 2]];
  const T = makeTable([["name", 1.3], ["depth", 1.0]], D, { color: C.blue }); T.g.position.set(9.0, 6.6, 0); g.add(T.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.2);
    reset(T);
    T.head.a = S(lt(1), lt(1) + 0.4, u);
    const tr = [at(lt, s, 1, 0.3), at(lt, s, 3, 0.15), at(lt, s, 3, 0.15), at(lt, s, 3, 0.15), at(lt, s, 3, 0.6), at(lt, s, 3, 0.6), at(lt, s, 3, 0.6)];
    T.rows.forEach((r, i) => {
      const k = S(tr[i] + (i ? (i - 1) % 3 : 0) * 0.25, tr[i] + (i ? (i - 1) % 3 : 0) * 0.25 + 0.4, u);
      r.a = k; r.g.position.z = (1 - k) * 1.2; tintRow(r, LC[D[i][1]]);
    });
    draw(T);
    panel("WITH RECURSIVE tree AS (\n  SELECT id, name, 0 AS depth\n  FROM employees\n  WHERE name = 'Ada'\n  UNION ALL\n  SELECT e.id, e.name,\n         t.depth + 1\n  FROM employees e\n  JOIN tree t\n    ON e.manager_id = t.id)\nSELECT name, depth FROM tree;", S(0.4, 1.0, u));
    const x = 11.6;
    label("anchor", V(x, 6.6 + rowY(0), 0.4), "tag teal", S(at(lt, s, 1, 0.4), at(lt, s, 1, 0.5), u));
    label("joins the rows found so far", V(x + 0.6, 6.6 + rowY(1.6), 0.4), "tag violet", S(at(lt, s, 2, 0.4), at(lt, s, 2, 0.5), u) * (1 - S(lt(3), lt(3) + 0.3, u)));
    label("round 1", V(x, 6.6 + rowY(2), 0.4), "tag violet", S(at(lt, s, 3, 0.2), at(lt, s, 3, 0.3), u));
    label("round 2", V(x, 6.6 + rowY(5), 0.4), "tag amber", S(at(lt, s, 3, 0.65), at(lt, s, 3, 0.75), u));
    label("round 3: 0 rows → stop", V(9.0, 6.6 + rowY(7.2), 0.4), "tag teal", S(at(lt, s, 4, 0.3), at(lt, s, 4, 0.4), u));
    fx("sparkle", V(9.0, 6.6 + rowY(7.2), 0.6), u, at(lt, s, 4, 0.35), { pal: "teal", size: 1.2 });
    keyTag("Stops when a round adds no rows", S(at(lt, s, 4, 0.5), at(lt, s, 4, 0.5) + 0.8, u), "teal");
  } };
})();

// 4 · Cycles: Ben ↔ Cy loops forever under UNION ALL; a depth cap stops it
const B4 = (() => {
  const g = new THREE.Group();
  const nb = cell(C.violet, 1.3, 0.6, 0.6, 0.3), nc = cell(C.violet, 1.3, 0.6, 0.6, 0.3); place(nb, 5.6, 5.2, 0); place(nc, 8.2, 5.2, 0); g.add(nb, nc);
  const a1 = arrow(C.red, 0.04, 1), a2 = arrow(C.red, 0.04, 1); g.add(a1, a2);
  const ROWS = Array.from({ length: 7 }, (_, i) => [i % 2 ? "Cy" : "Ben", i + 1]);
  const T = makeTable([["name", 1.3], ["depth", 1.0]], ROWS, { color: C.red }); T.g.position.set(11.0, 6.8, 0); g.add(T.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.9);
    const nk = S(lt(1) + 0.2, lt(1) + 0.7, u); pop(nb, nk); pop(nc, nk);
    const ak = S(at(lt, s, 1, 0.4), at(lt, s, 1, 0.6), u), bk = S(at(lt, s, 1, 0.75), at(lt, s, 1, 0.9), u);
    a1.userData.set(V(6.3, 5.35, 0), V(6.3, 5.35, 0).lerp(V(7.5, 5.35, 0), ak)); setOpacity(a1, ak > 0.02 ? 1 : 0);
    a2.userData.set(V(7.5, 5.05, 0), V(7.5, 5.05, 0).lerp(V(6.3, 5.05, 0), bk)); setOpacity(a2, bk > 0.02 ? 1 : 0);
    label("Ben", V(5.6, 5.2, 0.35), "num s", nk); label("Cy", V(8.2, 5.2, 0.35), "num s", nk);
    label("manages", V(6.9, 5.75, 0.3), "small red", ak); label("manages", V(6.9, 4.6, 0.3), "small red", bk);
    reset(T);
    const fix = S(at(lt, s, 3, 0.25), at(lt, s, 3, 0.35), u);
    T.head.a = S(lt(2), lt(2) + 0.4, u);
    T.rows.forEach((r, i) => { r.a = S(lt(2) + 0.6 + i * 0.6, lt(2) + 0.9 + i * 0.6, u); tintRow(r, colLerp(C.red, C.teal, fix)); });
    draw(T);
    label("… round after round, forever", V(11.0, 6.8 + rowY(7.2), 0.4), "tag red", S(lt(2) + 4.6, lt(2) + 5.2, u) * (1 - fix));
    label("depth < 10 → stops at depth 10", V(11.0, 6.8 + rowY(7.2), 0.4), "tag teal", fix);
    panel("SELECT e.id, e.name,\n       t.depth + 1\nFROM employees e\nJOIN tree t\n  ON e.manager_id = t.id\nWHERE t.depth < 10", S(lt(3) - 0.2, lt(3) + 0.3, u), "teal");
    fx("fire", V(11.0, 6.8 + rowY(7.4), 0.3), u, lt(2) + 2.0, { until: at(lt, s, 3, 0.3), w: 2.2, size: 1.0 });
    keyTag("Cap the depth, or use UNION", S(at(lt, s, 3, 0.6), at(lt, s, 3, 0.6) + 0.8, u), "amber");
  } };
})();

// 5 · Where a CTE lives: one statement; a VIEW persists; inline vs materialised
const B5 = (() => {
  const g = new THREE.Group();
  const cap1 = glassBox(3.0, 3.0, 1.2, C.blue, 0.1); place(cap1, 5.8, 4.9, 0); g.add(cap1);
  const A = makeTable([["dept", 1.1], ["avg", 1.1]], [["Eng", "121.7"], ["Sales", "80"], ["Ops", "70"]], { color: C.violet }); A.g.position.set(5.8, 6.0, 0); g.add(A.g);
  const Vw = makeTable([["dept", 1.1], ["avg", 1.1]], [["Eng", "121.7"], ["Sales", "80"], ["Ops", "70"]], { color: C.teal }); Vw.g.position.set(9.8, 6.0, 0); g.add(Vw.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.6);
    const end = S(at(lt, s, 1, 0.3), at(lt, s, 1, 0.42), u);
    reset(A, u, 0.6, 0.12); A.all.forEach((r) => { r.a *= 1 - end; });
    setOpacity(cap1, S(0.5, 1.0, u) * (1 - 0.7 * end));
    reset(Vw, u, at(lt, s, 1, 0.7), 0.15);
    const fin = S(lt(2) - 0.2, lt(2) + 0.4, u);
    draw(A); draw(Vw, 1 - 0.5 * fin);
    label("WITH dept_avg: this statement only", V(5.8, 6.85, 0), "tag blue", S(0.8, 1.4, u) * (1 - end));
    label("statement ends → gone", V(5.8, 4.9, 0.8), "tag red", end * (1 - fin));
    label("VIEW dept_avg: stays", V(9.8, 6.85, 0), "tag teal", S(at(lt, s, 1, 0.75), at(lt, s, 1, 0.85), u));
    panel("CREATE VIEW dept_avg AS\n  SELECT dept_id,\n    AVG(salary) AS avg\n  FROM employees\n  GROUP BY dept_id;", S(at(lt, s, 1, 0.65), at(lt, s, 1, 0.75), u) * (1 - S(lt(3) - 0.3, lt(3), u)), "teal");
    label(u > at(lt, s, 3, 0.15) ? "inline (PostgreSQL 12+ default): like a subquery" : "inline: pasted in like a subquery", V(7.8, 2.9, 0.4), "tag violet", S(at(lt, s, 2, 0.1), at(lt, s, 2, 0.2), u));
    label("materialise: computed once, kept as a temp result", V(7.8, 2.3, 0.4), "tag amber", S(at(lt, s, 2, 0.5), at(lt, s, 2, 0.6), u));
    panel("WITH dept_avg AS MATERIALIZED (\n  SELECT …)\nSELECT …;\n-- or AS NOT MATERIALIZED\n-- SQLite 3.35+", S(lt(3) - 0.2, lt(3) + 0.3, u), "amber");
    fx("poof", V(5.8, 6.0 + rowY(1), 0.6), u, at(lt, s, 1, 0.3), { size: 1.6 });
    keyTag("A CTE lives for one statement", S(at(lt, s, 1, 0.45), at(lt, s, 1, 0.45) + 0.8, u), "amber");
  } };
})();

lessonRun({
  course: "SQL", n: 17, title: "CTE (WITH)", color: C.teal,
  takeaway: "Name each step with WITH; recurse from an anchor until a round adds nothing, and cap cycles.",
  beats: [
    { t: "Name a step", scene: FILM[17] },
    { t: "Chaining steps", scene: B2 },
    { t: "Recursion with depth", scene: B3 },
    { t: "Stopping cycles", scene: B4 },
    { t: "Where a CTE lives", scene: B5 },
  ],
});
