// Lesson video sql-04 · DISTINCT. Beat 1 reuses the film's DISTINCT scene; beats 2-4 cover the rest of what the quiz,
// exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, glow, setOpacity, tint, colLerp, label, keyTag, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, cpos, tintRow, DEFCAM, rowY, slide } from "../../kits/sql/kit.js";

// fade a duplicate row into the row it merges with (slot a → slot b), k: 0 → 1
const merge = (r, a, b, k) => { slide(r, a, b, k, 0.4, 0.9); r.g.position.z -= 0.9 * k; r.a *= 1 - S(0.55, 1, k); };

// 2 · Whole rows, and NULLs
const B2 = (() => {
  const g = new THREE.Group();
  const A = emp("dept_id", "manager_id"); A.g.position.set(-3.2, 6.3, 0); g.add(A.g);
  const B = makeTable([["dept_id", 1.25]], [[1], [1], [2], [null], [null]], { color: C.blue }); B.g.position.set(4.4, 6.3, 0); g.add(B.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 0.6);
    reset(A, u); reset(B, u, lt(2) - 0.4);
    const t1 = lt(1) + 1.2;
    A.rows.forEach((r, i) => { const k = S(t1 + i * 0.22, t1 + i * 0.22 + 0.4, u); tintRow(r, colLerp(C.blue, C.teal, k)); r.g.position.z = 0.25 * k; });
    const fadeA = 1 - 0.65 * S(lt(2) - 0.3, lt(2) + 0.5, u);
    // 1, 1, 2, NULL, NULL → 1, 2, NULL
    const m = S(lt(3) + 0.8, lt(3) + 2.0, u);
    merge(B.rows[1], 1, 0, m); merge(B.rows[4], 4, 3, m);
    slide(B.rows[2], 2, 1, S(lt(3) + 1.8, lt(3) + 2.6, u)); slide(B.rows[3], 3, 2, S(lt(3) + 1.8, lt(3) + 2.6, u));
    B.rows.forEach((r, i) => { if (i === 0 || i === 2) tintRow(r, colLerp(C.blue, C.teal, m)); });
    const cnt = S(lt(4) + 0.3, lt(4) + 1.0, u);
    B.rows[3].a *= 1 - 0.6 * cnt;
    draw(A, fadeA); draw(B, S(lt(2) - 0.4, lt(2) + 0.2, u));
    panel("SELECT DISTINCT dept_id, manager_id\nFROM employees;", S(lt(1) - 0.3, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.3, u)));
    label("7 different pairs → 7 rows", V(-3.2, 6.3 + rowY(7) - 0.1, 0.4), "tag teal", S(t1 + 1.8, t1 + 2.4, u) * fadeA);
    label("NULLs match each other here", V(4.4, 7.4, 0), "tag amber", S(lt(2) + 0.6, lt(2) + 1.3, u) * (1 - cnt));
    label("3 rows: 1, 2, NULL", V(4.4, 6.3 + rowY(3) - 0.1, 0.4), "tag teal", S(lt(3) + 2.4, lt(3) + 3.0, u));
    label("COUNT(DISTINCT dept_id) = 2", V(4.4, 6.3 + rowY(4) - 0.1, 0.4), "code amber", cnt);
    fx("poof", V(4.4, 6.3 + rowY(0.5), 0.2), u, lt(3) + 1.5, { size: 1.3 });
    fx("poof", V(4.4, 6.3 + rowY(3.5), 0.2), u, lt(3) + 1.6, { size: 1.3 });
    keyTag("COUNT(DISTINCT) skips NULLs", S(lt(4) + 1.4, lt(4) + 2.2, u), "amber");
  } };
})();

// 3 · Second-highest salary
const B3 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["name", 1.3], ["salary", 1.2]], [["Ada", 150], ["Ben", 150], ["Cy", 120], ["Eve", 95]]); T.g.position.set(3.6, 6.0, 0); g.add(T.g);
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 24), glow(C.amber, 0.6));
  ptr.rotation.z = -Math.PI / 2; g.add(ptr);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 1.4);
    reset(T, u, lt(1) - 0.2, 0.3);
    // OFFSET 1 without DISTINCT: skip Ada, land on Ben (150)
    const a = S(lt(2) + 1.0, lt(2) + 1.6, u), b = S(lt(2) + 2.4, lt(2) + 3.0, u);
    const d = S(lt(3) + 0.8, lt(3) + 2.0, u), up = S(lt(3) + 1.8, lt(3) + 2.6, u);
    T.rows[0].cells.forEach((c) => { c.userData.a = 1 - 0.6 * a * (1 - d); });
    tintRow(T.rows[1], colLerp(C.blue, C.red, b * (1 - d)));
    merge(T.rows[1], 1, 0, d);
    slide(T.rows[2], 2, 1, up); slide(T.rows[3], 3, 2, up);
    tintRow(T.rows[2], colLerp(C.blue, C.teal, S(lt(3) + 2.6, lt(3) + 3.2, u)));
    const slot = lerp(0, 1, a) + 0 * b, py = 6.0 + rowY(slot);
    ptr.position.set(3.6 - 2.0, py, 0.3); setOpacity(ptr, S(lt(2) + 0.6, lt(2) + 1.0, u) * (1 - S(lt(4) - 0.4, lt(4), u)));
    draw(T);
    panel("SELECT salary FROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;", S(lt(2) - 0.3, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)));
    panel("SELECT DISTINCT salary FROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;", S(lt(3) - 0.2, lt(3) + 0.4, u) * (1 - S(lt(4) - 0.3, lt(4) + 0.2, u)), "teal");
    panel("SELECT (SELECT DISTINCT salary\n        FROM employees\n        ORDER BY salary DESC\n        LIMIT 1 OFFSET 1) AS second_highest;", S(lt(4) - 0.2, lt(4) + 0.4, u), "teal");
    label("skip 1", V(0.6, 6.0 + rowY(0), 0.3), "tag dim", a * (1 - d));
    label("150 again ✗", V(6.4, 6.0 + rowY(1), 0.4), "tag red", b * (1 - d));
    label("120 ✓", V(6.2, 6.0 + rowY(1), 0.4), "tag teal", S(lt(3) + 2.6, lt(3) + 3.2, u));
    label("no 2nd salary → one row: NULL", V(4.2, 6.0 + rowY(3.4), 0.4), "tag amber", S(lt(4) + 2.4, lt(4) + 3.2, u));
    fx("poof", V(4.2, 6.0 + rowY(0.5), 0.3), u, lt(3) + 1.5, { size: 1.4 });
    fx("sparkle", V(4.2, 6.0 + rowY(1), 0.6), u, lt(3) + 2.7, { pal: "teal", size: 1.4 });
    keyTag("DISTINCT before OFFSET", S(lt(3) + 3.2, lt(3) + 4.0, u), "teal");
  } };
})();

// 4 · When DISTINCT hides a bug: a join fans out, DISTINCT squeezes it back, EXISTS never builds the copies
const B4 = (() => {
  const g = new THREE.Group();
  const J = makeTable([["name", 1.3], ["order", 1.1]], [["Ada", "o1"], ["Ada", "o2"], ["Ada", "o3"], ["Ben", "o4"], ["Ben", "o5"], ["Cy", "o6"]]);
  J.g.position.set(2.4, 6.6, 0); g.add(J.g);
  const X = makeTable([["name", 1.3]], [["Ada"], ["Ben"], ["Cy"]], { color: C.teal }); X.g.position.set(7.4, 6.6, 0); g.add(X.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 3.4);
    reset(J, u, lt(1) + 0.4, 0.35); reset(X, u, lt(3) + 1.4, 0.25);
    const sq = S(lt(2) + 0.8, lt(2) + 2.2, u), up = S(lt(2) + 2.0, lt(2) + 2.8, u);
    J.rows.forEach((r) => { r.cells[1].userData.a = 1 - S(lt(2) + 0.2, lt(2) + 0.8, u); });
    [1, 2].forEach((i) => merge(J.rows[i], i, 0, sq)); merge(J.rows[4], 4, 3, sq);
    slide(J.rows[3], 3, 1, up); slide(J.rows[5], 5, 2, up);
    J.rows.forEach((r, i) => { if (i === 1 || i === 2 || i === 4) tintRow(r, colLerp(C.blue, C.red, S(lt(2) + 0.2, lt(2) + 0.8, u))); });
    const gb = S(lt(4) - 0.2, lt(4) + 0.4, u);
    draw(J, 1 - 0.5 * gb); draw(X, 1 - 0.5 * gb);
    label("6 rows built", V(2.4, 6.6 + rowY(6) - 0.1, 0.4), "tag red", S(lt(1) + 2.6, lt(1) + 3.2, u) * (1 - up));
    label("3 kept, 3 thrown away", V(2.4, 6.6 + rowY(3) - 0.1, 0.4), "tag amber", S(lt(2) + 2.8, lt(2) + 3.4, u));
    label("EXISTS: 3 rows, no copies", V(7.4, 6.6 + rowY(3) - 0.1, 0.4), "tag teal", S(lt(3) + 2.4, lt(3) + 3.0, u));
    panel("SELECT e.name FROM employees e\nJOIN orders o ON o.emp_id = e.id;", S(lt(1) - 0.2, lt(1) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)));
    panel("SELECT e.name FROM employees e\nWHERE EXISTS (SELECT 1 FROM orders o\n              WHERE o.emp_id = e.id);", S(lt(3) - 0.2, lt(3) + 0.4, u) * (1 - gb), "teal");
    panel("SELECT dept_id FROM employees GROUP BY dept_id;\n  ≡\nSELECT DISTINCT dept_id FROM employees;", gb, "amber");
    fx("boom", V(2.4, 6.6 + rowY(1.5), 0.6), u, lt(2) + 1.0, { size: 1.2, pal: "smoke" });
    fx("sparkle", V(7.4, 6.6 + rowY(1), 0.6), u, lt(3) + 2.2, { pal: "teal", size: 1.4 });
    keyTag("Fix the join, don't DISTINCT it", S(lt(3) + 3.0, lt(3) + 3.8, u), "amber");
  } };
})();

lessonRun({
  course: "SQL", n: 4, title: "DISTINCT", color: C.teal,
  takeaway: "Whole rows, NULLs as one, DISTINCT before OFFSET, and fix the join instead of hiding it.",
  beats: [
    { t: "Remove duplicates", scene: FILM[4] },
    { t: "Whole rows and NULLs", scene: B2 },
    { t: "Second-highest salary", scene: B3 },
    { t: "When DISTINCT hides a bug", scene: B4 },
  ],
});
