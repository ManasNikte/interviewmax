// Lesson video sql-07 · DELETE. Beat 1 reuses the film's DELETE scene; beats 2-5 cover deleting duplicates (MIN(id)
// per group, ROW_NUMBER), the NOT IN + NULL trap, cascades (and SQLite's pragma), DROP/TRUNCATE, and soft deletes.
import { THREE, C, S, V, lerp, clamp, win, rod, setOpacity, at, tint, colLerp, label, screenLabel, keyTag, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, cpos, tintRow, DEFCAM, rowY, slide, drop, EMP, DEPT, RH, DEP } from "../../kits/sql/kit.js";

// 2 · Delete duplicates: group by (name, hired_at), keep MIN(id); ROW_NUMBER numbers the copies
const B2 = (() => {
  const g = new THREE.Group();
  const D = [[1, "Ada", "2019-04-01"], [2, "Ben", "2021-06-15"], [6, "Finn", "2022-11-01"], [8, "Ben", "2021-06-15"], [9, "Finn", "2022-11-01"], [10, "Finn", "2022-11-01"], [11, "Ada", "2024-01-02"]];
  const T = makeTable([["id", 0.8], ["name", 1.3], ["hired_at", 1.8]], D); const X = 6.4; T.g.position.set(X, 6.3, 0); g.add(T.g);
  const key = (r) => r[1] + r[2], grp = {}; D.forEach((r) => { (grp[key(r)] ??= []).push(r[0]); });
  const RN = D.map((r) => grp[key(r)].indexOf(r[0]) + 1), GC = { [key(D[0])]: C.blue, [key(D[1])]: C.violet, [key(D[2])]: C.amber, [key(D[6])]: C.green };
  const AFTER = [0, 1, 2, -1, -1, -1, 3];
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.0);
    reset(T, u, 0.3, 0.06);
    const tg = lt(1) + 1.0, tk = lt(1) + 4.0, tr = lt(2) + 2.0, td = lt(3) + 0.4, tu = td + 1.6;
    T.rows.forEach((r, i) => {
      const gc = GC[key(D[i])], kg = S(tg + i * 0.15, tg + i * 0.15 + 0.5, u);
      tintRow(r, colLerp(C.blue, gc, kg));
      if (RN[i] === 1) tint(r.cells[0], colLerp(gc, C.teal, S(tk, tk + 0.6, u)));
      else { tintRow(r, colLerp(gc, C.red, S(tk + 0.6, tk + 1.2, u))); drop(r, S(td + (i - 3) * 0.25, td + (i - 3) * 0.25 + 1.4, u)); }
      if (AFTER[i] >= 0) slide(r, i, AFTER[i], S(tu, tu + 0.8, u), 0.3, 0);
      const right = T.g.position.clone().add(r.g.position).add(V(T.W / 2 + 0.75, 0, 0.4));
      label(`rn ${RN[i]}`, right, "small " + (RN[i] === 1 ? "teal" : "red"), r.a * S(tr + i * 0.15, tr + i * 0.15 + 0.4, u));
      label(RN[i] === 1 ? "keep" : "delete", right.clone().add(V(1.3, 0, 0)), "small " + (RN[i] === 1 ? "teal" : "red"), r.a * S(tk + 0.6 + i * 0.1, tk + 1.0 + i * 0.1, u) * (1 - S(tu, tu + 0.5, u)));
    });
    draw(T);
    label("same name, different date → stays", cpos(T, T.rows[6], 2).add(V(0, -0.75, 0.4)), "tag teal", S(lt(3) + 4.2, lt(3) + 4.8, u));
    panel(u < lt(2) + 1.0 ? "DELETE FROM employees\nWHERE id NOT IN (\n  SELECT MIN(id)\n  FROM employees\n  GROUP BY name, hired_at\n);"
      : "ROW_NUMBER() OVER (\n  PARTITION BY name, hired_at\n  ORDER BY id\n) AS rn\n-- delete where rn > 1", S(lt(1) - 0.2, lt(1) + 0.4, u), u < lt(2) + 1.0 ? "" : "violet");
    [3, 4, 5].forEach((i) => fx("poof", V(X, 6.3 + rowY(i), 0.6), u, td + (i - 3) * 0.25 + 0.5, { size: 1.0 }));
    keyTag("Keep MIN(id) per duplicate group", S(tk + 1.2, tk + 2.0, u), "teal");
  } };
})();

// 3 · The NOT IN trap: a NULL in the list makes every test unknown, so nothing is deleted; NOT EXISTS works
const B3 = (() => {
  const g = new THREE.Group();
  const O = makeTable([["order", 1.1], ["emp_id", 1.2]], [["o1", 1], ["o2", 3], ["o3", 4], ["o4", 7]]); const X = 6.2; O.g.position.set(X, 6.3, 0); g.add(O.g);
  const F = makeTable([["former_staff.id", 2.1]], [[3], [7], [null]], { color: C.violet }); F.g.position.set(X + 5.3, 6.3, 0); g.add(F.g);
  const FORMER = [false, true, false, true];
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.0);
    reset(O, u, 0.3, 0.08); reset(F, u, 0.8, 0.12);
    const tn = lt(1) + 0.4, t3 = lt(2) + 1.2;
    tint(F.rows[2].cells[0], C.amber);
    O.rows.forEach((r, i) => {
      const k = S(tn + 1.0 + i * 0.4, tn + 1.4 + i * 0.4, u);
      tintRow(r, colLerp(colLerp(C.blue, FORMER[i] ? C.blue : C.amber, k * (1 - S(t3, t3 + 0.5, u))), FORMER[i] ? C.blue : C.red, S(t3 + 0.4, t3 + 0.9, u)));
      if (!FORMER[i]) drop(r, S(t3 + 1.2, t3 + 2.4, u));
      const lx = O.g.position.clone().add(r.g.position).add(V(O.W / 2 + 0.9, 0, 0.4));
      label(FORMER[i] ? "former" : `${[1, 3, 4, 7][i]} <> NULL → ?`, lx.add(V(0.4, 0, 0)), "small " + (FORMER[i] ? "dim" : "amber"), k * (1 - S(t3, t3 + 0.5, u)));
    });
    draw(O); draw(F);
    label("0 rows deleted", V(X, 6.3 + rowY(4.6), 0.4), "tag red", S(tn + 3.0, tn + 3.6, u) * (1 - S(t3, t3 + 0.5, u)));
    label("o1, o3 deleted ✓", V(X, 6.3 + rowY(4.6), 0.4), "tag teal", S(t3 + 2.2, t3 + 2.8, u));
    panel(u < t3 - 0.3 ? "DELETE FROM orders\nWHERE emp_id NOT IN\n  (SELECT id FROM former_staff);"
      : "DELETE FROM orders o\nWHERE NOT EXISTS\n  (SELECT 1 FROM former_staff f\n   WHERE f.id = o.emp_id);", S(lt(0) + 0.8, lt(0) + 1.4, u), u < t3 - 0.3 ? "red" : "teal");
    keyTag("NULL in NOT IN → deletes nothing", S(tn + 3.4, tn + 4.2, u), "amber");
  } };
})();

// 4 · Cascades: ON DELETE CASCADE takes the employees too, but SQLite needs the pragma; empty versus drop
const B4 = (() => {
  const g = new THREE.Group();
  const D = makeTable([["id", 0.8], ["name", 1.3]], DEPT.slice(0, 3), { color: C.violet, head: C.pink }); const XD = 10.2; D.g.position.set(XD, 6.3, 0); g.add(D.g);
  const E = emp("name", "dept_id"); const XE = 5.9; E.g.position.set(XE, 6.3, 0); g.add(E.g);
  const rods = EMP.map(() => { const r = rod(C.amber, 0.035, 0.8); g.add(r); return r; });
  const SALES = EMP.map((e) => e[2] === 2);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.2);
    reset(D, u, 0.3, 0.08); reset(E, u, 0.5, 0.05);
    // run 1 (cascade on): Sales and its two employees go; run 2 (pragma off): Sales goes, the employees stay as orphans
    const t1 = lt(0) + 4.0, r2 = S(lt(1) - 0.3, lt(1) + 0.3, u), t2 = lt(1) + 3.2;
    const sinkA = win(lt(1) - 0.5, lt(1) + 0.4, u, 0.4);
    const kD = r2 < 0.5 ? S(t1 + 0.6, t1 + 1.8, u) : S(t2, t2 + 1.2, u);
    tintRow(D.rows[1], colLerp(C.violet, C.red, r2 < 0.5 ? S(t1, t1 + 0.5, u) : S(t2 - 0.6, t2, u))); drop(D.rows[1], kD);
    E.rows.forEach((r, i) => {
      if (!SALES[i]) return;
      if (r2 < 0.5) { tintRow(r, colLerp(C.blue, C.red, S(t1 + 0.4, t1 + 0.9, u))); drop(r, S(t1 + 1.2, t1 + 2.4, u)); }
      else tintRow(r, colLerp(C.blue, C.amber, S(t2 + 1.2, t2 + 1.8, u)));
    });
    // empty versus drop
    const te = lt(2) + 0.8, tdp = lt(2) + 9.0;
    E.rows.forEach((r, i) => drop(r, S(te + i * 0.08, te + i * 0.08 + 1.2, u)));
    drop(E.head, S(tdp, tdp + 1.4, u));
    [D.head, D.rows[0], D.rows[2]].forEach((r) => { r.a *= 1 - S(lt(2), lt(2) + 0.6, u); });
    E.all.forEach((r) => { r.g.position.y -= 0.6 * sinkA; r.a *= 1 - 0.7 * sinkA; }); D.all.forEach((r) => { r.g.position.y -= 0.6 * sinkA; r.a *= 1 - 0.7 * sinkA; });
    EMP.forEach((e, i) => {
      const a = cpos(E, E.rows[i], 1).add(V(0.66, 0, 0)), b = cpos(D, D.rows[e[2] - 1], 0).add(V(-0.44, 0, 0));
      rods[i].userData.set(a, b); setOpacity(rods[i], S(lt(0) + 2.0, lt(0) + 2.6, u) * E.rows[i].a * D.rows[e[2] - 1].a * (1 - sinkA) * (SALES[i] && r2 > 0.5 && u > t2 + 0.3 ? 0 : 1));
    });
    draw(D); draw(E);
    label("cascade: Dee and Eve go too", V(XE, 6.3 + rowY(7) + 0.05, 0.4), "tag red", S(t1 + 2.0, t1 + 2.6, u) * (1 - S(lt(1) - 0.5, lt(1), u)));
    label("pragma off: orphans stay", V(XE, 6.3 + rowY(7) + 0.05, 0.4), "tag amber", S(t2 + 1.6, t2 + 2.2, u) * (1 - S(lt(2), lt(2) + 0.5, u)));
    label("empty: the shape stays", V(XE, 6.3 + 0.75, 0.4), "tag teal", win(te + 1.2, tdp, u, 0.4));
    label("DROP TABLE: gone", V(XE, 6.3 + rowY(2), 0.4), "tag red", S(tdp + 1.0, tdp + 1.6, u));
    const ph = u < lt(1) ? 0 : u < lt(2) ? 1 : u < tdp - 0.4 ? 2 : 3;
    panel(["dept_id INT REFERENCES departments(id)\n        ON DELETE CASCADE\n\nDELETE FROM departments WHERE id = 2;",
      "-- SQLite: run on every connection\nPRAGMA foreign_keys = ON;",
      "DELETE FROM employees;   -- empty\n-- TRUNCATE employees;   (not in SQLite)", "DROP TABLE employees;"][ph], S(lt(0) + 0.8, lt(0) + 1.4, u), ["", "amber", "", "red"][ph]);
    fx("boom", V(XE, 6.3 + rowY(3), 0.6), u, tdp + 0.3, { size: 1.3 });
    keyTag(u < lt(2) ? "SQLite: PRAGMA foreign_keys = ON" : "DELETE empties · DROP removes", u < lt(2) ? S(t2 + 1.8, t2 + 2.6, u) : S(tdp + 1.4, tdp + 2.2, u), "amber");
  } };
})();

// 5 · Soft delete: deleted_at instead of DELETE; undo is an UPDATE; every query must filter
const B5 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["id", 0.8], ["name", 1.3], ["deleted_at", 1.9]], [[1, "Ada", null], [2, "Ben", null], [3, "Cy", null], [4, "Dee", null], [5, "Eve", "2026-12-23"]]);
  const X = 6.6; T.g.position.set(X, 6.3, 0); g.add(T.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.0);
    reset(T, u, 0.3, 0.07);
    const eve = T.rows[4], c = eve.cells[2], ts = lt(0) + 3.4, kd = S(ts, ts + 0.9, u);
    const undo = win(lt(1) + 0.8, lt(1) + 3.2, u, 0.5), bug = S(lt(2) + 0.4, lt(2) + 1.0, u), fix = S(lt(2) + 3.0, lt(2) + 3.6, u);
    const set = kd * (1 - undo);
    c.rotation.x = kd * Math.PI * 2 + undo * Math.PI * 2;
    if (set < 0.5) { c.userData.txt = "NULL"; c.userData.cls = "small dim"; c.userData.a = 0.25; } else tint(c, C.amber);
    eve.a *= 1 - 0.6 * set * (1 - bug) - 0.7 * fix;
    tintRow(eve, colLerp(colLerp(C.blue, C.grey, set), C.red, bug * (1 - fix))); if (set >= 0.5) tint(c, colLerp(C.amber, C.red, bug * (1 - fix)));
    draw(T);
    label("still in the table", cpos(T, eve, 2).add(V(0, -0.75, 0.4)), "tag dim", S(ts + 1.0, ts + 1.6, u) * (1 - S(lt(1) + 0.6, lt(1) + 1.0, u)));
    label("undo: SET deleted_at = NULL", cpos(T, eve, 2).add(V(0, -0.75, 0.4)), "code teal", undo);
    label("Eve shows up again ✗", cpos(T, eve, 2).add(V(0, -0.75, 0.4)), "tag red", bug * (1 - fix));
    label("filtered ✓", cpos(T, eve, 2).add(V(0, -0.75, 0.4)), "tag teal", fix);
    const ph = u < lt(1) ? 0 : u < lt(2) ? 1 : u < lt(2) + 2.8 ? 2 : 3;
    panel(["UPDATE employees\nSET deleted_at = '2026-12-23'\nWHERE id = 5;",
      "SELECT * FROM employees\nWHERE deleted_at IS NULL;",
      "SELECT * FROM employees;   -- forgot it",
      "SELECT * FROM employees\nWHERE deleted_at IS NULL;\n\nCREATE INDEX live ON employees (name)\n  WHERE deleted_at IS NULL;"][ph], S(lt(0) + 0.8, lt(0) + 1.4, u), ["", "teal", "red", "teal"][ph]);
    label("table keeps growing", V(X, 6.3 + rowY(6.2), 0.4), "tag amber", S(lt(1) + 6.0, lt(1) + 6.6, u) * (1 - S(lt(2), lt(2) + 0.5, u)));
    keyTag("Soft delete: easy undo, filter everywhere", S(lt(1) + 3.6, lt(1) + 4.4, u), "amber");
  } };
})();

lessonRun({
  course: "SQL", n: 7, title: "DELETE", color: C.teal,
  takeaway: "Preview first, keep MIN(id) to dedupe, beware NOT IN with NULL, and know your cascades.",
  beats: [
    { t: "Remove rows", scene: FILM[7] },
    { t: "Delete duplicates", scene: B2 },
    { t: "The NOT IN trap", scene: B3 },
    { t: "Cascades", scene: B4 },
    { t: "Soft delete", scene: B5 },
  ],
});
