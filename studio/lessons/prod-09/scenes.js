// Lesson video prod-09 · Database indexing in practice. Beat 1 reuses the film's indexing scene; beats 2-4 cover seek
// columns along the left prefix (the code problem), covering indexes and choosing between indexes, and when indexes don't help.
import { THREE, C, S, win, V, clamp, lerp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, packet, label,
  screenLabel, keyTag, camKeys, fx, rod, arrow } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, fly, orb } from "../../kits/prod/kit.js";

const CAM = (u, x = 5.2, y = 1.7) => camKeys(u, [[0, V(x, y + 4.7, 15.5), V(x, y, 0)]], 0.35);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// sorted composite keys (a, b, c) of a B-tree's leaf level
const ROWS = [[1, 1, 5], [1, 2, 3], [1, 2, 7], [2, 1, 1], [2, 2, 4], [2, 3, 6], [3, 1, 2], [3, 2, 9]];

// 2 · Seek columns: walk the index from the left; equality, then at most one range; b alone can't seek
const B2 = (() => {
  const g = new THREE.Group();
  const hd = [0, 1, 2].map(() => { const c = cell(C.violet, 1.38, 0.55, 0.5, 0.45); g.add(c); return c; });
  const rows = ROWS.map(() => [0, 1, 2].map(() => { const c = cell(C.blue, 1.3, 0.36, 0.4, 0.3); g.add(c); return c; }));
  const walker = orb(C.teal, 0.18); g.add(walker);
  return { group: g, update(u, lt) {
    CAM(u, 5.4, 1.9);
    const HX = (j) => 6.0 + j * 1.45, RY = (i) => 3.2 - i * 0.42;
    // which phase: 0 a,b,c intro / 1 walking rule / 2 (user_id, created_at) / 3 b,c and a,c
    const ph2 = u > lt(2) - 0.2, ph3a = u > lt(3) - 0.2 && u < lt(3) + 3.6, ph3b = u > lt(3) + 3.6;
    const names = ph2 && !(u > lt(3) - 0.2) ? ["user_id", "created_at", "—"] : ["a", "b", "c"];
    hd.forEach((c, j) => { at(c, HX(j), 4.1, 0); pop(c, S(0.6 + j * 0.2, 1.0 + j * 0.2, u) * (names[j] === "—" ? 0 : 1)); });
    // header state: seek (teal), filtered (amber), not usable (red)
    const state = (j) => {
      if (ph3b) return j === 0 ? "seek" : j === 2 ? "filter" : "stop";
      if (ph3a) return j === 0 ? "miss" : "none";
      if (ph2) return j < 2 ? "seek" : "none";
      if (u > lt(1)) { const k = (u - lt(1) - 0.8) / 1.4; return j < 1 && k > 0 ? "seek" : j === 1 && k > 1 ? "range" : j === 2 && k > 2 ? "stop" : "none"; }
      return "none";
    };
    const COL = { seek: C.teal, range: C.teal, filter: C.amber, miss: C.red, stop: C.dim, none: C.violet };
    hd.forEach((c, j) => { tint(c, COL[state(j)], 0.45); label(names[j], V(HX(j), 4.1, 0.35), names[j].length > 3 ? "small" : "num s", S(0.8 + j * 0.2, 1.2 + j * 0.2, u) * (names[j] === "—" ? 0 : 1)); });
    const TAG = { seek: "= seek", range: "range: seek, stop", filter: "filtered only", miss: "no a → can't seek", stop: "stop", none: "" };
    hd.forEach((c, j) => label(TAG[state(j)], V(HX(j), 4.75, 0), "small " + (state(j) === "miss" ? "red" : state(j) === "filter" ? "amber" : "teal"), TAG[state(j)] ? S(lt(1) + 0.5, lt(1) + 1.0, u) : 0));
    // rows: a contiguous block for a = 2 (seek) vs scattered rows for b = 2 (scan)
    const hit = (r) => ph3a ? r[1] === 2 && r[2] > 3 : ph3b ? r[0] === 2 : u > lt(1) + 0.8 && !ph2 ? r[0] === 2 && (u < lt(1) + 2.2 || r[1] >= 2) : false;
    rows.forEach((cs, i) => cs.forEach((c, j) => { at(c, HX(j), RY(i), 0); pop(c, S(1.2 + i * 0.08, 1.5 + i * 0.08, u) * (ph2 && !ph3a && !ph3b ? 0.0 : 1));
      tint(c, hit(ROWS[i]) ? (ph3a ? C.red : C.teal) : C.blue, 0.3);
      label(String(ROWS[i][j]), V(HX(j), RY(i), 0.3), "small", S(1.3 + i * 0.08, 1.6 + i * 0.08, u) * (ph2 && !ph3a && !ph3b ? 0 : 1)); }));
    // a scan sweeps every row when there's no seek (b, c without a)
    const sw = clamp((u - lt(3) - 0.6) / 2.2); walker.visible = ph3a && sw > 0 && sw < 1; walker.position.set(HX(0) - 1.1, RY(Math.min(7, sw * 8)), 0.3);
    label("full scan: every row", V(HX(1), RY(8) - 0.1, 0.3), "tag red", win(lt(3) + 1.6, lt(3) + 3.6, u, 0.3));
    label("a = 2: one contiguous block", V(HX(1), RY(8) - 0.1, 0.3), "tag teal", (ph3b ? 1 : 0) * S(lt(3) + 4.0, lt(3) + 4.5, u));
    label("seek a = 2 · then b ≥ 2", V(HX(1), RY(8) - 0.1, 0.3), "tag teal", win(lt(1) + 1.0, lt(2) - 0.3, u, 0.3));
    // panels: the rule, then the three queries
    panel("seek = []\nfor col in index:\n  if col in eq: seek.append(col)\n  else:\n    if col == range: seek.append(col)\n    break", win(lt(1) - 0.2, lt(2) - 0.1, u, 0.4));
    panel("WHERE user_id = 42\n  AND created_at > '2026-01-01'\nindex (user_id, created_at)\n→ seek [user_id, created_at]", win(lt(2) - 0.1, lt(3) - 0.1, u, 0.4), "teal");
    panel("WHERE b = 2 AND c > 3   → seek []  (scan)", win(lt(3) - 0.1, lt(3) + 3.6, u, 0.3), "amber");
    panel("WHERE a = 2 AND c = 4   → seek [a]\n(c is checked row by row)", S(lt(3) + 3.6, lt(3) + 4.0, u), "teal");
    fx("sparkle", V(HX(0), 4.1, 0.4), u, lt(2) + 1.0, { pal: "teal", size: 0.8 });
    keyTag("Equality first, then one range", S(lt(2) + 3.4, lt(2) + 4.2, u), "teal");
  } };
})();

// 3 · Covering indexes: (org_id, email) answers from the index alone; (email, org_id) can't seek; choosing between indexes
const B3 = (() => {
  const g = new THREE.Group();
  const IX = [[3, "bo@x.io"], [7, "ada@x.io"], [7, "cy@x.io"], [7, "eve@x.io"], [9, "li@x.io"]];
  const ix = IX.map(() => [0, 1].map(() => { const c = cell(C.teal, 1.5, 0.42, 0.4, 0.35); g.add(c); return c; }));
  const heap = glassBox(2.6, 2.8, 1.2, C.blue, 0.1); at(heap, 10.0, 1.6, 0); g.add(heap);
  const hops = [0, 1, 2].map(() => { const a = arrow(C.amber, 0.03, 0.8); g.add(a); return a; });
  const ret = packet(C.teal, 0.3); g.add(ret);
  return { group: g, update(u, lt) {
    CAM(u, 6.0, 1.9);
    const HX = (j) => 5.6 + j * 1.6, RY = (i) => 3.2 - i * 0.55;
    const flip = S(lt(2) - 0.2, lt(2) + 0.6, u), A = 1 - S(lt(3) - 0.3, lt(3) + 0.1, u);
    // flipped index: sorted by email, so org_id 7 rows are scattered
    const order = flip > 0.5 ? [1, 0, 2, 3, 4].map((x, i) => i) : [0, 1, 2, 3, 4];
    const EM = [[7, "ada@x.io"], [3, "bo@x.io"], [7, "cy@x.io"], [7, "eve@x.io"], [9, "li@x.io"]];
    ix.forEach((cs, i) => { const row = flip > 0.5 ? EM[i] : IX[i];
      cs.forEach((c, j) => { const jj = flip > 0.5 ? 1 - j : j; at(c, HX(j), RY(i), 0); pop(c, S(0.6 + i * 0.1, 1.0 + i * 0.1, u) * A);
        const match = row[0] === 7;
        tint(c, match && u > lt(1) + 0.4 ? (flip > 0.5 ? C.red : C.teal) : C.blue, 0.35);
        label(String(row[jj]), V(HX(j), RY(i), 0.3), "num s", S(0.8 + i * 0.1, 1.2 + i * 0.1, u) * A); }); });
    label(flip > 0.5 ? "email" : "org_id", V(HX(0), 3.9, 0), "small violet", S(0.6, 1.0, u) * A);
    label(flip > 0.5 ? "org_id" : "email", V(HX(1), 3.9, 0), "small violet", S(0.6, 1.0, u) * A);
    setOpacity(heap, S(0.6, 1.2, u) * A * (1 - 0.6 * S(lt(1) + 2.0, lt(1) + 2.6, u)));
    label("users table", V(10.0, 3.4, 0), "small blue", S(0.6, 1.2, u) * A);
    // line 0: with only (org_id), each match needs a hop to the table
    hops.forEach((a, i) => { a.userData.set(V(HX(1) + 0.8, RY(1 + i), 0.2), V(9.0, 1.0 + i * 0.7, 0.2)); setOpacity(a, win(lt(0) + 2.6 + i * 0.3, lt(1) + 0.6, u, 0.3) * A); });
    label("index (org_id) only → 3 table lookups", V(7.6, -0.2, 0.6), "tag amber", win(lt(0) + 2.6, lt(1) + 0.6, u, 0.3) * A);
    // line 1: covering: emails come straight from the index
    fly(ret, [V(HX(1), RY(2), 0.4), V(3.4, 2.0, 0.4)], (u - lt(1) - 2.4) / 1.0);
    label("index-only scan ✓ (table never read)", V(7.6, -0.2, 0.6), "tag teal", win(lt(1) + 2.0, lt(2) - 0.3, u, 0.3) * A);
    fx("sparkle", V(HX(0) + 0.8, RY(2), 0.4), u, lt(1) + 2.0, { pal: "teal", size: 1.0 });
    label("org_id = 7 scattered → can't seek ✗", V(7.6, -0.2, 0.6), "tag red", S(lt(2) + 1.0, lt(2) + 1.5, u) * A);
    panel("SELECT email FROM users\nWHERE org_id = 7;", S(0.4, 1.0, u) * A);
    // line 3: choosing among usable indexes
    const c0 = lt(3) + 0.2;
    panel("eq [a], range c, select [a]:\n  idx_a_c     seek [a, c] · covering   ← wins\n  idx_a_b_c   seek [a]    · covering\n  idx_a       seek [a]\n\nties: seek length → covering → fewer cols → name", S(c0, c0 + 0.5, u), "teal");
    label("1 more seek columns · 2 covering · 3 fewer columns · 4 name", V(8.2, 0.6, 0.6), "small teal", S(c0 + 2.0, c0 + 2.5, u));
    keyTag("Covering → index-only scan", S(lt(1) + 4.4, lt(1) + 5.2, u), "teal");
  } };
})();

// 4 · When indexes don't help: unselective predicates, functions and leading wildcards, the write cost, EXPLAIN ANALYZE
const B4 = (() => {
  const g = new THREE.Group();
  const ST = ["shipped", "shipped", "new", "shipped", "shipped", "shipped", "shipped", "new", "shipped", "shipped"];
  const rows = ST.map(() => { const c = cell(C.blue, 0.55, 0.9, 0.5, 0.35); g.add(c); return c; });
  const hop = orb(C.amber, 0.16), sweep = box(0.1, 1.2, 0.6, glow(C.teal, 0.9, 0.5), 0.02); g.add(hop, sweep);
  const idx = Array.from({ length: 12 }, () => { const c = cell(C.violet, 0.6, 0.5, 0.5, 0.4); g.add(c); return c; });
  const ins = packet(C.amber, 0.32); g.add(ins);
  return { group: g, update(u, lt) {
    CAM(u, 5.8);
    const A = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    const RX = (i) => 3.2 + i * 0.75;
    rows.forEach((c, i) => { at(c, RX(i), 1.0, 0); pop(c, S(0.6 + i * 0.06, 0.9 + i * 0.06, u) * A); tint(c, ST[i] === "shipped" && u > lt(0) + 3.0 ? C.amber : C.blue, 0.35); });
    label("orders", V(RX(4.5), 2.0, 0), "small", S(0.6, 1.0, u) * A);
    // line 1: random index hops (one per matching row) vs one sequential sweep
    const h0 = lt(1) + 0.2, match = ST.map((s, i) => s === "shipped" ? i : -1).filter((i) => i >= 0);
    const hk = clamp((u - h0) / 2.6) * (match.length - 1), hi = Math.floor(hk);
    hop.visible = u > h0 && u < h0 + 2.6 && A > 0.01;
    if (hop.visible) hop.position.copy(V(RX(match[hi]), 1.8, 0.3).lerp(V(RX(match[Math.min(hi + 1, match.length - 1)]), 1.8, 0.3), hk - hi).add(V(0, Math.sin((hk - hi) * Math.PI) * 0.8, 0)));
    const sk = clamp((u - h0 - 3.0) / 1.4); sweep.position.set(lerp(RX(0) - 0.4, RX(9) + 0.4, sk), 1.0, 0.3); setOpacity(sweep, win(h0 + 3.0, h0 + 4.6, u, 0.2) * A);
    label("8 random hops", V(RX(4.5), 3.0, 0), "tag amber", win(h0 + 0.4, h0 + 3.0, u, 0.3) * A);
    label("1 sequential pass ✓ → Seq Scan", V(RX(4.5), 3.0, 0), "tag teal", S(h0 + 3.2, h0 + 3.6, u) * A);
    label("status = 'shipped' matches most rows", V(RX(4.5), -0.3, 0.8), "small amber", S(lt(0) + 3.0, lt(0) + 3.5, u) * A);
    // line 2: functions and leading wildcards
    const f0 = lt(2) + 0.2, fA = S(f0, f0 + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u));
    panel("index on email:\n  WHERE lower(email) = 'ada@x.io'   ✗ scan\n  CREATE INDEX ON users (lower(email))   ✓\n\n  WHERE email LIKE '%@x.io'   ✗ can't seek\n  WHERE email LIKE 'ada%'     ✓ prefix seeks", fA, "amber");
    // line 3: one insert updates 12 indexes
    const i0 = lt(3) + 0.2, iA = S(i0, i0 + 0.4, u);
    idx.forEach((c, i) => { at(c, 5.0 + (i % 6) * 0.9, 2.8 - Math.floor(i / 6) * 0.8, 0); pop(c, iA); tint(c, colLerp(C.violet, C.amber, win(i0 + 1.2 + i * 0.12, i0 + 1.6 + i * 0.12, u, 0.1)), 0.45); });
    fly(ins, [V(1.4, 2.4, 0.4), V(4.4, 2.4, 0.4)], (u - i0 - 0.2) / 0.8);
    label("1 INSERT → 12 index updates", V(7.3, 3.8, 0), "tag red", S(i0 + 1.0, i0 + 1.5, u));
    label("EXPLAIN ANALYZE: estimated rows vs actual rows", V(7.3, 0.7, 0.4), "code", S(i0 + 3.0, i0 + 3.5, u));
    label("unused for weeks? DROP INDEX", V(7.3, -0.1, 0.6), "small teal", S(i0 + 5.0, i0 + 5.5, u));
    fx("ring", V(7.3, 2.4, 0), u, i0 + 1.2, { flat: 0.4, pal: "arcane", size: 1.2 });
    keyTag("Unselective? Seq Scan wins", S(lt(1) + 4.6, lt(1) + 5.4, u), "amber");
  } };
})();

lessonRun({
  course: "Production", n: 9, title: "Database indexing in practice", color: C.blue,
  takeaway: "Seek on a left prefix, cover the query when you can, and pay for each index on every write.",
  beats: [
    { t: "B-trees and EXPLAIN", scene: FILM[9] },
    { t: "Seek columns", scene: B2 },
    { t: "Covering indexes", scene: B3 },
    { t: "When indexes don't help", scene: B4 },
  ],
});
