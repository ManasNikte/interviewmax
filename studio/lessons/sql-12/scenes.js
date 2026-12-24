// Lesson video sql-12 · Self join. Beat 1 reuses the film's self-join scene; beats 2-5 cover earning more than the
// manager (strict >), pairs once (a.id < b.id), join direction + counting reports + indexing manager_id, and one level
// per join (skip-level manager, recursive CTE for unknown depth). Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, colLerp, label, keyTag, fx, cell, at as place, arrow, setOpacity, tint, pop } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, reset, draw, panel, tintRow, DEFCAM, rowY, drop } from "../../kits/sql/kit.js";

const at = (lt, s, i, x) => lt(i) + x * (s.le(i) - lt(i));

// 2 · Earns more than their manager
const B2 = (() => {
  const g = new THREE.Group();
  const P = makeTable([["e.name", 1.3], ["e.salary", 1.3], ["m.name", 1.3], ["m.salary", 1.3]],
    [["Ben", 95, "Ada", 150], ["Cy", 120, "Ben", 95], ["Dee", 70, "Ada", 150], ["Eve", 90, "Dee", 70], ["Finn", 80, "Ada", 150], ["Gus", 60, "Finn", 80]]);
  P.g.position.set(5.9, 6.6, 0); g.add(P.g);
  const WIN = [1, 3];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 4.4);
    reset(P, u, 0.6, 0.12);
    const sal = S(at(lt, s, 1, 0.5), at(lt, s, 1, 0.7), u), pick = S(at(lt, s, 2, 0.3), at(lt, s, 2, 0.45), u);
    const tie = S(at(lt, s, 3, 0.3), at(lt, s, 3, 0.4), u), out = S(at(lt, s, 3, 0.65), at(lt, s, 3, 0.8), u);
    P.rows.forEach((r, i) => {
      [1, 3].forEach((j) => tint(r.cells[j], colLerp(C.blue, C.amber, sal * (1 - pick))));
      if (WIN.includes(i)) tintRow(r, colLerp(C.blue, C.teal, pick)); else r.a *= 1 - 0.7 * pick;
    });
    const cy = P.rows[1]; if (tie > 0.5) cy.cells[1].userData.txt = "95";
    tintRow(cy, colLerp(colLerp(C.blue, C.teal, pick), C.red, out)); cy.a *= 1 - 0.5 * out;
    draw(P);
    panel("SELECT e.name, m.name\nFROM employees e\nJOIN employees m\n  ON m.id = e.manager_id" + (u > at(lt, s, 2, 0.2) ? "\nWHERE e.salary > m.salary;" : ""),
      S(0.4, 1.0, u));
    label("employee", V(5.9 - 1.36, 7.4, 0), "tag blue", S(lt(1), lt(1) + 0.6, u));
    label("their manager", V(5.9 + 1.36, 7.4, 0), "tag violet", S(lt(1) + 0.3, lt(1) + 0.9, u));
    label("120 > 95 ✓", V(9.7, 6.6 + rowY(1), 0.4), "tag teal", S(at(lt, s, 2, 0.5), at(lt, s, 2, 0.6), u) * (1 - tie));
    label("90 > 70 ✓", V(9.7, 6.6 + rowY(3), 0.4), "tag teal", S(at(lt, s, 2, 0.75), at(lt, s, 2, 0.85), u));
    label("95 > 95? no: ties excluded", V(5.9, 6.6 + rowY(6.3), 0.4), "code red", out);
    fx("sparkle", V(5.9, 6.6 + rowY(2), 0.6), u, at(lt, s, 2, 0.5), { pal: "teal", size: 1.4 });
    keyTag("WHERE e.salary > m.salary", S(at(lt, s, 2, 0.9), at(lt, s, 2, 0.9) + 0.8, u), "teal");
  } };
})();

// 3 · Pairs without duplicates: a 3 × 3 grid of Engineering pairs
const B3 = (() => {
  const g = new THREE.Group();
  const N = ["Ada", "Ben", "Cy"];
  const Gd = makeTable([["a \\ b", 1.2], ...N.map((n) => [n, 1.55])], N.map((a) => [a, ...N.map((b) => `${a}·${b}`)]), { color: C.blue });
  Gd.g.position.set(6.2, 6.4, 0); g.add(Gd.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.4);
    reset(Gd, u, 0.6, 0.1);
    const self = S(at(lt, s, 2, 0.7), at(lt, s, 2, 0.8), u), gone = S(at(lt, s, 3, 0.15), at(lt, s, 3, 0.3), u);
    const mir = S(at(lt, s, 3, 0.45), at(lt, s, 3, 0.6), u), cut = S(at(lt, s, 4, 0.2), at(lt, s, 4, 0.35), u), keep = S(at(lt, s, 4, 0.35), at(lt, s, 4, 0.5), u);
    Gd.rows.forEach((r, i) => {
      tint(r.cells[0], C.violet);
      for (let j = 0; j < 3; j++) {
        const c = r.cells[j + 1];
        const k = S(at(lt, s, 2, 0.3) + (i * 3 + j) * 0.15, at(lt, s, 2, 0.3) + (i * 3 + j) * 0.15 + 0.3, u);
        c.userData.a = k;
        if (i === j) { tint(c, colLerp(C.blue, C.amber, self)); c.userData.a = k * (1 - gone); c.position.z = 0.8 * gone; }
        else if (i > j) { tint(c, colLerp(C.blue, C.red, mir * (1 - keep * 0))); c.userData.a = k * (1 - 0.85 * cut); }
        else tint(c, colLerp(C.blue, C.teal, keep));
      }
    });
    draw(Gd);
    const q = "FROM employees a\nJOIN employees b\n  ON a.dept_id = b.dept_id";
    panel(q, S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    panel(q + "\n AND a.id <> b.id", S(lt(3) - 0.2, lt(3) + 0.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)), "amber");
    panel(q + "\n AND a.id < b.id", S(lt(4) - 0.2, lt(4) + 0.3, u), "teal");
    const base = 6.4 + rowY(3.3);
    label("9 rows", V(6.2, base, 0.4), "tag blue", S(at(lt, s, 2, 0.6), at(lt, s, 2, 0.7), u) * (1 - gone));
    label("6 rows: (Ada, Ben) and (Ben, Ada) both", V(6.2, base, 0.4), "tag amber", gone * (1 - cut));
    label("3 rows: each pair once ✓", V(6.2, base, 0.4), "tag teal", keep);
    label("self-pairs", V(9.9, 6.4 + rowY(1), 0.4), "tag amber", self * (1 - gone));
    fx("poof", V(6.2 + 0.3, 6.4 + rowY(1), 0.6), u, at(lt, s, 3, 0.15), { size: 1.6 });
    keyTag("a.id < b.id: each pair once", S(at(lt, s, 4, 0.55), at(lt, s, 4, 0.55) + 0.8, u), "teal");
  } };
})();

// 4 · Which way the join points: an org chart; arrows up (managers), then down (reports); counts; index on manager_id
const B4 = (() => {
  const g = new THREE.Group();
  const P = { Ada: [6.2, 6.5], Ben: [3.9, 4.9], Dee: [6.2, 4.9], Finn: [8.5, 4.9], Cy: [3.9, 3.3], Eve: [6.2, 3.3], Gus: [8.5, 3.3] };
  const MGR = [["Ben", "Ada"], ["Dee", "Ada"], ["Finn", "Ada"], ["Cy", "Ben"], ["Eve", "Dee"], ["Gus", "Finn"]];
  const nodes = {}; Object.entries(P).forEach(([n, [x, y]]) => { const c = cell(C.blue, 1.4, 0.6, 0.6, 0.3); place(c, x, y, 0); g.add(c); nodes[n] = c; });
  const up = MGR.map(() => { const r = arrow(C.amber, 0.035, 1); g.add(r); return r; });
  const dn = MGR.map(() => { const r = arrow(C.teal, 0.035, 1); g.add(r); return r; });
  const IX = makeTable([["1", 1.0], ["1", 1.0], ["1", 1.0], ["2", 1.0], ["4", 1.0], ["6", 1.0]], [["Ben", "Dee", "Finn", "Cy", "Eve", "Gus"]], { color: C.blue, head: C.amber });
  IX.g.position.set(6.2, 2.0, 0); g.add(IX.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.6);
    Object.entries(nodes).forEach(([n, c], i) => { pop(c, S(0.5 + i * 0.1, 0.9 + i * 0.1, u)); tint(c, n === "Ada" ? C.violet : C.blue); });
    const ku = (i) => S(at(lt, s, 1, 0.15) + i * 0.15, at(lt, s, 1, 0.15) + i * 0.15 + 0.5, u), upOut = S(lt(2) - 0.2, lt(2) + 0.4, u);
    const kd = (i) => S(at(lt, s, 2, 0.35) + i * 0.15, at(lt, s, 2, 0.35) + i * 0.15 + 0.5, u);
    MGR.forEach(([e, m], i) => {
      const pe = nodes[e].position, pm = nodes[m].position;
      const a = pe.clone().add(V(0, 0.32, 0)), b = pm.clone().add(V(0, -0.32, 0));
      up[i].userData.set(a, a.clone().lerp(b, ku(i))); setOpacity(up[i], (ku(i) > 0.02 ? 1 : 0) * (1 - upOut));
      dn[i].userData.set(b, b.clone().lerp(a, kd(i))); setOpacity(dn[i], kd(i) > 0.02 ? 1 - 0.6 * S(lt(4) - 0.3, lt(4) + 0.3, u) : 0);
    });
    Object.entries(nodes).forEach(([n, c]) => label(n, c.position.clone().add(V(0, 0, 0.35)), "num s", S(0.6, 1.0, u)));
    const cnt = S(at(lt, s, 3, 0.35), at(lt, s, 3, 0.5), u);
    [["Ada", "3 reports"], ["Ben", "1"], ["Dee", "1"], ["Finn", "1"]].forEach(([n, t], i) =>
      label(t, nodes[n].position.clone().add(V(1.15 + (i ? 0 : 0.4), 0.15, 0.4)), "tag teal", S(at(lt, s, 3, 0.35) + i * 0.3, at(lt, s, 3, 0.45) + i * 0.3, u)));
    reset(IX, u, lt(4) + 0.4, 0.06);
    const look = S(at(lt, s, 4, 0.55), at(lt, s, 4, 0.65), u);
    IX.rows[0].cells.forEach((c, j) => { tint(c, colLerp(C.blue, j < 3 ? C.teal : C.dim, look)); if (j >= 3) c.userData.a = 1 - 0.5 * look; });
    draw(IX);
    label("index on manager_id (sorted)", V(6.2, 2.0 + 0.75, 0), "tag amber", S(lt(4) + 0.6, lt(4) + 1.2, u));
    label("upward: e → its manager", V(6.2, 7.45, 0), "tag amber", S(at(lt, s, 1, 0.5), at(lt, s, 1, 0.6), u) * (1 - upOut));
    label("downward: e → its reports", V(6.2, 7.45, 0), "tag teal", S(at(lt, s, 2, 0.6), at(lt, s, 2, 0.7), u));
    panel("FROM employees e\nJOIN employees m\n  ON m.id = e.manager_id", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    panel("FROM employees e\nJOIN employees m\n  ON m.manager_id = e.id", S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "teal");
    panel("SELECT e.name, COUNT(*)\nFROM employees e\nJOIN employees m\n  ON m.manager_id = e.id\nGROUP BY e.name;", S(lt(3) - 0.2, lt(3) + 0.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)), "teal");
    panel("CREATE INDEX idx_mgr\n  ON employees(manager_id);", S(lt(4) - 0.2, lt(4) + 0.3, u), "amber");
    fx("zap", V(2.3, 2.0 + rowY(0), 0.4), u, at(lt, s, 4, 0.5), { to: V(4.0, 2.0 + rowY(0), 0.4), pal: "teal" });
    keyTag("Join direction: managers or reports", S(at(lt, s, 2, 0.8), at(lt, s, 2, 0.8) + 0.8, u), "amber");
  } };
})();

// 5 · One level per join: Gus → Finn → Ada → ?
const B5 = (() => {
  const g = new THREE.Group();
  const CH = [["Gus", 4.0], ["Finn", 5.9], ["Ada", 7.8], ["?", 9.7]];
  const nodes = CH.map(([, x]) => { const c = cell(C.blue, 1.4, 0.6, 0.6, 0.3); place(c, x, 5.5, 0); g.add(c); return c; });
  const ar = [0, 1, 2].map(() => { const r = arrow(C.amber, 0.04, 1); g.add(r); return r; });
  const R = makeTable([["e.name", 1.3], ["m.name", 1.3], ["m2.name", 1.3]], [["Gus", "Finn", "Ada"]], { color: C.teal });
  R.g.position.set(6.9, 3.6, 0); g.add(R.g);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 5.8);
    const kA = [S(at(lt, s, 1, 0.75), at(lt, s, 1, 0.9), u), S(at(lt, s, 2, 0.4), at(lt, s, 2, 0.55), u), S(at(lt, s, 3, 0.45), at(lt, s, 3, 0.6), u)];
    nodes.forEach((c, i) => {
      const k = i === 0 ? S(lt(1), lt(1) + 0.4, u) : i === 1 ? S(at(lt, s, 1, 0.2), at(lt, s, 1, 0.3), u) : i === 2 ? S(at(lt, s, 1, 0.5), at(lt, s, 1, 0.6), u) : kA[2];
      pop(c, k); tint(c, i === 3 ? C.dim : i === 0 ? C.blue : C.violet);
      setOpacity(c, i === 3 ? 0.5 : 1);
      label(CH[i][0], c.position.clone().add(V(0, 0, 0.35)), i === 3 ? "num s" : "num s", k);
    });
    ar.forEach((r, i) => {
      const a = nodes[i].position.clone().add(V(0.72, 0, 0)), b = nodes[i + 1].position.clone().add(V(-0.72, 0, 0));
      r.userData.set(a, a.clone().lerp(b, kA[i])); setOpacity(r, kA[i] > 0.02 ? (i === 2 ? 0.5 : 1) : 0);
    });
    label("join 1: m", V(4.95, 6.25, 0), "tag amber", kA[0]);
    label("join 2: m2", V(6.85, 6.25, 0), "tag amber", kA[1]);
    label("join 3?", V(8.75, 6.25, 0), "tag dim", kA[2]);
    reset(R, u, at(lt, s, 2, 0.6), 0.2);
    R.rows[0].cells[2].userData.a = S(at(lt, s, 2, 0.7), at(lt, s, 2, 0.8), u);
    draw(R);
    label("unknown depth → WITH RECURSIVE (lesson 17)", V(6.9, 3.6 + rowY(1.4), 0.4), "tag violet", S(at(lt, s, 3, 0.6), at(lt, s, 3, 0.7), u));
    panel("SELECT e.name, m.name, m2.name\nFROM employees e\nLEFT JOIN employees m\n  ON m.id = e.manager_id" +
      (u > at(lt, s, 2, 0.3) ? "\nLEFT JOIN employees m2\n  ON m2.id = m.manager_id;" : ";"), S(lt(1) - 0.4, lt(1) + 0.2, u));
    keyTag("One self join = one level", S(at(lt, s, 3, 0.3), at(lt, s, 3, 0.3) + 0.8, u), "amber");
  } };
})();

lessonRun({
  course: "SQL", n: 12, title: "Self join", color: C.teal,
  takeaway: "Two aliases, one table: compare a row with its manager, list pairs once, one level per join.",
  beats: [
    { t: "One table, two names", scene: FILM[12] },
    { t: "Earns more than manager", scene: B2 },
    { t: "Pairs without duplicates", scene: B3 },
    { t: "Which way it points", scene: B4 },
    { t: "One level per join", scene: B5 },
  ],
});
