// Lesson video sysdesign-09 · Sharding. Beat 1 reuses the film's sharding scene; beats 2-4 cover hash vs range and the
// shard key, the hash/range router (the code problem), and resharding (mod N vs logical shards).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, dbCyl, rod,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, lbBox, mkPool, flow, legs, place, lineV, hop } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const fnv1a = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };

// 2 · Why shard, hash vs range, the shard key, hot keys
const B2 = (() => {
  const g = new THREE.Group(); const SX = [-0.6, 2.8, 6.2];
  const sh = SX.map((x) => { const d = dbCyl(C.blue, 1.0, 1.7); at(d, x, 0, 0); g.add(d); return d; });
  const pk = mkPool(g, 12, C.amber, 0.24), pkR = mkPool(g, 6, C.amber, 0.24), rq = mkPool(g, 3, C.violet, 0.26), ch = mkPool(g, 6, C.teal, 0.24), hot = mkPool(g, 10, C.pink, 0.22);
  const src = V(2.8, 1.1, 3.4); const rt = lbBox(); at(rt, 2.8, 0.45, 3.6); g.add(rt);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(2.8, 8.5, 15.5), V(2.8, 1.0, 0.8)]], 0.4);
    sh.forEach((d, i) => pop(d, S(0.4 + i * 0.15, 0.9 + i * 0.15, u)));
    const tH = lt(1) + 0.4, tR = lt(2) + 0.6, tC = lt(3) + 0.6, tK = lt(3) + (lt(4) - lt(3)) * 0.6;
    // hash: writes spread evenly; a range query asks all three
    flow(pk, u, { t0: tH, gap: 0.22, dur: 0.9, t1: tR - 0.6, path: (e, k) => lineV(src, V(SX[e % 3], 2.0, 0.6), k) });
    rq.forEach((p, i) => place(p, legs(u, tH + 2.6, [[0.9, src, V(SX[i], 2.0, 0.6)]])));
    // range by timestamp: every new write lands on the newest shard
    flow(pkR, u, { t0: tR, gap: 0.2, dur: 0.9, t1: lt(3) - 0.6, path: (e, k) => lineV(src, V(SX[2], 2.0, 0.6), k) });
    const hotK = S(tR + 1.2, tR + 1.6, u) * (1 - S(lt(3) - 0.4, lt(3), u)); tint(sh[2], colLerp(C.blue, C.red, hotK), 0.45);
    fx("fire", V(SX[2], 0.2, 1.0), u, tR + 1.2, { until: lt(3) - 0.4, w: 24, size: 0.9 });   // the newest shard is the hot spot
    // chat by conversation_id: one conversation stays on one shard; a celebrity key splits across shards
    flow(ch, u, { t0: tC, gap: 0.35, dur: 0.9, t1: tK - 0.6, path: (e, k) => lineV(src, V(SX[1], 2.0, 0.6), k) });
    flow(hot, u, { t0: tK + 0.4, gap: 0.16, dur: 0.9, path: (e, k) => lineV(src, V(SX[e % 3] + ((e % 4) - 1.5) * 0.25, 2.0, 0.6), k) });
    ["shard 0", "shard 1", "shard 2"].forEach((s, i) => label(s, V(SX[i] + 1.55, 0.3, 0.8), "small", S(0.4, 1.0, u)));
    label("router", V(4.3, 0.4, 3.6), "small violet", S(0.4, 1.0, u));
    label("one machine: can't hold it / can't take the writes", V(2.8, 3.3, 0), "tag red", win(lt(0) + 0.8, lt(1), u));
    label("replicas copy every write → no help", V(2.8, 2.6, 0), "small", win(lt(0) + 3.2, lt(1), u));
    label("hash: even spread", V(2.8, 3.3, 0), "tag teal", win(tH, tH + 2.4, u));
    label("range query → every shard", V(2.8, 3.3, 0), "tag amber", win(tH + 2.4, tR - 0.2, u));
    label("range by timestamp: newest shard takes every write", V(2.8, 3.3, 0), "tag red", win(tR + 0.4, lt(3) - 0.2, u));
    label("conversation_id = 7 → all on shard 1", V(2.8, 3.3, 0), "tag teal", win(tC, tK - 0.2, u));
    label("celebrity: key#0 … key#9 + cache", V(2.8, 3.3, 0), "tag violet", S(tK + 0.2, tK + 0.8, u));
    keyTag("Shard by what queries look up", S(tC + 1.0, tC + 1.8, u), "teal");
  } };
})();

// 3 · The router: range mode counts bounds <= key; hash mode is fnv1a(key) mod N
const B3 = (() => {
  const g = new THREE.Group(); const X0 = 2.6, W = 7.8; const xa = (c) => X0 + ((c.charCodeAt(0) - 97) / 25) * W;
  const bar = box(W + 0.6, 0.12, 0.9, glow(C.dim, 0.1), 0.04); at(bar, X0 + W / 2, -0.06, 0); g.add(bar);
  const B = ["g", "n", "t"]; const fences = B.map((b) => { const f = box(0.08, 1.2, 1.2, glow(C.violet, 0.8), 0.01); at(f, xa(b) - 0.08, 0.6, 0); g.add(f); return f; });
  const K = [["apple", 0], ["mango", 1], ["zebra", 3], ["g", 1]];
  const keys = K.map(() => { const c = cell(C.amber, 0.5, 0.5, 0.5, 0.55); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.2, 8.0, 14), V(5.2, 0.9, 0)]], 0.3);
    setOpacity(bar, S(0.3, 0.8, u)); fences.forEach((f, i) => pop(f, S(lt(0) + 2.4 + i * 0.3, lt(0) + 2.8 + i * 0.3, u)));
    const tk = [lt(1) + 0.6, lt(1) + 2.2, lt(1) + 3.8, lt(2) + 0.8];
    keys.forEach((c, i) => { const k = S(tk[i], tk[i] + 0.8, u); const x = xa(K[i][0]) + (K[i][0] === "g" ? 0.25 : 0);
      c.position.copy(hop(V(x, 2.8, 1.4), V(x, 0.3, 0.6 + (i % 2) * 0.0), k, 0.4)); pop(c, S(tk[i] - 0.3, tk[i], u));
      tint(c, colLerp(C.amber, [C.teal, C.blue, C.violet, C.red][K[i][1]], S(tk[i] + 0.7, tk[i] + 0.9, u)), 0.5); });
    [0, 1, 2, 3].forEach((s) => { const xs = [X0, xa("g"), xa("n"), xa("t"), X0 + W]; label(`shard ${s}`, V((xs[s] + xs[s + 1]) / 2, -0.4, 1.4), "small", S(lt(0) + 3.0, lt(0) + 3.6, u)); });
    B.forEach((b, i) => label(`"${b}"`, V(xa(b) - 0.08, 1.6, 0), "code violet", S(lt(0) + 2.4 + i * 0.3, lt(0) + 2.8 + i * 0.3, u)));
    K.forEach(([k, s], i) => label(`${k} → ${s}`, V(xa(k) + (k === "g" ? 0.25 : 0), 1.1 + (i === 3 ? 1.6 : 0), 1.6), "tag " + (i === 3 ? "amber" : "teal"), S(tk[i] + 0.9, tk[i] + 1.4, u) * (i === 3 ? 1 : 1 - S(lt(3) - 0.3, lt(3), u))));
    label("g ≤ g → counts", V(xa("g") + 0.3, 2.6, 0), "small amber", S(lt(2) + 2.0, lt(2) + 2.6, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    const hs = ["user:1", "user:2", "user:3"].map((s) => `fnv1a("${s}") mod 4 = ${fnv1a(s) % 4}`).join("\n");
    panel("range: shard = number of bounds <= key\n        (bisect_right)", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    panel(`hash: h = 2166136261\n  each char: h ^= code\n             h = h * 16777619 mod 2^32\n${hs}`, S(lt(3) - 0.2, lt(3) + 0.4, u), "teal");
    keyTag("Range: count the bounds ≤ key", S(lt(2) + 2.6, lt(2) + 3.4, u), "amber");
  } };
})();

// 4 · Resharding: hash mod 4 → mod 5 moves ~80% of keys; fixed logical shards move whole buckets
const B4 = (() => {
  const g = new THREE.Group(); const NK = 20, X0 = -0.4, DX = 0.5;
  const KEYS = Array.from({ length: NK }, (_, i) => `user:${i + 1}`); const H = KEYS.map(fnv1a);
  const COL = [C.teal, C.blue, C.violet, C.amber, C.pink];
  const kc = KEYS.map((_, i) => { const c = cell(COL[H[i] % 4], 0.42, 0.42, 0.42, 0.5); at(c, X0 + i * DX, 0.3, 0); g.add(c); return c; });
  const LG = Array.from({ length: 8 }, (_, i) => { const c = cell(COL[i % 4], 0.7, 0.5, 0.7, 0.45); g.add(c); return c; });
  const MX = [0.2, 2.4, 4.6, 6.8, 9.0];
  const mach = MX.map((x, i) => { const b = box(1.8, 0.14, 1.8, glow(C.dim, 0.15), 0.04); at(b, x, -0.07, 3.0); g.add(b); return b; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(4.4, 8.5, 15), V(4.4, 0.6, 1.2)]], 0.3);
    const tS = lt(0) + (lt(1) - lt(0)) * 0.5, sw = S(tS, tS + 0.8, u);
    const moved = H.map((h) => h % 4 !== h % 5); const nMoved = moved.filter(Boolean).length;
    const kOut = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    kc.forEach((c, i) => { pop(c, S(0.4 + i * 0.03, 0.8 + i * 0.03, u) * kOut); tint(c, colLerp(COL[H[i] % 4], COL[H[i] % 5], sw), 0.5);
      c.position.y = 0.3 + (moved[i] ? Math.sin(Math.PI * sw) * 0.8 : 0); });
    // logical shards: 8 buckets on 4 machines; machine 5 joins and takes two whole buckets
    const lv = S(lt(2) + 0.4, lt(2) + 1.0, u), tJ = lt(2) + (lt(3) - lt(2)) * 0.45, jk = S(tJ, tJ + 1.0, u);
    mach.forEach((m, i) => { setOpacity(m, lv * (i < 4 ? 1 : S(tJ - 0.6, tJ, u))); });
    LG.forEach((c, i) => { const m0 = i % 4, slot = Math.floor(i / 4); let p = V(MX[m0] + (slot - 0.5) * 0.8, 0.25, 3.0);
      if (i === 4 || i === 7) { const q = V(MX[4] + (i === 4 ? -0.4 : 0.4), 0.25, 3.0); p = hop(p, q, jk, 1.0); }
      c.position.copy(p); pop(c, lv); });
    fx("spawn", V(MX[4], 0.4, 3.0), u, tJ - 0.6, { pal: "arcane", size: 1.0 });   // a new machine joins
    label(sw > 0.5 ? "hash mod 5" : "hash mod 4", V(X0 + 4.75, 1.6, 0), "code " + (sw > 0.5 ? "red" : ""), S(lt(0) + 0.8, lt(0) + 1.4, u) * kOut);
    label(`${nMoved} of ${NK} keys moved`, V(X0 + 4.75, 2.4, 0), "tag red", S(lt(1) + 0.2, lt(1) + 0.8, u) * kOut);
    label("stays only if h mod 4 = h mod 5: ~1 in 5", V(X0 + 4.75, -0.6, 0.8), "small", S(lt(1) + 1.6, lt(1) + 2.2, u) * kOut);
    ["m1", "m2", "m3", "m4", "m5"].forEach((s, i) => label(s, V(MX[i], -0.5, 4.2), "small", lv * (i < 4 ? 1 : S(tJ - 0.6, tJ, u))));
    label("1,024 logical shards → machines", V(4.6, 1.6, 3.0), "code teal", S(lt(2) + 1.0, lt(2) + 1.6, u));
    label("move whole buckets, keys inside stay put", V(4.6, 2.4, 3.0), "tag teal", S(tJ + 1.0, tJ + 1.6, u));
    keyTag("mod N moves ~80% of keys", S(tJ + 1.6, tJ + 2.4, u), "amber");
  } };
})();

lessonRun({
  course: "System design", n: 9, title: "Sharding", color: C.teal,
  takeaway: "Pick the shard key your queries use; route by hash or range; never reshard with mod N.",
  beats: [
    { t: "Split the data", scene: FILM[9] },
    { t: "Hash, range and the key", scene: B2 },
    { t: "The router, in code", scene: B3 },
    { t: "Adding shards later", scene: B4 },
  ],
});
