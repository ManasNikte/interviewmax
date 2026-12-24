// Lesson video sql-02 · WHERE. Beat 1 reuses the film's WHERE scene; beats 2-5 cover three-valued logic and IS NULL,
// the NULL traps (<> and NOT IN), AND/OR precedence with BETWEEN and LIKE, and sargable predicates. Pure functions of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, glassBox, setOpacity, at, tint, colLerp, label, screenLabel, keyTag, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, cpos, tintRow, DEFCAM, rowY, slide, EMP, RH, DEP } from "../../kits/sql/kit.js";

// per-row verdict next to a table: res[i] = true | false | null; returns the verdict's colour mix per row
const verdict = (T, i, res, k) => colLerp(C.blue, res === true ? C.teal : res === false ? C.red : C.amber, k);
// fade + sink a row that fails (k 0 → 1); kb brings it back (0 → 1)
const sink = (r, k, kb = 0) => { const d = k * (1 - kb); r.g.position.y -= 0.5 * d; r.g.position.z -= 1.2 * d; r.a *= 1 - 0.85 * d; };

// 2 · Only TRUE survives: = NULL is unknown for every row; IS NULL finds Ada
const B2 = (() => {
  const g = new THREE.Group();
  const T = emp("name", "manager_id"); const X = 6.2; T.g.position.set(X, 6.3, 0); g.add(T.g);
  const R = makeTable([["test result", 2.0]], [["TRUE"], ["FALSE"], ["NULL"]], { color: C.teal }); R.g.position.set(X + 4.4, 6.3, 0); g.add(R.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 4.6);
    reset(T, u, 0.3, 0.06); reset(R, u, lt(0) + 2.2, 0.15);
    // the three outcomes: only TRUE passes the gate
    tintRow(R.rows[1], C.red); tintRow(R.rows[2], C.amber);
    const gk = S(lt(0) + 5.6, lt(0) + 6.6, u); sink(R.rows[1], gk); sink(R.rows[2], gk);
    draw(R, 1 - S(lt(1) - 0.4, lt(1), u));
    label("kept", V(X + 6.0, 6.3 + rowY(0), 0.4), "small teal", S(lt(0) + 6.4, lt(0) + 7, u) * (1 - S(lt(1) - 0.4, lt(1), u)));
    label("dropped", V(X + 6.2, 6.3 + rowY(1.5), 0.4), "small red", S(lt(0) + 6.4, lt(0) + 7, u) * (1 - S(lt(1) - 0.4, lt(1), u)));
    // = NULL: every row is unknown, every row drops; then IS NULL
    const t1 = lt(1) + 2.0, td = t1 + 7 * 0.22 + 0.6, kb = S(lt(2) - 0.2, lt(2) + 0.6, u), t2 = lt(2) + 1.8;
    T.rows.forEach((r, i) => {
      const k1 = S(t1 + i * 0.22, t1 + i * 0.22 + 0.4, u), k2 = S(t2 + i * 0.18, t2 + i * 0.18 + 0.4, u);
      const isNull = EMP[i][4] === null;
      tintRow(r, colLerp(verdict(T, i, null, k1 * (1 - kb)), isNull ? C.teal : C.red, k2));
      sink(r, S(td, td + 0.9, u), kb);
      if (!isNull) sink(r, k2);
      const p = T.g.position.clone().add(r.g.position).add(V(T.W / 2 + 1.5, 0, 0.4));
      label(`${EMP[i][4] ?? "NULL"} = NULL → NULL`, p, "small amber", k1 * (1 - kb));
      label(isNull ? "IS NULL → TRUE" : "IS NULL → FALSE", p, isNull ? "small teal" : "small red", k2);
    });
    draw(T);
    label("0 rows", V(X, 6.3 + rowY(3), 0.6), "tag red", S(td + 0.6, td + 1.1, u) * (1 - kb));
    panel(u < lt(2) ? "SELECT name FROM employees\nWHERE manager_id = NULL;" : "SELECT name FROM employees\nWHERE manager_id IS NULL;",
      S(lt(1) - 0.2, lt(1) + 0.4, u), u < lt(2) ? "red" : "teal");
    keyTag(u < lt(2) ? "WHERE keeps only TRUE" : "= NULL is never true · use IS NULL", u < lt(2) ? S(lt(0) + 6.8, lt(0) + 7.6, u) : S(t2 + 1.6, t2 + 2.4, u), "amber");
  } };
})();

// 3 · Two NULL traps: <> drops Jay; NOT IN a list holding NULL returns nothing
const B3 = (() => {
  const g = new THREE.Group();
  const J = makeTable([["name", 1.3], ["dept_id", 1.25]], [["Ada", 1], ["Ben", 1], ["Dee", 2], ["Finn", 3], ["Jay", null]]);
  const X = 6.0; J.g.position.set(X, 6.3, 0); g.add(J.g);
  const N = emp("id", "name"); N.g.position.set(X - 0.4, 6.3, 0); g.add(N.g);
  const M = makeTable([["manager_id", 1.6]], [[1], [2], [4], [6], [null]], { color: C.violet }); M.g.position.set(X + 3.4, 6.3, 0); g.add(M.g);
  const RJ = [false, false, true, true, null], NONMGR = [2, 4, 6];
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 4.6);
    const outJ = S(lt(2) - 0.5, lt(2), u);
    reset(J, u, 0.3, 0.08);
    const tj = lt(0) + 2.0, t1 = lt(1) + 0.4, td = t1 + 5 * 0.25 + 0.8, fix = S(lt(1) + 5.6, lt(1) + 6.4, u);
    tint(J.rows[4].cells[0], colLerp(C.blue, C.amber, S(tj, tj + 0.5, u)));
    J.rows.forEach((r, i) => {
      const k = S(t1 + i * 0.25, t1 + i * 0.25 + 0.4, u);
      if (i < 4) tintRow(r, verdict(J, i, RJ[i], k)); else tint(r.cells[0], colLerp(C.amber, C.teal, fix));
      if (RJ[i] !== true) sink(r, S(td, td + 0.8, u), i === 4 ? fix : 0);
      const p = J.g.position.clone().add(r.g.position).add(V(J.W / 2 + 1.3, 0, 0.4));
      const v = ["1 <> 1 → FALSE", "1 <> 1 → FALSE", "2 <> 1 → TRUE", "3 <> 1 → TRUE", "NULL <> 1 → NULL"][i];
      label(v, p, "small " + (RJ[i] === true ? "teal" : RJ[i] === false ? "red" : "amber"), k * (1 - S(td + 0.8, td + 1.2, u)));
    });
    label("Jay: no department", cpos(J, J.rows[4], 1).add(V(2.3, 0, 0.4)), "tag amber", win(tj + 0.3, t1, u, 0.4));
    label("Jay is back ✓", cpos(J, J.rows[4], 1).add(V(2.0, 0, 0.4)), "tag teal", S(lt(1) + 6.4, lt(1) + 7.0, u) * (1 - outJ));
    draw(J, 1 - outJ);
    panel(u < lt(1) + 5.6 ? "SELECT name FROM employees\nWHERE dept_id <> 1;" : "SELECT name FROM employees\nWHERE (dept_id <> 1\n       OR dept_id IS NULL);",
      S(lt(0) + 0.8, lt(0) + 1.4, u) * (1 - outJ), u < lt(1) + 5.6 ? "red" : "teal");
    // NOT IN (…, NULL): every test ends unknown → nothing; NOT EXISTS returns the three non-managers
    const inN = S(lt(2) - 0.2, lt(2) + 0.5, u), t3 = lt(3) + 0.2, tx = lt(3) + 3.0;
    reset(N, u, lt(2) - 0.2, 0.05); reset(M, u, lt(2) + 0.4, 0.1);
    N.rows.forEach((r, i) => {
      const mgr = [1, 2, 4, 6].includes(i + 1);
      tintRow(r, colLerp(colLerp(C.blue, mgr ? C.red : C.amber, S(lt(2) + 3.0, lt(2) + 3.6, u)), mgr ? C.red : C.teal, S(tx + 0.4, tx + 1.0, u)));
      sink(r, S(t3 + 0.4, t3 + 1.2, u), mgr ? 0 : S(tx, tx + 0.8, u));
    });
    tint(M.rows[4].cells[0], C.amber);
    draw(N, inN); draw(M, inN * (1 - 0.6 * S(tx, tx + 0.6, u)));
    label("Cy: 3 <> 1 ✓ … 3 <> NULL → NULL", V(X + 3.4, 6.3 + rowY(5.6), 0.4), "code amber", S(lt(2) + 3.2, lt(2) + 3.8, u) * (1 - S(tx, tx + 0.4, u)));
    label("0 rows", V(X - 0.4, 6.3 + rowY(3), 0.8), "tag red", S(t3 + 1.0, t3 + 1.5, u) * (1 - S(tx, tx + 0.4, u)));
    label("Cy, Eve, Gus ✓", V(X + 3.4, 6.3 + rowY(5.6), 0.4), "tag teal", S(tx + 1.0, tx + 1.6, u));
    panel(u < tx ? "SELECT name FROM employees\nWHERE id NOT IN\n  (SELECT manager_id\n   FROM employees);" : "SELECT name FROM employees e\nWHERE NOT EXISTS\n  (SELECT 1 FROM employees m\n   WHERE m.manager_id = e.id);",
      inN, u < tx ? "red" : "teal");
    fx("boom", V(X - 0.4, 6.3 + rowY(3), 0.6), u, t3 + 0.6, { size: 1.2, pal: "smoke" });
    fx("sparkle", V(X - 0.4, 6.3 + rowY(4), 0.6), u, tx + 0.8, { pal: "teal", size: 1.3 });
    keyTag(u < lt(2) ? "<> drops NULL rows silently" : "NOT IN + NULL → no rows · NOT EXISTS", u < lt(2) ? S(td + 0.6, td + 1.4, u) * (1 - outJ) : S(tx + 1.4, tx + 2.2, u), "amber");
  } };
})();

// 4 · AND before OR; BETWEEN is inclusive; LIKE and case
const B4 = (() => {
  const g = new THREE.Group();
  const T = emp("name", "dept_id", "salary"); const X = 6.6; T.g.position.set(X, 6.3, 0); g.add(T.g);
  const D = EMP.map((e) => e[2]), SAL = EMP.map((e) => e[3]);
  const A = D.map((d, i) => d === 1 || (d === 2 && SAL[i] > 100)), B = D.map((d, i) => (d === 1 || d === 2) && SAL[i] > 100);
  const BT = SAL.map((s) => s >= 90 && s <= 120);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 4.8);
    reset(T, u, 0.3, 0.06);
    const ta = lt(1) + 1.2, tb = lt(2) + 0.3, tc = lt(2) + 3.4;
    T.rows.forEach((r, i) => {
      const ka = S(ta + i * 0.2, ta + i * 0.2 + 0.4, u), kb = S(tb + 0.6, tb + 1.2, u), kc = S(tc, tc + 0.6, u);
      let c = colLerp(C.blue, A[i] ? C.teal : C.red, ka);
      c = colLerp(c, B[i] ? C.teal : C.red, kb); c = colLerp(c, BT[i] ? C.teal : C.blue, kc);
      tintRow(r, c);
      const fail = clamp((A[i] ? 0 : ka) * (1 - kb) + (B[i] ? 0 : kb) * (1 - kc) + (BT[i] ? 0 : kc));
      r.a *= 1 - 0.7 * fail; r.g.position.z -= 0.8 * fail;
    });
    tint(T.rows[1].cells[2], colLerp(T.rows[1].cells[2].material.color, C.amber, win(lt(1) + 3.2, tb + 1.2, u, 0.4)));
    draw(T);
    const ben = cpos(T, T.rows[1], 2).add(V(1.9, 0, 0.4));
    label("Ben: dept 1 → passes on 95", ben, "tag amber", win(lt(1) + 3.4, tb + 1.0, u, 0.4));
    label("90 ✓ end included", cpos(T, T.rows[4], 2).add(V(2.0, 0, 0.4)), "tag teal", S(tc + 0.8, tc + 1.4, u));
    label("120 ✓ end included", cpos(T, T.rows[2], 2).add(V(2.0, 0, 0.4)), "tag teal", S(tc + 1.2, tc + 1.8, u));
    const p0 = "SELECT name FROM employees\nWHERE dept_id = 1\n   OR dept_id = 2 AND salary > 100;";
    const p1 = "-- read as:\nWHERE dept_id = 1\n   OR (dept_id = 2 AND salary > 100)";
    const p2 = "WHERE (dept_id = 1 OR dept_id = 2)\n  AND salary > 100;";
    const p3 = "WHERE salary BETWEEN 90 AND 120;\n-- 90 <= salary AND salary <= 120";
    const ph = u < lt(1) ? 0 : u < tb ? 1 : u < tc - 0.3 ? 2 : 3;
    panel([p0, p1, p2, p3][ph], S(lt(0) + 0.6, lt(0) + 1.2, u), ["", "amber", "teal", "teal"][ph]);
    screenLabel("WHERE name LIKE 'a%'\n-- SQLite: Ada ✓\n-- PostgreSQL: no rows (case-sensitive)", 110, 470, "panel amber", S(lt(3) + 0.4, lt(3) + 1.0, u));
    keyTag(u < tc ? "AND before OR · use parentheses" : "BETWEEN includes both ends", u < tc ? S(tb + 1.2, tb + 2.0, u) : S(tc + 1.8, tc + 2.6, u), "amber");
  } };
})();

// 5 · Keep the column bare: the index jumps to a range; a function forces a full scan
const B5 = (() => {
  const g = new THREE.Group();
  const HD = EMP.map((e) => e[5]); const ORD = HD.map((_, i) => i).sort((a, b) => (HD[a] < HD[b] ? -1 : 1));
  const I = makeTable([["hired_at index", 2.2]], ORD.map((i) => [HD[i]]), { color: C.teal, head: C.teal }); const XI = 5.4; I.g.position.set(XI, 6.3, 0); g.add(I.g);
  const T = emp("name", "hired_at"); const XT = 9.4; T.g.position.set(XT, 6.3, 0); g.add(T.g);
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 24), glow(C.amber, 0.6)); ptr.rotation.z = -Math.PI / 2; g.add(ptr);
  const scan = glassBox(T.W + 0.3, RH, DEP + 0.5, C.amber, 0.16); g.add(scan);
  const in22 = (d) => d >= "2022-01-01" && d < "2023-01-01";
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.6);
    reset(I, u, 0.4, 0.06); reset(T, u, 0.8, 0.06);
    const tj = lt(1) + 2.0, ts = lt(2) + 1.2, dt = 0.45;
    const jk = S(tj, tj + 0.6, u), dimI = S(lt(2), lt(2) + 0.6, u);
    I.rows.forEach((r, s) => tintRow(r, colLerp(C.teal, in22(HD[ORD[s]]) ? C.amber : C.teal, S(tj + 0.5, tj + 0.9, u))));
    at(ptr, XI - 1.6, 6.3 + lerp(rowY(-0.4), rowY(3.5), jk), 0.3); setOpacity(ptr, S(tj - 0.4, tj, u) * (1 - dimI));
    T.rows.forEach((r, i) => {
      const k = S(ts + i * dt, ts + i * dt + 0.35, u);
      tintRow(r, colLerp(C.blue, in22(HD[i]) ? C.teal : C.red, k));
      label(`${HD[i].slice(0, 4)} ${in22(HD[i]) ? "✓" : "✗"}`, cpos(T, r, 1).add(V(1.5, 0, 0.4)), "small " + (in22(HD[i]) ? "teal" : "red"), k);
    });
    const sc = clamp((u - ts) / dt, 0, 7);
    at(scan, XT, 6.3 + rowY(sc - 0.5), 0.1); setOpacity(scan, win(ts - 0.3, ts + 7 * dt + 0.3, u, 0.3));
    draw(I, 1 - 0.55 * dimI); draw(T, S(lt(0) + 1.0, lt(0) + 1.6, u));
    label("jump: read 2 entries", V(XI, 6.3 + rowY(7) + 0.1, 0.4), "tag teal", S(tj + 0.8, tj + 1.4, u) * (1 - dimI));
    label("scan: compute all 7", V(XT, 6.3 + rowY(7) + 0.1, 0.4), "tag red", S(ts + 7 * dt, ts + 7 * dt + 0.6, u));
    label("the table", V(XT, 6.3 + rowY(7) + 0.1, 0.4), "tag blue", S(lt(0) + 4.0, lt(0) + 4.8, u) * (1 - S(lt(1), lt(1) + 0.5, u)));
    panel(u < lt(2) ? "WHERE hired_at >= '2022-01-01'\n  AND hired_at <  '2023-01-01'" : "WHERE strftime('%Y', hired_at)\n      = '2022'",
      S(lt(1) - 0.2, lt(1) + 0.4, u), u < lt(2) ? "teal" : "red");
    fx("zap", V(XI - 1.6, 6.3 + rowY(-0.4), 0.3), u, tj, { to: V(XI - 1.2, 6.3 + rowY(3.5), 0.3), size: 1.0 });
    keyTag("Bare column → index range", S(tj + 1.2, tj + 2.0, u), "teal");
  } };
})();

lessonRun({
  course: "SQL", n: 2, title: "WHERE", color: C.teal,
  takeaway: "Only TRUE survives: test NULL with IS NULL, bracket AND/OR, keep columns bare.",
  beats: [
    { t: "Filter rows", scene: FILM[2] },
    { t: "Only TRUE survives", scene: B2 },
    { t: "The NULL traps", scene: B3 },
    { t: "AND before OR", scene: B4 },
    { t: "Keep the column bare", scene: B5 },
  ],
});
