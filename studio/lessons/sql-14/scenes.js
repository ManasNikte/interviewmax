// Lesson video sql-14 · GROUP BY. Beat 1 reuses the film's GROUP BY scene; beats 2-5 cover where groups come from
// (NULL group, no group for Legal), empty groups via LEFT JOIN + COUNT(key) + COALESCE, grouping by id not name, and
// grouping by an expression plus the cost. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, colLerp, label, keyTag, fx, tint } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, tintRow, DEFCAM, rowY, EMP } from "../../kits/sql/kit.js";

const at = (lt, s, i, x) => lt(i) + x * (s.le(i) - lt(i));
const GC = [C.teal, C.violet, C.amber, C.red];

// 2 · Groups come from rows that exist
const B2 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["name", 1.3], ["dept_id", 1.25]], [...EMP.map((r) => [r[1], r[2]]), ["Jay", null]]); T.g.position.set(3.6, 7.0, 0); g.add(T.g);
  const R = makeTable([["dept_id", 1.25], ["COUNT(*)", 1.4]], [[1, 3], [2, 2], [3, 2], [null, 1]], { color: C.teal }); R.g.position.set(8.2, 6.3, 0); g.add(R.g);
  const GI = [0, 0, 0, 1, 1, 2, 2, 3];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 4.4);
    reset(T, u, 0.6, 0.08); reset(R);
    const jay = S(at(lt, s, 1, 0.1), at(lt, s, 1, 0.3), u);
    T.rows[7].a *= jay; T.rows[7].g.position.z += 1.2 * (1 - jay);
    const grp = S(at(lt, s, 2, 0.1), at(lt, s, 2, 0.3), u);
    T.rows.forEach((r, i) => tintRow(r, colLerp(C.blue, GC[GI[i]], grp)));
    if (jay > 0.5) T.rows[7].cells[1].userData.cls = "small amber";
    R.head.a = S(at(lt, s, 2, 0.3), at(lt, s, 2, 0.4), u);
    R.rows.forEach((r, i) => { r.a = S(at(lt, s, 2, 0.4) + i * 0.35, at(lt, s, 2, 0.4) + i * 0.35 + 0.4, u); tintRow(r, GC[i]); });
    R.rows[3].cells[0].userData.cls = "small amber";
    draw(T); draw(R);
    panel("SELECT dept_id, COUNT(*)\nFROM employees\nGROUP BY dept_id;", S(0.4, 1.0, u));
    label("Jay: dept_id NULL", V(6.5, 7.0 + rowY(7), 0.4), "tag amber", jay * (1 - grp));
    label("4 rows: 1, 2, 3 and NULL", V(8.2, 6.3 + rowY(4) - 0.05, 0.4), "tag teal", S(at(lt, s, 2, 0.85), at(lt, s, 2, 0.95), u));
    label("Legal (dept 4): no rows → no group", V(8.2, 6.3 + rowY(5), 0.4), "tag red", S(at(lt, s, 3, 0.3), at(lt, s, 3, 0.4), u));
    keyTag("All NULL keys: one group", S(at(lt, s, 2, 0.5), at(lt, s, 2, 0.5) + 0.8, u), "amber");
  } };
})();

// 3 · Showing empty groups: start from departments, LEFT JOIN, COUNT(e.id), COALESCE(SUM, 0)
const B3 = (() => {
  const g = new THREE.Group();
  const D = makeTable([["id", 0.8], ["name", 1.3]], [[1, "Eng"], [2, "Sales"], [3, "Ops"], [4, "Legal"]], { color: C.violet, head: C.pink });
  D.g.position.set(3.6, 6.6, 0); g.add(D.g);
  const R = makeTable([["d.name", 1.3], ["COUNT(e.id)", 1.8], ["payroll", 1.4]], [["Eng", 3, 365], ["Sales", 2, 160], ["Ops", 2, 140], ["Legal", 0, 0]], { color: C.teal });
  R.g.position.set(8.0, 6.6, 0); g.add(R.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 4.9);
    reset(D, u, 0.6, 0.1); reset(R);
    tintRow(D.rows[3], colLerp(C.violet, C.amber, S(at(lt, s, 1, 0.2), at(lt, s, 1, 0.3), u)));
    R.head.a = S(at(lt, s, 1, 0.5), at(lt, s, 1, 0.6), u);
    R.head.cells[1].userData.a = S(lt(2), lt(2) + 0.4, u); R.head.cells[2].userData.a = S(lt(3), lt(3) + 0.4, u);
    const leg = R.rows[3];
    R.rows.forEach((r, i) => {
      r.a = S(at(lt, s, 1, 0.55) + i * 0.25, at(lt, s, 1, 0.55) + i * 0.25 + 0.4, u);
      r.cells[1].userData.a = S(lt(2) + 0.5 + i * 0.3, lt(2) + 0.9 + i * 0.3, u);
      r.cells[2].userData.a = S(lt(3) + 0.5 + i * 0.3, lt(3) + 0.9 + i * 0.3, u);
    });
    tintRow(leg, C.amber);
    const fix = S(at(lt, s, 3, 0.6), at(lt, s, 3, 0.7), u);
    leg.cells[2].userData.txt = fix > 0.5 ? "0" : "NULL"; leg.cells[2].userData.cls = fix > 0.5 ? "num s" : "small red";
    tint(leg.cells[2], colLerp(C.red, C.teal, fix));
    tint(leg.cells[1], colLerp(C.amber, C.teal, S(at(lt, s, 2, 0.6), at(lt, s, 2, 0.7), u)));
    draw(D); draw(R);
    panel("SELECT d.name,\n  COUNT(e.id),\n  COALESCE(SUM(e.salary), 0)\nFROM departments d\nLEFT JOIN employees e\n  ON e.dept_id = d.id\nGROUP BY d.id, d.name;", S(lt(1) - 0.4, lt(1) + 0.2, u));
    label("every key lives here", V(3.6, 7.45, 0), "tag violet", S(at(lt, s, 1, 0.1), at(lt, s, 1, 0.2), u));
    label("Legal survives", V(8.0, 6.6 + rowY(4) - 0.05, 0.4), "tag amber", S(at(lt, s, 1, 0.8), at(lt, s, 1, 0.9), u) * (1 - S(lt(2), lt(2) + 0.3, u)));
    label("COUNT(*) would say 1", V(8.0, 6.6 + rowY(4) - 0.05, 0.4), "tag red", S(at(lt, s, 2, 0.6), at(lt, s, 2, 0.7), u) * (1 - S(lt(3), lt(3) + 0.3, u)));
    label("SUM → NULL → COALESCE → 0", V(8.0, 6.6 + rowY(4) - 0.05, 0.4), "tag teal", S(at(lt, s, 3, 0.65), at(lt, s, 3, 0.75), u) * (1 - S(lt(4), lt(4) + 0.3, u)));
    label("Jay: no dept → not counted", V(8.0, 6.6 + rowY(4) - 0.05, 0.4), "tag dim", S(lt(4) + 0.5, lt(4) + 1.0, u));
    fx("sparkle", V(8.0 + 1.6, 6.6 + rowY(3), 0.6), u, at(lt, s, 3, 0.65), { pal: "teal", size: 1.2 });
    keyTag("Empty groups: start from the key table", S(at(lt, s, 1, 0.9), at(lt, s, 1, 0.9) + 0.8, u), "teal");
  } };
})();

// 4 · Group by the key, not the label: two departments both named Sales
const B4 = (() => {
  const g = new THREE.Group();
  const E = makeTable([["name", 1.3], ["dept_id", 1.25]], [["Dee", 2], ["Eve", 2], ["Kim", 5]]); E.g.position.set(3.8, 6.6, 0); g.add(E.g);
  const D = makeTable([["id", 0.8], ["name", 1.3]], [[2, "Sales"], [5, "Sales"]], { color: C.violet, head: C.pink }); D.g.position.set(3.8, 3.5, 0); g.add(D.g);
  const R1 = makeTable([["d.name", 1.3], ["COUNT(*)", 1.4]], [["Sales", 3]], { color: C.red }); R1.g.position.set(8.4, 6.6, 0); g.add(R1.g);
  const R2 = makeTable([["d.id", 0.8], ["d.name", 1.3], ["COUNT(*)", 1.4]], [[2, "Sales", 2], [5, "Sales", 1]], { color: C.teal }); R2.g.position.set(8.4, 4.2, 0); g.add(R2.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.2);
    reset(E, u, 0.6, 0.1); reset(D, u, at(lt, s, 1, 0.3), 0.15);
    const five = S(at(lt, s, 1, 0.5), at(lt, s, 1, 0.65), u);
    tintRow(E.rows[2], colLerp(C.blue, C.violet, five)); tintRow(D.rows[1], colLerp(C.violet, C.amber, five));
    reset(R1, u, at(lt, s, 2, 0.35), 0.2); reset(R2, u, at(lt, s, 3, 0.35), 0.2);
    draw(E); draw(D); draw(R1, 1 - 0.5 * S(lt(3), lt(3) + 0.5, u)); draw(R2);
    const q = (gb) => `SELECT d.name, COUNT(*)\nFROM employees e\nJOIN departments d\n  ON d.id = e.dept_id\nGROUP BY ${gb};`;
    panel(q("d.name"), S(lt(2) - 0.4, lt(2) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "red");
    panel(q("d.id, d.name"), S(lt(3) - 0.2, lt(3) + 0.3, u), "teal");
    label("same name, different team", V(6.6, 3.5 + rowY(1), 0.4), "tag amber", five * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("two teams merged ✗", V(8.4, 6.6 + rowY(1) - 0.05, 0.4), "tag red", S(at(lt, s, 2, 0.75), at(lt, s, 2, 0.85), u));
    label("kept apart ✓", V(8.4, 4.2 + rowY(2) - 0.05, 0.4), "tag teal", S(at(lt, s, 3, 0.7), at(lt, s, 3, 0.8), u));
    fx("boom", V(8.4, 6.6 + rowY(0), 0.6), u, at(lt, s, 2, 0.6), { size: 1.0, pal: "smoke" });
    keyTag("GROUP BY d.id, d.name", S(at(lt, s, 3, 0.8), at(lt, s, 3, 0.8) + 0.8, u), "teal");
  } };
})();

// 5 · Group by an expression: the hire year; and what grouping costs
const B5 = (() => {
  const g = new THREE.Group();
  const T = emp("name", "hired_at"); T.g.position.set(3.9, 6.8, 0); g.add(T.g);
  const YR = ["2019", "2020", "2021", "2022", "2023", "2024"];
  const R = makeTable([["year", 1.1], ["hires", 1.0]], YR.map((y) => [y, y === "2022" ? 2 : 1]), { color: C.teal }); R.g.position.set(8.2, 6.8, 0); g.add(R.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 4.9);
    reset(T, u, 0.6, 0.08); reset(R, u, at(lt, s, 1, 0.6), 0.15);
    const yr = S(at(lt, s, 1, 0.3), at(lt, s, 1, 0.45), u), hot = S(at(lt, s, 2, 0.1), at(lt, s, 2, 0.25), u);
    T.rows.forEach((r, i) => {
      const y = EMP[i][5].slice(0, 4);
      r.cells[1].userData.txt = yr > 0.5 ? (u > at(lt, s, 3, 0.2) && u < lt(4) ? EMP[i][5].slice(0, 7) : y) : undefined;
      tint(r.cells[1], colLerp(C.blue, y === "2022" ? C.amber : C.teal, yr));
    });
    tintRow(R.rows[3], colLerp(C.teal, C.amber, hot));
    const cost = S(lt(4), lt(4) + 0.5, u);
    draw(T, 1 - 0.4 * cost); draw(R, 1 - 0.4 * cost);
    panel("SELECT strftime('%Y', hired_at)\n         AS year, COUNT(*)\nFROM employees\nGROUP BY year;", S(lt(1) - 0.4, lt(1) + 0.2, u));
    label("2022: Eve and Finn", V(10.9, 6.8 + rowY(3), 0.4), "tag amber", hot * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("'%Y-%m' → per month", V(10.9, 6.8 + rowY(3), 0.4), "tag violet", S(at(lt, s, 3, 0.2), at(lt, s, 3, 0.3), u) * (1 - cost));
    label("sort by the key: O(n log n)", V(7.4, 6.8 + rowY(6.4), 0.4), "code blue", S(at(lt, s, 4, 0.35), at(lt, s, 4, 0.45), u));
    label("or hash the key: about O(n)", V(7.4, 6.8 + rowY(7.2), 0.4), "code teal", S(at(lt, s, 4, 0.7), at(lt, s, 4, 0.8), u));
    keyTag("Group by any expression", S(at(lt, s, 1, 0.8), at(lt, s, 1, 0.8) + 0.8, u), "teal");
  } };
})();

lessonRun({
  course: "SQL", n: 14, title: "GROUP BY", color: C.teal,
  takeaway: "One row per group: start from the key table for empty groups, and group by the id.",
  beats: [
    { t: "One row per group", scene: FILM[14] },
    { t: "Groups come from rows", scene: B2 },
    { t: "Showing empty groups", scene: B3 },
    { t: "Group by the key", scene: B4 },
    { t: "Group by an expression", scene: B5 },
  ],
});
