// Lesson video sql-06 · UPDATE. Beat 1 reuses the film's UPDATE scene; beats 2-4 cover preview-then-commit with a
// rollback, finding rows by name (subquery + ISO date text), and SET reading the old row (swap, integer math, cost).
import { THREE, C, S, V, lerp, clamp, win, arrow, glassBox, setOpacity, at, tint, colLerp, label, screenLabel, keyTag, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, cpos, tintRow, DEFCAM, rowY, EMP, DEPT, RH, DEP } from "../../kits/sql/kit.js";

// flip a cell to a new text at k (0 → 1)
const flip = (c, k, txt, color) => { c.rotation.x = k * Math.PI * 2; c.position.z += Math.sin(k * Math.PI) * 0.5; if (k > 0.5) { c.userData.txt = txt; if (color !== undefined) tint(c, color); } };

// 2 · Preview, then commit: SELECT counts 2; BEGIN/UPDATE/COMMIT; a missing WHERE changes 7 → ROLLBACK
const B2 = (() => {
  const g = new THREE.Group();
  const T = emp("id", "name", "dept_id", "salary"); const X = 7.2; T.g.position.set(X, 6.3, 0); g.add(T.g);
  const tx = glassBox(T.W + 0.6, 8 * RH + 0.4, DEP + 0.8, C.teal, 0.08); at(tx, X, 6.3 + rowY(2.5), 0); g.add(tx);
  const NEW = { 5: "88", 6: "66" }, ALL = ["165", "104.5", "132", "77", "99", "88", "66"];
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.2);
    reset(T, u, 0.3, 0.06);
    const pv = S(lt(0) + 3.6, lt(0) + 4.2, u), tb = lt(1) + 0.6, tu = lt(1) + 2.0, tc = lt(1) + 4.6;
    const t3 = lt(2) - 0.2, tw = lt(2) + 0.6, tr = lt(2) + 4.6;
    const again = S(t3, t3 + 0.6, u), sinkA = win(t3 - 0.4, t3 + 0.5, u, 0.4);
    T.rows.forEach((r, i) => {
      const ops = EMP[i][2] === 3; const c = r.cells[3];
      r.g.position.y -= 0.6 * sinkA; r.a *= 1 - 0.8 * sinkA;
      if (again < 0.5) {
        if (ops) { tintRow(r, colLerp(C.blue, C.amber, pv)); flip(c, S(tu + (i - 5) * 0.4, tu + (i - 5) * 0.4 + 0.9, u), NEW[i], C.teal); }
        else r.a *= 1 - 0.4 * pv;
      } else {
        const k = S(tw + i * 0.2, tw + i * 0.2 + 0.7, u), back = S(tr + i * 0.1, tr + i * 0.1 + 0.8, u);
        if (back < 0.5) { flip(c, k, ALL[i], C.red); tintRow(r, colLerp(C.blue, C.red, 0.35 * k)); }
        else { c.rotation.x = back * Math.PI * 2; tint(c, colLerp(C.red, C.blue, back)); }
      }
    });
    draw(T);
    const txA = S(tb, tb + 0.6, u) * (1 - S(tc + 1.8, tc + 2.4, u)), txB = S(t3 + 0.4, t3 + 1.0, u) * (1 - S(tr + 1.0, tr + 1.6, u));
    tint(tx, colLerp(C.teal, C.red, again)); setOpacity(tx, Math.max(txA, txB));
    const lx = V(X + T.W / 2 + 1.7, 6.3 + rowY(5.5), 0.4);
    label("preview: 2 rows", lx, "tag amber", win(lt(0) + 4.2, tb, u, 0.4));
    label("transaction", V(X, 6.3 + 0.75, 0.6), "small teal", Math.max(txA, txB) * (1 - 0.0));
    label("2 rows changed = preview ✓", lx, "tag teal", win(tu + 1.6, t3, u, 0.4));
    label("7 rows changed ✗", lx, "tag red", win(tw + 2.0, tr + 0.2, u, 0.4));
    label("ROLLBACK: all restored", lx, "tag teal", S(tr + 1.0, tr + 1.6, u));
    const ph = u < lt(1) ? 0 : u < t3 + 0.3 ? 1 : 2;
    panel(["SELECT * FROM employees\nWHERE dept_id = 3;\n-- 2 rows",
      "BEGIN;\nUPDATE employees\nSET salary = salary * 1.1\nWHERE dept_id = 3;   -- 2 rows\nCOMMIT;",
      "BEGIN;\nUPDATE employees\nSET salary = salary * 1.1;   -- 7 rows!\nROLLBACK;"][ph], S(lt(0) + 0.8, lt(0) + 1.4, u), ["amber", "teal", "red"][ph]);
    fx("sparkle", V(X, 6.3 + rowY(5.5), 0.8), u, tc, { pal: "teal", size: 1.3 });
    keyTag("Preview with SELECT · ROLLBACK if wrong", S(tc + 0.4, tc + 1.2, u), "amber");
  } };
})();

// 3 · Find rows by name: the subquery maps names to ids; ISO dates compare as text; 3 rows get * 11 / 10
const B3 = (() => {
  const g = new THREE.Group();
  const E = emp("name", "dept_id", "hired_at", "salary"); const XE = 6.6; E.g.position.set(XE, 6.3, 0); g.add(E.g);
  const D = makeTable([["id", 0.8], ["name", 1.3]], DEPT, { color: C.violet, head: C.pink }); const XD = XE + E.W / 2 + 1.75; D.g.position.set(XD, 6.3, 0); g.add(D.g);
  const IN = EMP.map((e) => e[2] === 2 || e[2] === 3), OLD = EMP.map((e) => e[5] < "2023-01-01");
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.4);
    reset(E, u, 0.3, 0.06); reset(D, u, 0.6, 0.08);
    const ts = lt(1) + 2.6, td = lt(2) + 0.8, tu = lt(3) + 1.0;
    D.rows.forEach((r, i) => { const hit = i === 1 || i === 2; tintRow(r, colLerp(colLerp(C.violet, C.amber, win(ts + i * 0.45, ts + i * 0.45 + 0.5, u, 0.15)), hit ? C.teal : C.violet, hit ? S(ts + 2.0, ts + 2.4, u) : 0)); });
    E.rows.forEach((r, i) => {
      const kIn = S(ts + 3.4, ts + 3.9, u), kD = S(td + i * 0.3, td + i * 0.3 + 0.4, u);
      tint(r.cells[1], colLerp(C.blue, IN[i] ? C.teal : C.blue, kIn));
      if (!IN[i]) r.a *= 1 - 0.55 * kIn;
      if (IN[i]) tint(r.cells[2], colLerp(C.blue, OLD[i] ? C.teal : C.red, kD));
      if (IN[i] && !OLD[i]) r.a *= 1 - 0.55 * S(td + 2.6, td + 3.0, u);
      if (IN[i] && OLD[i]) { const k = S(tu + i * 0.3, tu + i * 0.3 + 0.9, u); flip(r.cells[3], k, String(EMP[i][3] * 11 / 10), C.teal); }
    });
    draw(E); draw(D, 1 - 0.5 * S(lt(2), lt(2) + 0.6, u));
    label("→ 2, 3", cpos(D, D.rows[2], 0).add(V(0, -1.45, 0.4)), "tag teal", S(ts + 2.4, ts + 3.0, u));
    label("'2022-11-01' < '2023-01-01' ✓  ·  '2024-05-20' ✗", V(XE, 6.3 + rowY(7) + 0.05, 0.4), "code teal", S(td + 2.4, td + 3.0, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    label("3 rows · 70→77 · 90→99 · 80→88", V(XE, 6.3 + rowY(7) + 0.05, 0.4), "tag teal", S(tu + 2.2, tu + 2.8, u));
    panel("UPDATE employees\nSET salary = salary * 11 / 10\nWHERE dept_id IN\n  (SELECT id FROM departments\n   WHERE name IN ('Sales', 'Ops'))\n  AND hired_at < '2023-01-01';", S(lt(0) + 0.8, lt(0) + 1.4, u));
    keyTag("ISO date text sorts in date order", S(td + 3.0, td + 3.8, u), "teal");
  } };
})();

// 4 · SET reads the old row: a = b, b = a swaps; * 11 / 10 stays whole; an index is rewritten too
const B4 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["a", 1.1], ["b", 1.1]], [[1, 2]]); const X = 6.6; T.g.position.set(X - 0.6, 6.3, 0); g.add(T.g);
  const O = makeTable([["a", 1.1], ["b", 1.1]], [[1, 2]], { color: C.grey, head: C.grey }); O.g.position.set(X + 3.4, 6.3, 0); g.add(O.g);
  const ar = [arrow(C.amber, 0.04), arrow(C.amber, 0.04)]; ar.forEach((a) => g.add(a));
  const M = makeTable([["salary", 1.2], ["* 11 / 10", 1.6], ["* 1.1", 3.6]], [[95, 104, "104.50000000000001"]]); M.g.position.set(X + 1.6, 6.3 + rowY(2.4), 0); g.add(M.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.6);
    const outT = S(lt(2) - 0.6, lt(2), u);
    reset(T, u, 0.3, 0.1); reset(O, u, lt(0) + 2.6, 0.1);
    const ts = lt(1) + 1.6, k = S(ts, ts + 1.0, u);
    O.all.forEach((r) => { r.a *= 0.7 * (1 - S(lt(1) + 7, lt(1) + 7.6, u)); });
    const r = T.rows[0];
    [[0, 1], [1, 0]].forEach(([from, to], n) => {
      const a = cpos(O, O.rows[0], from).add(V(-0.3, n ? -0.12 : 0.12, 0.5 + 0.3 * n)), b = cpos(T, r, to).add(V(0.3, n ? -0.12 : 0.12, 0.5 + 0.3 * n));
      ar[n].userData.set(a, a.clone().lerp(b, S(ts - 1.0 + n * 0.3, ts - 0.2 + n * 0.3, u))); setOpacity(ar[n], S(ts - 1.0, ts - 0.8, u) * (1 - S(lt(1) + 7, lt(1) + 7.6, u)) * (1 - outT));
    });
    [0, 1].forEach((j) => { const c = r.cells[j]; c.rotation.x = k * Math.PI * 2; if (k > 0.5) { c.userData.txt = j === 0 ? "2" : "1"; tint(c, C.teal); } });
    draw(T, 1 - outT); draw(O, 1 - outT);
    label("old row (read)", V(X + 3.4, 6.3 + rowY(1) + 0.1, 0.4), "small dim", S(lt(0) + 3.0, lt(0) + 3.6, u) * (1 - outT));
    label("swapped ✓", cpos(T, r, 0).add(V(0.55, -0.85, 0.4)), "tag teal", S(ts + 1.0, ts + 1.6, u) * (1 - outT));
    label("MySQL: a = 2, b = 2", V(X + 1.1, 6.3 + rowY(2.6), 0.4), "code amber", S(lt(1) + 5.6, lt(1) + 6.2, u) * (1 - outT));
    // integer vs float
    reset(M, u, lt(2) - 0.2, 0.08);
    const ki = S(lt(2) + 3.2, lt(2) + 3.8, u), kf = S(lt(2) + 5.0, lt(2) + 5.6, u);
    M.all.forEach((row) => { row.cells[1].userData.a = ki; row.cells[2].userData.a = kf; });
    tint(M.rows[0].cells[1], C.teal); tint(M.rows[0].cells[2], C.red);
    // the index on salary is rewritten when salary changes
    const kx = S(lt(3) + 0.6, lt(3) + 1.2, u);
    draw(M, S(lt(2) - 0.2, lt(2) + 0.4, u));
    label("integer ✓", cpos(M, M.rows[0], 1).add(V(0, -0.72, 0.4)), "small teal", ki);
    label("float ✗", cpos(M, M.rows[0], 2).add(V(0, -0.72, 0.4)), "small red", kf);
    label("index on salary: rewritten too", V(X + 1.6, 5.6, 0.4), "tag violet", kx);
    label("primary key change → cascades", V(X + 1.6, 4.85, 0.4), "tag amber", S(lt(3) + 3.2, lt(3) + 3.8, u));
    panel(u < lt(2) ? "UPDATE t\nSET a = b,\n    b = a;" : "UPDATE employees\nSET salary = salary * 11 / 10\nWHERE …;", S(lt(0) + 0.8, lt(0) + 1.4, u), u < lt(2) ? "" : "teal");
    keyTag(u < lt(2) ? "SET sees the old row" : "× 11 / 10 keeps integers", u < lt(2) ? S(ts + 1.4, ts + 2.2, u) : S(lt(2) + 4.0, lt(2) + 4.8, u), "teal");
  } };
})();

lessonRun({
  course: "SQL", n: 6, title: "UPDATE", color: C.teal,
  takeaway: "Preview the WHERE, update in a transaction, look ids up, and keep salaries whole.",
  beats: [
    { t: "Change rows", scene: FILM[6] },
    { t: "Preview, then commit", scene: B2 },
    { t: "Find rows by name", scene: B3 },
    { t: "SET reads the old row", scene: B4 },
  ],
});
