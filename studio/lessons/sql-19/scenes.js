// Lesson video sql-19 · CASE / COALESCE. Beat 1 reuses the film's CASE / COALESCE scene; beats 2-5 cover branch order
// (first true wins, no ELSE → NULL), NULLs in CASE and COALESCE defaults, pivots with SUM(CASE …), and NULLIF / custom
// ORDER BY. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, colLerp, label, screenLabel, keyTag, fx, tint } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, reset, draw, panel, tintRow, DEFCAM, rowY, slide, EMP } from "../../kits/sql/kit.js";

const at = (lt, s, i, x) => lt(i) + x * (s.le(i) - lt(i));

// 2 · The first true branch wins
const B2 = (() => {
  const g = new THREE.Group();
  const BAND = ["senior", "mid", "senior", null, "mid", null, null];
  const T = makeTable([["name", 1.3], ["salary", 1.2], ["band", 1.3]], EMP.map((r, i) => [r[1], r[3], BAND[i]])); T.g.position.set(7.3, 6.8, 0); g.add(T.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 6.6);
    reset(T, u, 0.6, 0.08);
    const ada = S(at(lt, s, 2, 0.75), at(lt, s, 2, 0.85), u), chk = S(at(lt, s, 3, 0.1), at(lt, s, 3, 0.25), u), lab = S(at(lt, s, 3, 0.35), at(lt, s, 3, 0.45), u);
    const fix = S(lt(4) + 0.2, lt(4) + 1.0, u), rest = (i) => S(at(lt, s, 4, 0.35) + i * 0.2, at(lt, s, 4, 0.35) + i * 0.2 + 0.3, u);
    T.head.cells[2].userData.a = S(lt(2), lt(2) + 0.4, u);
    T.rows.forEach((r, i) => {
      const c = r.cells[2];
      if (i === 0) { c.userData.a = lab; c.userData.txt = fix > 0.5 ? "senior" : "mid"; tint(c, colLerp(C.red, C.teal, fix)); }
      else { c.userData.a = rest(i); if (!c.userData.nul) tint(c, BAND[i] === "senior" ? C.teal : C.amber); else c.userData.cls = "small amber"; }
    });
    tintRow(T.rows[0], colLerp(C.blue, C.amber, ada * (1 - fix))); T.rows[0].cells[2].userData.a = lab;
    tint(T.rows[0].cells[2], colLerp(C.red, C.teal, fix));
    draw(T);
    // the CASE as a ladder of lines: branches swap places when the order is fixed
    const show = S(lt(1) - 0.3, lt(1) + 0.3, u);
    const y = (k) => 300 + k * 50;
    screenLabel("CASE", 110, y(0), "code", show);
    const yMid = lerp(y(1), y(2), fix), ySen = lerp(y(2), y(1), fix);
    const midCls = "code " + (chk > 0.5 && fix < 0.5 ? "amber" : fix > 0.5 ? "" : "");
    screenLabel("  WHEN salary >= 90  THEN 'mid'", 110, yMid, midCls, show);
    screenLabel("  WHEN salary >= 120 THEN 'senior'", 110, ySen, "code " + (chk > 0.5 && fix < 0.5 ? "dim" : fix > 0.5 ? "teal" : ""), show);
    screenLabel(fix > 0.5 ? "END AS band          -- no ELSE" : "END AS band", 110, y(3), "code", show);
    label("Ada: 150 >= 90 ✓ → stop", V(10.6, 6.8 + rowY(0), 0.4), "tag amber", chk * (1 - fix));
    label("'senior' never reached ✗", V(10.6, 6.8 + rowY(1.2), 0.4), "tag red", lab * (1 - fix));
    label("no ELSE → NULL", V(10.4, 6.8 + rowY(5), 0.4), "tag amber", S(at(lt, s, 4, 0.8), at(lt, s, 4, 0.9), u));
    fx("spark", [560, y(1) + 20], u, at(lt, s, 3, 0.15), { size: 1.0 });
    keyTag("Highest threshold first", S(at(lt, s, 4, 0.3), at(lt, s, 4, 0.3) + 0.8, u), "teal");
  } };
})();

// 3 · NULLs in CASE, and COALESCE defaults
const B3 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["name", 1.3], ["manager_id", 1.6], ["result", 1.4]], [["Ada", null, null]]); T.g.position.set(7.4, 6.2, 0); g.add(T.g);
  const A = makeTable([["arg 1", 1.1], ["arg 2", 1.1], ["arg 3", 1.1], ["arg 4", 1.1]], [[null, null, "'x'", "'y'"]], { color: C.blue }); A.g.position.set(7.4, 6.2, 0); g.add(A.g);
  const J = makeTable([["e.name", 1.3], ["d.name", 1.9]], [["Ada", "Eng"], ["Ben", "Eng"], ["Jay", null]]); J.g.position.set(7.4, 6.2, 0); g.add(J.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 6.4);
    const p1 = 1 - S(lt(3) - 0.4, lt(3), u), p2 = S(lt(3) - 0.2, lt(3) + 0.3, u) * (1 - S(lt(4) - 0.4, lt(4), u)), p3 = S(lt(4) - 0.2, lt(4) + 0.3, u);
    reset(T, u, lt(1) + 0.2, 0.2); reset(A, u); reset(J, u);
    const ok = S(at(lt, s, 2, 0.4), at(lt, s, 2, 0.5), u), r0 = T.rows[0].cells[2];
    r0.userData.a = S(at(lt, s, 1, 0.4), at(lt, s, 1, 0.5), u);
    r0.userData.txt = ok > 0.5 ? "'top'" : undefined; r0.userData.cls = ok > 0.5 ? "num s" : "small red";
    const scan = (j) => S(at(lt, s, 3, 0.35) + j * 0.4, at(lt, s, 3, 0.35) + j * 0.4 + 0.3, u);
    A.rows[0].cells.forEach((c, j) => { if (j === 2) tint(c, colLerp(C.blue, C.teal, scan(2))); else if (j === 3) c.userData.a = 1 - 0.6 * scan(2); else c.userData.cls = scan(j) > 0.5 ? "small dim" : undefined; });
    const un = S(at(lt, s, 4, 0.4), at(lt, s, 4, 0.5), u), jc = J.rows[2].cells[1];
    jc.userData.txt = un > 0.5 ? "Unassigned" : undefined; jc.userData.cls = un > 0.5 ? "num s" : undefined;
    tintRow(J.rows[2], colLerp(C.blue, C.amber, un));
    draw(T, p1); draw(A, p2); draw(J, p3);
    panel("CASE manager_id\n  WHEN NULL THEN 'top'\nEND", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)), "red");
    panel("CASE\n  WHEN manager_id IS NULL\n  THEN 'top'\nEND", S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "teal");
    panel("COALESCE(NULL, NULL, 'x', 'y')", S(lt(3) - 0.2, lt(3) + 0.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    panel("SELECT COALESCE(d.name,\n  'Unassigned') AS dept,\n  COUNT(*)\nFROM employees e\nLEFT JOIN departments d\n  ON d.id = e.dept_id\nGROUP BY COALESCE(d.name,\n  'Unassigned');", S(lt(4) - 0.2, lt(4) + 0.3, u), "amber");
    label("NULL = NULL → unknown → no match", V(7.4, 6.2 + rowY(1.4), 0.4), "code red", S(at(lt, s, 1, 0.6), at(lt, s, 1, 0.7), u) * (1 - S(lt(2), lt(2) + 0.3, u)));
    label("IS NULL → true ✓", V(7.4, 6.2 + rowY(1.4), 0.4), "tag teal", ok * p1);
    label("→ 'x', the first non-NULL", V(7.4, 6.2 + rowY(1.4), 0.4), "tag teal", S(at(lt, s, 3, 0.35) + 1.0, at(lt, s, 3, 0.35) + 1.4, u) * p2);
    label("Jay: no department", V(10.6, 6.2 + rowY(2), 0.4), "tag amber", S(lt(4) + 0.3, lt(4) + 0.8, u) * (1 - un));
    fx("sparkle", V(7.4 + 0.6, 6.2 + rowY(0), 0.6), u, at(lt, s, 3, 0.35) + 0.8, { pal: "teal", size: 1.1 });
    keyTag("WHEN x IS NULL, never WHEN NULL", S(at(lt, s, 2, 0.6), at(lt, s, 2, 0.6) + 0.8, u), "amber");
  } };
})();

// 4 · Pivot: SUM(CASE …) gives one column per band
const B4 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["dept_id", 1.25], ["salary", 1.2]], EMP.map((r) => [r[2], r[3]])); T.g.position.set(6.9, 6.8, 0); g.add(T.g);
  const P = makeTable([["dept", 1.1], ["senior", 1.2], ["mid", 1.0], ["junior", 1.2]], [["Eng", 2, 1, 0], ["Sales", 0, 1, 1], ["Ops", 0, 0, 2]], { color: C.blue });
  P.g.position.set(10.9, 6.8, 0); g.add(P.g);
  const BAND = EMP.map((r) => (r[3] >= 120 ? 0 : r[3] >= 90 ? 1 : 2)), BC = [C.teal, C.amber, C.violet];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 8.2);
    reset(T, u, 0.6, 0.08); reset(P, u, lt(1) + 0.4, 0.2);
    const ks = S(at(lt, s, 2, 0.4), at(lt, s, 2, 0.5), u), km = S(at(lt, s, 3, 0.1), at(lt, s, 3, 0.2), u), kj = S(at(lt, s, 3, 0.4), at(lt, s, 3, 0.5), u);
    const kb = [ks, km, kj];
    T.rows.forEach((r, i) => tint(r.cells[1], colLerp(C.blue, BC[BAND[i]], kb[BAND[i]])));
    [1, 2, 3].forEach((j) => { P.head.cells[j].userData.a = kb[j - 1]; P.rows.forEach((r) => { r.cells[j].userData.a = S(0, 0.5, kb[j - 1] - 0.3) ; tint(r.cells[j], BC[j - 1]); }); });
    const eng = S(at(lt, s, 3, 0.75), at(lt, s, 3, 0.85), u); tintRow(P.rows[0], colLerp(C.blue, C.teal, eng)); [1, 2, 3].forEach((j) => tint(P.rows[0].cells[j], colLerp(BC[j - 1], C.teal, eng)));
    draw(T); draw(P);
    panel("SUM(CASE WHEN salary >= 120\n    THEN 1 ELSE 0 END)\n  AS senior", S(lt(2) - 0.4, lt(2) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "teal");
    panel("SUM(CASE WHEN salary >= 90\n     AND salary < 120\n    THEN 1 ELSE 0 END) AS mid,\nSUM(CASE WHEN salary < 90\n    THEN 1 ELSE 0 END) AS junior\n…\nGROUP BY dept_id;", S(lt(3) - 0.2, lt(3) + 0.3, u), "amber");
    label("Ada 150, Cy 120 → +1 each", V(6.9, 6.8 + rowY(7.2), 0.4), "tag teal", ks * (1 - S(lt(3), lt(3) + 0.3, u)));
    label("120 counts as senior, not mid", V(6.9, 6.8 + rowY(7.2), 0.4), "tag amber", S(lt(4), lt(4) + 0.5, u));
    label("one row per department", V(10.9, 6.8 + rowY(3.4), 0.4), "tag blue", S(lt(1) + 1.0, lt(1) + 1.5, u));
    keyTag("Pivot: SUM(CASE … 1 ELSE 0 END)", S(at(lt, s, 2, 0.8), at(lt, s, 2, 0.8) + 0.8, u), "teal");
  } };
})();

// 5 · NULLIF for safe division, CASE for a custom sort order
const B5 = (() => {
  const g = new THREE.Group();
  const R = makeTable([["month", 1.2], ["revenue", 1.3], ["prev", 1.1], ["ratio", 1.3]], [["Feb", 3900, 2000, "1.95"], ["Mar", 500, 0, null]]); R.g.position.set(7.6, 6.4, 0); g.add(R.g);
  const TK = [["t1", "normal", 1], ["t2", "urgent", 0], ["t3", "low", 2], ["t4", "urgent", 0]];
  const T = makeTable([["id", 0.8], ["status", 1.5], ["sort key", 1.4]], TK); T.g.position.set(7.6, 6.4, 0); g.add(T.g);
  const ORD = [2, 0, 3, 1];   // final slot of each ticket
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 6.9);
    reset(R, u, lt(1) + 0.2, 0.3); reset(T, u, lt(3) + 0.2, 0.15);
    const bad = S(at(lt, s, 1, 0.6), at(lt, s, 1, 0.7), u), fix = S(at(lt, s, 2, 0.35), at(lt, s, 2, 0.45), u);
    const mar = R.rows[1].cells[3];
    mar.userData.a = Math.max(bad, fix); mar.userData.txt = fix > 0.5 ? "NULL" : "error"; mar.userData.cls = fix > 0.5 ? "small amber" : "small red";
    R.rows[0].cells[3].userData.a = S(at(lt, s, 1, 0.4), at(lt, s, 1, 0.5), u);
    tint(R.rows[1].cells[2], colLerp(C.blue, C.red, bad * (1 - fix)));
    const sw = S(lt(3) - 0.4, lt(3), u);
    const key = S(at(lt, s, 3, 0.4), at(lt, s, 3, 0.55), u), srt = S(at(lt, s, 3, 0.65), at(lt, s, 3, 0.85), u);
    T.head.cells[2].userData.a = key;
    T.rows.forEach((r, i) => { r.cells[2].userData.a = key; slide(r, i, ORD[i], srt, 1.0, 0.7); tintRow(r, colLerp(C.blue, TK[i][2] === 0 ? C.red : TK[i][2] === 1 ? C.amber : C.dim, key)); });
    draw(R, 1 - sw); draw(T, sw);
    panel("SELECT month, revenue * 1.0\n  / NULLIF(prev, 0) AS ratio\nFROM monthly;", S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "teal");
    panel("SELECT id, status FROM tickets\nORDER BY CASE status\n  WHEN 'urgent' THEN 0\n  WHEN 'normal' THEN 1\n  ELSE 2 END;", S(lt(3) - 0.2, lt(3) + 0.3, u), "amber");
    label("PostgreSQL: error · SQLite: NULL", V(7.6, 6.4 + rowY(2.6), 0.4), "tag red", bad * (1 - fix));
    label("NULLIF(0, 0) → NULL → ratio NULL", V(7.6, 6.4 + rowY(2.6), 0.4), "tag amber", fix * (1 - sw));
    label("3900 * 1.0 / 2000 = 1.95, not 1", V(7.6, 6.4 + rowY(3.5), 0.4), "code teal", S(at(lt, s, 2, 0.8), at(lt, s, 2, 0.9), u) * (1 - sw));
    fx("boom", V(7.6 + 1.9, 6.4 + rowY(1), 0.6), u, at(lt, s, 1, 0.65), { size: 0.9, pal: "smoke" });
    keyTag("x * 1.0 / NULLIF(y, 0)", S(at(lt, s, 2, 0.5), at(lt, s, 2, 0.5) + 0.8, u), "teal");
  } };
})();

lessonRun({
  course: "SQL", n: 19, title: "CASE / COALESCE", color: C.teal,
  takeaway: "First true branch wins; IS NULL, not WHEN NULL; COALESCE defaults, SUM(CASE) pivots, NULLIF.",
  beats: [
    { t: "Logic in a query", scene: FILM[19] },
    { t: "First true branch wins", scene: B2 },
    { t: "NULLs and defaults", scene: B3 },
    { t: "Pivots with CASE", scene: B4 },
    { t: "Safe division, sorting", scene: B5 },
  ],
});
