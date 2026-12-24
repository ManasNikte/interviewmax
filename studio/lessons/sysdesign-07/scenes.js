// Lesson video sysdesign-07 · Database indexing. Beat 1 reuses the film's B-tree scene; beats 2-4 cover the range scan
// over sorted leaves (the code problem), composite and covering indexes, and the cost of indexes.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, dbCyl, rod,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, mkPool, flow, legs, place, lineV } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const cone = (color) => new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 24), glow(color, 0.6));

// 2 · Range scan: lower-bound binary search for lo, then walk while key <= hi
const B2 = (() => {
  const g = new THREE.Group(); const IDX = [[3, 10], [5, 11], [5, 14], [8, 12], [9, 13]]; const X0 = 2.2, DX = 1.45;
  const xs = (i) => X0 + i * DX;
  const leaves = IDX.map((_, i) => { const c = cell(C.blue, 1.25, 0.8, 1.1, 0.35); at(c, xs(i), 0.4, 0); g.add(c); return c; });
  const ptr = cone(C.amber); ptr.rotation.x = Math.PI; g.add(ptr);
  const lvl = [0.25, 0.75, 1.25, 1.75].map((y, j) => { const b = box(1.6 - j * 0.3, 0.4, 0.9, glow(C.violet, 0.35), 0.08); at(b, xs(4) + 2.2, y, 0); g.add(b); return b; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.2, 7.5, 14.5), V(5.2, 1.2, 0)]], 0.4);
    leaves.forEach((c, i) => pop(c, S(0.4 + i * 0.12, 0.9 + i * 0.12, u)));
    // binary search probes: mid 2, mid 1, mid 0 → lands on 1
    const b0 = lt(1) + 2.0, probes = [2, 1, 0, 1], tp = (j) => b0 + j * 0.8;
    let at_ = -1; probes.forEach((p, j) => { if (u >= tp(j)) at_ = p; });
    const w0 = lt(2) + 0.6, walk = [1, 2, 3, 4], tw = (j) => w0 + j * 0.9;
    let wi = -1; walk.forEach((p, j) => { if (u >= tw(j)) wi = p; });
    const px = wi >= 0 ? xs(wi) : at_ >= 0 ? xs(at_) : xs(2);
    ptr.position.set(px, 1.35, 0); pop(ptr, S(b0 - 0.3, b0, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    const found = u >= tp(3) + 0.1;
    leaves.forEach((c, i) => { const inRes = wi >= i && i >= 1 && i <= 3; const stop = i === 4 && wi === 4;
      tint(c, stop ? C.red : inRes ? C.teal : (found && i === 1) ? C.amber : C.blue, 0.4); });
    fx("spark", V(xs(1), 1.0, 0.4), u, tp(3), { size: 1.0 });                 // the seek lands on the first key >= 4
    const lv = S(lt(3) + 0.6, lt(3) + 1.2, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.2, u)); lvl.forEach((b) => pop(b, lv));
    // labels
    IDX.forEach(([k, r], i) => { label(`${k} · row ${r}`, V(xs(i), 0.4, 0.75), "small", S(0.4 + i * 0.12, 0.9 + i * 0.12, u)); label(String(i), V(xs(i), -0.55, 0.9), "small dim", S(lt(1), lt(1) + 0.5, u)); });
    label("sorted by key, then rowId", V(xs(2), -1.2, 1.4), "small", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label(found ? "first key ≥ 4 → position 1" : `probe mid = ${Math.max(0, at_)}`, V(xs(2.6), 2.2, 0), "code " + (found ? "amber" : ""), win(b0, lt(2), u));
    const res = [11, 14, 12].slice(0, Math.max(0, Math.min(3, wi)));
    label(`result: [${res.join(", ")}]`, V(xs(2), 2.2, 0), "code teal", win(w0, lt(4), u));
    label("9 > 8 → stop", V(xs(4), 2.2, 0.4), "tag red", win(tw(3) + 0.2, lt(3) + 0.4, u));
    label("1 billion rows: 3–5 levels", V(xs(4) + 2.2, 2.7, 0), "tag violet", lv);
    label("B-tree: =, BETWEEN, ORDER BY", V(xs(2), 2.6, 0), "tag teal", S(lt(4) + 0.4, lt(4) + 1.0, u));
    label("hash index: = only", V(xs(2), 1.8, 0.4), "tag amber", S(lt(4) + 2.2, lt(4) + 2.8, u));
    panel("WHERE price BETWEEN 4 AND 8\n\nseek: first key >= 4   O(log n)\nscan: while key <= 8   O(matches)", S(lt(1) - 0.2, lt(1) + 0.4, u), "teal");
    keyTag("Seek O(log n) + scan the matches", S(w0 + 3.6, w0 + 4.4, u), "teal");
  } };
})();

// 3 · Composite (country, created_at): leftmost prefix; then a covering index
const B3 = (() => {
  const g = new THREE.Group();
  const E = [["DE", 3], ["DE", 7], ["DE", 11], ["IN", 1], ["IN", 2], ["IN", 5], ["IN", 9], ["US", 2], ["US", 6], ["US", 10]];
  const X0 = 0.6, DX = 0.95; const xs = (i) => X0 + i * DX; const COL = { DE: C.violet, IN: C.amber, US: C.blue };
  const cells = E.map(([c], i) => { const b = cell(COL[c], 0.82, 0.7, 1.0, 0.4); at(b, xs(i), 0.35, 0); g.add(b); return b; });
  const table = box(3.2, 1.6, 1.6, glow(C.grey, 0.15), 0.08); at(table, xs(7.5), 0.8, -3.2); g.add(table);
  const fetches = mkPool(g, 4, C.grey, 0.22);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.0, 8.0, 14.5), V(5.0, 0.9, -0.6)]], 0.4);
    cells.forEach((b, i) => pop(b, S(0.4 + i * 0.08, 0.9 + i * 0.08, u)));
    const q1 = win(lt(1) + 0.6, lt(2) - 0.1, u), q2 = win(lt(2) + 0.4, lt(3) - 0.1, u);
    cells.forEach((b, i) => { const [c, d] = E[i];
      const hit1 = c === "IN" && d > 1 ? q1 : 0, hit2 = d > 1 && d < 4 ? q2 : 0;
      tint(b, colLerp(colLerp(COL[c], C.teal, hit1), C.red, hit2), 0.45); b.position.y = 0.35 + 0.35 * Math.max(hit1, hit2); });
    // covering: the index answers alone, the table stays dark; without it, rows are fetched
    const cv = S(lt(3) + 0.3, lt(3) + 0.9, u); setOpacity(table, cv * 0.9);
    flow(fetches, u, { t0: lt(3) + 1.0, gap: 0.35, dur: 0.9, t1: lt(3) + (lt(4) - lt(3)) * 0.5, path: (e, k) => lineV(V(xs(7.5), 1.4, -2.3), V(xs(4 + (e % 3)), 1.0, -0.4), k) });
    E.forEach(([c, d], i) => label(`${c} ${d}`, V(xs(i), 0.35, 0.75), "small", S(0.5 + i * 0.08, 1.0 + i * 0.08, u)));
    label("sorted by country, then created_at", V(xs(4.5), -0.8, 1.4), "small", S(lt(0) + 2.2, lt(0) + 2.8, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("one seek → a short range", V(xs(5), 2.1, 0), "tag teal", q1);
    label("matches scattered → can't seek", V(xs(4.5), 2.1, 0), "tag red", q2);
    label("leftmost prefix: country first", V(xs(4.5), 2.9, 0), "code amber", S(lt(2) + 3.0, lt(2) + 3.6, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("table", V(xs(7.5), 2.0, -3.2), "small", cv);
    label("not covering: fetch each row", V(xs(5.5), 1.9, -1.6), "code", win(lt(3) + 0.8, lt(3) + (lt(4) - lt(3)) * 0.5, u));
    label("covering: index-only scan", V(xs(4.5), 1.5, 0.4), "tag teal", S(lt(3) + (lt(4) - lt(3)) * 0.55, lt(3) + (lt(4) - lt(3)) * 0.55 + 0.6, u));
    panel("INDEX ON orders (country, created_at)", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - S(lt(1) - 0.3, lt(1), u)));
    panel("WHERE country = 'IN'\n  AND created_at > '2026-01-01'   ✓", S(lt(1) - 0.3, lt(1) + 0.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)), "teal");
    panel("WHERE created_at > '2026-01-01'  ✗\nWHERE lower(country) = 'in'      ✗", S(lt(2) - 0.3, lt(2) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "amber");
    panel("INDEX ON orders (country, created_at, total)\nSELECT created_at, total\nWHERE country = 'IN'   → index only", S(lt(3) - 0.3, lt(3) + 0.2, u), "teal");
    keyTag("(a, b) serves a or a+b, not b", S(lt(2) + 3.6, lt(2) + 4.4, u), "amber");
  } };
})();

// 4 · The cost: one insert updates nine B-trees; low selectivity; EXPLAIN
const B4 = (() => {
  const g = new THREE.Group(); const TX = -0.4;
  const table = box(2.6, 1.6, 1.6, glow(C.blue, 0.25), 0.08); at(table, TX, 0.8, 0); g.add(table);
  const trees = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; const t = cell(C.violet, 0.55, 0.9, 0.55, 0.4); at(t, 4.6 + Math.cos(a) * 2.4, 0.45, Math.sin(a) * 2.4); g.add(t); return t; });
  const ins = mkPool(g, 1, C.amber, 0.34)[0], fan = mkPool(g, 9, C.amber, 0.2);
  const flag = Array.from({ length: 8 }, (_, i) => { const c = cell(i % 2 ? C.teal : C.grey, 0.5, 0.5, 0.5, 0.4); at(c, 3.4 + i * 0.62, 0.25, 3.6); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(1.6, 9.0, 15.5), V(1.6, 0.8, 0.6)]], 0.4);
    pop(table, S(0.3, 0.8, u)); trees.forEach((t, i) => pop(t, S(lt(0) + 1.6 + i * 0.12, lt(0) + 2.0 + i * 0.12, u)));
    const tI = lt(0) + 3.0; place(ins, legs(u, tI - 1.0, [[1.0, V(TX - 3.4, 1.2, 0), V(TX - 1.3, 1.0, 0)]]));
    fan.forEach((p, i) => { const a = (i / 9) * Math.PI * 2; place(p, legs(u, tI + 0.1, [[1.0, V(TX + 1.3, 1.0, 0), V(4.6 + Math.cos(a) * 2.4, 1.0, Math.sin(a) * 2.4)]])); });
    trees.forEach((t, i) => tint(t, colLerp(C.violet, C.amber, win(tI + 1.0, tI + 2.0, u, 0.3)), 0.45));
    fx("ring", V(TX + 1.3, 0.1, 0), u, tI, { flat: 0.4, size: 1.2, pal: "elec" });   // one insert fans out to every index
    const fv = S(lt(1) + 0.2, lt(1) + 0.8, u); flag.forEach((c, i) => pop(c, fv * S(lt(1) + 0.2 + i * 0.08, lt(1) + 0.6 + i * 0.08, u)));
    label("orders table", V(TX, 2.1, 0), "small", S(0.4, 1.0, u) * (1 - S(lt(2) + 2.0, lt(2) + 2.4, u)));
    label("INSERT", V(TX - 3.2, 2.0, 0), "code amber", win(tI - 1.2, tI + 1.0, u));
    label("9 indexes = 9 B-trees to update", V(4.6, 2.6, 0), "tag amber", S(tI + 1.0, tI + 1.6, u));
    label(u > lt(1) + 2.6 ? "index rarely helps → planner scans" : "is_active: half the rows match", V(0.9, 0.3, 3.6), u > lt(1) + 2.6 ? "tag red" : "small", fv);
    panel("EXPLAIN SELECT * FROM orders\nWHERE user_id = 42;\n→ Index Scan using orders_user_id_idx", S(lt(2) + 2.4, lt(2) + 3.0, u), "teal");
    label("index foreign keys used in joins", V(4.6, 3.4, -0.6), "code teal", S(lt(2) + 1.0, lt(2) + 1.6, u));
    keyTag("More indexes → slower writes", S(tI + 1.8, tI + 2.6, u), "amber");
  } };
})();

lessonRun({
  course: "System design", n: 7, title: "Database indexing", color: C.teal,
  takeaway: "Seek and scan; put the equality column first; index real queries, not every column.",
  beats: [
    { t: "Scan vs B-tree", scene: FILM[7] },
    { t: "A range scan, in code", scene: B2 },
    { t: "Composite and covering", scene: B3 },
    { t: "What indexes cost", scene: B4 },
  ],
});
