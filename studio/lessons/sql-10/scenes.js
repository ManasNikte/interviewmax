// Lesson video sql-10 · INNER JOIN. Beat 1 reuses the film's INNER JOIN scene; beats 2-5 cover NULL and dangling
// keys (and ON vs WHERE), one-to-many fan-out, double counting after a join, and indexing the foreign key.
import { THREE, C, S, V, lerp, clamp, win, rod, cell, glow, glassBox, setOpacity, at, tint, colLerp, label, screenLabel, keyTag, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, cpos, tintRow, DEFCAM, rowY, slide, drop, EMP, DEPT, RH, DEP } from "../../kits/sql/kit.js";

// 2 · Keys that never match: NULL and a dangling id both drop out; ON vs WHERE is the same for INNER
const B2 = (() => {
  const g = new THREE.Group();
  const DATA = [["Ada", 1], ["Ben", 1], ["Dee", 2], ["Finn", 3], ["Jay", null], ["Kim", 9]];
  const E = makeTable([["name", 1.3], ["dept_id", 1.25]], DATA); const XE = 6.0; E.g.position.set(XE, 6.3, 0); g.add(E.g);
  const D = makeTable([["id", 0.8], ["name", 1.3]], DEPT.slice(0, 3), { color: C.violet, head: C.pink }); const XD = 10.2; D.g.position.set(XD, 6.3, 0); g.add(D.g);
  const rods = DATA.map(() => { const r = rod(C.amber, 0.035, 0.9); g.add(r); return r; });
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.4);
    reset(E, u, 0.3, 0.06); reset(D, u, 0.6, 0.08);
    const tw = lt(0) + 1.6, tj = lt(0) + 5.0, tk = lt(1) + 2.6;
    DATA.forEach(([, d], i) => {
      const ok = d !== null && d <= 3, k = S(tw + i * 0.25, tw + i * 0.25 + 0.5, u);
      if (ok) {
        const a = cpos(E, E.rows[i], 1).add(V(0.66, 0, 0)), b = cpos(D, D.rows[d - 1], 0).add(V(-0.44, 0, 0));
        rods[i].userData.set(a, a.clone().lerp(b, k)); setOpacity(rods[i], k > 0.01 ? 1 : 0);
        tintRow(E.rows[i], colLerp(C.blue, C.teal, k));
      } else {
        rods[i].visible = false;
        const t = i === 4 ? tj : tk;
        tintRow(E.rows[i], colLerp(C.blue, C.red, S(t, t + 0.5, u))); drop(E.rows[i], S(t + 1.6, t + 2.8, u));
      }
    });
    draw(E); draw(D);
    const lx = (i) => cpos(E, E.rows[i], 1).add(V(1.9, 0, 0.5));
    label("NULL = 1? NULL", lx(4), "small red", win(tj + 0.2, tj + 2.0, u, 0.3));
    label("9 → no department", lx(5), "small red", win(tk + 0.2, tk + 2.0, u, 0.3));
    label("4 rows: Jay and Kim dropped", V(XE, 6.3 + rowY(6.2), 0.4), "tag teal", S(tk + 2.8, tk + 3.4, u));
    panel(u < lt(2) ? "SELECT e.name, d.name\nFROM employees AS e\nJOIN departments AS d\n  ON d.id = e.dept_id;"
      : "-- INNER JOIN: same rows\nJOIN departments d\n  ON d.id = e.dept_id AND d.name = 'Eng'\n-- ≡\nJOIN departments d ON d.id = e.dept_id\nWHERE d.name = 'Eng'", S(lt(0) + 0.8, lt(0) + 1.4, u), u < lt(2) ? "" : "teal");
    [4, 5].forEach((i) => fx("poof", V(XE, 6.3 + rowY(i), 0.6), u, (i === 4 ? tj : tk) + 2.1, { size: 1.0 }));
    keyTag("NULL never matches", S(tj + 1.0, tj + 1.8, u), "amber");
  } };
})();

// shared: 10 employees as chips, 8 orders as chips (Ada ×3, Ben ×2, Cy ×3)
const NAMES = ["Ada", "Ben", "Cy", "Dee", "Eve", "Finn", "Gus", "Hal", "Ivy", "Jay"], OWN = [0, 0, 0, 1, 1, 2, 2, 2];
const SAL = [150, 95, 120];

// 3 · One-to-many: each employee appears once per order → 8 rows
const B3 = (() => {
  const g = new THREE.Group();
  const ep = (i) => V(4.4 + (i % 5) * 1.2, 6.1 - Math.floor(i / 5) * 0.7, 0), op = (j) => V(4.4 + (j % 4) * 1.2 + 0.6, 4.0 - Math.floor(j / 4) * 0.7, 0);
  const ec = NAMES.map((_, i) => { const c = cell(C.blue, 1.05, 0.5, 0.5); at(c, ...ep(i).toArray()); g.add(c); return c; });
  const oc = OWN.map((_, j) => { const c = cell(C.violet, 1.05, 0.5, 0.5); at(c, ...op(j).toArray()); g.add(c); return c; });
  const rods = OWN.map(() => { const r = rod(C.amber, 0.03, 0.8); g.add(r); return r; });
  const J = makeTable([["e.name", 1.3], ["o.id", 1.0]], OWN.map((o, j) => [NAMES[o], "o" + (j + 1)]), { color: C.teal }); const XJ = 12.0; J.g.position.set(XJ, 7.0, 0); g.add(J.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 6.6);
    const tr = lt(0) + 3.0, tf = lt(1) + 3.0;
    ec.forEach((c, i) => { setOpacity(c, S(0.3 + i * 0.05, 0.8 + i * 0.05, u) * (i < 3 ? 1 : 1 - 0.6 * S(tf - 1.0, tf - 0.4, u))); tint(c, i < 3 ? colLerp(C.blue, C.teal, S(tr, tr + 0.6, u)) : C.blue);
      label(NAMES[i], ec[i].position.clone().add(V(0, 0, 0.3)), "small ink", S(0.3 + i * 0.05, 0.8 + i * 0.05, u)); });
    oc.forEach((c, j) => { setOpacity(c, S(0.9 + j * 0.05, 1.4 + j * 0.05, u)); label("o" + (j + 1), c.position.clone().add(V(0, 0, 0.3)), "small ink", S(0.9 + j * 0.05, 1.4 + j * 0.05, u));
      const a = c.position.clone().add(V(0, 0.25, 0)), b = ec[OWN[j]].position.clone().add(V(0, -0.25, 0)), k = S(tr + j * 0.2, tr + j * 0.2 + 0.5, u);
      rods[j].userData.set(a, a.clone().lerp(b, k)); setOpacity(rods[j], k > 0.01 ? 1 - 0.5 * S(tf + 3, tf + 3.6, u) : 0); });
    reset(J, u, 0, 0); J.head.a = 0;
    J.rows.forEach((r, j) => { const k = S(tf + j * 0.3, tf + j * 0.3 + 0.8, u); r.a = S(tf + j * 0.3, tf + j * 0.3 + 0.1, u);
      const from = op(j).sub(J.g.position); r.g.position.set(lerp(from.x, 0, k), lerp(from.y, rowY(j), k), Math.sin(k * Math.PI) * 1.2); });
    draw(J);
    label("10 employees", V(6.8, 6.85, 0), "small dim", S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("8 orders", V(6.8, 2.6, 0), "small dim", S(lt(1) + 1.4, lt(1) + 2.0, u));
    label("8 rows", V(XJ, 7.0 + rowY(8) + 0.05, 0.4), "tag teal", S(tf + 3.0, tf + 3.6, u));
    label("Ada ×3 · Ben ×2 · Cy ×3", V(8.6, 1.7, 0.4), "tag amber", S(tf + 3.6, tf + 4.2, u));
    panel("SELECT e.name, o.id\nFROM employees AS e\nJOIN orders AS o\n  ON o.emp_id = e.id;", S(lt(0) + 0.8, lt(0) + 1.4, u));
    keyTag("One row per matching pair", S(tf + 3.4, tf + 4.2, u), "teal");
  } };
})();

// 4 · Double counting: SUM(salary) after the fan-out says 1000; aggregate orders first, then join → 365
const B4 = (() => {
  const g = new THREE.Group();
  const J = makeTable([["e.name", 1.3], ["e.salary", 1.3], ["o.id", 1.0]], OWN.map((o, j) => [NAMES[o], SAL[o], "o" + (j + 1)])); const X = 7.0; J.g.position.set(X, 7.0, 0); g.add(J.g);
  const A = makeTable([["e.name", 1.3], ["e.salary", 1.3], ["orders", 1.2]], [["Ada", 150, 3], ["Ben", 95, 2], ["Cy", 120, 3]], { color: C.teal }); A.g.position.set(X, 7.0, 0); g.add(A.g);
  const sum = cell(C.red, 1.6, 0.7, 0.7); g.add(sum);
  const XS = 11.4, YS = 4.2;
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 6.0);
    reset(J, u, 0.3, 0.06); J.head.a = 0;
    const ts = lt(0) + 4.4, tt = lt(1) + 0.2, tfx = lt(2) + 3.0, swap = S(tfx - 0.6, tfx, u);
    J.rows.forEach((r, j) => {
      const dup = OWN.indexOf(OWN[j]) !== j;
      tint(r.cells[1], colLerp(C.blue, dup ? C.amber : C.blue, S(ts - 1.6, ts - 1.0, u)));
      const k = S(ts + j * 0.12, ts + j * 0.12 + 0.9, u), c = r.cells[1];
      const p = cpos(J, r, 1).lerp(V(XS, YS, 0.3), k).sub(J.g.position).sub(r.g.position); c.position.copy(p); c.position.z += Math.sin(k * Math.PI) * 1.0;
      c.userData.a = 1 - S(ts + j * 0.12 + 0.8, ts + j * 0.12 + 0.9, u);
    });
    draw(J, 1 - swap);
    // fix: one row per employee
    reset(A, u, tfx, 0.15); A.head.a = 0; draw(A, S(tfx, tfx + 0.5, u));
    at(sum, XS, YS, 0.3); setOpacity(sum, S(ts + 0.8, ts + 1.2, u)); tint(sum, colLerp(C.red, C.teal, S(tfx + 1.2, tfx + 1.8, u)));
    label(u < tfx + 1.5 ? "1000" : "365", V(XS, YS, 0.7), "num", S(ts + 1.4, ts + 1.8, u));
    label("SUM(e.salary)", V(XS, YS + 0.75, 0.3), "small dim", S(ts + 1.0, ts + 1.4, u));
    label("150 counted 3 times ✗", V(XS, YS - 0.85, 0.4), "tag red", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(tfx, tfx + 0.5, u)));
    label("real: 150 + 95 + 120 = 365", V(XS, YS - 0.85, 0.4), "tag teal", S(tfx + 1.6, tfx + 2.2, u));
    panel(u < lt(2) ? "SELECT SUM(e.salary)\nFROM employees e\nJOIN orders o ON o.emp_id = e.id;\n-- 1000 ✗"
      : "SELECT SUM(e.salary)\nFROM employees e\nJOIN (SELECT emp_id, COUNT(*) AS n\n      FROM orders GROUP BY emp_id) o\n  ON o.emp_id = e.id;   -- 365 ✓", S(lt(0) + 0.8, lt(0) + 1.4, u), u < lt(2) ? "red" : "teal");
    fx("sparkle", V(XS, YS, 0.8), u, tfx + 1.4, { pal: "teal", size: 1.2 });
    keyTag("Aggregate first, then join", S(tfx + 2.0, tfx + 2.8, u), "teal");
  } };
})();

// 5 · Index the join key: find Sales by name, then jump to its employees through an index on employees.dept_id
const B5 = (() => {
  const g = new THREE.Group();
  const D = makeTable([["id", 0.8], ["name", 1.3]], DEPT.slice(0, 3), { color: C.violet, head: C.pink }); const XD = 5.0; D.g.position.set(XD, 6.3, 0); g.add(D.g);
  const ORD = EMP.map((_, i) => i).sort((a, b) => EMP[a][2] - EMP[b][2] || a - b);
  const I = makeTable([["dept_id index", 1.9]], ORD.map((i) => [EMP[i][2]]), { color: C.teal, head: C.teal }); const XI = 8.0; I.g.position.set(XI, 6.3, 0); g.add(I.g);
  const E = emp("name", "dept_id"); const XE = 11.2; E.g.position.set(XE, 6.3, 0); g.add(E.g);
  const ptrs = [0, 1].map(() => { const r = rod(C.teal, 0.03, 0.9); g.add(r); return r; });
  const scan = glassBox(E.W + 0.3, RH, DEP + 0.5, C.amber, 0.16); g.add(scan);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 6.4);
    reset(D, u, 0.3, 0.08); reset(E, u, 0.6, 0.05);
    const ti = lt(1) + 0.4, tz = lt(1) + 3.4, ts = lt(2) + 0.6, dt = 0.4;
    reset(I, u, ti, 0.06);
    tintRow(D.rows[1], colLerp(C.violet, C.amber, S(lt(1) + 2.0, lt(1) + 2.6, u)));
    const SLOTS = [3, 4];   // index slots holding dept 2 → Dee (row 3), Eve (row 4)
    I.rows.forEach((r, s) => tintRow(r, colLerp(C.teal, EMP[ORD[s]][2] === 2 ? C.amber : C.teal, S(tz + 0.4, tz + 0.8, u))));
    SLOTS.forEach((s, n) => { const a = cpos(I, I.rows[s], 0).add(V(0.96, 0, 0)), b = cpos(E, E.rows[ORD[s]], 0).add(V(-0.66, 0, 0)), k = S(tz + 0.8 + n * 0.2, tz + 1.4 + n * 0.2, u);
      ptrs[n].userData.set(a, a.clone().lerp(b, k)); setOpacity(ptrs[n], (k > 0.01 ? 1 : 0) * (1 - S(lt(2) - 0.4, lt(2), u))); });
    const dimI = S(lt(2) - 0.4, lt(2) + 0.2, u);
    E.rows.forEach((r, i) => {
      const hit = EMP[i][2] === 2, k = S(ts + i * dt, ts + i * dt + 0.3, u);
      tintRow(r, colLerp(colLerp(C.blue, hit ? C.amber : C.blue, S(tz + 1.2, tz + 1.6, u) * (1 - dimI)), hit ? C.amber : C.red, k));
    });
    const sc = clamp((u - ts) / dt, 0, 7);
    at(scan, XE, 6.3 + rowY(sc - 0.5), 0.1); setOpacity(scan, win(ts - 0.3, ts + 7 * dt + 0.3, u, 0.3));
    draw(D); draw(I, 1 - 0.6 * dimI); draw(E);
    label("PRIMARY KEY: indexed", V(XD, 6.3 + rowY(3.4), 0.4), "tag violet", S(lt(0) + 4.0, lt(0) + 4.6, u));
    label("jump: 2 lookups", V(XI, 6.3 + rowY(7) + 0.05, 0.4), "tag teal", S(tz + 1.4, tz + 2.0, u) * (1 - dimI));
    label("no index: scan all 7", V(XE, 6.3 + rowY(7) + 0.05, 0.4), "tag red", S(ts + 7 * dt, ts + 7 * dt + 0.6, u));
    panel(u < lt(1) ? "SELECT e.name\nFROM employees e\nJOIN departments d\n  ON d.id = e.dept_id\nWHERE d.name = 'Sales';" : "CREATE INDEX idx_emp_dept\n  ON employees (dept_id);",
      S(lt(0) + 0.8, lt(0) + 1.4, u) * (1 - S(lt(2) - 0.4, lt(2), u)), u < lt(1) ? "" : "teal");
    panel("-- no index on employees.dept_id\n-- every row is read", S(lt(2) - 0.2, lt(2) + 0.4, u), "red");
    fx("zap", cpos(D, D.rows[1], 1).add(V(0.7, 0, 0.3)), u, tz, { to: cpos(I, I.rows[3], 0).add(V(-0.96, 0, 0.3)), size: 1.0 });
    keyTag("Index the foreign key column", S(tz + 1.8, tz + 2.6, u), "teal");
  } };
})();

lessonRun({
  course: "SQL", n: 10, title: "INNER JOIN", color: C.teal,
  takeaway: "Only matching pairs survive; one-to-many multiplies rows, so aggregate first and index keys.",
  beats: [
    { t: "Match rows", scene: FILM[10] },
    { t: "Keys that never match", scene: B2 },
    { t: "One to many", scene: B3 },
    { t: "Double counting", scene: B4 },
    { t: "Index the join key", scene: B5 },
  ],
});
