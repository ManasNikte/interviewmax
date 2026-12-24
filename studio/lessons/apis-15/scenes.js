// Lesson video apis-15 · Filtering, sorting, searching. Beat 1 reuses the film's filter/sort scene; beats 2-5 cover
// parsing and applying a query string (the code problem's data), multi-key sorts with ties, allow-lists + 400 + bound
// parameters, and indexes vs leading-wildcard LIKE. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, mat, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, envelope, laptop, fly, above } from "../../kits/apis/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const CAM = (u, pos = V(0, 6.0, 16), look = V(0, 1.3, 0)) => camKeys(u, [[0, pos, look]], 0.5);
// the code problem's catalogue
const P = [
  { id: 1, name: "Laptop Pro", price: 1500, status: "active" }, { id: 2, name: "Lap desk", price: 40, status: "active" },
  { id: 3, name: "USB cable", price: 9, status: "archived" }, { id: 4, name: "laptop Air", price: 999, status: "active" },
  { id: 5, name: "Mouse", price: 25, status: "draft" }, { id: 6, name: "Monitor", price: 300, status: "active" },
];

// 2 · Reading and applying a query string
const B2 = (() => {
  const g = new THREE.Group(); const SP = 2.2, x = (s) => -5.5 + s * SP;
  const cubes = P.map((p) => { const c = cell(p.status === "active" ? C.teal : C.grey, 1.8, 1.1, 1.0, 0.4); g.add(c); return c; });
  return { group: g, update(u, lt) {
    CAM(u, V(0, 5.6, 16), V(0, 1.6, 0));
    // phase A (lines 0-2): status=active&sort=-price → 1, 4, 6, 2
    const A = u < lt(2) - 0.2;
    const fA = S(lt(1) + 0.4, lt(1) + 1.2, u), sA = S(lt(1) + 3.4, lt(1) + 4.8, u);
    const ordA = [1, 4, 6, 2];
    // phase B (line 3): q=LAP&min_price=500 → 1, 4 (input order)
    const fq = S(lt(2) + 5.0, lt(2) + 5.8, u), fm = S(lt(2) + 7.4, lt(2) + 8.2, u);
    cubes.forEach((c, i) => {
      const p = P[i]; let pos, out;
      if (A) {
        out = p.status !== "active" ? fA : 0;
        const r = ordA.indexOf(p.id); const keep = ordA.slice().sort((a, b) => a - b).indexOf(p.id);
        pos = V(x(r >= 0 ? lerp(keep * 1.25 + 0.6, r * 1.25 + 0.6, sA) : i), 0.6 + (r >= 0 ? 0 : -out * 1.0), 0);
        if (r < 0) pos.x = x(i);
        if (r >= 0 && fA < 1) pos.x = lerp(x(i), pos.x, fA);
      } else {
        const lap = /lap/i.test(p.name), rich = p.price >= 500;
        out = Math.max(lap ? 0 : fq, lap && !rich ? fm : 0);
        pos = V(x(i), 0.6 - out * 1.0, 0);
      }
      c.position.copy(pos); pop(c, S(lt(0) + 1.2 + i * 0.1, lt(0) + 1.7 + i * 0.1, u) * (1 - out));
      const a = c.scale.x * (1 - 0.7 * out);
      label(`#${p.id} ${p.name}`, pos.clone().add(V(0, 0.05, 0.6)), "code", a);
      label(`$${p.price} · ${p.status}`, pos.clone().add(V(0, -0.95, 0.6)), "small", a);
    });
    // the query string, split into parts
    const qa = "?status=active&sort=-price", qb = "?q=LAP&min_price=500";
    label(A ? qa : qb, V(0, 4.4, 0), "code amber", A ? S(lt(0) + 1.2, lt(0) + 1.8, u) * (1 - S(lt(2) - 0.6, lt(2) - 0.2, u)) : S(lt(2) + 3.6, lt(2) + 4.2, u));
    const sp = S(lt(0) + 3.4, lt(0) + 4.0, u);
    label("status = active", V(-2.4, 3.4, 0), "code teal", A ? sp : 0);
    label("sort = -price", V(2.4, 3.4, 0), "code violet", A ? sp : 0);
    label("q = LAP", V(-2.4, 3.4, 0), "code teal", A ? 0 : S(lt(2) + 4.4, lt(2) + 5.0, u));
    label("min_price = 500", V(2.4, 3.4, 0), "code violet", A ? 0 : S(lt(2) + 6.8, lt(2) + 7.4, u));
    label("→ 1, 4, 6, 2", V(5.6, 2.2, 0), "tag teal", A ? S(lt(1) + 5.0, lt(1) + 5.6, u) : 0);
    label("→ 1, 4", V(5.6, 2.2, 0), "tag teal", A ? 0 : S(lt(2) + 8.2, lt(2) + 8.8, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.3, u)));
    fx("poof", V(x(1), 0.0, 0), u, lt(2) + 7.4, { size: 0.9 });
    // line 4: the order of operations
    label("filter  →  sort  →  paginate", V(0, 4.4, 0), "tag amber", S(lt(3) + 0.2, lt(3) + 0.8, u));
    label("paginate first: limit 3 → only 2 survive the filter ✗", V(0, -1.2, 0.6), "small red", S(lt(3) + 2.4, lt(3) + 3.0, u));
    keyTag("Filter → sort → paginate", S(lt(3) + 1.0, lt(3) + 1.8, u), "amber");
  } };
})();

// 3 · Sort keys and ties: ?sort=-price,name (then id)
const B3 = (() => {
  const g = new THREE.Group();
  const IT = [{ n: "Monitor B", p: 300, id: 7 }, { n: "Laptop Pro", p: 1500, id: 1 }, { n: "Monitor A", p: 300, id: 6 }, { n: "Mouse", p: 25, id: 5 }];
  const ORD = [1, 2, 0, 3];                          // sorted: Laptop 1500, Monitor A, Monitor B, Mouse
  const cubes = IT.map(() => { const c = cell(C.blue, 2.4, 0.8, 0.8, 0.4); g.add(c); return c; });
  return { group: g, update(u, lt) {
    CAM(u, V(0, 5.4, 16), V(0.4, 1.9, 0));
    const s1 = S(lt(0) + 3.0, lt(0) + 4.4, u);       // sort by price only → monitors tied, still input order
    const s2 = S(lt(1) + 1.6, lt(1) + 2.8, u);       // name breaks the tie
    const byPrice = [1, 0, 2, 3];                    // stable by price: Laptop, Monitor B, Monitor A, Mouse
    cubes.forEach((c, i) => {
      const r0 = i, r1 = byPrice.indexOf(i), r2 = ORD.indexOf(i);
      const r = lerp(lerp(r0, r1, s1), r2, s2);
      c.position.set(2.2 + (i === 0 ? 1.4 : i === 2 ? -1.4 : 0) * win(lt(1) + 1.4, lt(1) + 3.0, u, 0.4), 4.2 - r * 1.1, 0);
      pop(c, S(lt(0) + 1.4 + i * 0.1, lt(0) + 1.9 + i * 0.1, u));
      const tie = (i === 0 || i === 2) ? win(lt(1) + 0.0, lt(2) + 0.4, u, 0.3) : 0;
      tint(c, colLerp(C.blue, C.amber, tie));
      label(`${IT[i].n} · $${IT[i].p}`, c.position.clone().add(V(0, 0, 0.5)), "code", c.scale.x);
    });
    label("?sort=-price,name", V(-3.6, 4.2, 0), "code amber", S(lt(0) + 1.4, lt(0) + 2.0, u));
    label("-price: high → low", V(-3.6, 3.2, 0), "tag violet", S(lt(0) + 2.6, lt(0) + 3.2, u));
    label("name: A → Z (ties only)", V(-3.6, 2.3, 0), "tag teal", S(lt(0) + 4.6, lt(0) + 5.2, u));
    label("tie at $300", V(5.6, 4.2 - 1.5 * 1.1, 0), "tag amber", win(lt(1) + 0.2, lt(2) + 0.2, u, 0.3));
    fx("sparkle", V(2.2, 4.2 - 1.5 * 1.1, 0.4), u, lt(1) + 2.8, { pal: "teal", size: 1.1 });
    label("?sort=-price,name,id  → a total order", V(-3.0, 0.6, 0.4), "code teal", S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("no two items tie on id", V(-3.0, -0.2, 0.4), "small teal", S(lt(2) + 2.4, lt(2) + 3.0, u));
    keyTag("Minus = descending, per field", S(lt(0) + 5.2, lt(0) + 6.0, u), "violet");
  } };
})();

// 4 · Allow-lists: 400 for unknown or forbidden fields; bind parameters
const B4 = (() => {
  const g = new THREE.Group();
  const cl = laptop(C.blue, 0.85); at(cl, -0.2, 0, 0.6); g.add(cl);
  const gate = glassBox(0.35, 2.8, 2.4, C.amber, 0.12); at(gate, 3.2, 1.4, 0.6); g.add(gate);
  const sv = server(); at(sv, 6.6, 0, 0.4); g.add(sv);
  const A = V(0.4, 1.6, 0.6), G = V(3.0, 1.6, 0.6);
  const r1 = envelope(C.red, 0.6), r2 = envelope(C.red, 0.6), e1 = envelope(C.red, 0.6); g.add(r1, r2, e1);
  return { group: g, update(u, lt) {
    CAM(u, V(1.4, 6.0, 16), V(1.4, 1.5, 0.4));
    pop(cl, S(0.2, 0.8, u)); pop(sv, S(0.3, 0.9, u)); setOpacity(gate, S(0.4, 1.0, u));
    label("allow-list", V(3.2, 3.3, 0.6), "small amber", S(0.5, 1.2, u));
    panel("filterable: status, brand, price\nsortable:   price, name, created_at", S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - S(lt(0) + 4.0, lt(0) + 4.4, u)), "amber");
    const a0 = lt(0) + 1.4;
    label("?sort=password_hash", above(r1, 0.55), "code red", fly(r1, u, [A, G], a0, a0 + 1.3, 0.05));
    fx("boom", G, u, a0 + 1.3, { size: 1.0 });
    panel('400 Bad Request\n{ "error": "invalid_parameter",\n  "param": "sort",\n  "message": "cannot sort by password_hash" }', S(lt(0) + 4.4, lt(0) + 5.0, u) * (1 - S(lt(1) + 4.2, lt(1) + 4.7, u)), "red");
    const b0 = lt(1) + 0.4;
    label("?colour=red", above(r2, 0.55), "code red", fly(r2, u, [A, G], b0, b0 + 1.3, 0.05));
    fx("boom", G, u, b0 + 1.3, { size: 1.0, pal: "smoke" });
    label("400, not \"everything\"", V(3.2, 4.1, 0.6), "tag red", win(b0 + 1.4, lt(2) + 0.2, u, 0.3));
    // line 3: concatenation vs bound parameters
    panel("✗ \"… WHERE name = '\" + q + \"'\"\n   q = x' OR '1'='1   → every row", S(lt(2) - 0.2, lt(2) + 0.4, u) * (1 - S(lt(2) + 2.4, lt(2) + 2.9, u)), "red");
    panel("✓ WHERE name = $1\n   params: [\"x' OR '1'='1\"]   → just text", S(lt(2) + 2.6, lt(2) + 3.2, u), "teal");
    fx("sparkle", V(6.6, 2.0, 0.4), u, lt(2) + 3.2, { pal: "teal", size: 1.0 });
    keyTag("Unknown field → 400", S(lt(1) + 1.8, lt(1) + 2.6, u), "red");
  } };
})();

// 5 · Indexes and search: prefix LIKE seeks; '%lap%' scans; full-text/trigram index looks up words
const B5 = (() => {
  const g = new THREE.Group();
  const NAMES = ["cable", "desk lamp", "keyboard", "lap desk", "laptop air", "laptop pro", "monitor", "mouse", "pad", "tablet"];
  const rows = NAMES.map(() => { const c = cell(C.blue, 2.6, 0.42, 0.5, 0.3); g.add(c); return c; });
  const inv = [["laptop", "→ 4, 5"], ["lap", "→ 3"], ["desk", "→ 1, 3"]].map(() => { const c = cell(C.violet, 2.4, 0.5, 0.5, 0.4); g.add(c); return c; });
  const scan = glassBox(2.9, 0.5, 0.7, C.amber, 0.25); g.add(scan);
  const y = (i) => 4.6 - i * 0.5;
  return { group: g, update(u, lt) {
    CAM(u, V(0, 5.0, 16), V(0.4, 2.4, 0));
    rows.forEach((c, i) => {
      at(c, -1.6, y(i), 0); pop(c, S(lt(0) + 1.4 + i * 0.05, lt(0) + 1.8 + i * 0.05, u));
      const hitP = win(lt(0) + 2.4, lt(1) - 0.2, u, 0.3) * (i >= 3 && i <= 5 ? 1 : 0);
      tint(c, hitP > 0.5 ? C.teal : C.blue, 0.35);
      label(NAMES[i], c.position.clone().add(V(0, 0, 0.35)), "small ink", c.scale.x);
    });
    label("index on name (sorted)", V(-1.6, 5.3, 0), "small", S(lt(0) + 1.6, lt(0) + 2.2, u));
    label("LIKE 'lap%' → jump to \"lap…\"", V(3.0, y(4), 0), "tag teal", win(lt(0) + 2.4, lt(1) - 0.2, u, 0.3));
    fx("zap", V(-1.6, 5.2, 0.3), u, lt(0) + 2.0, { to: V(-1.6, y(3), 0.3), pal: "teal" });
    // line 2: full scan
    const sk = S(lt(1) + 0.4, lt(1) + 3.0, u); at(scan, -1.6, lerp(y(0), y(9), sk), 0.05); setOpacity(scan, win(lt(1) + 0.2, lt(2), u, 0.3) + 0.001);
    label("LIKE '%lap%' → read every row", V(3.0, y(4), 0), "tag red", win(lt(1) + 0.6, lt(2) + 0.2, u, 0.3));
    fx("fire", V(-1.6, y(5), 0.3), u, lt(1) + 1.0, { until: lt(2), w: 1.4, size: 0.8 });
    // line 3: an inverted (full-text / trigram) index
    inv.forEach((c, j) => { at(c, 4.2, 4.2 - j * 0.8, 0); pop(c, S(lt(2) + 0.6 + j * 0.2, lt(2) + 1.1 + j * 0.2, u)); });
    [["laptop", "→ laptop air, laptop pro"], ["lap", "→ lap desk"], ["desk", "→ desk lamp, lap desk"]].forEach(([w, r], j) => {
      label(w, V(4.2, 4.2 - j * 0.8, 0.35), "code violet", S(lt(2) + 0.8 + j * 0.2, lt(2) + 1.3 + j * 0.2, u));
      label(r, V(7.0, 4.2 - j * 0.8, 0.2), "small", S(lt(2) + 1.4 + j * 0.2, lt(2) + 1.9 + j * 0.2, u));
    });
    label("full-text index: word → rows", V(4.6, 5.2, 0), "small violet", S(lt(2) + 0.6, lt(2) + 1.2, u));
    keyTag("No leading-% LIKE for search", S(lt(1) + 3.4, lt(1) + 4.2, u), "red");
  } };
})();

lessonRun({
  course: "APIs", n: 15, title: "Filtering, sorting, searching", color: C.teal,
  takeaway: "Allow-listed filters first, then a stable sort ending in id, then pages, all indexed.",
  beats: [
    { t: "Filter, then sort", scene: FILM[15] },
    { t: "Reading a query string", scene: B2 },
    { t: "Sort keys and ties", scene: B3 },
    { t: "Allow-lists and 400", scene: B4 },
    { t: "Indexes and search", scene: B5 },
  ],
});
