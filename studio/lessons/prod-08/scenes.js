// Lesson video prod-08 · Caching in practice. Beat 1 reuses the film's caching scene; beats 2-4 cover TTL freshness and LRU
// eviction (the code problem), invalidate-don't-update plus key design, and stampedes / jitter / what to cache.
import { THREE, C, S, win, V, clamp, lerp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, packet, pad,
  label, screenLabel, keyTag, camKeys, fx, rod, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, fly, orb, gauge } from "../../kits/prod/kit.js";

const CAM = (u, x = 5.2, y = 1.7) => camKeys(u, [[0, V(x, y + 4.7, 15.5), V(x, y, 0)]], 0.35);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · Freshness and eviction, traced: TTL 60 (fresh while t − s < 60), LRU with capacity 2, missing keys not cached
const B2 = (() => {
  const g = new THREE.Group();
  const app = server(C.glass, 1.0, 1.6, 1.0); at(app, 1.4, 0, 0); g.add(app);
  const db = dbCyl(C.blue, 0.75, 1.4); at(db, 10.4, 0, 0); g.add(db);
  const cache = glassBox(3.4, 1.4, 1.4, C.red, 0.1); at(cache, 6.0, 0.7, 0); g.add(cache);
  const slot = cell(C.teal, 1.4, 0.6, 0.6, 0.45); g.add(slot);
  const q = packet(C.amber, 0.3), r = packet(C.teal, 0.3), m = packet(C.amber, 0.3); g.add(q, r, m);
  const chips = ["a", "b", "c"].map(() => { const c = cell(C.violet, 1.1, 0.6, 0.6, 0.45); g.add(c); return c; });
  const ghost = packet(C.red, 0.3); g.add(ghost);
  return { group: g, update(u, lt) {
    CAM(u, 5.8);
    const AP = V(1.9, 1.0, 0.5), CP = V(4.6, 1.0, 0.5), DP = V(10.0, 1.0, 0.5);
    label("app", V(1.4, -0.5, 1.0), "small", S(0.6, 1.2, u)); label("cache (2 slots)", V(6.0, 2.0, 0.3), "small red", S(0.6, 1.2, u)); label("database", V(10.4, -0.5, 1.0), "small blue", S(0.6, 1.2, u));
    // line 1: reads at t = 0 (miss → fill), 10 (hit), 60 (expired → miss → refill)
    const R = [[lt(1) + 0.3, "miss", 0], [lt(1) + 3.6, "hit", 10], [lt(1) + 6.0, "miss", 60]];
    const A1 = 1 - S(lt(2) - 0.3, lt(2) + 0.1, u);
    let clock = 0; R.forEach(([t, kind, s]) => { if (u > t) clock = s; });
    label(`t = ${clock}`, V(6.0, 3.2, 0), "num s amber", S(lt(1), lt(1) + 0.3, u) * A1);
    R.forEach(([t, kind], i) => {
      if (kind === "miss") { fly(i ? m : q, [AP, CP, DP, CP], (u - t) / 1.8); }
      else fly(r, [AP, CP, AP], (u - t) / 1.0);
    });
    const filled = u > R[0][0] + 1.8 ? (u > R[2][0] + 1.8 ? 60 : 0) : null;
    const expired = win(R[2][0] - 0.2, R[2][0] + 0.9, u, 0.2);
    at(slot, 6.0, 0.7, 0); pop(slot, filled === null ? 0 : A1); tint(slot, colLerp(C.teal, C.dim, expired), 0.45);
    label(filled === null ? "" : `user:1 = Ana · filled ${filled}`, V(6.0, 0.7, 0.4), "small", (filled === null ? 0 : 1) * A1);
    label("hit ✓", V(3.2, 1.9, 0.5), "tag teal", win(R[1][0] + 0.5, R[1][0] + 2.0, u, 0.2) * A1);
    label("60 − 0 < 60? no → expired", V(6.0, -0.6, 1.0), "tag red", win(R[2][0] - 0.2, R[2][0] + 3.0, u, 0.3) * A1);
    fx("poof", V(6.0, 0.7, 0.4), u, R[2][0] + 0.4, { size: 0.9 });
    fx("sparkle", V(3.2, 1.0, 0.5), u, R[1][0] + 0.5, { pal: "teal", size: 0.8 });
    // lines 2-3: LRU order, oldest left → newest right; c arrives and b (least recent) is evicted
    const L0 = lt(3) + 0.3, st = [L0, L0 + 1.4, L0 + 2.8, L0 + 4.4];
    const KF = [[-1, {}], [st[0], { a: 0 }], [st[1], { a: 0, b: 1 }], [st[2], { b: 0, a: 1 }], [st[3], { a: 0, c: 1 }]];
    const posOf = (key, t) => { let p = null; KF.forEach(([kt, s]) => { if (t >= kt) p = s[key] ?? null; }); return p; };
    const A2 = S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(4) + 3.6, lt(4) + 4.2, u));
    ["a", "b", "c"].forEach((k, i) => {
      const now = posOf(k, u), was = posOf(k, u - 0.5);
      const pos = now === null ? was : was === null ? now : lerp(was, now, S(0, 0.5, u - KF.filter(([kt]) => kt <= u).at(-1)[0]));
      const show = now !== null ? 1 : (was !== null ? 1 - clamp((u - st[3]) / 0.4) : 0);
      at(chips[i], 5.3 + (pos ?? 0) * 1.4, 0.7, 0.4); pop(chips[i], show * A2);
      tint(chips[i], k === "a" && u > st[2] && u < st[2] + 1.0 ? C.teal : C.violet, 0.45);
      label(k, V(5.3 + (pos ?? 0) * 1.4, 0.7, 0.8), "num s", show * A2);
    });
    label("oldest ← → newest", V(6.0, -0.6, 1.0), "small", A2 * (u > lt(2) ? 1 : 0) * (1 - S(lt(4) - 0.3, lt(4), u)));
    label("read a again → hit, a moves to newest", V(6.0, 3.0, 0), "small teal", win(st[2], st[3], u, 0.3));
    label("c fills → over capacity → evict b", V(6.0, 3.0, 0), "tag red", win(st[3] + 0.2, lt(4), u, 0.3));
    fx("poof", V(5.3, 0.7, 0.6), u, st[3] + 0.1, { size: 0.9 });
    // line 4: a key the database doesn't have
    const x0 = lt(4) + 0.3; fly(ghost, [AP, CP, DP, CP, AP], (u - x0) / 2.4);
    label("read(\"x\") → [null, \"miss\"] · not cached", V(6.0, 3.0, 0), "code amber", S(x0 + 2.0, x0 + 2.4, u));
    keyTag("Fresh while t − filled < TTL", S(lt(1) + 8.0, lt(1) + 8.8, u), "red");
  } };
})();

// 3 · Delete, don't update: racing cache writes leave $10; deleting reloads $12. Key design: every input in the key.
const B3 = (() => {
  const g = new THREE.Group();
  const w1 = server(C.glass, 0.9, 1.3, 0.9), w2 = server(C.glass, 0.9, 1.3, 0.9); at(w1, 1.6, 0, -1.4); at(w2, 1.6, 0, 1.4); g.add(w1, w2);
  const db = dbCyl(C.blue, 0.7, 1.2); at(db, 6.0, 0, 0); g.add(db);
  const ch = cell(C.red, 1.4, 0.8, 0.8, 0.45); at(ch, 9.8, 0.4, 0); g.add(ch);
  const p = Array.from({ length: 6 }, () => { const x = packet(C.amber, 0.28); g.add(x); return x; });
  const kA = cell(C.teal, 3.2, 0.6, 0.5, 0.4), kB = cell(C.violet, 3.2, 0.6, 0.5, 0.4); g.add(kA, kB);
  return { group: g, update(u, lt) {
    CAM(u, 5.6);
    const A = 1 - S(lt(3) - 0.3, lt(3) + 0.2, u);
    [w1, w2, db, ch].forEach((o) => setOpacity(o, A));
    const P1 = V(2.0, 0.8, -1.0), P2 = V(2.0, 0.8, 1.6), DB = V(5.6, 0.8, 0.3), CH = V(9.2, 0.6, 0.3);
    const t0 = lt(0) + 2.6;
    fly(p[0], [P1, DB], (u - t0) / 0.7); fly(p[1], [P2, DB], (u - t0 - 1.0) / 0.7);
    const dbv = u > t0 + 1.7 ? 12 : u > t0 + 0.7 ? 10 : 9;
    // line 1: cache writes race: W2's 12 lands first, W1's slow 10 lands last
    const c0 = lt(1) + 0.3; fly(p[2], [P2, CH], (u - c0) / 0.8); fly(p[3], [P1, V(6.0, 2.6, -0.6), CH], (u - c0) / 2.4);
    let cv = 9; if (u > c0 + 0.8) cv = 12; if (u > c0 + 2.4) cv = 10;
    // line 2: delete instead; the next read loads 12
    const d0 = lt(2) + 0.2, del = S(d0 + 0.6, d0 + 0.9, u);
    fly(p[4], [P1, CH], (u - d0) / 0.6); fly(p[5], [DB, CH], (u - d0 - 1.8) / 0.8);
    const reloaded = u > d0 + 2.6;
    pop(ch, (1 - del) + (reloaded ? 1 : 0)); if (reloaded) cv = 12;
    tint(ch, u > c0 + 2.4 && !reloaded ? C.red : C.teal, 0.45);
    label(`db: $${dbv}`, V(6.0, 2.0, 0.3), "num s", S(0.8, 1.2, u) * A);
    label(`cache: $${cv}`, V(9.8, 1.4, 0.3), "num s " + (u > c0 + 2.4 && !reloaded ? "red" : ""), S(0.8, 1.2, u) * A * ((1 - del) + (reloaded ? 1 : 0)));
    label("writer 1: $10", V(1.6, 2.1, -1.4), "small", S(t0 - 0.4, t0, u) * A); label("writer 2: $12", V(1.6, -0.6, 2.0), "small", S(t0 + 0.6, t0 + 1.0, u) * A);
    label("cache keeps $10 ≠ db $12 ✗", V(7.8, 3.2, 0), "tag red", win(c0 + 2.6, d0 + 0.6, u, 0.3) * A);
    fx("boom", CH, u, c0 + 2.4, { pal: "fire", size: 0.8 });
    label("DEL product:7", V(5.6, 3.2, 0), "code teal", win(d0, d0 + 2.2, u, 0.3) * A);
    label("next read → $12 ✓", V(7.8, 3.2, 0), "tag teal", S(d0 + 2.6, d0 + 3.0, u) * A);
    fx("poof", CH, u, d0 + 0.6, { size: 0.9 });
    // lines 3-4: one "home" key served to everyone vs a key with every input
    const k0 = lt(3) + 0.2, kAa = S(k0, k0 + 0.5, u), fix = S(lt(4) + 0.4, lt(4) + 1.0, u);
    panel("GET home → \"Prices in €\"\n(user pays in $)", kAa * (1 - fix));
    panel("shop:home:v3:usd → \"Prices in $\"\nshop:home:v3:eur → \"Prices in €\"", fix, "teal");
    at(kA, 7.0, 2.6, 0); at(kB, 7.0, 1.4, 0); pop(kA, kAa); pop(kB, fix);
    tint(kA, colLerp(C.red, C.teal, fix), 0.4);
    label(fix > 0.5 ? "shop:home:v3:usd" : "home", V(7.0, 2.6, 0.35), "num s", kAa);
    label("shop:home:v3:eur", V(7.0, 1.4, 0.35), "num s", fix);
    label("missing input: currency ✗", V(7.0, 3.6, 0), "tag red", S(k0 + 2.0, k0 + 2.5, u) * (1 - fix));
    label("service:entity:version:id + params", V(7.0, 3.6, 0), "tag teal", fix);
    keyTag("On write: delete the key", S(lt(2) + 3.4, lt(2) + 4.2, u), "teal");
  } };
})();

// 4 · Stampedes: 5,000 misses at once vs one rebuilder; TTL jitter spreads expiries; hit ratio and what to cache
const B4 = (() => {
  const g = new THREE.Group();
  const db = dbCyl(C.blue, 0.8, 1.4); at(db, 9.8, 0, 0); g.add(db);
  const hot = cell(C.red, 1.6, 0.7, 0.7, 0.5); at(hot, 5.6, 0.6, 0); g.add(hot);
  const many = Array.from({ length: 16 }, () => { const p = packet(C.amber, 0.22); g.add(p); return p; });
  const one = packet(C.teal, 0.3); g.add(one);
  const exp = Array.from({ length: 8 }, () => { const c = cell(C.amber, 0.22, 0.6, 0.22, 0.6); g.add(c); return c; });
  const axis = rod(C.grey, 0.025, 0.4); g.add(axis);
  const gg = gauge(2.4, 0.3, C.teal); at(gg, 9.8, 0, 1.6); g.add(gg);
  return { group: g, update(u, lt) {
    CAM(u, 5.6);
    const A = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    setOpacity(db, A);
    const e0 = lt(0) + 1.8, gone = S(e0, e0 + 0.3, u), back = S(lt(1) + 3.0, lt(1) + 3.4, u);
    pop(hot, (1 - gone + back) * A);
    label(back > 0.5 ? "home:v3 (rebuilt once)" : "home:v3 · TTL 0", V(5.6, 1.5, 0.4), "small " + (back > 0.5 ? "teal" : "red"), S(0.6, 1.0, u) * A * (gone > 0.5 && back < 0.5 ? 0 : 1));
    fx("poof", V(5.6, 0.6, 0.4), u, e0, { size: 1.0 });
    // line 0: everyone misses and goes to the database
    many.forEach((p, i) => { const t = e0 + 0.4 + (i % 8) * 0.12 + Math.floor(i / 8) * 0.5;
      const y = 0.4 + (i % 4) * 0.35, z = -0.6 + Math.floor(i / 4) % 4 * 0.4;
      if (u < lt(1)) fly(p, [V(1.2, y, z), V(9.4, 0.8, z * 0.3)], (u - t) / 1.2);
      else { const k = clamp((u - lt(1) - 0.3) / 0.6); p.visible = A > 0.01; p.position.set(lerp(1.2, 4.4, k), y, z); tint(p, back > 0.5 ? C.teal : C.amber, 1.1); }
    });
    label("5,000 misses → database", V(5.6, 3.0, 0), "tag red", S(e0 + 0.8, e0 + 1.2, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.2, u)) * A);
    fx("fire", V(9.8, 1.6, 0), u, e0 + 1.4, { until: lt(1) + 0.4, w: 1.2, size: 1.0 });
    // line 1: one rebuilder (single-flight / lock); the others wait or get the stale value
    const o0 = lt(1) + 0.8; fly(one, [V(5.0, 0.8, 0.3), V(9.4, 0.8, 0.3), V(5.6, 0.8, 0.3)], (u - o0) / 2.2);
    label("1 rebuilds · others wait (or get stale)", V(5.6, 3.0, 0), "tag teal", S(o0, o0 + 0.5, u) * A);
    label("or refresh before expiry", V(5.6, 2.3, 0), "small teal", S(lt(1) + 5.6, lt(1) + 6.1, u) * A);
    fx("sparkle", V(5.6, 0.8, 0.4), u, o0 + 2.2, { pal: "teal", size: 0.9 });
    // line 2: expiries of keys warmed together, then spread by jitter
    const j0 = lt(2) + 0.2, jA = S(j0, j0 + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)), spread = S(j0 + 3.0, j0 + 4.0, u);
    const X = (s) => 2.0 + (s - 270) / 90 * 7.0;    // seconds → x (4:30 .. 6:00)
    axis.userData.set(V(X(270), 0.05, 0.5), V(X(360), 0.05, 0.5)); setOpacity(axis, jA);
    exp.forEach((c, i) => { const s1 = 300 + ((i * 37) % 31); const x = lerp(X(300), X(s1), spread);
      const y = lerp(0.3 + i * 0.55, 0.3, spread); at(c, x, y, 0.5); pop(c, jA); tint(c, colLerp(C.red, C.teal, spread), 0.6); });
    label("TTL 300 s: all expire at 5:00 ✗", V(X(300), 4.9, 0.5), "tag red", jA * (1 - spread));
    label("TTL 300 + rand(0..30) s ✓", V(X(315), 1.4, 0.5), "tag teal", jA * spread);
    label("5:00", V(X(300), -0.4, 0.8), "small", jA); label("5:30", V(X(330), -0.4, 0.8), "small", jA);
    // line 3: hit ratio and what is worth caching
    const h0 = lt(3) + 0.2, hA = S(h0, h0 + 0.4, u);
    gg.userData.set(S(h0 + 0.3, h0 + 2.0, u) * 0.85, C.teal); setOpacity(gg, hA);
    label("hit ratio = hits ÷ (hits + misses)", V(9.8, 3.1, 1.6), "code teal", hA);
    [["read often ✓", 0], ["costly to compute ✓", 1], ["fine slightly stale ✓", 2]].forEach(([t, i]) => label(t, V(4.6, 2.8 - i * 0.8, 0.4), "tag teal", S(h0 + 1.6 + i * 1.0, h0 + 2.0 + i * 1.0, u)));
    keyTag("One rebuild · jittered TTLs", S(lt(2) + 4.2, lt(2) + 5.0, u), "amber");
  } };
})();

lessonRun({
  course: "Production", n: 8, title: "Caching in practice", color: C.red,
  takeaway: "Cache-aside with a TTL, delete on write, every input in the key, and one rebuild per hot key.",
  beats: [
    { t: "Cache-aside", scene: FILM[8] },
    { t: "Freshness and eviction", scene: B2 },
    { t: "Delete, don't update", scene: B3 },
    { t: "Stampedes and jitter", scene: B4 },
  ],
});
