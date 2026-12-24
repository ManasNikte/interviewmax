// Course kit for sql: the helpers, dataset and the 20 concept scenes of the original film (SC[1..20], SC[0] intro,
// SC[21] recap), exported so each lesson video can reuse them. Generated from films/sql/scenes.js; edit freely.
// Film 3 · SQL: 20 commands. One scene per command; every scene is a pure function of (u = seconds into scene, lt = line starts).
// Tables are walls of cell blocks: a row is a slab that can lift, drop through the floor, re-stack, pile up and fuse.
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, box, sph, at, glassBox, setOpacity, pop, tint, colLerp,
  rod, arrow, cell, packet, label, screenLabel, keyTag, camKeys, run, fx } from "../../common/lib.js";

const SC = [];
const NAMES = ["SELECT / FROM", "WHERE", "ORDER BY / LIMIT", "DISTINCT", "INSERT", "UPDATE", "DELETE", "CREATE / ALTER / DROP",
  "Constraints", "INNER JOIN", "LEFT / RIGHT / FULL JOIN", "Self join", "Aggregates", "GROUP BY", "HAVING", "Subqueries",
  "CTE (WITH)", "Window functions", "CASE / COALESCE", "Indexes & transactions"];

// ---------- the one dataset ----------
const KEYS = ["id", "name", "dept_id", "salary", "manager_id", "hired_at"];
const CW = { id: 0.8, name: 1.3, dept_id: 1.25, salary: 1.2, manager_id: 1.6, hired_at: 1.8 };
const EMP = [
  [1, "Ada", 1, 150, null, "2019-04-01"],
  [2, "Ben", 1, 95, 1, "2021-06-15"],
  [3, "Cy", 1, 120, 2, "2023-01-09"],
  [4, "Dee", 2, 70, 1, "2020-09-30"],
  [5, "Eve", 2, 90, 4, "2022-02-14"],
  [6, "Finn", 3, 80, 1, "2022-11-01"],
  [7, "Gus", 3, 60, 6, "2024-05-20"],
];
const DEPT = [[1, "Eng"], [2, "Sales"], [3, "Ops"], [4, "Legal"]];
const col = (k) => EMP.map((r) => r[KEYS.indexOf(k)]);

// ---------- table helpers ----------
const RH = 0.7, DEP = 0.6, GAPX = 0.08, DIM = 0x26323c;
const rowY = (s) => -(s + 1) * RH;   // y of data row in slot s, relative to the header
// cols: [[title, width]], data: rows of values (null → a hollow glass cell)
function makeTable(cols, data, o = {}) {
  const g = new THREE.Group(); const xs = []; let x = 0;
  cols.forEach(([, w]) => { xs.push(x + w / 2); x += w + GAPX; }); const W = x - GAPX; for (let j = 0; j < xs.length; j++) xs[j] -= W / 2;
  const mk = (vals, color, head) => {
    const r = new THREE.Group();
    const cells = vals.map((v, j) => {
      const w = cols[j][1];
      const m = v === null ? glassBox(w - 0.04, RH - 0.12, DEP - 0.04, C.glass, 0.1) : cell(color, w, RH - 0.1, DEP, head ? 0.45 : 0.3);
      m.userData.nul = v === null; m.userData.x0 = xs[j]; at(m, xs[j], 0, 0); r.add(m); return m;
    });
    g.add(r); return { g: r, cells, vals: vals.map((v) => (v === null ? "NULL" : String(v))), base: color, head };
  };
  const head = mk(cols.map((c) => c[0]), o.head ?? C.violet, true);
  const rows = data.map((d) => mk(d, o.color ?? C.blue, false));
  return { g, head, rows, all: [head, ...rows], xs, W, cols };
}
const emp = (...ks) => makeTable(ks.map((k) => [k, CW[k]]), EMP.map((r) => ks.map((k) => r[KEYS.indexOf(k)])));
// put every row back in its slot, fully visible, base colour; rows fade up one by one from `t0`
function reset(T, u = 99, t0 = 0.1, dt = 0.07) {
  T.all.forEach((r, i) => {
    const k = S(t0 + i * dt, t0 + i * dt + 0.5, u);
    r.g.position.set(0, (i === 0 ? 0 : rowY(i - 1)) - (1 - k) * 0.8, 0); r.g.rotation.set(0, 0, 0); r.a = k;
    r.cells.forEach((c) => {
      c.position.set(c.userData.x0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); c.userData.a = 1; c.userData.txt = undefined; c.userData.cls = undefined;
      if (!c.userData.nul) tint(c, r.base, r.head ? 0.45 : 0.3);
    });
  });
}
const tintRow = (r, color) => r.cells.forEach((c) => { if (!c.userData.nul) tint(c, color); });
const cpos = (T, r, j) => T.g.position.clone().add(r.g.position).add(r.cells[j].position);
// apply opacities and write every cell's text
function draw(T, A = 1) {
  T.all.forEach((r) => r.cells.forEach((c, j) => {
    const a = A * r.a * c.userData.a; setOpacity(c, a);
    if (a < 0.03) return;
    const txt = c.userData.txt ?? r.vals[j];
    const cls = c.userData.cls ?? (r.head ? "small ink" : txt === "NULL" ? "small dim" : "num s");
    label(txt, T.g.position.clone().add(r.g.position).add(c.position).add(V(0, 0, DEP / 2 + 0.05)), cls, a);
  }));
}
const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
// slide one row from slot a to slot b with k; rows moving up pass in front, rows moving down pass behind
function slide(r, a, b, k, front = 1.4, back = 0.9) {
  r.g.position.y = lerp(rowY(a), rowY(b), k); r.g.position.z = Math.sin(k * Math.PI) * (b < a ? front : b > a ? -back : 0);
}
// drop a row through the floor
function drop(r, k, fwd = 1.4) {
  r.g.position.z += fwd * S(0, 0.35, k); r.g.position.y -= 7 * Math.pow(clamp((k - 0.2) / 0.8), 2); r.a *= 1 - S(0.3, 0.7, k);
}
const DEFCAM = (u, lt, x = 1) => camKeys(u, [[0, V(x - 3, 5.2, 15.6), V(x, 3.75, 0)], [lt(2), V(x + 1.5, 5.8, 15.2), V(x, 3.7, 0), 5]]);

// 0 · Intro: the two tables rise, the keys link up, one row lifts
SC[0] = (() => {
  const g = new THREE.Group();
  const E = emp("id", "name", "dept_id", "salary", "manager_id"); E.g.position.set(-2.6, 5.8, 0); g.add(E.g);
  const D = makeTable([["id", 0.8], ["name", 1.3]], DEPT, { color: C.violet, head: C.pink }); D.g.position.set(4.6, 5.8, 0); g.add(D.g);
  const rods = EMP.map(() => { const r = rod(C.amber, 0.035, 0.9); g.add(r); return r; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 9, 20), V(0.5, 3, 0)], [lt(1), V(4, 6.5, 17), V(0.8, 3.4, 0), 5], [lt(2), V(-3.5, 5.5, 16), V(0.5, 3.4, 0), 5]]);
    reset(E, u, 0.5, 0.18); reset(D, u, 1.4, 0.18);
    EMP.forEach((e, i) => {
      const a = cpos(E, E.rows[i], 2).add(V(0.62, 0, 0)), b = cpos(D, D.rows[e[2] - 1], 0).add(V(-0.4, 0, 0));
      rods[i].userData.set(a, a.clone().lerp(b, S(lt(1) + 2 + i * 0.15, lt(1) + 2.8 + i * 0.15, u))); setOpacity(rods[i], S(lt(1) + 2 + i * 0.15, lt(1) + 2.3 + i * 0.15, u));
    });
    const lift = S(lt(2) + 0.5, lt(2) + 1.5, u);
    E.rows[2].g.position.z += 1.3 * lift; tintRow(E.rows[2], colLerp(C.blue, C.amber, lift));
    draw(E); draw(D);
    label("20 commands", V(1, 7.7, 0), "big", S(7.4, 8.6, u));
    label("employees", V(-2.6, 6.55, 0), "tag blue", S(lt(1), lt(1) + 1, u));
    label("departments", V(4.6, 6.55, 0), "tag violet", S(lt(1) + 0.5, lt(1) + 1.5, u));
    label("one row = one employee", cpos(E, E.rows[2], 4).add(V(2.4, 0, 0.6)), "tag amber", lift);
  } };
})();

// 1 · SELECT / FROM
SC[1] = (() => {
  const g = new THREE.Group(); const T = emp(...KEYS); T.g.position.set(1.6, 6.3, 0); g.add(T.g);
  const scan = glassBox(T.W + 0.3, RH, DEP + 0.5, C.amber, 0.14); g.add(scan);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 1.4);
    reset(T, u);
    const t0 = lt(2) + 0.3, dt = 0.42, star = S(lt(3) + 0.6, lt(3) + 1.6, u);
    T.all.forEach((r, i) => {
      const k = S(t0 + (i - 1) * dt, t0 + (i - 1) * dt + 0.45, u);
      r.cells.forEach((c, j) => {
        const keep = j === 1 || j === 3; const on = keep ? k : star;
        c.position.z = 0.9 * Math.max(keep ? k : 0, star);
        c.userData.a = keep ? 1 : lerp(1 - 0.8 * k, 1, star);
        if (!r.head) tint(c, colLerp(keep ? C.blue : colLerp(C.blue, DIM, k), C.teal, on));
      });
    });
    const sc = clamp((u - t0 + dt) / dt, 0, 7.6);
    at(scan, T.g.position.x, T.g.position.y - sc * RH, 0.1); setOpacity(scan, win(t0 - dt - 0.2, t0 + 7 * dt, u, 0.3));
    draw(T);
    panel(u < lt(3) ? "SELECT name, salary\nFROM employees;" : "SELECT *\nFROM employees;", S(lt(1) - 0.4, lt(1) + 0.4, u), u < lt(3) ? "" : "amber");
    label("FROM: read the table", V(1.6, 7.25, 0), "tag blue", win(lt(1) + 0.5, t0, u));
    label("SELECT: keep 2 of 6 columns", V(1.6, 7.25, 0), "tag teal", win(t0 + 3, lt(3) + 0.3, u));
    label("SELECT *: every column", V(1.6, 7.25, 0), "tag amber", S(lt(3) + 0.6, lt(3) + 1.4, u));
    keyTag("Explore with SELECT * · name columns in real code", S(lt(3) + 2.5, lt(3) + 3.5, u), "teal");
  } };
})();

// 2 · WHERE
SC[2] = (() => {
  const g = new THREE.Group(); const T = emp("id", "name", "dept_id", "salary"); T.g.position.set(2.4, 6.3, 0); g.add(T.g);
  const SAL = col("salary"); const ok = SAL.map((s) => s > 85); const kept = []; ok.forEach((v, i) => v && kept.push(i));
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 1.6);
    reset(T, u);
    const t0 = lt(2) + 0.1, dt = 0.42, td = t0 + 7 * dt + 0.4;
    T.rows.forEach((r, i) => {
      const ti = t0 + i * dt, v = S(ti + 0.3, ti + 0.55, u), fl = win(ti, ti + 0.55, u, 0.2);
      tintRow(r, colLerp(colLerp(C.blue, ok[i] ? C.teal : C.red, v), C.amber, fl * (1 - v)));
      if (ok[i]) slide(r, i, kept.indexOf(i), S(td + 1.1, td + 1.8, u));
      else drop(r, S(td, td + 1.4, u));
      const vis = r.a * S(ti + 0.3, ti + 0.6, u);
      label(`${SAL[i]} > 85  ${ok[i] ? "✓" : "✗"}`, T.g.position.clone().add(r.g.position).add(V(T.W / 2 + 1.1, 0, 0.4)), "small " + (ok[i] ? "teal" : "red"), vis * (1 - S(td + 1.1, td + 1.6, u)));
    });
    draw(T);
    panel("SELECT *\nFROM employees\nWHERE salary > 85;", S(lt(1) - 0.4, lt(1) + 0.4, u));
    label("4 rows left", V(2.4, 2.3, 0.4), "tag teal", S(td + 1.8, td + 2.4, u));
    keyTag("WHERE filters rows · before any grouping", S(lt(3) + 1.5, lt(3) + 2.5, u), "teal");
  } };
})();

// 3 · ORDER BY / LIMIT
SC[3] = (() => {
  const g = new THREE.Group(); const T = emp("id", "name", "salary"); T.g.position.set(2.6, 6.3, 0); g.add(T.g);
  const SAL = col("salary"); const ord = SAL.map((_, i) => i).sort((a, b) => SAL[b] - SAL[a]);
  const cut = rod(C.red, 0.05, 1.2); g.add(cut);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 1.6);
    reset(T, u);
    const ts = lt(2) + 0.1, tc = ts + 2.9;
    T.rows.forEach((r, i) => {
      const ns = ord.indexOf(i); const k = S(ts + ns * 0.15, ts + ns * 0.15 + 1.3, u);
      slide(r, i, ns, k);
      r.cells[2].position.z += 0.25 * win(ts - 0.6, ts + 2, u, 0.3);
      tint(r.cells[2], colLerp(C.blue, C.amber, win(ts - 0.6, tc, u, 0.4)));
      const lim = S(tc + 0.4, tc + 1.2, u);
      if (ns < 3) tintRow(r, colLerp(r.cells[0].material.color, C.teal, lim));
      else { r.g.position.z -= 1.2 * lim; r.a *= 1 - 0.8 * lim; tintRow(r, colLerp(C.blue, DIM, lim)); }
    });
    const y = T.g.position.y + rowY(2.5);
    cut.userData.set(V(T.g.position.x - T.W / 2 - 0.5, y, 0.4), V(T.g.position.x + T.W / 2 + 0.5, y, 0.4)); setOpacity(cut, S(tc, tc + 0.4, u));
    draw(T);
    panel("SELECT id, name, salary\nFROM employees\nORDER BY salary DESC\nLIMIT 3;", S(lt(1) - 0.4, lt(1) + 0.4, u));
    label("DESC ↓", cpos(T, T.head, 2).add(V(0, 0.75, 0)), "tag amber", S(ts - 0.5, ts, u));
    label("LIMIT 3", V(T.g.position.x + T.W / 2 + 1.5, y, 0.4), "tag red", S(tc, tc + 0.5, u));
    keyTag("No ORDER BY → no guaranteed order", S(lt(3) + 1.5, lt(3) + 2.5, u), "amber");
  } };
})();

// 4 · DISTINCT
SC[4] = (() => {
  const g = new THREE.Group(); const T = emp("name", "dept_id"); T.g.position.set(0.6, 6.3, 0); g.add(T.g);
  const R = makeTable([["dept_id", 1.25]], [[1], [2], [3]]); R.g.position.set(5.6, 6.3, 0); g.add(R.g);
  const D = col("dept_id"); const dup = D.map((v, i) => D.slice(0, i).filter((x) => x === v).length);
  const cubes = D.map(() => { const c = cell(C.blue, 1.25, RH - 0.1, DEP); g.add(c); return c; });
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 2.6);
    reset(T, u); reset(R, u);
    R.rows.forEach((r) => { r.a = 0; }); R.head.a *= S(lt(2) - 0.6, lt(2), u);
    const t0 = lt(2) + 0.1, tm = t0 + 7 * 0.3 + 1.0;
    D.forEach((v, i) => {
      const tf = t0 + i * 0.3, k = S(tf, tf + 0.9, u);
      const src = cpos(T, T.rows[i], 1), dst = R.g.position.clone().add(V(0, rowY(v - 1), -0.75 * dup[i]));
      const m = S(tm, tm + 0.8, u); dst.z = lerp(dst.z, 0, m);
      const p = src.clone().lerp(dst, k); p.y += Math.sin(k * Math.PI) * 0.8; p.z += Math.sin(k * Math.PI) * 1.2;
      cubes[i].position.copy(p);
      setOpacity(cubes[i], u >= tf ? 1 : 0);
      cubes[i].scale.setScalar(dup[i] > 0 ? Math.max(0.001, 1 - S(tm + 0.4, tm + 0.8, u)) : 1);
      tint(cubes[i], colLerp(C.amber, C.teal, dup[i] ? 0 : S(tm + 0.4, tm + 1, u)));
      tint(T.rows[i].cells[1], colLerp(C.blue, C.amber, win(tf - 0.2, tm, u, 0.3)));
      if (u >= tf && cubes[i].scale.x > 0.3) label(String(v), p.clone().add(V(0, 0, DEP / 2 + 0.05)), "num s", 1);
    });
    draw(T); draw(R);
    panel("SELECT DISTINCT dept_id\nFROM employees;", S(lt(1) - 0.4, lt(1) + 0.4, u));
    label("7 rows → 3 values", V(5.6, 6.3 + rowY(3) - 0.1, 0.4), "tag teal", S(tm + 0.8, tm + 1.4, u));
    label("DISTINCT dept_id, name  →  still 7 rows", V(5.6, 2.4, 0.8), "code amber", S(lt(3) + 0.6, lt(3) + 1.4, u));
    keyTag("DISTINCT applies to the whole row", S(lt(3) + 2.5, lt(3) + 3.5, u), "teal");
  } };
})();

// 5 · INSERT
SC[5] = (() => {
  const g = new THREE.Group(); const ks = ["id", "name", "dept_id", "salary"];
  const T = makeTable(ks.map((k) => [k, CW[k]]), [...EMP.map((r) => ks.map((k) => r[KEYS.indexOf(k)])), [8, "Ivy", 2, 85]]);
  T.g.position.set(2.4, 6.6, 0); g.add(T.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 1.6);
    reset(T, u);
    const ivy = T.rows[7]; const tf = lt(2) + 0.2, k = S(tf, tf + 1.8, u);
    ivy.a = 1; ivy.g.position.set(lerp(6.2, 0, k), rowY(7) + lerp(2.2, 0, k) + Math.sin(k * Math.PI) * 0.6, Math.sin(k * Math.PI) * 1.5);
    ivy.cells.forEach((c, j) => { c.userData.a = S(lt(1) + 1.2 + j * 0.45, lt(1) + 1.6 + j * 0.45, u); });
    tintRow(ivy, colLerp(C.amber, C.teal, S(tf + 1.6, tf + 2.2, u)));
    draw(T);
    panel("INSERT INTO employees\n  (id, name, dept_id, salary)\nVALUES (8, 'Ivy', 2, 85);", S(lt(1) - 0.4, lt(1) + 0.4, u));
    label("new row", ivy.g.position.clone().add(T.g.position).add(V(0, 0.75, 0)), "tag amber", win(lt(1) + 1, tf + 1, u));
    label("manager_id, hired_at → default (NULL)", V(2.4, 7.5, 0), "small dim", S(tf + 2.2, tf + 3, u));
    keyTag("Always list the columns you insert", S(lt(3) + 1.5, lt(3) + 2.5, u), "teal");
    fx("spark", V(2.4, 6.6 + rowY(7), 0.5), u, tf + 1.7, { size: 1.6, pal: "fire" });                  // Ivy's row lands: the write hits
  } };
})();

// 6 · UPDATE
SC[6] = (() => {
  const g = new THREE.Group(); const T = emp("id", "name", "dept_id", "salary"); T.g.position.set(2.4, 6.3, 0); g.add(T.g);
  const NEW = { 5: "88", 6: "66" };
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 1.6);
    reset(T, u);
    const tw = lt(2) - 0.6, tf = lt(2) + 0.4, ghost = win(lt(3) + 0.3, lt(3) + 3.2, u, 0.4);
    T.rows.forEach((r, i) => {
      const m = EMP[i][2] === 3;
      if (m) {
        tintRow(r, colLerp(C.blue, C.amber, S(tw, tw + 0.5, u)));
        const k = S(tf + (i - 5) * 0.5, tf + (i - 5) * 0.5 + 1.1, u); const c = r.cells[3];
        c.rotation.x = k * Math.PI * 2; c.position.z = Math.sin(k * Math.PI) * 0.6;
        if (k > 0.5) { c.userData.txt = NEW[i]; tint(c, C.teal); }
      } else { r.a *= 1 - 0.45 * S(tw, tw + 0.5, u); }
      if (ghost > 0) { r.a = Math.max(r.a, ghost); tint(r.cells[3], colLerp(r.cells[3].material.color, C.red, ghost)); }
    });
    draw(T);
    panel("UPDATE employees\nSET salary = salary * 1.1\nWHERE dept_id = 3;", S(lt(1) - 0.4, lt(1) + 0.4, u));
    label("80 → 88 · 60 → 66", V(2.4, 0.9, 0.6), "tag teal", S(tf + 1.6, tf + 2.2, u) * (1 - ghost));
    label("no WHERE → all 7 salaries change", V(2.4, 0.9, 0.6), "tag red", ghost);
    keyTag("UPDATE … WHERE · always", S(lt(3) + 3, lt(3) + 4, u), "amber");
  } };
})();

// 7 · DELETE
SC[7] = (() => {
  const g = new THREE.Group(); const T = emp("id", "name", "dept_id", "salary"); T.g.position.set(2.4, 6.3, 0); g.add(T.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 1.6);
    reset(T, u);
    const tm = lt(1) + 1.6, tl = lt(2) + 0.1, ghost = win(lt(3) + 0.2, lt(3) + 2.8, u, 0.4);
    T.rows.forEach((r, i) => {
      if (i === 4) {
        tintRow(r, colLerp(C.blue, C.red, S(tm, tm + 0.5, u)));
        const k = S(tl, tl + 1.2, u); r.g.position.z += 2.2 * k; r.g.position.y += 1.6 * k * k; r.g.rotation.z = -0.25 * k;
        r.a *= 1 - S(tl + 0.8, tl + 1.5, u);
      } else if (i > 4) slide(r, i, i - 1, S(tl + 1.3, tl + 2.1, u), 0.3, 0);
      if (ghost > 0) tintRow(r, colLerp(r.cells[0].material.color, C.red, ghost));
    });
    draw(T, 1 - 0.6 * ghost);
    panel("DELETE FROM employees\nWHERE id = 5;", S(lt(1) - 0.4, lt(1) + 0.4, u));
    label("DELETE FROM employees;  → 0 rows left", V(2.4, 1.4, 0.8), "code red", ghost);
    label("SELECT * FROM employees WHERE id = 5;  first", V(2.4, 1.4, 0.8), "code teal", S(lt(3) + 2.8, lt(3) + 3.4, u));
    keyTag("Preview with SELECT · then DELETE … WHERE", S(lt(3) + 3.6, lt(3) + 4.6, u), "amber");
    fx("poof", V(2.4, 6.3 + rowY(4), 0.6), u, tl + 0.9, { size: 1.6 });                                  // row 5 is removed: its slot empties
  } };
})();

// 8 · CREATE / ALTER / DROP
SC[8] = (() => {
  const g = new THREE.Group(); const ks = ["id", "name", "dept_id", "salary"]; const TY = ["INT", "TEXT", "INT", "INT", "DATE"];
  const T = makeTable([...ks.map((k) => [k, CW[k]]), ["hired_at", 1.8]], EMP.slice(0, 3).map((r) => [...ks.map((k) => r[KEYS.indexOf(k)]), null]));
  T.g.position.set(2.4, 5.8, 0); g.add(T.g);
  const ghostBox = glassBox(T.W + 0.4, 4 * RH + 0.3, DEP + 0.4, C.red, 0.05); at(ghostBox, 2.4, 5.8 - 1.5 * RH, 0); g.add(ghostBox);
  const RX = [0.7, -0.4, 0.9, -0.8, 0.3];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 1.8);
    reset(T);
    const tdrop = lt(2) + 0.6 * (s.le(2) - lt(2));
    const alter = S(lt(2) + 0.3, lt(2) + 1.3, u), dk = S(tdrop, tdrop + 1.8, u), red = S(tdrop - 0.3, tdrop + 0.2, u);
    T.all.forEach((r, i) => {
      r.a = i === 0 ? 1 : S(lt(1) + 0.4 + i * 0.3, lt(1) + 0.8 + i * 0.3, u);
      r.cells.forEach((c, j) => {
        if (j < 4 && i === 0) c.userData.a = S(lt(0) + 2 + j * 0.45, lt(0) + 2.4 + j * 0.45, u);
        if (j === 4) { c.userData.a = alter; c.position.x += (1 - alter) * 2; c.position.z += Math.sin(alter * Math.PI) * 0.8; if (!c.userData.nul) tint(c, colLerp(C.amber, C.violet, S(lt(2) + 1.3, lt(2) + 2, u))); }
        if (red > 0 && !c.userData.nul) tint(c, colLerp(c.material.color, C.red, red));
        if (dk > 0) { const kk = clamp(dk * 1.15 - 0.15 * ((i + j) % 4) / 4); c.position.y -= 8 * kk * kk; c.rotation.x = kk * RX[j] * 4; c.rotation.z = kk * RX[(j + i) % 5] * 3; c.userData.a *= 1 - S(0.4, 0.9, kk); }
      });
    });
    setOpacity(ghostBox, S(tdrop + 1.2, tdrop + 1.8, u));
    draw(T);
    TY.forEach((t, j) => label(t, cpos(T, T.head, j).add(V(0, 0.62, 0)), "small violet", T.head.cells[j].userData.a * (1 - dk)));
    const txt = u < lt(2) ? "CREATE TABLE employees (\n  id       INT PRIMARY KEY,\n  name     TEXT,\n  dept_id  INT,\n  salary   INT\n);"
      : u < tdrop ? "ALTER TABLE employees\n  ADD hired_at DATE;" : "DROP TABLE employees;";
    panel(txt, S(lt(0) + 1.5, lt(0) + 2.2, u), u < lt(2) ? "" : u < tdrop ? "amber" : "red");
    label("new column: NULL for existing rows", V(4.6, 2.4, 0.8), "small dim", win(lt(2) + 1.5, tdrop, u));
    label("table and data: gone", V(2.4, 3.6, 0.8), "tag red", S(tdrop + 1.4, tdrop + 2, u));
    keyTag("DROP has no undo", S(lt(3) + 0.6, lt(3) + 1.6, u), "red");
    fx("boom", V(2.4, 5.8 - 1.5 * RH, 0.5), u, tdrop + 0.2, { size: 1.7 });                            // DROP: the table and its data are lost
  } };
})();

// 9 · Constraints
SC[9] = (() => {
  const g = new THREE.Group(); const ks = ["id", "name", "dept_id", "salary"];
  const T = emp(...ks); T.g.position.set(3.4, 7.0, 0); g.add(T.g);
  const CAND = [[2, "Zed", 1, 80], [8, "Ivy", 9, 85], [8, "Ivy", 2, -5], [8, "Ivy", 2, 85]];
  const BAD = [0, 2, 3, -1]; const WHY = ["id 2 exists → PRIMARY KEY ✗", "dept 9 not found → FOREIGN KEY ✗", "salary −5 → CHECK ✗", "all rules pass ✓"];
  const cand = CAND.map((d) => { const t = makeTable(ks.map((k) => [k, CW[k]]), [d]); g.add(t.g); return t; });
  const gx = 3.4 - T.W / 2 - 0.55; const gate = glassBox(0.2, 1.5, 1.8, C.teal, 0.3); at(gate, gx, 7.0 + rowY(7), 0); g.add(gate);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.2, 5.6, 18), V(1.4, 4.2, 0)], [lt(2), V(1.6, 6, 17.5), V(1.4, 4.2, 0), 5]]);
    reset(T, u);
    const TA = [lt(1) + 0.9, lt(2) + 0.2, lt(2) + 3.2, lt(3) + 0.3];
    const y7 = 7.0 + rowY(7) - rowY(0);
    cand.forEach((c, n) => {
      reset(c); c.head.a = 0; const r = c.rows[0];
      const ta = TA[n], k1 = S(ta, ta + 1.1, u), k2 = S(ta + 1.3, ta + 2.4, u);
      const stop = gx - T.W / 2 - 0.15;
      let x = lerp(-6.5, stop, k1);
      if (BAD[n] >= 0) { x -= 1.6 * k2; r.g.position.y -= 6 * k2 * k2; r.a = S(ta - 0.4, ta, u) * (1 - S(ta + 1.8, ta + 2.4, u)); tintRow(r, colLerp(C.amber, C.red, S(ta + 1.0, ta + 1.3, u))); tint(r.cells[BAD[n]], colLerp(C.amber, C.red, S(ta + 0.9, ta + 1.1, u))); }
      else { x = lerp(-6.5, 3.4, k1); r.a = S(ta - 0.4, ta, u); tintRow(r, colLerp(C.amber, C.teal, S(ta + 0.9, ta + 1.3, u))); }
      c.g.position.set(x, y7, 0);
      draw(c);
      label(WHY[n], c.g.position.clone().add(BAD[n] >= 0 ? V(0, rowY(0) + 0.8, 0.3) : V(T.W / 2 + 2.0, rowY(0), 0.3)), "tag " + (BAD[n] >= 0 ? "red" : "teal"), win(ta + 1.0, ta + 2.6, u, 0.3));
    });
    tint(gate, colLerp(C.teal, C.red, TA.slice(0, 3).reduce((m, ta) => Math.max(m, win(ta + 1.0, ta + 1.8, u, 0.2)), 0)));
    setOpacity(gate, S(lt(0) + 1, lt(0) + 2, u));
    draw(T);
    panel("CREATE TABLE employees (\n  id      INT  PRIMARY KEY,\n  name    TEXT NOT NULL,\n  email   TEXT UNIQUE,\n  dept_id INT  REFERENCES departments(id),\n  salary  INT  CHECK (salary > 0)\n);", S(lt(1) - 0.6, lt(1) + 0.2, u), "", 250);
    label("constraints", V(gx, 7.0 + rowY(7) + 1.1, 0), "small teal", S(lt(0) + 1, lt(0) + 2, u));
    keyTag("Bad rows are rejected at the door", S(lt(3) + 1.6, lt(3) + 2.6, u), "teal");
    fx("boom", V(gx - 0.5, y7 + rowY(0), 0.4), u, TA[0] + 1.0, { size: 1.0 });                        // duplicate id: rejected at the door
    fx("sparkle", V(3.4, y7 + rowY(0), 0.5), u, TA[3] + 1.1, { pal: "teal", size: 1.6 });       // all rules pass: the row is accepted
  } };
})();

// 10 · INNER JOIN
SC[10] = (() => {
  const g = new THREE.Group(); const E = emp("name", "dept_id"); E.g.position.set(-0.6, 6.3, 0); g.add(E.g);
  const D = makeTable([["id", 0.8], ["name", 1.3]], DEPT, { color: C.violet, head: C.pink }); g.add(D.g);
  const rods = EMP.map(() => { const r = rod(C.amber, 0.04, 1); g.add(r); return r; });
  const fused = EMP.map(() => { const c = cell(C.violet, 1.3, RH - 0.1, DEP); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-2.5, 5.4, 17.5), V(1.4, 3.7, 0)], [lt(2), V(1.5, 6.2, 17), V(1.4, 3.6, 0), 5]]);
    reset(E, u); reset(D, u, 0.4);
    const ds = S(lt(1) + 0.3, lt(1) + 1.8, u); D.g.position.set(lerp(7.5, 3.9, ds), 6.3, 0);
    const tf = lt(2) + 2.4;
    EMP.forEach((e, i) => {
      const a = cpos(E, E.rows[i], 1).add(V(0.66, 0, 0)), drow = D.rows[e[2] - 1], b = cpos(D, drow, 0).add(V(-0.42, 0, 0));
      const k = S(lt(2) + 0.1 + i * 0.25, lt(2) + 0.6 + i * 0.25, u);
      rods[i].userData.set(a, a.clone().lerp(b, k)); setOpacity(rods[i], (k > 0 ? 1 : 0) * (1 - S(tf + 0.6, tf + 1.2, u)));
      const fk = S(tf + i * 0.12, tf + i * 0.12 + 1.1, u);
      const src = cpos(D, drow, 1), dst = cpos(E, E.rows[i], 1).add(V(0.625 + GAPX + 0.65, 0, 0));
      const p = src.clone().lerp(dst, fk); p.z += Math.sin(fk * Math.PI) * 1.4; fused[i].position.copy(p);
      setOpacity(fused[i], S(tf + i * 0.12 - 0.1, tf + i * 0.12, u)); tint(fused[i], colLerp(C.violet, C.teal, fk));
      if (fk > 0) label(DEPT[e[2] - 1][1], p.clone().add(V(0, 0, DEP / 2 + 0.05)), "num s", 1);
      tintRow(E.rows[i], colLerp(C.blue, C.teal, S(tf + 1, tf + 1.6, u)));
    });
    const legal = D.rows[3]; tintRow(legal, colLerp(C.violet, C.red, S(lt(3) + 1.6, lt(3) + 2.2, u))); drop(legal, S(lt(3) + 2.6, lt(3) + 4, u));
    D.rows.slice(0, 3).forEach((r) => { r.a *= 1 - 0.6 * S(tf + 1.3, tf + 2, u); });
    draw(E); draw(D);
    label("employees e", V(-0.6, 7.25, 0), "tag blue", S(0.5, 1.5, u));
    label("departments d", D.g.position.clone().add(V(0, 0.95, 0)), "tag violet", S(lt(1) + 1, lt(1) + 2, u));
    label("e.dept_id = d.id", V(1.9, 1.0, 0.6), "code amber", win(lt(2) + 0.6, tf + 1.2, u));
    label("no match → dropped", D.g.position.clone().add(V(2.6, rowY(3), 0.5)), "small red", S(lt(3) + 1.8, lt(3) + 2.4, u) * (1 - S(lt(3) + 3.4, lt(3) + 4, u)));
    panel("SELECT e.name, d.name\nFROM employees e\nJOIN departments d\n  ON e.dept_id = d.id;", S(lt(1) - 0.4, lt(1) + 0.4, u));
    keyTag("INNER JOIN keeps matches only", S(lt(3) + 3.5, lt(3) + 4.5, u), "teal");
    fx("poof", V(D.g.position.x, D.g.position.y + rowY(3) - 0.1, 1.4), u, lt(3) + 3.0, { size: 1.4 }); // Legal has no match: it vanishes
  } };
})();

// 11 · LEFT / RIGHT / FULL JOIN
SC[11] = (() => {
  const g = new THREE.Group();
  const D = makeTable([["id", 0.8], ["name", 1.3]], DEPT, { color: C.violet, head: C.pink }); D.g.position.set(-0.2, 6.3, 0); g.add(D.g);
  const E = emp("name", "dept_id"); E.g.position.set(5.0, 6.3, 0); g.add(E.g);
  const N = makeTable([["e.name", 1.3], ["e.id", 0.8]], [[null, null]]); g.add(N.g);
  const rods = EMP.map(() => { const r = rod(C.amber, 0.035, 0.9); g.add(r); return r; });
  return { group: g, update(u, lt, s) {
    camKeys(u, [[0, V(-2.2, 5.4, 17.5), V(1.8, 3.7, 0)], [lt(2), V(1.5, 6, 17), V(1.6, 3.7, 0), 5]]);
    reset(D, u); reset(E, u, 0.5); reset(N);
    N.head.a = 0; N.g.position.set(-0.2 + D.W / 2 + 1.25, 6.3, 0);
    const tn = lt(1) + 2.6, tw = lt(2) + 0.25 * (s.le(2) - lt(2)) + 1.6, dk = S(tw, tw + 1.4, u);
    const nk = S(tn, tn + 0.8, u); N.rows[0].a = nk; N.rows[0].g.position.set((1 - nk) * 1.5, rowY(3), 0);
    EMP.forEach((e, i) => {
      const a = cpos(D, D.rows[e[2] - 1], 1).add(V(0.68, 0, 0)), b = cpos(E, E.rows[i], 0).add(V(-0.68, 0, 0));
      const k = S(lt(1) + 0.2 + i * 0.15, lt(1) + 0.7 + i * 0.15, u);
      rods[i].userData.set(a, a.clone().lerp(b, k)); setOpacity(rods[i], (k > 0 ? 1 : 0) * (1 - S(tw, tw + 0.5, u)));
      drop(E.rows[i], S(tw + i * 0.05, tw + 1.4 + i * 0.05, u));
    });
    D.rows.slice(0, 3).forEach((r) => drop(r, dk));
    E.head.a *= 1 - S(tw, tw + 0.8, u);
    const hl = S(tw + 1.2, tw + 1.8, u); tintRow(D.rows[3], colLerp(C.violet, C.amber, Math.max(hl, win(tn - 0.3, tn + 1.6, u, 0.3))));
    draw(D); draw(E); draw(N);
    label("left table", V(-0.2, 7.25, 0), "tag violet", S(0.5, 1.5, u));
    label("right table", V(5.0, 7.25, 0), "tag blue", S(0.8, 1.8, u) * (1 - S(tw, tw + 0.8, u)));
    label("Legal: no employees", V(1.2, 2.5, 0.6), "tag amber", S(tw + 1.6, tw + 2.2, u));
    const pills = [["LEFT JOIN · every left row", "violet"], ["RIGHT JOIN · every right row", "blue"], ["FULL JOIN · every row from both", "teal"]];
    pills.forEach(([t, c], j) => screenLabel(t, 960 + (j - 1) * 470, 800, "tag cx " + c, S(lt(3) + 0.6 + j * 1.2, lt(3) + 1.2 + j * 1.2, u)));
    panel(u < lt(2) ? "FROM departments d\nLEFT JOIN employees e\n  ON e.dept_id = d.id" : "FROM departments d\nLEFT JOIN employees e\n  ON e.dept_id = d.id\nWHERE e.id IS NULL;", S(lt(1) - 0.4, lt(1) + 0.4, u));
    keyTag("LEFT JOIN … IS NULL → rows with no match", S(lt(3) + 4, lt(3) + 5, u), "amber");
  } };
})();

// 12 · Self join
SC[12] = (() => {
  const g = new THREE.Group(); const Em = emp("id", "name", "manager_id"); Em.g.position.set(0.3, 6.3, 0); g.add(Em.g);
  const Mm = makeTable([["id", 0.8], ["name", 1.3]], EMP.map((r) => [r[0], r[1]]), { color: C.violet, head: C.pink }); g.add(Mm.g);
  const rods = EMP.map(() => { const r = arrow(C.amber, 0.035, 1); g.add(r); return r; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.4, 5.4, 17.5), V(2.6, 3.7, 0)], [lt(2), V(2.8, 6, 17), V(2.8, 3.6, 0), 5]]);
    reset(Em, u); reset(Mm, u);
    const ms = S(lt(1) + 0.3, lt(1) + 1.8, u); Mm.g.position.set(lerp(0.3, 6.2, ms), 6.3, lerp(-1.2, 0, ms)); Mm.all.forEach((r) => { r.a *= S(lt(1), lt(1) + 0.5, u); });
    EMP.forEach((e, i) => {
      if (e[4] === null) { rods[i].visible = false; return; }
      const a = cpos(Em, Em.rows[i], 2).add(V(0.84, 0, 0)), b = cpos(Mm, Mm.rows[e[4] - 1], 0).add(V(-0.44, 0, 0));
      const k = S(lt(2) + 0.1 + i * 0.3, lt(2) + 0.7 + i * 0.3, u);
      rods[i].userData.set(a, a.clone().lerp(b, k)); setOpacity(rods[i], k > 0.02 ? 1 : 0);
      tintRow(Em.rows[i], colLerp(C.blue, C.teal, S(lt(2) + 0.6 + i * 0.3, lt(2) + 0.9 + i * 0.3, u)));
    });
    const out = S(lt(3) + 0.3, lt(3) + 1, u), back = S(lt(3) + 3.2, lt(3) + 4, u);
    Em.rows[0].a *= 1 - 0.7 * out * (1 - back); Em.rows[0].g.position.z -= 0.8 * out * (1 - back);
    tintRow(Em.rows[0], colLerp(colLerp(C.blue, C.red, out), C.teal, back));
    draw(Em); draw(Mm);
    label("e (employee)", V(0.3, 7.25, 0), "tag blue", S(0.5, 1.5, u));
    label("m (manager): same table", Mm.g.position.clone().add(V(0, 0.95, 0)), "tag violet", S(lt(1) + 1.2, lt(1) + 2, u));
    label("INNER JOIN drops Ada", cpos(Em, Em.rows[0], 2).add(V(2.1, 0, 0.4)), "small red", out * (1 - back));
    label("LEFT JOIN keeps Ada", cpos(Em, Em.rows[0], 2).add(V(2.1, 0, 0.4)), "small teal", back);
    panel("FROM employees e\nJOIN employees m\n  ON e.manager_id = m.id", S(lt(1) - 0.4, lt(1) + 0.4, u));
    keyTag("Self join: one table, two aliases", S(lt(3) + 4.5, lt(3) + 5.5, u), "teal");
  } };
})();

// 13 · Aggregates
SC[13] = (() => {
  const g = new THREE.Group(); const T = emp("name", "salary"); T.g.position.set(1.7, 6.3, 0); g.add(T.g);
  const R = makeTable([["COUNT(*)", 1.3], ["SUM", 1.1], ["AVG", 1.0], ["MIN", 1.0], ["MAX", 1.0]], [[7, 665, 95, 60, 150]], { color: C.teal });
  R.g.position.set(6.5, 4.6, 0); g.add(R.g);
  const hub = V(6.5, 3.2, 0.5); const SAL = col("salary");
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.6, 5.4, 17.5), V(3.6, 3.7, 0)], [lt(2), V(4.6, 6, 17), V(3.6, 3.7, 0), 5]]);
    reset(T, u); reset(R);
    const hi = S(lt(1) + 1.6, lt(1) + 2.2, u), t0 = lt(2) + 0.1;
    T.rows.forEach((r, i) => {
      const c = r.cells[1]; tint(c, colLerp(C.blue, SAL[i] === 60 ? C.amber : SAL[i] === 150 ? C.teal : C.blue, hi));
      const k = S(t0 + i * 0.18, t0 + i * 0.18 + 1.0, u);
      const home = cpos(T, r, 1); const p = home.clone().lerp(hub, k); p.z += Math.sin(k * Math.PI) * 1.2;
      c.position.copy(p.sub(T.g.position).sub(r.g.position)); c.scale.setScalar(Math.max(0.001, 1 - 0.7 * k)); c.userData.a = 1 - S(0.8, 1, k);
    });
    R.head.a = S(t0 + 1.4, t0 + 2.0, u);
    R.rows[0].cells.forEach((c, j) => { const k = S(t0 + 1.8 + j * 0.25, t0 + 2.3 + j * 0.25, u); c.userData.a = k; c.position.z = (1 - k) * 0.8; });
    draw(T); draw(R);
    label("MIN", cpos(T, T.rows[6], 1).add(V(1.1, 0, 0.3)), "small amber", hi * (1 - S(t0, t0 + 0.5, u)));
    label("MAX", cpos(T, T.rows[0], 1).add(V(1.1, 0, 0.3)), "small teal", hi * (1 - S(t0, t0 + 0.5, u)));
    label("7 rows → 1 row", V(6.5, 5.55, 0), "tag teal", S(t0 + 3.2, t0 + 3.8, u));
    label("COUNT(*) = 7   ·   COUNT(manager_id) = 6", V(6.5, 2.4, 0.6), "code amber", S(lt(3) + 0.8, lt(3) + 1.6, u));
    panel("SELECT COUNT(*), SUM(salary),\n       AVG(salary), MIN(salary),\n       MAX(salary)\nFROM employees;", S(lt(1) - 0.4, lt(1) + 0.4, u));
    keyTag("Aggregates skip NULL · COUNT(*) counts rows", S(lt(3) + 3, lt(3) + 4, u), "teal");
  } };
})();

// shared: the three department groups
const GRP = [[1, 3, "121.7"], [2, 2, "80"], [3, 2, "70"]];
// 14 · GROUP BY
SC[14] = (() => {
  const g = new THREE.Group(); const T = emp("name", "dept_id", "salary"); T.g.position.set(1.4, 6.3, 0); g.add(T.g);
  const R = makeTable([["dept_id", 1.25], ["COUNT(*)", 1.3], ["AVG(salary)", 1.6]], GRP.map((x) => [x[0], x[1], x[2]]), { color: C.teal }); g.add(R.g);
  const PX = [-3.0, 1.4, 5.8]; const D = col("dept_id"); const q = D.map((v, i) => D.slice(0, i).filter((x) => x === v).length);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.8, 5.4, 18), V(1.4, 3.7, 0)], [lt(2), V(1.4, 5.6, 17.5), V(1.4, 3.2, 0), 3]]);
    reset(T, u); reset(R);
    const tp = lt(2) + 0.1, tc = tp + 2.2, tg = tc + 2.6;
    T.rows.forEach((r, i) => {
      const p = D[i] - 1, k = S(tp + i * 0.2, tp + i * 0.2 + 1.0, u);
      r.g.position.x = lerp(0, PX[p] - 1.4, k); r.g.position.y = lerp(rowY(i), rowY(3 + q[i]), k); r.g.position.z = Math.sin(k * Math.PI) * (1.0 + i * 0.45);
      tintRow(r, colLerp(C.blue, [C.teal, C.violet, C.amber][p], k));
      const c = S(tc + p * 0.4, tc + p * 0.4 + 0.9, u);
      r.g.position.y = lerp(r.g.position.y, rowY(3), c); r.g.position.z -= 0.5 * c * q[i]; r.a *= 1 - S(0.5, 1, c);
    });
    T.head.a *= 1 - S(tp, tp + 0.6, u);
    R.head.a = S(tg + 0.6, tg + 1.2, u); R.g.position.set(1.4, 6.3, 0);
    R.rows.forEach((r, p) => {
      const k = S(tc + p * 0.4 + 0.6, tc + p * 0.4 + 1.0, u), m = S(tg + p * 0.5, tg + p * 0.5 + 0.9, u);
      r.a = k; r.g.position.set(lerp(PX[p] - 1.4, 0, m), lerp(rowY(3), rowY(p), m), Math.sin(m * Math.PI) * (1 + p * 0.8));
    });
    draw(T); draw(R);
    ["dept 1 · Eng", "dept 2 · Sales", "dept 3 · Ops"].forEach((t, p) => label(t, V(PX[p], 6.3 + rowY(2) + 0.1, 0), "tag " + ["teal", "violet", "amber"][p], win(tp + 0.8, tg + 0.3, u)));
    label("SELECT name … GROUP BY dept_id  ✗  which name?", V(1.4, 1.5, 0.6), "code red", S(lt(3) + 0.8, lt(3) + 1.6, u));
    panel("SELECT dept_id, COUNT(*), AVG(salary)\nFROM employees\nGROUP BY dept_id;", S(lt(1) - 0.4, lt(1) + 0.4, u), "", 250);
    keyTag("Selected columns: grouped, or aggregated", S(lt(3) + 3, lt(3) + 4, u), "teal");
  } };
})();

// 15 · HAVING
const ORDER = ["FROM", "WHERE", "GROUP BY", "HAVING", "SELECT", "ORDER BY", "LIMIT"];
SC[15] = (() => {
  const g = new THREE.Group();
  const R = makeTable([["dept_id", 1.25], ["COUNT(*)", 1.3], ["AVG(salary)", 1.6]], GRP.map((x) => [x[0], x[1], x[2]]), { color: C.blue }); R.g.position.set(2.4, 6.0, 0); g.add(R.g);
  const ghosts = GRP.map((x, p) => Array.from({ length: x[1] }, (_, m) => { const b = glassBox(R.W, RH - 0.12, DEP - 0.1, [C.teal, C.violet, C.amber][p], 0.12); at(b, 0, 0, -0.75 * (m + 1)); R.rows[p].g.add(b); return b; }));
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-2.5, 6.4, 16.5), V(1.6, 3.6, -0.6)], [lt(2), V(3.5, 6.8, 16), V(1.6, 3.6, -0.6), 5]]);
    reset(R, u);
    const t0 = lt(2) - 0.2, td = lt(2) + 1.6;
    R.rows.forEach((r, p) => {
      const v = S(t0 + p * 0.6, t0 + p * 0.6 + 0.4, u), pass = p < 2;
      tintRow(r, colLerp(C.blue, pass ? C.teal : C.red, v));
      if (!pass) drop(r, S(td, td + 1.5, u), 1.0);
      ghosts[p].forEach((b) => setOpacity(b, r.a));
      label(`${GRP[p][2]} > 75  ${pass ? "✓" : "✗"}`, R.g.position.clone().add(r.g.position).add(V(R.W / 2 + 1.2, 0, 0.4)), "small " + (pass ? "teal" : "red"), v * r.a);
    });
    draw(R);
    label("each row is a group", R.g.position.clone().add(V(0, 0.95, 0)), "tag", win(1, lt(2), u));
    ORDER.forEach((w, j) => {
      const on = w === "WHERE" || w === "HAVING"; const a = S(lt(3) + 0.3 + j * 0.15, lt(3) + 0.7 + j * 0.15, u);
      screenLabel(w + (j < 6 ? "  →" : ""), 330 + j * 215, 790, "tag cx " + (on ? (w === "WHERE" ? "amber" : "teal") : "dim"), a);
    });
    screenLabel("rows", 330 + 215, 740, "small cx amber", S(lt(3) + 1.6, lt(3) + 2.2, u));
    screenLabel("groups", 330 + 3 * 215, 740, "small cx teal", S(lt(3) + 2.4, lt(3) + 3, u));
    panel("SELECT dept_id, AVG(salary)\nFROM employees\nGROUP BY dept_id\nHAVING AVG(salary) > 75;", S(lt(1) - 0.4, lt(1) + 0.4, u));
    keyTag("WHERE filters rows · HAVING filters groups", S(lt(3) + 0.3, lt(3) + 1.3, u), "teal");
  } };
})();

// 16 · Subquery: salary bars against the average
SC[16] = (() => {
  const g = new THREE.Group(); const T = emp("name"); T.g.position.set(-1.4, 6.3, 0); g.add(T.g);
  const SAL = col("salary"); const SX = 0.034, x0 = -1.4 + 0.65 + 0.12;
  const bars = SAL.map(() => { const b = box(1, RH - 0.1, DEP, mat(C.blue, { e: C.blue, ei: 0.3, r: 0.4 }), 0); g.add(b); return b; });
  const cap = glassBox(1, 1, 1, C.amber, 0.12); g.add(cap);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.5, 5.4, 17), V(2.2, 3.7, 0)], [lt(2), V(3.4, 6, 16.5), V(2.2, 3.6, 0), 5]]);
    reset(T, u);
    const tc = lt(2) + 0.1, tw = lt(2) + 2.0, tt = tw + 1.4, td = lt(3) + 0.3, tb = lt(3) + 3.2;
    // the inner query: a capsule around every salary that squeezes into a wall at 95
    const sq = S(tw, tw + 1.2, u); const xa = lerp(x0 - 0.15, x0 + 95 * SX - 0.05, sq), xb = lerp(x0 + 150 * SX + 0.15, x0 + 95 * SX + 0.05, sq);
    const h = 7 * RH + 0.3, yc = 6.3 + rowY(3);
    cap.position.set((xa + xb) / 2, yc, 0); cap.scale.set(xb - xa, lerp(h, h + 0.8, sq), lerp(DEP + 0.4, 1.8, sq)); setOpacity(cap, S(tc, tc + 0.6, u));
    T.rows.forEach((r, i) => {
      const b = bars[i]; const w = SAL[i] * SX * S(0.4 + i * 0.1, 1.2 + i * 0.1, u);
      const ti = tt + i * 0.25, v = S(ti, ti + 0.4, u), pass = SAL[i] > 95, eq = SAL[i] === 95;
      const cl = colLerp(C.blue, pass ? C.teal : eq ? C.amber : C.red, v);
      tintRow(r, cl); tint(b, cl);
      if (!pass) drop(r, S(eq ? tb : td + i * 0.08, (eq ? tb : td + i * 0.08) + 1.4, u));
      b.scale.set(Math.max(0.01, w), 1, 1); b.position.set(x0 + w / 2, 6.3 + r.g.position.y, r.g.position.z); setOpacity(b, r.a);
      label(String(SAL[i]), V(x0 + w + 0.45, 6.3 + r.g.position.y, r.g.position.z + 0.3), "small", r.a * S(0.8, 1.5, u));
    });
    draw(T);
    label("inner query: AVG(salary) = 95", V(x0 + 95 * SX, 7.3, 0), "tag amber", S(tc + 0.8, tc + 1.4, u));
    label("95 is not > 95", V(x0 + 95 * SX + 1.4, 6.3 + rowY(1), 0.6), "small amber", win(lt(3) + 1.5, tb + 0.6, u));
    panel("SELECT name\nFROM employees\nWHERE salary > (\n  SELECT AVG(salary)\n  FROM employees\n);", S(lt(1) - 0.4, lt(1) + 0.4, u));
    keyTag("Inner query runs first · also IN, EXISTS", S(lt(3) + 5.0, lt(3) + 6.0, u), "teal");
  } };
})();

// 17 · CTE: a named step, then a recursive walk down the org chart
SC[17] = (() => {
  const g = new THREE.Group();
  const A = makeTable([["dept_id", 1.25], ["avg", 1.1]], GRP.map((x) => [x[0], x[2]]), { color: C.teal }); A.g.position.set(3.2, 5.8, 0); g.add(A.g);
  const capA = glassBox(A.W + 0.6, 4 * RH + 0.5, DEP + 0.6, C.violet, 0.1); g.add(capA);
  // org tree: Ada → Ben, Dee, Finn → Cy, Eve, Gus
  const NODE = [[0, 0, 1.6], [1, 1, -1.2], [3, 1, 1.6], [5, 1, 4.4], [2, 2, -1.2], [4, 2, 1.6], [6, 2, 4.4]]; // [emp index, level, x]
  const ny = (l) => 6.4 - l * 1.9;
  const nodes = NODE.map(([e, l]) => { const c = cell([C.teal, C.violet, C.amber][l], 1.3, RH - 0.1, DEP); g.add(c); return c; });
  const links = NODE.map(() => { const r = rod(C.grey, 0.035, 0.5); g.add(r); return r; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.5, 5.4, 17), V(3.2, 3.9, 0)], [lt(2), V(3.2, 6, 17.5), V(3.4, 3.9, 0), 4]]);
    reset(A, u, lt(0) + 2.2, 0.35);
    const out = S(lt(2) - 0.4, lt(2) + 0.6, u);
    A.g.position.set(3.2, 5.8 + out * 3, 0); A.all.forEach((r) => { r.a *= 1 - out; });
    const fo = S(lt(1) + 2.6, lt(1) + 3.2, u); tintRow(A.rows[2], colLerp(C.teal, DIM, fo)); A.rows[2].a *= 1 - 0.6 * fo;
    capA.position.set(A.g.position.x, A.g.position.y + rowY(1) + 0.05, 0); setOpacity(capA, S(lt(0) + 1.5, lt(0) + 2.5, u) * (1 - out));
    const TL = [lt(2) + 0.6, lt(2) + 2.2, lt(2) + 3.8];
    NODE.forEach(([e, l, x], n) => {
      const k = S(TL[l] + (n % 3) * 0.15, TL[l] + (n % 3) * 0.15 + 0.6, u);
      at(nodes[n], x, ny(l) - (1 - k) * 0.6, 0); setOpacity(nodes[n], k);
      label(EMP[e][1], V(x, ny(l), DEP / 2 + 0.05), "num s", k);
      if (l > 0) { const pa = NODE.find((q) => q[0] === EMP[e][4] - 1); links[n].userData.set(V(pa[2], ny(pa[1]) - 0.3, 0), V(x, ny(l) + 0.3, 0)); setOpacity(links[n], k); }
      else links[n].visible = false;
    });
    ["anchor: manager_id IS NULL", "iteration 1", "iteration 2"].forEach((t, l) => label(t, V(-4.4, ny(l), 0), "small " + ["teal", "violet", "amber"][l], S(TL[l], TL[l] + 0.6, u)));
    draw(A);
    label("dept_avg", capA.position.clone().add(V(0, 2.0, 0)), "tag violet", S(lt(0) + 1.5, lt(0) + 2.5, u) * (1 - out));
    label("WHERE avg > 75", V(3.2, 2.3, 0.8), "code", win(lt(1) + 2.4, lt(2) - 0.4, u));
    panel("WITH dept_avg AS (\n  SELECT dept_id, AVG(salary) AS avg\n  FROM employees GROUP BY dept_id\n)\nSELECT * FROM dept_avg\nWHERE avg > 75;", S(lt(0) + 1.5, lt(0) + 2.3, u) * (1 - S(lt(2) - 0.6, lt(2) - 0.2, u)), "", 250);
    panel("WITH RECURSIVE chain AS (\n  SELECT id, name FROM employees\n  WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.id, e.name\n  FROM employees e\n  JOIN chain c ON e.manager_id = c.id\n)\nSELECT * FROM chain;", S(lt(0) + 1.5, lt(0) + 2.3, u) * S(lt(2) - 0.3, lt(2) + 0.3, u), "", 250, 1140);
    keyTag("WITH names a step · RECURSIVE walks a hierarchy", S(lt(3) + 1.2, lt(3) + 2.2, u), "teal");
  } };
})();

// 18 · Window functions
SC[18] = (() => {
  const g = new THREE.Group();
  const ORD = [0, 2, 1, 4, 3, 5, 6]; // by dept, then salary desc
  const RANK = { 0: 1, 2: 2, 1: 3, 4: 1, 3: 2, 5: 1, 6: 2 }, LAG = { 0: null, 2: 150, 1: 120, 4: null, 3: 90, 5: null, 6: 80 }, RUN = { 0: 150, 2: 270, 1: 365, 4: 90, 3: 160, 5: 80, 6: 140 };
  const T = makeTable([["name", 1.2], ["dept_id", 1.25], ["salary", 1.1], ["rank", 0.9], ["lag", 0.9], ["run_sum", 1.25]],
    EMP.map((r, i) => [r[1], r[2], r[3], RANK[i], LAG[i], RUN[i]])); T.g.position.set(2.2, 6.5, 0); g.add(T.g);
  const PART = col("dept_id").map((d) => d - 1);
  const bands = [3, 2, 2].map((n, p) => { const b = glassBox(T.W + 0.3, n * RH + 0.1, DEP + 0.35, [C.teal, C.violet, C.amber][p], 0.07); g.add(b); return b; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.2, 5.6, 17.5), V(1.8, 3.6, 0)], [lt(2), V(3, 6.2, 17), V(1.8, 3.6, 0), 5]]);
    reset(T, u);
    const ts = lt(1) + 0.2, tg = ts + 1.6, tr = lt(2) + 0.3, tl = lt(3) + 0.2, tsum = lt(3) + 1.8;
    const gap = S(tg, tg + 0.8, u) * 0.4;
    T.rows.forEach((r, i) => {
      const ns = ORD.indexOf(i), k = S(ts + ns * 0.1, ts + ns * 0.1 + 1.2, u); slide(r, i, ns, k);
      r.g.position.y -= PART[i] * gap;
      tintRow(r, colLerp(C.blue, [C.teal, C.violet, C.amber][PART[i]], S(tg, tg + 0.8, u) * 0.7));
      [[3, tr], [4, tl], [5, tsum]].forEach(([j, t0]) => { const c = r.cells[j]; const kk = S(t0 + ns * 0.22, t0 + ns * 0.22 + 0.4, u); c.userData.a = kk; c.position.z = (1 - kk) * 0.8; if (!c.userData.nul) tint(c, C.ok); });
    });
    [[3, tr], [4, tl], [5, tsum]].forEach(([j, t0]) => { T.head.cells[j].userData.a = S(t0 - 0.4, t0, u); });
    let s0 = 0; bands.forEach((b, p) => { const n = [3, 2, 2][p]; at(b, 2.2, 6.5 + rowY(s0 + (n - 1) / 2) - p * gap, 0); setOpacity(b, S(tg, tg + 0.8, u)); s0 += n; });
    draw(T);
    ["Eng", "Sales", "Ops"].forEach((t, p) => label(t, V(2.2 + T.W / 2 + 0.9, 6.5 + rowY([1, 3.5, 5.5][p]) - p * gap, 0), "small " + ["teal", "violet", "amber"][p], S(tg + 0.4, tg + 1, u)));
    label("7 rows in · 7 rows out", V(2.2, 7.35, 0), "tag teal", S(tr + 2.2, tr + 2.8, u) * (1 - S(tl, tl + 0.5, u)));
    panel(u < lt(3) ? "SELECT name, dept_id, salary,\n  RANK() OVER (\n    PARTITION BY dept_id\n    ORDER BY salary DESC)\nFROM employees;"
      : "LAG(salary) OVER (…)\nSUM(salary) OVER (\n  PARTITION BY dept_id\n  ORDER BY salary DESC)", S(lt(1) - 0.4, lt(1) + 0.4, u), u < lt(3) ? "" : "amber", 270);
    keyTag("Window functions keep every row", S(lt(3) + 3.5, lt(3) + 4.5, u), "teal");
  } };
})();

// 19 · CASE / COALESCE
SC[19] = (() => {
  const g = new THREE.Group(); const SAL = col("salary");
  const band = (s) => (s >= 100 ? "high" : s >= 80 ? "mid" : "low"); const BC = { high: C.teal, mid: C.amber, low: C.violet };
  const T = makeTable([["name", 1.3], ["salary", 1.2], ["manager_id", 1.6], ["band", 1.1]], EMP.map((r) => [r[1], r[3], r[4], band(r[3])]));
  T.g.position.set(2.4, 6.3, 0); g.add(T.g);
  const fill = cell(C.violet, 1.5, RH - 0.16, DEP - 0.08); g.add(fill);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.8, 5.4, 17.5), V(1.8, 3.7, 0)], [lt(2), V(3.6, 6, 16.5), V(1.8, 3.6, 0), 5]]);
    reset(T, u);
    const tb = lt(1) + 0.8, tc = lt(2) + 1.8;
    T.head.cells[3].userData.a = S(tb - 0.5, tb, u);
    T.rows.forEach((r, i) => {
      const k = S(tb + i * 0.5, tb + i * 0.5 + 0.4, u); const c = r.cells[3];
      c.userData.a = k; c.position.z = (1 - k) * 0.9; tint(c, BC[band(SAL[i])]);
      tint(r.cells[1], colLerp(C.blue, C.amber, win(tb + i * 0.5 - 0.3, tb + i * 0.5 + 0.5, u, 0.2)));
    });
    const k = S(tc, tc + 0.9, u); const np = cpos(T, T.rows[0], 2); fill.position.copy(np); pop(fill, k);
    if (k > 0.5) { T.rows[0].cells[2].userData.txt = "none"; T.rows[0].cells[2].userData.cls = "num s"; }
    draw(T);
    label("NULL", np.clone().add(V(4.0, 0, 0.3)), "small dim", win(lt(2) + 0.3, tc + 0.4, u));
    label("COALESCE → 'none'", np.clone().add(V(4.0, 0, 0.3)), "small violet", S(tc + 0.4, tc + 1, u));
    label("manager_id = NULL   → unknown ✗", V(7.6, 3.6, 0.6), "code red", S(lt(3) + 0.5, lt(3) + 1.2, u));
    label("manager_id IS NULL  → true ✓", V(7.6, 2.8, 0.6), "code teal", S(lt(3) + 2.2, lt(3) + 2.9, u));
    panel(u < lt(2) ? "CASE\n  WHEN salary >= 100 THEN 'high'\n  WHEN salary >= 80  THEN 'mid'\n  ELSE 'low'\nEND AS band" : "COALESCE(manager_id, 'none')", S(lt(1) - 0.4, lt(1) + 0.4, u), u < lt(2) ? "" : "violet");
    keyTag("NULL equals nothing, not even NULL · use IS NULL", S(lt(3) + 3.6, lt(3) + 4.6, u), "amber");
  } };
})();

// 20 · Indexes and transactions
SC[20] = (() => {
  const g = new THREE.Group(); const T = emp("id", "name", "salary"); T.g.position.set(3.4, 6.3, 0); g.add(T.g);
  const scan = glassBox(T.W + 0.3, RH, DEP + 0.5, C.red, 0.16); g.add(scan);
  // the index: a root and three sorted leaves
  const LEAF = [[60, 70, 80], [90, 95], [120, 150]]; const LX = [-4.4, -2.0, 0.0]; const ROOT = V(-2.2, 4.6, 0);
  const root = cell(C.violet, 2.6, RH - 0.1, DEP); root.position.copy(ROOT); g.add(root);
  const leaves = []; LEAF.forEach((L, a) => L.forEach((v, b) => { const c = cell(C.violet, 0.8, RH - 0.1, DEP); at(c, LX[a] + (b - (L.length - 1) / 2) * 0.86, 3.0, 0); g.add(c); leaves.push({ c, v }); }));
  const lrods = LX.map((x) => { const r = rod(C.grey, 0.03, 0.4); r.userData.set(ROOT.clone().add(V(0, -0.3, 0)), V(x, 3.35, 0)); g.add(r); return r; });
  const tok = packet(C.teal, 0.34); g.add(tok); const ptr = arrow(C.teal, 0.04, 1); g.add(ptr);
  // part two, far to the right: a transaction capsule
  const BX = 40; const Tb = makeTable([["name", 1.3], ["salary", 1.2]], [["Ada", 150], ["Ben", 95], ["Cy", 120]]); Tb.g.position.set(BX + 2.2, 6.0, 0); g.add(Tb.g);
  const capB = glassBox(Tb.W + 0.8, 4 * RH + 0.7, DEP + 0.8, C.amber, 0.1); at(capB, BX + 2.2, 6.0 + rowY(1) + 0.05, 0); g.add(capB);
  return { group: g, update(u, lt, s) {
    camKeys(u, [[0, V(-1.6, 5.6, 17.5), V(1.4, 3.9, 0)], [lt(1) + 2, V(1.8, 6, 17), V(1.2, 3.9, 0), 4], [lt(2) - 0.5, V(BX + 0.4, 5.4, 15.5), V(BX + 1.6, 4.4, 0), 1.6]], 0.8);
    reset(T, u); reset(Tb);
    // index part
    const ts = lt(1) + 0.4, ti = lt(1) + 3.4;
    const sc = clamp((u - ts) / 0.32, 0, 6.99); at(scan, 3.4, 6.3 + rowY(sc), 0.1); setOpacity(scan, win(ts - 0.2, ts + 2.6, u, 0.3));
    const idxA = S(ti - 0.8, ti - 0.2, u); setOpacity(root, idxA); lrods.forEach((r) => setOpacity(r, idxA)); leaves.forEach(({ c }) => setOpacity(c, idxA));
    const k1 = S(ti, ti + 0.6, u), k2 = S(ti + 0.6, ti + 1.2, u); const leaf90 = leaves.find((l) => l.v === 90).c.position;
    tok.position.copy(ROOT.clone().lerp(leaf90, k1).add(V(0, 0.55, 0.4))); pop(tok, win(ti - 0.1, ti + 2.6, u, 0.2));
    const eve = cpos(T, T.rows[4], 0).add(V(-0.45, 0, 0)); const pa = leaf90.clone().add(V(0.4, 0.1, 0.2));
    ptr.userData.set(pa, pa.clone().lerp(eve, k2)); setOpacity(ptr, k2 > 0.01 ? 1 : 0);
    tintRow(T.rows[4], colLerp(C.blue, C.teal, S(ti + 1.1, ti + 1.5, u)));
    // transaction part
    const tB = lt(2) + 0.3, tc = lt(2) + 0.72 * (s.le(2) - lt(2)), tr0 = lt(3) + 0.2, trb = lt(3) + 0.42 * (s.le(3) - lt(3));
    const flip = (r, t0, nv) => { const k = S(t0, t0 + 0.9, u); const c = r.cells[1]; c.rotation.x = k * Math.PI * 2; c.position.z = Math.sin(k * Math.PI) * 0.6; if (k > 0.5) { c.userData.txt = nv; tint(c, colLerp(C.amber, C.teal, S(tc, tc + 0.5, u))); } };
    flip(Tb.rows[1], tB + 0.9, "105"); flip(Tb.rows[2], tB + 1.8, "110");
    const capOn = S(tB - 0.3, tB + 0.3, u), commit = S(tc, tc + 0.5, u), gone = S(tc + 1.2, tc + 2, u);
    const cap2 = S(tr0 - 0.2, tr0 + 0.3, u), del = S(tr0 + 0.6, tr0 + 1.4, u), rb = S(trb, trb + 1.2, u);
    const ada = Tb.rows[0]; const dk = del * (1 - rb);
    ada.g.position.z += 1.8 * dk; ada.g.position.y += 1.2 * dk; ada.a = 1 - 0.75 * dk; tintRow(ada, colLerp(C.blue, C.red, dk));
    let capCol, capOp;
    if (u < tr0 - 0.2) { capCol = colLerp(C.amber, C.teal, commit); capOp = capOn * (1 + 2.2 * commit * (1 - gone)) * (1 - gone); }
    else { capCol = colLerp(C.amber, C.red, rb); capOp = cap2 * (1 - S(trb + 1.2, trb + 2, u)); }
    tint(capB, capCol); setOpacity(capB, Math.min(capOp, 3));
    draw(T); draw(Tb);
    LEAF.flat().forEach((v, n) => label(String(v), leaves[n].c.position.clone().add(V(0, 0, DEP / 2 + 0.05)), "small", idxA));
    label("≤ 80 | 90–95 | ≥ 120", ROOT.clone().add(V(0, 0, DEP / 2 + 0.05)), "small", idxA);
    label("index on salary", ROOT.clone().add(V(0, 0.8, 0)), "tag violet", idxA);
    label(`full scan: ${Math.min(7, Math.floor(clamp((u - ts) / 0.32, 0, 7)))} rows read`, V(3.4, 0.6, 0.6), "code red", win(ts, ti - 0.2, u, 0.3));
    label("WHERE salary = 90 → index: 1 row read", V(1.6, 0.6, 0.6), "code teal", S(ti + 1.2, ti + 1.8, u));
    label("BEGIN", capB.position.clone().add(V(0, 2.0, 0)), "tag amber", capOn * (1 - commit) * (u < tr0 - 0.2 ? 1 : 0));
    label("COMMIT ✓  changes stick", capB.position.clone().add(V(0, 2.0, 0)), "tag teal", commit * (1 - S(tr0 - 0.6, tr0 - 0.2, u)));
    label("BEGIN · DELETE Ada", capB.position.clone().add(V(0, 2.0, 0)), "tag amber", cap2 * (1 - rb));
    label("ROLLBACK · nothing happened", capB.position.clone().add(V(0, 2.0, 0)), "tag red", rb);
    panel("CREATE INDEX idx_salary\n  ON employees(salary);", S(lt(1) - 0.4, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.8, lt(2) - 0.4, u)));
    panel(u < tr0 - 0.2 ? "BEGIN;\nUPDATE employees SET salary = 105\n  WHERE name = 'Ben';\nUPDATE employees SET salary = 110\n  WHERE name = 'Cy';\nCOMMIT;" : "BEGIN;\nDELETE FROM employees\n  WHERE name = 'Ada';\nROLLBACK;",
      S(lt(2) - 0.2, lt(2) + 0.4, u), u < tr0 - 0.2 ? "" : "red");
    keyTag("All or nothing", S(lt(3) + 3.4, lt(3) + 4.4, u), "teal");
    fx("zap", pa, u, ti + 0.6, { to: eve, pal: "elec" });                                              // the index jumps straight to the match
    fx("sparkle", capB.position.clone().add(V(0, 0.6, 0.8)), u, tc, { pal: "teal", size: 1.4 });      // COMMIT: the changes stick
  } };
})();

// 21 · Close: all twenty, and the order a query runs in
SC[21] = (() => {
  const g = new THREE.Group(); const blocks = []; const chips = [];
  for (let i = 0; i < 20; i++) { const c = i % 5, r = Math.floor(i / 5); const b = cell(C.teal, 1.5, 0.6, 1.3, 0.5); at(b, (c - 2) * 3.9, 0.3, (r - 1.5) * 2.2); g.add(b); blocks.push(b); }
  ORDER.forEach((w, j) => { const b = cell(C.amber, 1.9, 0.6, 1.0, 0.5); at(b, (j - 3) * 2.6, 0.3, -5.0); g.add(b); chips.push(b); });
  return { group: g, update(u, lt, s) {
    camKeys(u, [[0, V(0, 16, 10.5), V(0, 0, -0.4)], [lt(1), V(0, 17, 11.5), V(0, 0, -0.3), 5]], 0.5);
    blocks.forEach((b, i) => { const k = S(0.2 + i * 0.12, 0.8 + i * 0.12, u); pop(b, k); b.position.y = 0.3 + Math.sin(u * 1.3 + i) * 0.05; });
    const t0 = lt(0) + 0.38 * (s.le(0) - lt(0)), dt = (s.le(0) - t0) / 7.2;
    chips.forEach((b, j) => { const k = S(t0 + j * dt, t0 + j * dt + 0.4, u); pop(b, k); b.position.y = 0.3 + k * 0.3; });
    blocks.forEach((b, i) => label(NAMES[i], b.position.clone().add(V(0, 0.75, 0.3)), "tag teal", S(0.3 + i * 0.12, 0.9 + i * 0.12, u)));
    chips.forEach((b, j) => label(`${j + 1} ${ORDER[j]}`, b.position.clone().add(V(0, 0.7, 0.2)), "tag amber", S(t0 + j * dt, t0 + j * dt + 0.4, u)));
  } };
})();

export { SC, NAMES, KEYS, CW, EMP, DEPT, col, RH, DEP, GAPX, DIM, rowY, makeTable, emp, reset, tintRow, cpos, draw, panel, slide, drop, DEFCAM, GRP, ORDER };
// original film titles:
// const TITLES = [{ k: "Film 3 of 7 · SQL", t: "20 commands" }, ...NAMES.map((t, i) => ({ k: `SQL · Command ${i + 1}`, t, i: i + 1 })), { k: "SQL", t: "Recap" }];
// run({ SC, TITLES, total: 20, endTitle: "20 SQL commands", endSub: "FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.", endFoot: "Study guide · Film 3 of 7 · SQL" });
