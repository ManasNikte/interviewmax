// Lesson video sql-18 · Window functions. Beat 1 reuses the film's window scene; beats 2-5 cover ROW_NUMBER / RANK /
// DENSE_RANK on a tie, top-N per group (filter outside, in a CTE), LAG for month-over-month change, and running totals
// with the RANGE vs ROWS frame. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, colLerp, label, keyTag, fx, tint } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, reset, draw, panel, tintRow, DEFCAM, rowY, drop, slide } from "../../kits/sql/kit.js";

const at = (lt, s, i, x) => lt(i) + x * (s.le(i) - lt(i));
const DC = [C.teal, C.violet, C.amber];

// 2 · Three ways to rank a tie
const B2 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["salary", 1.2], ["ROW_NUMBER", 1.8], ["RANK", 1.1], ["DENSE_RANK", 1.8]], [[150, 1, 1, 1], [120, 2, 2, 2], [120, 3, 2, 2], [95, 4, 4, 3]]);
  T.g.position.set(7.0, 6.4, 0); g.add(T.g);
  const COLC = [null, C.blue, C.violet, C.teal];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.0);
    reset(T, u, lt(1) + 0.2, 0.2);
    const tie = S(at(lt, s, 1, 0.5), at(lt, s, 1, 0.7), u);
    const show = [0, S(lt(2) + 0.3, lt(2) + 0.7, u), S(lt(3) + 0.3, lt(3) + 0.7, u), S(lt(4) + 0.3, lt(4) + 0.7, u)];
    [1, 2, 3].forEach((j) => { T.head.cells[j].userData.a = show[j]; });
    T.rows.forEach((r, i) => {
      tint(r.cells[0], colLerp(C.blue, i === 1 || i === 2 ? C.amber : C.blue, tie));
      [1, 2, 3].forEach((j) => { const k = S(lt(j + 1) + 0.6 + i * 0.4, lt(j + 1) + 1.0 + i * 0.4, u); r.cells[j].userData.a = k; r.cells[j].position.z = (1 - k) * 0.8; tint(r.cells[j], COLC[j]); });
    });
    const sk = S(at(lt, s, 3, 0.6), at(lt, s, 3, 0.7), u), dn = S(at(lt, s, 4, 0.6), at(lt, s, 4, 0.7), u);
    tint(T.rows[3].cells[2], colLerp(C.violet, C.amber, sk)); tint(T.rows[3].cells[3], colLerp(C.teal, C.amber, dn));
    draw(T);
    panel("SELECT salary,\n  ROW_NUMBER() OVER o,\n  RANK()       OVER o,\n  DENSE_RANK() OVER o\nFROM employees\n-- o = (ORDER BY salary DESC)", S(lt(1) - 0.4, lt(1) + 0.2, u));
    label("120 and 120: a tie", V(7.0, 6.4 + rowY(4.3), 0.4), "tag amber", tie * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("skips 3", V(7.7, 6.4 + rowY(4.2), 0.4), "tag violet", sk);
    label("no gap", V(9.2, 6.4 + rowY(5.0), 0.4), "tag teal", dn);
    keyTag("1,2,3,4 · 1,2,2,4 · 1,2,2,3", S(at(lt, s, 4, 0.8), at(lt, s, 4, 0.8) + 0.8, u), "teal");
  } };
})();

// 3 · Top N per group: number the rows, filter outside in a CTE
const B3 = (() => {
  const g = new THREE.Group();
  const D = [["Ada", 1, 150, 1], ["Cy", 1, 120, 2], ["Ben", 1, 95, 3], ["Eve", 2, 90, 1], ["Dee", 2, 70, 2], ["Finn", 3, 80, 1], ["Gus", 3, 60, 2]];
  const T = makeTable([["name", 1.3], ["dept_id", 1.25], ["salary", 1.2], ["rn", 0.9]], D); T.g.position.set(7.2, 6.8, 0); g.add(T.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 6.8);
    reset(T, u, 0.6, 0.08);
    const pk = S(at(lt, s, 1, 0.45), at(lt, s, 1, 0.6), u);
    T.head.cells[3].userData.a = S(at(lt, s, 1, 0.6), at(lt, s, 1, 0.7), u);
    T.rows.forEach((r, i) => {
      tintRow(r, colLerp(C.blue, DC[D[i][1] - 1], pk));
      const k = S(at(lt, s, 1, 0.7) + i * 0.15, at(lt, s, 1, 0.7) + i * 0.15 + 0.3, u); r.cells[3].userData.a = k;
    });
    const out = S(at(lt, s, 3, 0.75), at(lt, s, 3, 0.75) + 1.3, u), up = S(at(lt, s, 3, 0.75) + 1.0, at(lt, s, 3, 0.75) + 1.8, u);
    tintRow(T.rows[2], colLerp(colLerp(C.blue, C.teal, pk), C.red, S(at(lt, s, 3, 0.6), at(lt, s, 3, 0.7), u)));
    drop(T.rows[2], out); [3, 4, 5, 6].forEach((i) => slide(T.rows[i], i, i - 1, up, 0.3, 0.3));
    draw(T);
    panel("SELECT name, dept_id, salary,\n  ROW_NUMBER() OVER (\n    PARTITION BY dept_id\n    ORDER BY salary DESC) AS rn\nFROM employees" + (u > lt(2) ? "\nWHERE rn <= 2;  -- ✗ error" : ";"),
      S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)), u > lt(2) ? "red" : "");
    panel("WITH r AS (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY dept_id\n    ORDER BY salary DESC) AS rn\n  FROM employees)\nSELECT * FROM r\nWHERE rn <= 2;", S(lt(3) - 0.2, lt(3) + 0.3, u), "teal");
    label("WHERE runs before windows exist", V(11.5, 6.8 + rowY(4.5), 0.4), "tag red", S(at(lt, s, 2, 0.5), at(lt, s, 2, 0.6), u) * (1 - S(lt(3), lt(3) + 0.3, u)));
    label("rn 3 → out", V(10.4, 6.8 + rowY(2), 0.4), "tag red", S(at(lt, s, 3, 0.6), at(lt, s, 3, 0.7), u) * (1 - out));
    label("ties all stay: DENSE_RANK", V(11.3, 6.8 + rowY(4.5), 0.4), "tag violet", S(lt(4) + 0.3, lt(4) + 0.8, u));
    fx("boom", V(5.5, 2.4, 0.4), u, at(lt, s, 2, 0.3), { size: 1.0, pal: "smoke" });
    keyTag("Filter windows in an outer query", S(at(lt, s, 3, 0.4), at(lt, s, 3, 0.4) + 0.8, u), "amber");
  } };
})();

// 4 · LAG: month-over-month change; the previous ROW, not the previous calendar month
const B4 = (() => {
  const g = new THREE.Group();
  const M = makeTable([["month", 1.5], ["revenue", 1.4], ["LAG", 1.2], ["change", 1.4]],
    [["2026-01", 2000, null, null], ["2026-02", 3900, 2000, 1900], ["2026-04", 2000, 3900, -1900], ["2026-05", 900, 2000, -1100]]);
  M.g.position.set(7.8, 6.4, 0); g.add(M.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.4);
    reset(M, u, at(lt, s, 1, 0.1), 0.4);
    const lk = (i) => S(at(lt, s, 2, 0.3) + i * 0.5, at(lt, s, 2, 0.3) + i * 0.5 + 0.7, u);
    M.head.cells[2].userData.a = S(lt(2), lt(2) + 0.4, u); M.head.cells[3].userData.a = S(at(lt, s, 2, 0.8), at(lt, s, 2, 0.9), u);
    const dx = M.rows[0].cells[1].userData.x0 - M.rows[0].cells[2].userData.x0;
    M.rows.forEach((r, i) => {
      const c = r.cells[2], k = lk(i);
      c.userData.a = k; if (i > 0) { c.position.x = c.userData.x0 + dx * (1 - k); c.position.y = 0.7 * (1 - k); c.position.z = Math.sin(k * Math.PI) * 0.8; tint(c, C.violet); }
      r.cells[3].userData.a = S(at(lt, s, 2, 0.85) + i * 0.3, at(lt, s, 2, 0.85) + i * 0.3 + 0.3, u);
      tint(r.cells[3], i === 0 ? C.amber : C.teal);
    });
    const nul = S(at(lt, s, 3, 0.2), at(lt, s, 3, 0.3), u), apr = S(at(lt, s, 4, 0.3), at(lt, s, 4, 0.4), u);
    M.rows[0].cells[3].userData.cls = nul > 0.5 ? "small amber" : undefined;
    tintRow(M.rows[2], colLerp(C.blue, C.amber, apr)); tintRow(M.rows[1], colLerp(C.blue, C.violet, apr));
    draw(M);
    panel("WITH monthly AS (\n  SELECT strftime('%Y-%m',\n           ordered_at) AS month,\n    SUM(amount) AS revenue\n  FROM orders GROUP BY 1)\nSELECT month, revenue,\n  revenue - LAG(revenue)\n  OVER (ORDER BY month)\n  AS change\nFROM monthly;", S(lt(1) - 0.4, lt(1) + 0.2, u));
    label("no March orders", V(12.0, 6.4 + rowY(1.5), 0.4), "tag dim", S(at(lt, s, 1, 0.7), at(lt, s, 1, 0.8), u));
    label("previous row's revenue", V(7.8 + 0.6, 7.2, 0), "tag violet", S(at(lt, s, 2, 0.3), at(lt, s, 2, 0.4), u) * (1 - S(lt(3), lt(3) + 0.3, u)));
    label("NULL, not 0  ·  LAG(revenue, 1, 0) for a default", V(7.8, 6.4 + rowY(4.3), 0.4), "tag amber", nul * (1 - S(lt(4), lt(4) + 0.3, u)));
    label("April vs February: -1900", V(7.8, 6.4 + rowY(4.3), 0.4), "tag amber", apr);
    keyTag("First LAG is NULL", S(at(lt, s, 3, 0.4), at(lt, s, 3, 0.4) + 0.8, u), "amber");
  } };
})();

// 5 · Running totals and frames: RANGE (default) shares a total among ties; ROWS goes one row at a time
const B5 = (() => {
  const g = new THREE.Group();
  const M = makeTable([["month", 1.5], ["revenue", 1.4], ["running", 1.5]], [["2026-01", 2000, 2000], ["2026-02", 3900, 5900], ["2026-04", 2000, 7900], ["2026-05", 900, 8800]]);
  M.g.position.set(7.6, 6.4, 0); g.add(M.g);
  const O = makeTable([["ordered_at", 1.8], ["amount", 1.2], ["RANGE", 1.3], ["ROWS", 1.3]], [["01-05", 100, 100, 100], ["01-07", 200, 600, 300], ["01-07", 300, 600, 600]]);
  O.g.position.set(7.6, 6.4, 0); g.add(O.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.4);
    reset(M, u, 0.6, 0.1); reset(O, u, lt(2) + 0.2, 0.2);
    M.head.cells[2].userData.a = S(lt(1), lt(1) + 0.4, u);
    M.rows.forEach((r, i) => { const k = S(at(lt, s, 1, 0.35) + i * 0.6, at(lt, s, 1, 0.35) + i * 0.6 + 0.4, u); r.cells[2].userData.a = k; tint(r.cells[2], colLerp(C.blue, C.teal, k)); });
    const sw = S(lt(2) - 0.3, lt(2) + 0.2, u);
    O.all.forEach((r) => { r.a *= sw; });
    O.head.cells[3].userData.a = S(lt(3) + 0.2, lt(3) + 0.6, u);
    const tie = S(at(lt, s, 2, 0.6), at(lt, s, 2, 0.7), u);
    O.rows.forEach((r, i) => {
      r.cells[2].userData.a = S(at(lt, s, 2, 0.4) + i * 0.3, at(lt, s, 2, 0.4) + i * 0.3 + 0.3, u);
      r.cells[3].userData.a = S(at(lt, s, 3, 0.25) + i * 0.4, at(lt, s, 3, 0.25) + i * 0.4 + 0.3, u);
      tint(r.cells[2], colLerp(C.blue, i ? C.amber : C.blue, tie)); tint(r.cells[3], C.teal);
      if (i) tint(r.cells[0], colLerp(C.blue, C.amber, tie));
    });
    draw(M, 1 - sw); draw(O);
    panel("SELECT month, revenue,\n  SUM(revenue) OVER (\n    ORDER BY month)\n  AS running_total\nFROM monthly;", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    panel("SUM(amount) OVER (\n  ORDER BY ordered_at)\n-- default frame: RANGE\n-- UNBOUNDED PRECEDING\n-- AND CURRENT ROW", S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "amber");
    panel("SUM(amount) OVER (\n  ORDER BY ordered_at\n  ROWS BETWEEN\n    UNBOUNDED PRECEDING\n    AND CURRENT ROW)", S(lt(3) - 0.2, lt(3) + 0.3, u), "teal");
    label("2000 + 3900 = 5900", V(7.6, 6.4 + rowY(4.3), 0.4), "code teal", S(at(lt, s, 1, 0.35) + 0.8, at(lt, s, 1, 0.35) + 1.2, u) * (1 - sw));
    label("same day → same total: 600, 600", V(7.6, 6.4 + rowY(3.3), 0.4), "tag amber", tie * (1 - S(lt(3), lt(3) + 0.3, u)));
    label("one row at a time: 300, then 600", V(7.6, 6.4 + rowY(3.3), 0.4), "tag teal", S(at(lt, s, 3, 0.35) + 0.8, at(lt, s, 3, 0.35) + 1.2, u));
    keyTag("Default frame groups ties", S(at(lt, s, 2, 0.8), at(lt, s, 2, 0.8) + 0.8, u), "amber");
  } };
})();

lessonRun({
  course: "SQL", n: 18, title: "Window functions", color: C.teal,
  takeaway: "Windows keep every row: rank ties on purpose, filter outside, LAG starts NULL, mind the frame.",
  beats: [
    { t: "Keep every row", scene: FILM[18] },
    { t: "Three ways to rank", scene: B2 },
    { t: "Top N per group", scene: B3 },
    { t: "LAG and change", scene: B4 },
    { t: "Running totals", scene: B5 },
  ],
});
