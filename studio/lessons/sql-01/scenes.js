// Lesson video sql-01 · SELECT / FROM. Beat 1 reuses the film's SELECT scene; beats 2-5 cover expressions and aliases,
// NULL in expressions, the logical run order, and the two habits (ORDER BY, no SELECT *). Pure functions of (u, lt).
import { THREE, C, S, V, lerp, win, glassBox, setOpacity, at, tint, colLerp, label, screenLabel, keyTag, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, cpos, tintRow, DEFCAM, rowY, slide, EMP, CW, RH, DEP } from "../../kits/sql/kit.js";

// 2 · Expressions and AS: computed columns grow beside the table; integer division; a literal column
const B2 = (() => {
  const g = new THREE.Group();
  const INT = [12, 7, 10, 5, 7, 6, 5], DEC = ["12.5", "7.92", "10.0", "5.83", "7.5", "6.67", "5.0"];
  const T = makeTable([["name", 1.3], ["salary", 1.2], ["monthly", 1.4], ["email", 2.3], ["status", 1.3]],
    EMP.map((e, i) => [e[1], e[3], INT[i], e[1].toLowerCase() + "@corp.io", "active"]));
  const X = 7.6; T.g.position.set(X, 6.3, 0); g.add(T.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 4.9);
    reset(T, u, 0.3, 0.06);
    const tm = lt(0) + 2.6, te = lt(0) + 5.2, tf = lt(2) + 2.4, ts = lt(3) + 1.0;
    T.all.forEach((r, i) => {
      const d = (i - 1) * 0.12;
      [[2, tm], [3, te], [4, ts]].forEach(([j, t0]) => { const k = S(t0 + d, t0 + d + 0.5, u); r.cells[j].userData.a = k; r.cells[j].position.z = (1 - k) * 0.9; });
      if (!r.head && i > 0) {
        tint(r.cells[2], colLerp(C.teal, C.amber, win(lt(2), tf + 0.6, u, 0.4)));
        tint(r.cells[3], C.teal); tint(r.cells[4], C.violet);
        const k = S(tf + d, tf + d + 0.7, u); const c = r.cells[2];
        c.rotation.x = k * Math.PI * 2; c.position.z += Math.sin(k * Math.PI) * 0.5;
        if (k > 0.5) c.userData.txt = DEC[i - 1];
      }
    });
    // AS: the header names light up
    const as = win(lt(1) + 0.2, lt(1) + 3.2, u, 0.4);
    [2, 3].forEach((j) => tint(T.head.cells[j], colLerp(C.violet, C.amber, as), 0.45));
    draw(T);
    const p1 = "SELECT name, salary,\n       salary / 12 AS monthly,\n       lower(name) || '@corp.io' AS email\nFROM employees;";
    const p2 = "SELECT name, salary,\n       salary / 12.0 AS monthly,\n       lower(name) || '@corp.io' AS email\nFROM employees;";
    const p3 = "SELECT name, salary,\n       salary / 12.0 AS monthly,\n       lower(name) || '@corp.io' AS email,\n       'active' AS status\nFROM employees;";
    panel(u < tf ? p1 : u < lt(3) + 0.4 ? p2 : p3, S(lt(0) + 0.6, lt(0) + 1.2, u), u < tf ? "" : "teal");
    screenLabel("MySQL:  CONCAT(lower(name), '@corp.io')", 110, 520, "code amber", win(lt(1) + 3.0, lt(2) - 0.2, u, 0.4));
    const ada = cpos(T, T.rows[0], 2);
    label("150 / 12 → 12 (integer)", ada.clone().add(V(0, 1.6, 0.4)), "tag red", win(lt(2) + 0.6, tf + 0.4, u, 0.4));
    label("150 / 12.0 → 12.5", ada.clone().add(V(0, 1.6, 0.4)), "tag teal", S(tf + 0.6, tf + 1.2, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    fx("sparkle", ada.clone().add(V(0, 0, 0.6)), u, tf + 0.5, { pal: "teal", size: 1.2 });
    keyTag("Integer ÷ integer drops the fraction", S(lt(2) + 2.0, lt(2) + 2.8, u), "amber");
  } };
})();

// 3 · NULL spreads: manager_id + 1 is NULL for Ada; COALESCE fills a fallback
const B3 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["name", 1.3], ["manager_id", 1.6], ["manager_id + 1", 1.9], ["COALESCE", 1.5]],
    EMP.map((e) => [e[1], e[4], e[4] === null ? null : e[4] + 1, e[4] ?? 0]));
  T.g.position.set(6.4, 6.3, 0); g.add(T.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 4.4);
    reset(T, u, 0.3, 0.06);
    const tp = lt(0) + 2.2, tc = lt(2) + 1.4;
    T.all.forEach((r, i) => {
      const d = (i - 1) * 0.15;
      const k = S(tp + d, tp + d + 0.5, u), kc = S(tc + d, tc + d + 0.5, u);
      r.cells[2].userData.a = k; r.cells[2].position.z = (1 - k) * 0.9;
      r.cells[3].userData.a = kc; r.cells[3].position.z = (1 - kc) * 0.9;
      if (!r.head && i > 1) { tint(r.cells[2], C.teal); tint(r.cells[3], C.teal); }
    });
    const ada = T.rows[0]; const hl = S(lt(1) + 0.2, lt(1) + 0.8, u);
    tint(ada.cells[0], colLerp(C.blue, C.amber, hl)); tint(ada.cells[3], colLerp(C.amber, C.teal, S(tc + 0.4, tc + 1.0, u)));
    ada.cells[2].userData.cls = "small red"; ada.cells[1].userData.cls = hl > 0.5 ? "small red" : undefined;
    draw(T);
    panel(u < tc - 0.4 ? "SELECT name, manager_id,\n       manager_id + 1\nFROM employees;" : "SELECT name, manager_id,\n       manager_id + 1,\n       COALESCE(manager_id, 0)\nFROM employees;",
      S(lt(0) + 0.6, lt(0) + 1.2, u), u < tc - 0.4 ? "" : "teal");
    screenLabel("SELECT 'Hi ' || NULL;   →  NULL", 110, 520, "code red", S(lt(1) + 3.6, lt(1) + 4.2, u) * (1 - S(lt(2) + 0.2, lt(2) + 0.7, u)));
    label("NULL + 1 = NULL", V(6.4 + T.W / 2 + 1.5, 6.3 + rowY(0), 0.4), "tag red", win(lt(1) + 1.2, tc + 0.2, u, 0.4));
    label("fallback: 0", V(6.4 + T.W / 2 + 1.2, 6.3 + rowY(0), 0.4), "tag teal", S(tc + 0.8, tc + 1.4, u));
    keyTag("NULL in → NULL out", S(lt(1) + 2.0, lt(1) + 2.8, u), "red");
  } };
})();

// 4 · Run order: the clauses re-stack from written order to run order; the alias is born at SELECT
const B4 = (() => {
  const g = new THREE.Group();
  const RUN = ["FROM", "WHERE", "GROUP BY", "HAVING", "SELECT", "DISTINCT", "ORDER BY", "LIMIT"];
  const WRIT = [2, 3, 4, 5, 0, 1, 6, 7];
  const T = makeTable([["clause", 2.2]], RUN.map((c) => [c]), { color: C.blue });
  const X = 5.6, Y = 7.0; T.g.position.set(X, Y, 0); g.add(T.g);
  const chip = glassBox(1.3, RH - 0.14, DEP + 0.1, C.amber, 0.5); g.add(chip);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 4.6);
    reset(T, u, 0.2, 0.08); T.head.a = 0;
    const tr = lt(0) + 2.2;
    T.rows.forEach((r, i) => slide(r, WRIT[i], i, S(tr + 0.25 * i, tr + 0.25 * i + 1.4, u)));
    const bad = S(lt(1) + 2.6, lt(1) + 3.0, u) * (1 - S(lt(2) + 0.4, lt(2) + 1.0, u));
    tintRow(T.rows[1], colLerp(colLerp(C.blue, C.red, bad), C.teal, S(lt(2) + 0.4, lt(2) + 1.0, u)));
    tintRow(T.rows[4], colLerp(C.blue, C.amber, S(lt(1) + 0.4, lt(1) + 1.0, u)));
    tintRow(T.rows[6], colLerp(C.blue, C.teal, S(lt(3) + 0.4, lt(3) + 1.0, u)));
    draw(T);
    // the alias "annual" is born at SELECT (slot 4) and flows down to ORDER BY (slot 6)
    const born = S(lt(1) + 0.6, lt(1) + 1.2, u), down = S(lt(3) + 0.6, lt(3) + 1.8, u);
    const cy = Y + lerp(rowY(4), rowY(6), down);
    at(chip, X + 2.0, cy, 0.2 + Math.sin(down * Math.PI) * 0.6); setOpacity(chip, born);
    label("annual", V(X + 2.0, cy, 0.55), "num s", born);
    T.rows.forEach((r, i) => label(String(i + 1), V(X - 1.55, Y + rowY(i), 0.3), "small dim", S(tr + 2.4, tr + 3.0, u)));
    label("as written", V(X - 2.6, Y + rowY(0), 0.3), "tag dim", win(0.5, tr + 0.4, u, 0.4));
    label("as it runs", V(X - 2.7, Y + rowY(0), 0.3), "tag teal", win(tr + 2.4, lt(1) - 0.2, u, 0.4));
    label("annual doesn't exist yet ✗", V(X + 4.3, Y + rowY(1), 0.4), "tag red", bad);
    label("ORDER BY annual ✓", V(X + 4.0, Y + rowY(6), 0.4), "tag teal", S(lt(3) + 1.6, lt(3) + 2.2, u));
    panel("SELECT salary * 12 AS annual\nFROM employees\nWHERE annual > 1500;", S(lt(1) - 0.2, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.2, u)), "red");
    panel("SELECT salary * 12 AS annual\nFROM employees\nWHERE salary * 12 > 1500\nORDER BY annual;", S(lt(2), lt(2) + 0.5, u), "teal");
    screenLabel("SQLite tolerates the alias · PostgreSQL doesn't", 110, 520, "code amber", S(lt(2) + 3.6, lt(2) + 4.2, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    fx("boom", V(X, Y + rowY(1), 0.6), u, lt(1) + 2.5, { size: 1.1, pal: "smoke" });
    keyTag("WHERE runs before SELECT", S(lt(1) + 3.2, lt(1) + 4.0, u), "amber");
  } };
})();

// 5 · Two habits: rows come back shuffled without ORDER BY; SELECT * over-fetches and defeats a covering index
const B5 = (() => {
  const g = new THREE.Group();
  const T = emp("id", "name", "salary"); const X = 7.0; T.g.position.set(X, 6.3, 0); g.add(T.g);
  const P = [[0, 1, 2, 3, 4, 5, 6], [3, 0, 5, 1, 6, 2, 4], [1, 4, 0, 6, 2, 5, 3]];
  const WK = ["id", "name", "dept_id", "salary", "manager_id"];
  const W = makeTable(WK.map((k) => [k, CW[k]]), EMP.slice(0, 3).map((r) => r.slice(0, 5))); W.g.position.set(7.0, 6.3, 0); g.add(W.g);
  const idx = glassBox(1.3 + 1.25 + 0.4, 4 * RH + 0.2, DEP + 0.5, C.teal, 0.16); g.add(idx);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 4.9);
    const out = S(lt(2) - 0.6, lt(2) + 0.1, u);
    reset(T, u, 0.3, 0.06);
    const t2 = lt(1) + 0.8, t3 = lt(1) + 3.6, to = lt(1) + 6.4;
    T.rows.forEach((r, i) => {
      const k2 = S(t2, t2 + 1.0, u), k3 = S(t3, t3 + 1.0, u), ko = S(to, to + 1.0, u);
      const s = lerp(lerp(lerp(i, P[1][i], k2), P[2][i], k3), i, ko);
      r.g.position.y = rowY(s); r.g.position.z = 0.9 * (Math.sin(k2 * Math.PI) + Math.sin(k3 * Math.PI) + Math.sin(ko * Math.PI)) * (i % 2 ? 1 : -0.6);
      tintRow(r, colLerp(colLerp(C.blue, C.amber, win(t2, to, u, 0.4)), C.teal, S(to + 0.6, to + 1.2, u)));
    });
    draw(T, 1 - out);
    const run = u < t2 + 0.5 ? 1 : u < t3 + 0.5 ? 2 : 3;
    label(`run ${run}`, V(X + 3.0, 6.3 + rowY(0), 0.4), run === 1 ? "tag dim" : "tag amber", S(lt(0) + 1.5, lt(0) + 2, u) * (1 - S(to, to + 0.4, u)));
    label("ORDER BY id → same every time", V(X + 3.6, 6.3 + rowY(0), 0.4), "tag teal", S(to + 0.8, to + 1.4, u) * (1 - out));
    panel(u < to - 0.3 ? "SELECT id, name, salary\nFROM employees;" : "SELECT id, name, salary\nFROM employees\nORDER BY id;", S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - out), u < to - 0.3 ? "" : "teal");
    // SELECT *: every column ships; then a covering index on (name, dept_id)
    reset(W, u, lt(2) - 0.2, 0.08);
    const star = S(lt(2) + 1.0, lt(2) + 1.6, u), ci = S(lt(3) + 0.4, lt(3) + 1.0, u), miss = S(lt(3) + 3.0, lt(3) + 3.6, u);
    W.all.forEach((r) => r.cells.forEach((c, j) => {
      const used = j === 1 || j === 3;
      c.position.z = 0.5 * star * (1 - ci);
      if (!r.head && !c.userData.nul) tint(c, colLerp(colLerp(C.blue, used ? C.teal : C.amber, star * (1 - ci)), (j === 1 || j === 2) ? C.teal : colLerp(C.blue, C.red, miss), ci));
    }));
    draw(W, S(lt(2) - 0.2, lt(2) + 0.4, u));
    const ix = W.g.position.x + (W.xs[1] + W.xs[2]) / 2;
    at(idx, ix, 6.3 + rowY(0.5), 0.1); setOpacity(idx, ci);
    label("app shows 2 · SELECT * ships 5", V(7.0, 6.3 + rowY(3) - 0.15, 0.4), "tag amber", star * (1 - ci));
    label("index (dept_id, name)", V(ix, 6.3 + rowY(3) - 0.15, 0.4), "tag teal", ci);
    label("SELECT * → back to the table ✗", V(9.6, 6.3 + rowY(4) - 0.15, 0.4), "tag red", miss);
    panel("SELECT *\nFROM employees;", S(lt(2) + 0.2, lt(2) + 0.7, u) * (1 - S(lt(3), lt(3) + 0.4, u)), "amber");
    panel("SELECT name\nFROM employees\nWHERE dept_id = 1;\n-- index answers alone", S(lt(3) + 0.2, lt(3) + 0.7, u), "teal");
    keyTag(u < lt(2) ? "No ORDER BY → no guaranteed order" : "Name columns · no SELECT * in code", u < lt(2) ? S(to + 1.0, to + 1.8, u) * (1 - out) : S(lt(2) + 2.4, lt(2) + 3.2, u), "amber");
  } };
})();

lessonRun({
  course: "SQL", n: 1, title: "SELECT / FROM", color: C.teal,
  takeaway: "Compute and alias in SELECT, mind NULL, know the run order, and ORDER BY what you need.",
  beats: [
    { t: "Pick columns", scene: FILM[1] },
    { t: "Expressions and AS", scene: B2 },
    { t: "NULL spreads", scene: B3 },
    { t: "The order it runs in", scene: B4 },
    { t: "Two habits", scene: B5 },
  ],
});
