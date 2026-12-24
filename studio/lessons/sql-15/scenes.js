// Lesson video sql-15 · HAVING. Beat 1 reuses the film's HAVING scene; beats 2-5 cover WHERE + HAVING together,
// which clause gets which condition (error / wasted work, shown as rows flowing through the stages), finding duplicates,
// and whole-group conditions (MIN in HAVING, HAVING without GROUP BY). Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, colLerp, label, keyTag, fx, tint, cell, setOpacity, at as place } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, tintRow, DEFCAM, rowY, drop, slide, EMP } from "../../kits/sql/kit.js";

const at = (lt, s, i, x) => lt(i) + x * (s.le(i) - lt(i));
const DC = [C.teal, C.violet, C.amber];

// 2 · WHERE and HAVING together: high earners (salary >= 90), departments with at least two
const B2 = (() => {
  const g = new THREE.Group();
  const T = emp("name", "dept_id", "salary"); T.g.position.set(3.9, 6.8, 0); g.add(T.g);
  const R = makeTable([["dept_id", 1.25], ["COUNT(*)", 1.3]], [[1, 3], [2, 1]], { color: C.teal }); R.g.position.set(8.7, 6.8, 0); g.add(R.g);
  const HI = EMP.map((r) => r[3] >= 90);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 4.6);
    reset(T, u, 0.6, 0.08); reset(R, u, at(lt, s, 3, 0.3), 0.3);
    const test = S(at(lt, s, 1, 0.3), at(lt, s, 1, 0.45), u), out = (i) => S(at(lt, s, 2, 0.2) + i * 0.05, at(lt, s, 2, 0.2) + i * 0.05 + 1.2, u);
    const up = S(at(lt, s, 2, 0.75), at(lt, s, 2, 0.95), u), grp = S(at(lt, s, 3, 0.15), at(lt, s, 3, 0.3), u);
    T.rows.forEach((r, i) => {
      tint(r.cells[2], colLerp(C.blue, HI[i] ? C.teal : C.red, test));
      if (!HI[i]) drop(r, out(i)); else tintRow(r, colLerp(C.blue, DC[EMP[i][2] - 1], grp));
    });
    slide(T.rows[4], 4, 3, up, 0.3, 0.3);
    const hv = S(at(lt, s, 4, 0.55), at(lt, s, 4, 0.7), u);
    R.rows.forEach((r, i) => tintRow(r, colLerp(DC[i], i === 0 ? C.teal : C.red, hv)));
    drop(R.rows[1], S(at(lt, s, 4, 0.75), at(lt, s, 4, 0.75) + 1.3, u));
    draw(T); draw(R);
    const q = "SELECT dept_id, COUNT(*)\nFROM employees\nWHERE salary >= 90" + (u > lt(3) ? "\nGROUP BY dept_id" : "") + (u > lt(4) ? "\nHAVING COUNT(*) >= 2;" : "");
    panel(q, S(lt(1) - 0.4, lt(1) + 0.2, u));
    label("per row → WHERE", V(7.0, 6.8 + rowY(2), 0.4), "tag amber", S(at(lt, s, 1, 0.6), at(lt, s, 1, 0.7), u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("per group → HAVING", V(8.7, 6.8 + rowY(2.4), 0.4), "tag teal", S(at(lt, s, 4, 0.3), at(lt, s, 4, 0.4), u));
    label("1 < 2 ✗", V(10.8, 6.8 + rowY(1), 0.4), "tag red", hv * (1 - S(at(lt, s, 4, 0.75), at(lt, s, 4, 0.85), u)));
    fx("sparkle", V(8.7, 6.8 + rowY(0), 0.6), u, at(lt, s, 4, 0.8), { pal: "teal", size: 1.2 });
    keyTag("WHERE per row · HAVING per group", S(at(lt, s, 4, 0.9), at(lt, s, 4, 0.9) + 0.8, u), "teal");
  } };
})();

// 3 · Which clause: rows flow through WHERE → GROUP BY → HAVING
const B3 = (() => {
  const g = new THREE.Group();
  const D = [0, 0, 0, 1, 1, 2, 2];
  const rank = D.map((d, i) => D.slice(0, i).filter((x) => x === d).length), size = [3, 2, 2];
  const cells = D.map((d) => { const c = cell(DC[d], 0.85, 0.38, 0.4, 0.35); g.add(c); return c; });
  const X = { rows: 1.6, WHERE: 4.0, "GROUP BY": 6.6, HAVING: 9.2, result: 11.2 };
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 6.4);
    const f2 = (x) => at(lt, s, 2, x), f3 = (x) => at(lt, s, 3, x);
    const show = S(0.6, 1.2, u), B = S(lt(3) - 0.4, lt(3) + 0.1, u);
    cells.forEach((c, i) => {
      const d = D[i], base = V(X.rows, 6.0 - i * 0.48, 0);
      const gp = V(X["GROUP BY"] + (rank[i] - (size[d] - 1) / 2) * 0.92, 5.6 - d * 1.0, 0);
      let p, a = show;
      if (B < 0.5) {   // phase A: HAVING dept_id = 2 (group everything, then throw most away)
        const kA = S(f2(0.12) + i * 0.08, f2(0.35) + i * 0.08, u), kH = S(f2(0.6), f2(0.72), u), kP = S(f2(0.72), f2(0.85), u);
        p = base.clone().lerp(gp, kA);
        if (d !== 1) { p.y -= 5 * kH * kH; a *= 1 - S(0.2, 0.7, kH); }
        else p.x += (X.HAVING - X["GROUP BY"]) * kP;
        a *= 1 - B * 2;
      } else {        // phase B: WHERE dept_id = 2 (drop rows first, group only what is left)
        const kM = S(f3(0.08) + i * 0.04, f3(0.22) + i * 0.04, u), kW = S(f3(0.25), f3(0.4), u);
        const kG = S(f3(0.42), f3(0.6), u), kP = S(f3(0.62), f3(0.78), u);
        p = base.clone(); p.x = lerp(X.rows, X.WHERE, kM);
        if (d !== 1) { p.y -= 5 * kW * kW; a *= 1 - S(0.2, 0.7, kW); }
        else { p.lerp(gp, kG); p.x += (X.HAVING - X["GROUP BY"]) * kP; }
        a *= (B - 0.5) * 2;
      }
      c.position.copy(p); setOpacity(c, a); tint(c, DC[d]);
    });
    const st = S(Math.max(lt(1), 7.4), Math.max(lt(1), 7.4) + 0.6, u);
    Object.entries(X).forEach(([k, x]) => label(k, V(x, 6.75, 0), k === "WHERE" ? "tag amber" : k === "HAVING" ? "tag teal" : "tag dim", st));
    const e1 = S(at(lt, s, 1, 0.1), at(lt, s, 1, 0.2), u);
    label("WHERE COUNT(*) > 2", V(X.WHERE, 2.6, 0.4), "code red", e1 * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("✗ error: no groups exist yet", V(X.WHERE + 0.6, 2.0, 0.4), "tag red", S(at(lt, s, 1, 0.45), at(lt, s, 1, 0.55), u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("HAVING dept_id = 2", V(X.HAVING, 2.6, 0.4), "code amber", S(lt(2), lt(2) + 0.5, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("3 groups built, 2 thrown away", V(X["GROUP BY"] + 0.6, 2.0, 0.4), "tag amber", S(f2(0.75), f2(0.85), u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("WHERE dept_id = 2", V(X.WHERE, 2.6, 0.4), "code teal", S(lt(3), lt(3) + 0.5, u));
    label("only 2 rows reach GROUP BY ✓", V(X["GROUP BY"] + 0.6, 2.0, 0.4), "tag teal", S(f3(0.65), f3(0.75), u));
    fx("boom", V(X.WHERE, 4.6, 0.6), u, at(lt, s, 1, 0.3), { size: 1.2, pal: "smoke" });
    keyTag("No aggregates in WHERE", S(at(lt, s, 1, 0.6), at(lt, s, 1, 0.6) + 0.8, u), "amber");
  } };
})();

// 4 · Finding duplicates: GROUP BY email HAVING COUNT(*) > 1
const B4 = (() => {
  const g = new THREE.Group();
  const EM = ["ann@co.io", "bo@co.io", "ann@co.io", "cy@co.io", "bo@co.io"], GI = [0, 1, 0, 2, 1];
  const U = makeTable([["id", 0.8], ["email", 2.2]], EM.map((e, i) => [i + 1, e])); U.g.position.set(3.9, 6.6, 0); g.add(U.g);
  const R = makeTable([["email", 2.2], ["COUNT(*)", 1.3]], [["ann@co.io", 2], ["bo@co.io", 2], ["cy@co.io", 1]], { color: C.teal }); R.g.position.set(8.7, 6.6, 0); g.add(R.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.0);
    reset(U, u, lt(1) + 0.2, 0.15); reset(R, u, at(lt, s, 2, 0.4), 0.3);
    const gk = S(at(lt, s, 2, 0.2), at(lt, s, 2, 0.35), u), hv = S(at(lt, s, 3, 0.35), at(lt, s, 3, 0.5), u);
    U.rows.forEach((r, i) => tintRow(r, colLerp(C.blue, DC[GI[i]], gk)));
    R.rows.forEach((r, i) => tintRow(r, colLerp(DC[i], i < 2 ? C.teal : C.red, hv)));
    drop(R.rows[2], S(at(lt, s, 3, 0.55), at(lt, s, 3, 0.55) + 1.3, u));
    draw(U); draw(R);
    panel("SELECT email, COUNT(*)\nFROM users\nGROUP BY email" + (u > lt(3) ? "\nHAVING COUNT(*) > 1;" : ";"), S(lt(1) - 0.4, lt(1) + 0.2, u));
    label("users", V(3.9, 7.45, 0), "tag blue", S(lt(1), lt(1) + 0.6, u));
    label("duplicates: ann, bo ✓", V(8.7, 6.6 + rowY(2.6), 0.4), "tag teal", S(at(lt, s, 3, 0.8), at(lt, s, 3, 0.9), u));
    keyTag("HAVING COUNT(*) > 1 → duplicates", S(at(lt, s, 3, 0.85), at(lt, s, 3, 0.85) + 0.8, u), "teal");
  } };
})();

// 5 · Conditions on a whole group: MIN(hired_at); HAVING without GROUP BY
const B5 = (() => {
  const g = new THREE.Group();
  const T = emp("name", "hired_at"); T.g.position.set(3.9, 6.8, 0); g.add(T.g);
  const R = makeTable([["dept", 1.1], ["MIN(hired_at)", 2.1]], [["Eng", "2019-04-01"], ["Sales", "2020-09-30"], ["Ops", "2022-11-01"]], { color: C.blue });
  R.g.position.set(8.8, 6.8, 0); g.add(R.g);
  const FIRST = [0, 3, 5];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.1);
    reset(T, u, 0.6, 0.08); reset(R, u, at(lt, s, 1, 0.75), 0.25);
    const gk = S(at(lt, s, 1, 0.3), at(lt, s, 1, 0.45), u), mk = S(at(lt, s, 1, 0.6), at(lt, s, 1, 0.75), u);
    T.rows.forEach((r, i) => { tintRow(r, colLerp(C.blue, DC[EMP[i][2] - 1], gk)); if (FIRST.includes(i)) r.g.position.z += 0.6 * mk; else r.a *= 1 - 0.5 * mk; });
    const v = [S(at(lt, s, 2, 0.1), at(lt, s, 2, 0.2), u), S(at(lt, s, 2, 0.35), at(lt, s, 2, 0.45), u), S(at(lt, s, 2, 0.7), at(lt, s, 2, 0.8), u)];
    R.rows.forEach((r, i) => tintRow(r, colLerp(C.blue, i === 2 ? C.teal : C.red, v[i])));
    const gone = S(s.le(2) + 0.3, s.le(2) + 1.5, u); drop(R.rows[0], gone); drop(R.rows[1], gone);
    slide(R.rows[2], 2, 0, S(s.le(2) + 1.2, s.le(2) + 2.0, u), 0.3, 0.3);
    const fin = S(lt(3) - 0.3, lt(3) + 0.2, u);
    draw(T, 1 - 0.6 * fin); draw(R, 1 - 0.6 * fin);
    panel("SELECT dept_id\nFROM employees\nGROUP BY dept_id\nHAVING MIN(hired_at)\n     > '2020-12-31';", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    panel("SELECT COUNT(*)\nFROM employees\nHAVING COUNT(*) > 5;", S(lt(3) - 0.2, lt(3) + 0.3, u), "violet");
    label("first hire per department", V(3.9, 6.8 + rowY(7.2), 0.4), "tag amber", mk * (1 - fin));
    label("Ops passes ✓", V(8.8, 6.8 + rowY(1.3), 0.4), "tag teal", S(s.le(2) + 1.8, s.le(2) + 2.4, u) * (1 - fin));
    label("whole table = 1 group: 7 > 5 → one row (7)", V(9.0, 3.4, 0.6), "code violet", S(at(lt, s, 3, 0.45), at(lt, s, 3, 0.55), u));
    keyTag("\"Everyone\": test MIN or MAX", S(at(lt, s, 2, 0.85), at(lt, s, 2, 0.85) + 0.8, u), "teal");
  } };
})();

lessonRun({
  course: "SQL", n: 15, title: "HAVING", color: C.teal,
  takeaway: "WHERE filters rows before grouping; HAVING filters groups after. Never an aggregate in WHERE.",
  beats: [
    { t: "Filter the groups", scene: FILM[15] },
    { t: "WHERE and HAVING", scene: B2 },
    { t: "Which clause?", scene: B3 },
    { t: "Finding duplicates", scene: B4 },
    { t: "Whole-group conditions", scene: B5 },
  ],
});
