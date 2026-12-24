// Lesson video sql-11 · LEFT / RIGHT / FULL JOIN. Beat 1 reuses the film's outer-join scene; beats 2-5 cover the
// anti-join (and the NOT IN trap), filters in ON vs WHERE, COUNT(*) vs COUNT(key), and FULL JOIN / reconciliation.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, colLerp, label, keyTag, fx, camKeys } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, reset, draw, panel, tintRow, DEFCAM, rowY, slide, drop } from "../../kits/sql/kit.js";

// time at fraction x of line i
const at = (lt, s, i, x) => lt(i) + x * (s.le(i) - lt(i));
const JOINED = [["Eng", 1], ["Eng", 2], ["Eng", 3], ["Sales", 4], ["Sales", 5], ["Ops", 6], ["Ops", 7], ["Legal", null]];

// 2 · The anti-join, and why NOT IN fails on a NULL
const B2 = (() => {
  const g = new THREE.Group();
  const R = makeTable([["d.name", 1.3], ["e.id", 0.8]], JOINED); R.g.position.set(3.4, 7.0, 0); g.add(R.g);
  const NAMES = ["Ada", "Ben", "Cy", "Dee", "Eve", "Finn", "Gus", "Jay"];
  const L = makeTable(NAMES.map((n) => [n, 0.72]), [[1, 1, 1, 2, 2, 3, 3, null]], { color: C.blue }); L.g.position.set(5.6, 4.4, 0); g.add(L.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 3.4);
    reset(R, u, 0.6, 0.12); reset(L, u, at(lt, s, 4, 0.12), 0.05);
    const hit = S(at(lt, s, 1, 0.2), at(lt, s, 1, 0.4), u), nul = S(at(lt, s, 1, 0.55), at(lt, s, 1, 0.7), u);
    const dk = (i) => S(at(lt, s, 1, 0.82) + i * 0.08, at(lt, s, 1, 0.82) + 1.2 + i * 0.08, u);
    const up = S(s.le(1) + 0.4, s.le(1) + 1.2, u);
    R.rows.forEach((r, i) => {
      if (i < 7) { r.cells[1].userData.cls = hit > 0.5 ? "num s" : undefined; tintRow(r, colLerp(C.blue, C.teal, hit)); drop(r, dk(i)); }
    });
    const legal = R.rows[7];
    slide(legal, 7, 0, up, 0.3, 0.3); tintRow(legal, colLerp(C.blue, C.amber, nul));
    legal.cells[1].userData.cls = nul > 0.3 ? "small amber" : undefined;
    // NOT IN: the list holds a NULL, every comparison with it is unknown → Legal is lost too
    const jay = S(at(lt, s, 4, 0.3), at(lt, s, 4, 0.4), u), unk = S(at(lt, s, 4, 0.55), at(lt, s, 4, 0.65), u), lost = S(at(lt, s, 4, 0.8), at(lt, s, 4, 0.9), u);
    L.rows[0].cells[7].userData.cls = jay > 0.3 ? "small red" : undefined;
    tintRow(legal, colLerp(colLerp(C.blue, C.amber, nul), C.red, lost)); legal.a *= 1 - 0.55 * lost;
    draw(R); draw(L, 1 - S(s.dur - 1.2, s.dur - 0.6, u));
    panel("SELECT d.name\nFROM departments d\nLEFT JOIN employees e\n  ON e.dept_id = d.id" + (u > at(lt, s, 1, 0.8) ? "\nWHERE e.id IS NULL;" : ""),
      S(0.4, 1.0, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)));
    panel("SELECT d.name\nFROM departments d\nWHERE NOT EXISTS (\n  SELECT 1 FROM employees e\n  WHERE e.dept_id = d.id);",
      S(lt(3) - 0.2, lt(3) + 0.4, u) * (1 - S(lt(4) - 0.3, lt(4) + 0.2, u)), "teal");
    panel("SELECT d.name\nFROM departments d\nWHERE d.id NOT IN (\n  SELECT dept_id\n  FROM employees);", S(lt(4) - 0.2, lt(4) + 0.4, u), "red");
    label("matched: e.id filled", V(6.4, 7.0 + rowY(3), 0.4), "tag teal", hit * (1 - S(at(lt, s, 1, 0.8), at(lt, s, 1, 0.9), u)));
    label("Legal: e.id NULL", V(6.4, 7.0 + rowY(7), 0.4), "tag amber", nul * (1 - S(at(lt, s, 1, 0.8), at(lt, s, 1, 0.9), u)));
    label("only Legal is left ✓", V(6.6, 7.0 + rowY(0), 0.4), "tag teal", S(s.le(1) + 1.0, s.le(1) + 1.6, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("e.id is the primary key: never NULL in a real row", V(5.4, 7.0 + rowY(2), 0.4), "tag blue", S(lt(2) + 0.6, lt(2) + 1.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("NOT EXISTS → Legal ✓", V(6.6, 7.0 + rowY(0), 0.4), "tag teal", S(lt(3) + 1.8, lt(3) + 2.4, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    label("the NOT IN list", V(5.6, 5.25, 0), "tag blue", S(at(lt, s, 4, 0.14), at(lt, s, 4, 0.22), u));
    label("Jay: no department", V(5.6 + 3.24, 2.95, 0.4), "tag red", jay * (1 - unk));
    label("4 <> NULL → unknown, never true", V(5.6, 2.95, 0.4), "code red", unk);
    label("NOT IN → 0 rows ✗", V(6.6, 7.0 + rowY(0), 0.4), "tag red", lost);
    fx("boom", V(3.4, 7.0 + rowY(0), 0.6), u, at(lt, s, 4, 0.8), { size: 1.2, pal: "smoke" });
    keyTag("Test the key: WHERE e.id IS NULL", S(lt(2) + 1.8, lt(2) + 2.6, u), "teal");
  } };
})();

// 3 · Filter the optional table in ON, not in WHERE
const B3 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["e.name", 1.3], ["o.amount", 1.4]], [["Ada", 1500], ["Ada", 400], ["Ben", 2000], ["Cy", null]]);
  T.g.position.set(4.3, 6.4, 0); g.add(T.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 3.6);
    reset(T, u, lt(1) + 0.4, 0.3);
    const cy = T.rows[3], a4 = T.rows[1];
    const nul = S(at(lt, s, 1, 0.7), at(lt, s, 1, 0.8), u);
    const red = S(at(lt, s, 2, 0.45), at(lt, s, 2, 0.55), u), gone = S(at(lt, s, 2, 0.85), at(lt, s, 2, 0.85) + 1.3, u);
    const back = S(at(lt, s, 4, 0.55), at(lt, s, 4, 0.55) + 1.2, u), up = S(at(lt, s, 2, 0.85) + 1.0, at(lt, s, 2, 0.85) + 1.8, u);
    tintRow(a4, colLerp(C.blue, C.red, red)); drop(a4, gone);
    tintRow(cy, colLerp(colLerp(C.blue, C.amber, nul), C.red, red * (1 - back)));
    tintRow(cy, colLerp(colLerp(colLerp(C.blue, C.amber, nul), C.red, red), C.teal, back));
    cy.g.position.y = lerp(rowY(3), rowY(2), back * up); drop(cy, gone * (1 - back));
    slide(T.rows[2], 2, 1, up, 0.3, 0.3);
    cy.cells[1].userData.cls = nul > 0.3 ? (back > 0.5 ? "small teal" : "small amber") : undefined;
    draw(T);
    const q = "SELECT e.name, o.amount\nFROM employees e\nLEFT JOIN orders o\n  ON o.emp_id = e.id";
    panel(q, S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    panel(q + "\nWHERE o.amount > 1000;", S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)), "red");
    panel(q + "\n AND o.amount > 1000;", S(lt(4) - 0.1, lt(4) + 0.4, u), "teal");
    label("no orders → NULL", V(7.6, 6.4 + rowY(3), 0.4), "tag amber", nul * (1 - red));
    label("NULL > 1000 → not true", V(7.6, 6.4 + rowY(3), 0.4), "code red", red * (1 - S(at(lt, s, 2, 0.85), at(lt, s, 2, 0.85) + 0.6, u)));
    label("400 > 1000? no", V(7.4, 6.4 + rowY(1), 0.4), "tag red", red * (1 - S(at(lt, s, 2, 0.85), at(lt, s, 2, 0.85) + 0.6, u)));
    label("Cy is gone: now an INNER JOIN ✗", V(4.3, 6.4 + rowY(3.2), 0.4), "tag red", S(lt(3) + 0.2, lt(3) + 0.8, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    label("Cy stays, with NULL ✓", V(7.6, 6.4 + rowY(2), 0.4), "tag teal", S(at(lt, s, 4, 0.55) + 1.0, at(lt, s, 4, 0.55) + 1.6, u));
    fx("boom", V(4.3, 6.4 + rowY(3), 0.6), u, at(lt, s, 2, 0.85) + 0.2, { size: 1.1, pal: "smoke" });
    keyTag("Optional-side filters go in ON", S(lt(3) + 1.2, lt(3) + 2.0, u), "amber");
  } };
})();

// 4 · Count the right side's key: COUNT(*) counts Legal's NULL-filled row, COUNT(e.id) does not
const B4 = (() => {
  const g = new THREE.Group();
  const J = makeTable([["d.name", 1.3], ["e.id", 0.8]], JOINED); J.g.position.set(3.8, 6.9, 0); g.add(J.g);
  const G = makeTable([["d.name", 1.3], ["COUNT(*)", 1.5], ["COUNT(e.id)", 1.8]], [["Eng", 3, 3], ["Sales", 2, 2], ["Ops", 2, 2], ["Legal", 1, 0]], { color: C.teal });
  G.g.position.set(8.5, 6.9, 0); g.add(G.g);
  const GRP = [0, 0, 0, 1, 1, 2, 2, 3], COL = [C.teal, C.violet, C.amber, C.red];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 4.0);
    reset(J, u, 0.6, 0.1); reset(G);
    const gk = S(at(lt, s, 1, 0.3), at(lt, s, 1, 0.6), u);
    J.rows.forEach((r, i) => tintRow(r, colLerp(C.blue, COL[GRP[i]], gk)));
    G.head.a = S(at(lt, s, 1, 0.5), at(lt, s, 1, 0.7), u);
    G.rows.forEach((r, i) => {
      const k = S(at(lt, s, 1, 0.55) + i * 0.3, at(lt, s, 1, 0.55) + i * 0.3 + 0.5, u); r.a = k; tintRow(r, COL[i]);
      r.cells[1].userData.a = S(lt(2) + 0.6 + i * 0.35, lt(2) + 1.0 + i * 0.35, u);
      r.cells[2].userData.a = S(lt(3) + 0.8 + i * 0.35, lt(3) + 1.2 + i * 0.35, u);
    });
    G.head.cells[1].userData.a = S(lt(2) + 0.2, lt(2) + 0.6, u); G.head.cells[2].userData.a = S(lt(3) + 0.2, lt(3) + 0.6, u);
    const wrong = S(at(lt, s, 2, 0.55), at(lt, s, 2, 0.65), u), right = S(at(lt, s, 3, 0.55), at(lt, s, 3, 0.65), u);
    G.rows[3].cells[1].userData.cls = wrong > 0.3 ? "num s" : undefined;
    J.rows[7].cells[1].userData.cls = Math.max(wrong, right) > 0.3 ? "small red" : undefined;
    draw(J, 1 - 0.4 * S(lt(3) + 3, lt(3) + 4, u)); draw(G);
    const q = (c) => `SELECT d.name, ${c}\nFROM departments d\nLEFT JOIN employees e\n  ON e.dept_id = d.id\nGROUP BY d.name;`;
    panel(q("COUNT(*)"), S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    panel(q("COUNT(e.id)"), S(lt(3) - 0.1, lt(3) + 0.4, u), "teal");
    label("1 row each", V(8.5, 6.9 + rowY(4) - 0.05, 0.4), "tag teal", S(at(lt, s, 1, 0.85), at(lt, s, 1, 0.95), u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("1 ✗ counts the NULL row", V(8.5, 6.9 + rowY(4) - 0.05, 0.4), "tag red", wrong * (1 - S(lt(3) - 0.2, lt(3) + 0.3, u)));
    label("0 ✓ NULL is skipped", V(8.5, 6.9 + rowY(4) - 0.05, 0.4), "tag teal", right);
    fx("sparkle", V(8.5 + 1.5, 6.9 + rowY(3), 0.6), u, at(lt, s, 3, 0.6), { pal: "teal", size: 1.2 });
    keyTag("COUNT(e.id), not COUNT(*)", S(at(lt, s, 3, 0.7), at(lt, s, 3, 0.7) + 0.8, u), "teal");
  } };
})();

// 5 · FULL JOIN: orphans from both sides, reconciliation, and the UNION ALL fallback
const B5 = (() => {
  const g = new THREE.Group();
  const D = [["Ada", "Eng", "both"], ["Ben", "Eng", "both"], ["Cy", "Eng", "both"], ["Dee", "Sales", "both"], ["Eve", "Sales", "both"],
    ["Finn", "Ops", "both"], ["Gus", "Ops", "both"], ["Jay", null, "left only"], [null, "Legal", "right only"]];
  const F = makeTable([["e.name", 1.3], ["d.name", 1.3], ["status", 1.7]], D); F.g.position.set(5.4, 7.3, 0); g.add(F.g);
  return { group: g, update(u, lt, s) {
    camKeys(u, [[0, V(1.6, 5.6, 17.6), V(4.2, 3.7, 0)], [lt(2), V(5.4, 6.0, 17.2), V(4.2, 3.7, 0), 5]]);
    reset(F, u, lt(1) + 0.3, 0.12);
    const orph = S(at(lt, s, 1, 0.4), at(lt, s, 1, 0.6), u);
    const dk = S(at(lt, s, 2, 0.35), at(lt, s, 2, 0.35) + 1.2, u), up = S(at(lt, s, 2, 0.35) + 0.9, at(lt, s, 2, 0.35) + 1.7, u);
    const back = S(lt(3) + 0.2, lt(3) + 1.2, u), st = S(at(lt, s, 3, 0.45), at(lt, s, 3, 0.75), u);
    const keep = dk * (1 - back);
    F.rows.forEach((r, i) => {
      r.cells[2].userData.a = S(at(lt, s, 3, 0.45) + i * 0.12, at(lt, s, 3, 0.45) + i * 0.12 + 0.4, u);
      if (i < 7) { drop(r, keep); tintRow(r, colLerp(C.blue, C.teal, st)); }
    });
    slide(F.rows[7], 7, 0, up * (1 - back), 1.5, 1.5); slide(F.rows[8], 8, 1, up * (1 - back), 1.8, 1.8);
    tintRow(F.rows[7], colLerp(C.blue, C.amber, orph)); tintRow(F.rows[8], colLerp(C.blue, C.violet, orph));
    F.head.cells[2].userData.a = S(at(lt, s, 3, 0.4), at(lt, s, 3, 0.5), u);
    draw(F);
    label("A RIGHT JOIN B  =  B LEFT JOIN A", V(5.4, 5.6, 0.4), "code amber", S(lt(0) + 2.4, lt(0) + 3.0, u) * (1 - S(lt(1) - 0.3, lt(1), u)));
    const q = "SELECT e.name, d.name\nFROM employees e\nFULL OUTER JOIN departments d\n  ON d.id = e.dept_id";
    panel(q + (u > at(lt, s, 2, 0.2) ? "\nWHERE e.id IS NULL\n   OR d.id IS NULL;" : ""), S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    panel("SELECT e.name, d.name,\n  CASE WHEN d.id IS NULL\n       THEN 'left only'\n       WHEN e.id IS NULL\n       THEN 'right only'\n       ELSE 'both' END\nFROM employees e\nFULL JOIN departments d\n  ON d.id = e.dept_id;",
      S(lt(3) - 0.1, lt(3) + 0.4, u) * (1 - S(lt(4) - 0.3, lt(4), u)), "teal");
    panel("SELECT e.name, d.name\nFROM employees e\nLEFT JOIN departments d\n  ON d.id = e.dept_id\nUNION ALL\nSELECT e.name, d.name\nFROM departments d\nLEFT JOIN employees e\n  ON e.dept_id = d.id\nWHERE e.id IS NULL;",
      S(lt(4) - 0.1, lt(4) + 0.4, u), "amber");
    const ox = 5.4 + 4.1;
    label("Jay: no department", V(ox, 7.3 + rowY(7), 0.4), "tag amber", orph * (1 - S(at(lt, s, 2, 0.3), at(lt, s, 2, 0.4), u)));
    label("Legal: no employees", V(ox, 7.3 + rowY(8), 0.4), "tag violet", orph * (1 - S(at(lt, s, 2, 0.3), at(lt, s, 2, 0.4), u)));
    label("only the orphans ✓", V(ox, 7.3 + rowY(0.5), 0.4), "tag teal", S(at(lt, s, 2, 0.35) + 1.6, at(lt, s, 2, 0.35) + 2.2, u) * (1 - back));
    const lj = S(at(lt, s, 4, 0.55), at(lt, s, 4, 0.65), u), ua = S(at(lt, s, 4, 0.8), at(lt, s, 4, 0.9), u);
    label("LEFT JOIN: rows 1-8", V(ox, 7.3 + rowY(3.5), 0.4), "tag blue", lj);
    label("UNION ALL: right-only", V(ox, 7.3 + rowY(8), 0.4), "tag violet", ua);
    fx("sparkle", V(5.4, 7.3 + rowY(0.5), 0.6), u, at(lt, s, 2, 0.35) + 1.5, { pal: "teal", size: 1.3 });
    keyTag("SQLite: FULL JOIN since 3.39", S(at(lt, s, 4, 0.2), at(lt, s, 4, 0.3), u), "amber");
  } };
})();

lessonRun({
  course: "SQL", n: 11, title: "LEFT / RIGHT / FULL JOIN", color: C.teal,
  takeaway: "Keep the unmatched rows, test the key for NULL, filter in ON, and count the key.",
  beats: [
    { t: "Keep unmatched rows", scene: FILM[11] },
    { t: "The anti-join", scene: B2 },
    { t: "Filter in ON, not WHERE", scene: B3 },
    { t: "Count the right key", scene: B4 },
    { t: "FULL JOIN: both sides", scene: B5 },
  ],
});
