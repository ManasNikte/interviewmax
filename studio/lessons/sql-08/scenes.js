// Lesson video sql-08 · CREATE / ALTER / DROP TABLE. Beat 1 reuses the film's DDL scene; beats 2-5 cover adding a
// NOT NULL column (DEFAULT), SQLite type affinity and STRICT, what SQLite's ALTER can do (and the rebuild), and
// re-runnable, transactional migrations. Pure functions of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glassBox, setOpacity, at, tint, colLerp, label, screenLabel, keyTag, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, reset, draw, panel, cpos, tintRow, DEFCAM, rowY, drop, EMP, RH, DEP } from "../../kits/sql/kit.js";

// 2 · A required column: NOT NULL without a default fails on existing rows; DEFAULT 'Staff' fills them
const B2 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["id", 0.8], ["name", 1.3], ["title", 1.4]], EMP.map((e) => [e[0], e[1], "Staff"])); const X = 6.6; T.g.position.set(X, 6.3, 0); g.add(T.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.0);
    reset(T, u, 0.3, 0.06);
    const t1 = lt(0) + 4.2, tf = lt(1) + 1.0, t2 = lt(2) + 1.0;
    const in1 = S(t1, t1 + 1.0, u) * (1 - S(tf + 1.4, tf + 2.2, u)), in2 = S(t2, t2 + 1.0, u), a = Math.max(in1, in2);
    T.all.forEach((r, i) => {
      const c = r.cells[2]; c.userData.a = a; c.position.x += (1 - a) * 2.2; c.position.z += Math.sin(a * Math.PI) * 0.5;
      if (r.head) return;
      const k2 = S(t2 + 0.8 + i * 0.15, t2 + 1.2 + i * 0.15, u);
      if (in2 < 0.01 || k2 < 0.5) { c.userData.txt = "NULL"; c.userData.cls = "small red"; tint(c, colLerp(C.amber, C.red, S(tf - 0.6, tf, u))); }
      else tint(c, C.teal);
    });
    draw(T);
    label("existing rows → NULL ✗", V(X, 6.3 + rowY(7) + 0.05, 0.4), "tag red", S(tf, tf + 0.6, u) * (1 - S(tf + 1.4, tf + 2.0, u)));
    label("every row: 'Staff' ✓", V(X, 6.3 + rowY(7) + 0.05, 0.4), "tag teal", S(t2 + 2.4, t2 + 3.0, u));
    panel(u < lt(2) ? "ALTER TABLE employees\nADD COLUMN title TEXT NOT NULL;" : "ALTER TABLE employees\nADD COLUMN title TEXT NOT NULL\n    DEFAULT 'Staff';",
      S(lt(0) + 0.8, lt(0) + 1.4, u), u < lt(1) ? "" : u < lt(2) ? "red" : "teal");
    fx("boom", V(X + 1.3, 6.3 + rowY(3), 0.6), u, tf - 0.2, { size: 1.2, pal: "smoke" });
    keyTag("NOT NULL column → needs a DEFAULT", S(t2 + 2.6, t2 + 3.4, u), "amber");
  } };
})();

// 3 · Types are hints: '42' converts to 42, 'abc' stays text; a STRICT table rejects it
const B3 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["id", 0.8], ["salary INTEGER", 2.2]], [[1, 150], [2, 95], [3, "42"], [4, "abc"]]); const X = 6.4; T.g.position.set(X, 6.3, 0); g.add(T.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.0);
    reset(T, u, 0.3, 0.06);
    const t3 = lt(1) + 0.6, t4 = lt(1) + 4.6, ts = lt(2) + 1.4;
    [[2, t3], [3, t4]].forEach(([i, t]) => {
      const r = T.rows[i], k = S(t, t + 1.1, u);
      r.a = S(t - 0.3, t, u); r.g.position.x = lerp(4.5, 0, k); r.g.position.z = Math.sin(k * Math.PI) * 1.0;
      const c = r.cells[1];
      if (i === 2) { const f = S(t + 1.6, t + 2.3, u); c.rotation.x = f * Math.PI * 2; c.userData.txt = f > 0.5 ? "42" : "'42'"; tint(c, colLerp(C.amber, C.teal, f)); }
      else { c.userData.txt = "'abc'"; tint(c, colLerp(C.amber, C.red, S(ts, ts + 0.4, u))); drop(r, S(ts + 0.8, ts + 2.0, u)); }
    });
    tint(T.rows[3].cells[0], colLerp(C.blue, C.red, S(ts, ts + 0.4, u)));
    draw(T);
    const TY = ["integer", "integer", "integer", "text"], TT = [lt(0) + 3.4, lt(0) + 3.4, t3 + 2.4, t4 + 1.4];
    T.rows.forEach((r, i) => label(TY[i], cpos(T, r, 1).add(V(1.9, 0, 0.4)), "small " + (i === 3 ? "amber" : "dim"), r.a * S(TT[i], TT[i] + 0.5, u)));
    label("typeof(salary)", cpos(T, T.head, 1).add(V(1.9, 0, 0.4)), "small dim", S(lt(0) + 3.4, lt(0) + 4.0, u));
    label("STRICT: rejected ✗", V(X, 6.3 + rowY(4.4), 0.4), "tag red", S(ts + 0.6, ts + 1.2, u));
    panel(u < ts - 0.6 ? "CREATE TABLE pay (\n  id     INTEGER PRIMARY KEY,\n  salary INTEGER\n);\nINSERT INTO pay (salary) VALUES ('42');\nINSERT INTO pay (salary) VALUES ('abc');"
      : "CREATE TABLE pay (\n  id     INTEGER PRIMARY KEY,\n  salary INTEGER\n) STRICT;\n-- 'abc' → error", S(lt(0) + 0.8, lt(0) + 1.4, u), u < ts - 0.6 ? "" : "teal");
    fx("boom", V(X, 6.3 + rowY(3), 0.6), u, ts + 0.3, { size: 1.0, pal: "smoke" });
    keyTag("SQLite types are hints · unless STRICT", S(t4 + 1.8, t4 + 2.6, u), "amber");
  } };
})();

// 4 · What SQLite's ALTER can do (rename a column, …); anything else is a rebuild: create, copy, drop, rename
const B4 = (() => {
  const g = new THREE.Group();
  const rows = EMP.slice(0, 4).map((e) => [e[0], e[1], e[5]]);
  const O = makeTable([["id", 0.8], ["name", 1.3], ["hired_at", 1.8]], rows); const XO = 6.3; O.g.position.set(XO, 6.3, 0); g.add(O.g);
  const N = makeTable([["id", 0.8], ["name", 1.3], ["start_date", 1.8]], rows, { color: C.teal }); const XN = 10.9; N.g.position.set(XN, 6.3, 0); g.add(N.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.6);
    reset(O, u, 0.3, 0.06); reset(N, u);
    // RENAME COLUMN hired_at → start_date (allowed)
    const kr = S(lt(0) + 5.4, lt(0) + 6.2, u), hc = O.head.cells[2];
    hc.rotation.x = kr * Math.PI * 2; if (kr > 0.5) { hc.userData.txt = "start_date"; tint(hc, C.teal, 0.45); }
    // rebuild: CREATE new (header), copy rows, DROP old, RENAME
    const tb = lt(1) + 3.4, tc = tb + 1.4, td = tc + 2.2, tn = td + 1.6;
    N.head.a = S(tb, tb + 0.6, u);
    N.rows.forEach((r, i) => {
      const k = S(tc + i * 0.3, tc + i * 0.3 + 0.9, u); r.a = S(tc + i * 0.3, tc + i * 0.3 + 0.1, u);
      r.g.position.x = lerp(XO - XN, 0, k); r.g.position.z = Math.sin(k * Math.PI) * 1.3;
    });
    O.all.forEach((r, i) => drop(r, S(td + i * 0.08, td + i * 0.08 + 1.4, u)));
    draw(O); draw(N);
    label("employees", V(XO, 6.3 + rowY(4.3), 0.4), "tag blue", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - S(td, td + 0.5, u)));
    label(u < tn ? "employees_new" : "employees", V(XN, 6.3 + rowY(4.3), 0.4), u < tn ? "tag dim" : "tag teal", S(tb, tb + 0.6, u));
    const steps = ["1 CREATE new", "2 copy rows", "3 DROP old", "4 RENAME"], TS = [tb, tc, td, tn];
    steps.forEach((s, j) => screenLabel(s, 1060 + j * 205, 820, "tag cx " + (u > TS[j] + 0.6 ? "teal" : "dim"), S(TS[j], TS[j] + 0.5, u)));
    panel(u < lt(1) ? "-- SQLite ALTER TABLE can:\nADD COLUMN …\nRENAME TO …\nRENAME COLUMN hired_at TO start_date\nDROP COLUMN …"
      : "CREATE TABLE employees_new (…);\nINSERT INTO employees_new\n  SELECT * FROM employees;\nDROP TABLE employees;\nALTER TABLE employees_new\n  RENAME TO employees;", S(lt(0) + 0.8, lt(0) + 1.4, u), u < lt(1) ? "" : "amber");
    keyTag("Other changes → rebuild the table", S(lt(1) + 1.6, lt(1) + 2.4, u), "amber");
  } };
})();

// 5 · Migrations you can rerun: IF [NOT] EXISTS; a transaction rolls a failed migration back; MySQL half-applies
const B5 = (() => {
  const g = new THREE.Group();
  const M = makeTable([["migration 002", 3.4]], [["CREATE projects"], ["ADD title"], ["DROP legacy_staff"]], { color: C.blue }); const X = 7.4; M.g.position.set(X, 6.0, 0); g.add(M.g);
  const tx = glassBox(3.9, 3 * RH + 0.4, DEP + 0.8, C.teal, 0.08); at(tx, X, 6.0 + rowY(1), 0); g.add(tx);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.4);
    reset(M, u, 0.3, 0.1);
    const r1 = lt(0) + 2.0, r2 = lt(0) + 5.6, tt = lt(1) + 1.0, tm = lt(2) + 0.6;
    const ph = u < lt(1) - 0.3 ? 0 : u < lt(2) - 0.3 ? 1 : 2;
    M.rows.forEach((r, i) => {
      let c = C.blue;
      if (ph === 0) { c = colLerp(colLerp(C.blue, C.teal, S(r1 + i * 0.6, r1 + i * 0.6 + 0.4, u)), C.blue, S(r2 - 0.6, r2 - 0.2, u)); c = colLerp(c, C.teal, S(r2 + i * 0.6, r2 + i * 0.6 + 0.4, u)); }
      else {
        const t0 = ph === 1 ? tt : tm, ok = S(t0 + i * 0.7, t0 + i * 0.7 + 0.4, u);
        if (i === 0) c = colLerp(C.blue, C.teal, ok);
        if (i === 1) c = colLerp(C.blue, C.red, ok);
        if (ph === 1 && i === 0) c = colLerp(c, C.grey, S(tt + 2.4, tt + 3.0, u));
        if (ph === 2 && i === 0) c = colLerp(c, C.amber, S(tm + 2.0, tm + 2.6, u));
      }
      tintRow(r, c);
    });
    draw(M);
    setOpacity(tx, ph === 1 ? S(lt(1), lt(1) + 0.6, u) * (1 - S(lt(2) - 0.6, lt(2) - 0.2, u)) : 0); tint(tx, colLerp(C.teal, C.red, S(tt + 0.9, tt + 1.3, u)));
    const lx = V(X, 6.0 + rowY(3.6), 0.4);
    label("run 1 ✓", V(X + 2.6, 6.0 + rowY(1), 0.4), "small teal", win(r1 + 1.6, r2, u, 0.3));
    label("run 2: no error ✓", lx, "tag teal", win(r2 + 1.8, lt(1) - 0.2, u, 0.4));
    label("rolled back: nothing applied", lx, "tag teal", win(tt + 3.0, lt(2) - 0.2, u, 0.4));
    label("MySQL: step 1 stays · half-applied ✗", lx, "tag red", S(tm + 2.4, tm + 3.0, u) * (1 - S(lt(2) + 7.6, lt(2) + 8.0, u)));
    label("up 002 ⇄ down 002", lx, "tag violet", S(lt(2) + 8.0, lt(2) + 8.6, u));
    label("transaction", V(X, 6.0 + 0.75, 0.6), "small teal", ph === 1 ? S(lt(1), lt(1) + 0.6, u) : 0);
    panel(ph === 0 ? "CREATE TABLE IF NOT EXISTS projects (…);\nALTER TABLE employees ADD COLUMN title …;\nDROP TABLE IF EXISTS legacy_staff;"
      : ph === 1 ? "BEGIN;\n  CREATE TABLE …;\n  ALTER TABLE …;   -- fails\n  DROP TABLE …;\nROLLBACK;   -- all or nothing" : "-- MySQL: each DDL commits at once\nCREATE TABLE …;   -- committed\nALTER TABLE …;    -- fails",
      S(lt(0) + 0.8, lt(0) + 1.4, u), ["teal", "teal", "red"][ph]);
    fx("sparkle", V(X, 6.0 + rowY(1), 0.6), u, r2 + 1.6, { pal: "teal", size: 1.3 });
    keyTag(ph < 2 ? "IF EXISTS + a transaction = rerunnable" : "MySQL DDL commits implicitly", ph < 2 ? S(r2 + 2.2, r2 + 3.0, u) : S(tm + 2.6, tm + 3.4, u), ph < 2 ? "teal" : "red");
  } };
})();

lessonRun({
  course: "SQL", n: 8, title: "CREATE / ALTER / DROP", color: C.teal,
  takeaway: "Default your NOT NULL columns, declare exact types, rebuild when ALTER can't, rerun safely.",
  beats: [
    { t: "Shape a table", scene: FILM[8] },
    { t: "A required column", scene: B2 },
    { t: "Types are hints", scene: B3 },
    { t: "What ALTER can do", scene: B4 },
    { t: "Migrations you can rerun", scene: B5 },
  ],
});
