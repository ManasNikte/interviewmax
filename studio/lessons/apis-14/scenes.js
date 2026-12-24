// Lesson video apis-14 · Pagination. Beat 1 reuses the film's offset-vs-cursor scene; beats 2-5 cover the cost and
// drift of OFFSET, tie-breaking with (created_at, id), the keyset query + index + opaque cursor, and limits/trade-offs.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, mat, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM } from "../../kits/apis/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const CAM = (u, pos = V(0, 6.0, 16), look = V(0, 1.3, 0)) => camKeys(u, [[0, pos, look]], 0.5);
// the problem's feed, newest first: [created_at, id]
const FEED = [[100, 9], [100, 8], [100, 5], [95, 7], [90, 6], [90, 4], [80, 3], [70, 2]];

// 2 · Why offset hurts: skipped rows are still read; inserts shift the next page
const B2 = (() => {
  const g = new THREE.Group(); const N = 17, SP = 0.86;
  const cards = Array.from({ length: N }, () => { const c = box(0.7, 1.4, 1.0, mat(C.blue, { e: C.blue, ei: 0.35 }), 0.06); g.add(c); return c; });
  const newC = Array.from({ length: 5 }, () => { const c = box(0.7, 1.4, 1.0, mat(C.teal, { e: C.teal, ei: 0.5 }), 0.06); g.add(c); return c; });
  const winB = glassBox(4.4, 2.0, 1.5, C.amber, 0.1); g.add(winB);
  const sx = (s) => -7.2 + s * SP;
  return { group: g, update(u, lt) {
    CAM(u, V(0, 5.4, 15.5), V(0, 1.4, 0));
    // lines 0-1: deep offset scan (scaled picture: 12 skipped rows stand for a million)
    const scan = S(lt(0) + 2.6, lt(0) + 5.6, u), part2 = S(lt(1) - 0.3, lt(1) + 0.3, u);
    const ins = S(lt(1) + 2.8, lt(1) + 3.8, u);      // 5 new items push everything right
    cards.forEach((c, i) => {
      const s = i + 5 * ins; c.position.set(sx(s), 0.8, 0); pop(c, S(0.2 + i * 0.03, 0.6 + i * 0.03, u) * (1 - S(17.5, 18.5, s)));
      const read = (1 - part2) * S(i / 12 - 0.05, i / 12 + 0.02, scan) * (i < 12 ? 1 : 0);
      const p1 = part2 * (i < 5 ? 1 : 0) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u));
      const dup = S(lt(2) + 0.8, lt(2) + 1.4, u) * (i < 5 ? 1 : 0);
      tint(c, dup > 0.5 ? C.red : p1 > 0.5 ? C.amber : read > 0.5 ? 0x2a3540 : C.blue, 0.4);
      if (c.visible) label(String(200 - i), c.position.clone().add(V(0, 0.15, 0.55)), "num s", S(0.4, 1.0, u));
    });
    newC.forEach((c, j) => { const k = S(lt(1) + 2.8 + j * 0.12, lt(1) + 3.4 + j * 0.12, u); c.position.set(sx(j), 0.8 + (1 - k) * 2.0, 0); pop(c, k); if (k > 0.05) label(String(205 - j), c.position.clone().add(V(0, 0.15, 0.55)), "num s", k); });
    fx("spawn", V(sx(2), 1.2, 0), u, lt(1) + 2.9, { size: 1.4, pal: "teal" });
    // window (5 wide): deep offset in line 0; page 1 (follows its items as 5 new arrive) in line 1; page 2 (offset 5) in line 2
    const wSlot = u < lt(1) ? 12 : u < lt(2) ? 5 * ins : 5;
    at(winB, sx(wSlot + 2), 0.85, 0); setOpacity(winB, (S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - win(lt(1) - 0.3, lt(1) + 0.3, u, 0.3) * 0.99)) * (1 - win(lt(2) - 0.3, lt(2) + 0.3, u, 0.3) * 0.99) + 0.001);
    label("OFFSET 1000000 LIMIT 20", V(sx(13.5), 2.6, 0), "code amber", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - part2));
    label("read, then thrown away", V(sx(5.5), -0.5, 0.8), "small red", S(lt(0) + 3.8, lt(0) + 4.4, u) * (1 - part2));
    label("rows read: 1,000,020", V(sx(5.5), 2.6, 0), "tag red", S(lt(0) + 5.6, lt(0) + 6.2, u) * (1 - part2));
    label("page 1: 200 … 196", V(sx(2 + 5 * ins), 2.6, 0), "code amber", part2 * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("+5 new", V(sx(2), 3.4, 0), "tag teal", S(lt(1) + 3.2, lt(1) + 3.8, u));
    label("page 2 (offset 5): 200 … 196 again ✗", V(sx(7), 2.6, 0), "tag red", S(lt(2) + 0.8, lt(2) + 1.4, u));
    keyTag("OFFSET reads what it skips", S(lt(0) + 6.6, lt(0) + 7.4, u), "red");
  } };
})();

// 3 · Ties need an id: the cursor is the pair (created_at, id); strictly after (100, 8) → 5, 7, 6
const B3 = (() => {
  const g = new THREE.Group(); const SP = 1.75;
  const cards = FEED.map(() => { const c = box(1.5, 1.2, 1.0, mat(C.blue, { e: C.blue, ei: 0.35 }), 0.06); g.add(c); return c; });
  const mark = box(0.12, 2.4, 0.9, glow(C.violet, 0.9), 0.03); g.add(mark);
  const winB = glassBox(3 * SP + 0.2, 1.8, 1.4, C.amber, 0.1); g.add(winB);
  const x = (i) => -6.1 + i * SP;
  return { group: g, update(u, lt) {
    CAM(u, V(0, 5.6, 16), V(0, 1.4, 0));
    const del = S(lt(3) + 1.6, lt(3) + 2.4, u);
    cards.forEach((c, i) => {
      c.position.set(x(i), 0.8, 0); pop(c, S(lt(0) + 1.4 + i * 0.1, lt(0) + 1.9 + i * 0.1, u) * (i === 1 ? 1 - del : 1));
      const tie = S(lt(0) + 3.0, lt(0) + 3.6, u) * (i < 3 ? 1 : 0) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u));
      const page = S(lt(2) + 5.8, lt(2) + 6.4, u) * (i >= 2 && i <= 4 ? 1 : 0);
      const unsure = win(lt(1) + 0.2, lt(1) + 3.6, u, 0.3) * (i === 1 || i === 2 ? 1 : 0);
      tint(c, page > 0.5 ? C.teal : unsure > 0.5 ? C.red : tie > 0.5 ? C.amber : C.blue, 0.4);
      if (c.visible) { label(String(FEED[i][0]), c.position.clone().add(V(0, 0.25, 0.55)), "num s", c.scale.x); label("id " + FEED[i][1], c.position.clone().add(V(0, -0.25, 0.55)), "small", c.scale.x); }
    });
    label("created_at, newest first →", V(-3.5, -0.4, 0.8), "small", S(lt(0) + 1.6, lt(0) + 2.2, u));
    // line 2: cursor = 100 is ambiguous
    label('cursor "100" → after which one?', V(x(1), 2.6, 0), "tag red", win(lt(1) + 0.2, lt(1) + 3.6, u, 0.3));
    // line 3-4: cursor (100, 8) as a bookmark after id 8; page = strictly after
    const m = S(lt(1) + 4.0, lt(1) + 4.6, u); at(mark, x(1.5), 0.9, 0); pop(mark, m * (1 - S(lt(4) - 0.4, lt(4), u)));
    label("cursor (100, 8)", V(x(1.5), 2.5, 0), "code violet", m);
    label("created_at < 100   or   (= 100 and id < 8)", V(x(4.0), 3.5, 0), "code amber", S(lt(2) + 1.2, lt(2) + 1.8, u));
    at(winB, x(3), 0.8, 0); setOpacity(winB, S(lt(2) + 5.6, lt(2) + 6.2, u) + 0.001);
    label("next page: 5, 7, 6", V(x(3), -0.6, 0.8), "tag teal", S(lt(2) + 6.2, lt(2) + 6.8, u));
    label('next_cursor "90_6"', V(x(5.5), 2.5, 0), "code teal", S(lt(2) + 7.0, lt(2) + 7.6, u));
    fx("sparkle", V(x(3), 1.0, 0.5), u, lt(2) + 6.2, { pal: "teal", size: 1.3 });
    // line 5: the cursor item is deleted: the pair still works
    fx("poof", V(x(1), 0.8, 0.3), u, lt(3) + 1.6, { size: 1.1 });
    label("id 8 deleted: (100, 8) still marks the spot", V(x(1.5), 4.3, 0), "tag teal", S(lt(3) + 2.4, lt(3) + 3.0, u));
    keyTag("Cursor = (created_at, id)", S(lt(1) + 5.0, lt(1) + 5.8, u), "violet");
  } };
})();

// 4 · The keyset query: index seek, opaque cursor, null at the end
const B4 = (() => {
  const g = new THREE.Group(); const ROWS = 8, DY = 0.62;
  const idx = FEED.map(() => { const c = cell(C.blue, 2.6, 0.5, 0.6, 0.35); g.add(c); return c; });
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 24), glow(C.violet, 0.8)); ptr.rotation.z = -Math.PI / 2; g.add(ptr);
  const y = (i) => 4.5 - i * DY;
  return { group: g, update(u, lt) {
    CAM(u, V(1.6, 5.0, 16), V(1.6, 2.2, 0));
    panel("SELECT id, created_at FROM feed\nWHERE (created_at, id) < (:c, :id)\nORDER BY created_at DESC, id DESC\nLIMIT 20;", S(lt(0) - 0.2, lt(0) + 0.5, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    panel("INDEX feed (created_at DESC, id DESC)", S(lt(1) - 0.2, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "violet", 520);
    idx.forEach((c, i) => {
      at(c, 4.8, y(i), 0); pop(c, S(lt(1) + 0.3 + i * 0.06, lt(1) + 0.7 + i * 0.06, u));
      const hit = S(lt(1) + 3.0, lt(1) + 3.4, u) * (i >= 2 && i <= 4 ? 1 : 0);
      tint(c, hit > 0.5 ? C.teal : C.blue, 0.4);
      label(`(${FEED[i][0]}, ${FEED[i][1]})`, c.position.clone().add(V(0, 0, 0.4)), "code", c.scale.x);
    });
    label("index, already sorted", V(4.8, 5.3, 0), "small violet", S(lt(1) + 0.4, lt(1) + 1.0, u));
    const k = S(lt(1) + 1.8, lt(1) + 2.6, u); ptr.position.set(3.1, lerp(y(0) + 0.8, y(1.5), k), 0.2); pop(ptr, S(lt(1) + 1.6, lt(1) + 1.9, u));
    fx("zap", V(3.1, y(0) + 0.8, 0.2), u, lt(1) + 1.8, { to: V(3.1, y(1.5), 0.2), pal: "teal" });
    label("seek to (100, 8)", V(1.4, y(1.5), 0.2), "tag violet", S(lt(1) + 2.6, lt(1) + 3.2, u));
    label("page 1 = page 50,000: same cost", V(4.8, -0.5, 0.4), "tag teal", S(lt(1) + 5.0, lt(1) + 5.6, u));
    // line 2: opaque cursor
    panel('{\n  "data": [5, 7, 6],\n  "next_cursor": "OTBfNg=="\n}', S(lt(2) - 0.2, lt(2) + 0.4, u) * (1 - S(lt(2) + 3.0, lt(2) + 3.5, u)), "teal");
    label('base64("90_6")', V(-1.2, 1.2, 1.0), "small", S(lt(2) + 1.0, lt(2) + 1.6, u) * (1 - S(lt(2) + 3.0, lt(2) + 3.5, u)));
    // line 3: last page
    panel('{\n  "data": [3, 2],\n  "next_cursor": null\n}', S(lt(2) + 3.3, lt(2) + 3.9, u), "amber");
    label("2 left, limit 3: nothing after → null", V(-1.0, 1.2, 1.0), "small amber", S(lt(2) + 4.0, lt(2) + 4.6, u));
    keyTag("Index seek, not OFFSET", S(lt(1) + 3.6, lt(1) + 4.4, u), "teal");
  } };
})();

// 5 · Limits and trade-offs: clamp limit, optional counts, no page jumps, polling for newer items
const B5 = (() => {
  const g = new THREE.Group();
  const dial = cell(C.amber, 6.0, 0.4, 0.5, 0.35); at(dial, 1.0, 3.4, 0); g.add(dial);
  const knob = cell(C.white, 0.3, 0.7, 0.6, 0.9); g.add(knob);
  const pages = Array.from({ length: 8 }, (_, i) => { const c = cell(C.blue, 0.8, 1.0, 0.6, 0.35); at(c, -4.6 + i * 1.2, 0.4, 0); g.add(c); return c; });
  const fresh = Array.from({ length: 3 }, (_, i) => { const c = cell(C.teal, 0.8, 1.0, 0.6, 0.5); g.add(c); return c; });
  return { group: g, update(u, lt) {
    CAM(u, V(0, 5.6, 16), V(0.4, 1.8, 0));
    pop(dial, S(lt(0) + 1.4, lt(0) + 2.0, u)); label("limit:  1 ─────────── 100", V(1.0, 4.2, 0), "small amber", S(lt(0) + 1.6, lt(0) + 2.2, u));
    // line 1: 5000 → 100, 0 → 1
    const a = S(lt(0) + 2.0, lt(0) + 2.8, u), b = S(lt(0) + 3.4, lt(0) + 4.2, u);
    const kx = lerp(lerp(1.0, 6.2, a), -2.0, b); const clampX = Math.min(4.0, Math.max(-2.0, kx));
    knob.position.set(clampX, 3.4, 0.1); pop(knob, S(lt(0) + 1.6, lt(0) + 1.9, u));
    label("limit=5000 → 100", V(5.6, 2.6, 0), "tag red", win(lt(0) + 2.4, lt(0) + 3.6, u, 0.3));
    label("limit=0 → 1", V(-2.0, 2.6, 0), "tag red", S(lt(0) + 4.0, lt(0) + 4.6, u) * (1 - S(lt(0) + 5.4, lt(0) + 5.8, u)));
    fx("spark", V(4.0, 3.4, 0.2), u, lt(0) + 2.7, { size: 1.0 });
    // line 2: total count is optional
    label('"total": 500,000,000 ?  → only if asked (?include=total)', V(0.4, 2.6, 0), "code amber", S(lt(0) + 5.6, lt(0) + 6.2, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.3, u)));
    // line 3: next / previous only
    pages.forEach((c, i) => { pop(c, S(lt(1) + 0.1 + i * 0.06, lt(1) + 0.5 + i * 0.06, u)); tint(c, i === 0 ? C.amber : C.blue, 0.4); label(i < 7 ? `p${i + 1}` : "p50", c.position.clone().add(V(0, 0, 0.4)), "code", c.scale.x); });
    label("next →", V(-4.0, 1.4, 0.4), "small teal", S(lt(1) + 0.6, lt(1) + 1.2, u));
    label("jump to page 50 ✗", V(3.8, 1.6, 0.4), "tag red", S(lt(1) + 1.2, lt(1) + 1.8, u));
    // line 4: newer items
    fresh.forEach((c, j) => { const k = S(lt(2) + 0.4 + j * 0.2, lt(2) + 1.0 + j * 0.2, u); at(c, -8.2 + j * 1.0 + (1 - k) * -1.5, 0.4, 0); pop(c, k); });
    label("newer items", V(-7.2, 1.6, 0.4), "small teal", S(lt(2) + 0.8, lt(2) + 1.4, u));
    label("?newer_than=<cursor of your newest item>", V(-3.2, 2.6, 0.4), "code teal", S(lt(2) + 2.0, lt(2) + 2.6, u));
    fx("spawn", V(-7.2, 0.6, 0), u, lt(2) + 0.4, { pal: "teal", size: 1.0 });
    keyTag("Cap limit on the server", S(lt(0) + 4.4, lt(0) + 5.2, u), "amber");
  } };
})();

lessonRun({
  course: "APIs", n: 14, title: "Pagination", color: C.teal,
  takeaway: "Keyset cursors on (created_at, id): index seeks, stable under writes, capped limits.",
  beats: [
    { t: "Offset vs cursor", scene: FILM[14] },
    { t: "Why offset hurts", scene: B2 },
    { t: "Ties need an id", scene: B3 },
    { t: "The keyset query", scene: B4 },
    { t: "Limits and trade-offs", scene: B5 },
  ],
});
