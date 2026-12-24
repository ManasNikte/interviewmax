// Lesson video sysdesign-10 · Consistent hashing. Beat 1 reuses the film's ring scene; beats 2-4 cover the ring lookup
// (the code problem, with the real FNV-1a positions of its first example), what moves on a failure, and virtual nodes,
// weights and replication. Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, lerp, ease, glow, box, sph, at, setOpacity, pop, tint, colLerp, cell, mat,
  label, screenLabel, keyTag, camKeys, fx, setSeed, rnd } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, ring } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const fnv1a = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const deg = (h) => (h / 2 ** 32) * 360;

// 2 · The lookup: sorted virtual nodes, lower-bound search, wrap-around (HashRing(3) with cache-a, -b, -c)
const B2 = (() => {
  const g = new THREE.Group(); const R = 2.8, CX = 5.6;
  const rp = (a, y = 0.3, r = R) => { const t = a * Math.PI / 180; return V(CX + Math.sin(t) * r, y, -Math.cos(t) * r); };
  const rg = ring(R, C.glass, 0.05); rg.position.set(CX, 0.3, 0); g.add(rg);
  const NODES = ["cache-a", "cache-b", "cache-c"], COL = { "cache-a": C.teal, "cache-b": C.violet, "cache-c": C.amber };
  const VN = NODES.flatMap((n) => [0, 1, 2].map((i) => ({ n, i, a: deg(fnv1a(`${n}#${i}`)) }))).sort((p, q) => p.a - q.a || (p.n < q.n ? -1 : 1));
  const pts = VN.map((v) => { const b = cell(COL[v.n], 0.36, 0.36, 0.36, 0.55); b.position.copy(rp(v.a, 0.45)); g.add(b); return b; });
  const KEYS = [["user:1", deg(fnv1a("user:1"))], ["k", deg(fnv1a("k"))]];
  const kk = KEYS.map(() => { const s = sph(0.2, glow(C.blue, 0.9)); g.add(s); return s; });
  const walker = sph(0.16, glow(C.white, 1.2)); g.add(walker);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(CX - 0.6, 11.5, 9.5), V(CX - 0.6, 0, -0.2)]], 0.3);
    setOpacity(rg, S(0.3, 0.9, u));
    pts.forEach((b, i) => pop(b, S(lt(0) + 1.4 + i * 0.15, lt(0) + 1.8 + i * 0.15, u)));
    const t1 = lt(2) + 1.2, t2 = lt(3) + 0.4, first = VN[0].a;
    kk[0].position.copy(rp(KEYS[0][1], 0.3)); pop(kk[0], S(t1 - 0.6, t1 - 0.2, u));
    kk[1].position.copy(rp(KEYS[1][1], 0.3)); pop(kk[1], S(t2 - 0.6, t2 - 0.2, u));
    // walk clockwise: user:1 → first point ≥ it; k → off the end, wrap to the first point
    let wa = null;
    if (u >= t1 && u < t1 + 2.2) wa = lerp(KEYS[0][1], first, ease((u - t1) / 1.6));
    if (u >= t2 && u < t2 + 3.0) wa = lerp(KEYS[1][1], 360 + first, ease((u - t2) / 2.4)) % 360;
    if (wa !== null) { walker.position.copy(rp(wa, 0.75)); walker.visible = true; walker.scale.setScalar(1); } else walker.visible = false;
    fx("spark", rp(first, 0.6), u, t1 + 1.6, { size: 0.9 });                   // user:1 lands on cache-c#2
    // labels (one per cluster: the FNV-1a positions of these names sit close together)
    [["cache-c ×3", 189], ["cache-b ×3", 218], ["cache-a ×3", 250]].forEach(([s, a], i) => label(s, rp(a, 0.5, R - 1.0), "small", S(lt(0) + 1.6 + i * 0.4, lt(0) + 2.2 + i * 0.4, u)));
    label('"cache-a#0" … fnv1a(name + "#" + i)', V(CX, 0.4, 0), "code", win(lt(0) + 2.6, lt(2), u));
    label("user:1", rp(KEYS[0][1], 0.5, R - 0.7), "small blue", S(t1 - 0.6, t1 - 0.2, u));
    label("→ cache-c", V(CX, 0.4, 0), "tag amber", win(t1 + 1.6, t2, u));
    label("k", rp(KEYS[1][1], 0.5, R - 0.6), "small blue", S(t2 - 0.6, t2 - 0.2, u));
    label("past the last point → wrap to the first", V(CX, 0.4, 0), "tag violet", S(t2 + 1.4, t2 + 2.0, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    label("0°", rp(0, 0.4, R + 0.6), "small dim", S(0.4, 1.0, u));
    const sorted = VN.map((v, i) => `${v.a.toFixed(1).padStart(5)}°  ${v.n.slice(-1)}#${v.i}`);
    const lo = u >= t1 + 1.6 && u < t2 ? 0 : u >= t2 + 2.4 ? 0 : -1;
    panel("sorted (position, node)\n" + sorted.map((s, i) => s + (i === lo ? "  ←" : "")).join("\n") + (u >= lt(3) + (lt(4) - lt(3)) * 0.4 ? "\n\nempty ring → null\nlookup O(log V)" : ""),
      S(lt(1) - 0.2, lt(1) + 0.4, u), "teal");
    keyTag("First point ≥ hash, else wrap", S(t1 + 2.0, t1 + 2.8, u), "teal");
  } };
})();

// 3 · What moves: 10 nodes × 8 points, 40 keys; one node dies and only its keys move, spread over many survivors
const B3 = (() => {
  const g = new THREE.Group(); const R = 3.0, CX = 1.6;
  const rp = (a, y = 0.3, r = R) => { const t = a * Math.PI / 180; return V(CX + Math.sin(t) * r, y, -Math.cos(t) * r); };
  const rg = ring(R, C.glass, 0.05); rg.position.set(CX, 0.3, 0); g.add(rg);
  const PAL = [C.teal, C.violet, C.amber, C.blue, C.pink, C.green, C.red, C.grey, 0x5f9ea0, 0xb08850];
  setSeed(28); const P = []; for (let n = 0; n < 10; n++) for (let j = 0; j < 8; j++) P.push({ n, a: rnd() * 360 }); P.sort((p, q) => p.a - q.a);
  setSeed(128); const KA = Array.from({ length: 40 }, () => rnd() * 360);
  const own = (a, dead) => { const L = P.filter((p) => p.n !== dead); return (L.find((p) => p.a >= a) || L[0]).n; };
  const pts = P.map((p) => { const b = cell(PAL[p.n], 0.24, 0.24, 0.24, 0.55); b.position.copy(rp(p.a, 0.45)); g.add(b); return b; });
  const ks = KA.map((a) => { const s = sph(0.13, mat(C.grey, { e: C.grey, ei: 0.5 })); s.position.copy(rp(a, 0.3, R - 0.45)); g.add(s); return s; });
  const DEAD = 3; const moved = KA.map((a) => own(a, -1) !== own(a, DEAD)); const nMoved = moved.filter(Boolean).length;
  const heirs = new Set(KA.filter((a, i) => moved[i]).map((a) => own(a, DEAD)));
  const bar = (color) => { const b = box(0.9, 1, 0.9, glow(color, 0.5), 0.03); g.add(b); return b; };
  const bA = bar(C.teal), bB = bar(C.red);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(3.4, 11.5, 10.5), V(3.4, 0, -0.6)]], 0.3);
    setOpacity(rg, S(0.3, 0.9, u));
    const tD = lt(1) + 0.3, d = S(tD, tD + 0.4, u);
    pts.forEach((b, i) => { pop(b, S(0.4 + i * 0.012, 0.8 + i * 0.012, u) * (P[i].n === DEAD ? 1 - d : 1)); });
    ks.forEach((s, i) => { const a = own(KA[i], -1), b2 = own(KA[i], DEAD); const k = S(tD + 0.6, tD + 1.4, u);
      pop(s, S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 + (moved[i] ? Math.sin(Math.PI * k) * 0.8 : 0))); tint(s, colLerp(PAL[a], PAL[b2], k), 0.6); });
    fx("poof", rp(P.find((p) => p.n === DEAD).a, 0.6), u, tD, { size: 1.0 });   // one node dies
    // bars: share of keys that move (consistent hashing vs mod N)
    const bv = S(lt(2) - 0.2, lt(2) + 0.4, u);
    const hA = 2.6 * (nMoved / 40), hB = 2.6 * 0.9;
    bA.scale.set(1, Math.max(0.001, hA * bv), 1); bA.position.set(7.2, hA * bv / 2, 0); bA.visible = bv > 0.01;
    bB.scale.set(1, Math.max(0.001, hB * bv), 1); bB.position.set(8.6, hB * bv / 2, 0); bB.visible = bv > 0.01;
    label("10 nodes · 8 points each · 40 keys", V(CX, 0.4, 0), "small", win(lt(0) + 1.4, tD, u));
    label(`node 4 dies: ${nMoved} of 40 keys move`, V(CX, 0.4, 0), "tag amber", S(tD + 1.2, tD + 1.8, u));
    label(`ring: ${Math.round(nMoved / 40 * 100)}%`, V(7.2, hA + 0.5, 0), "small teal", bv);
    label("mod N 10 → 9: ~90%", V(8.6, hB + 0.5, 0), "small red", bv);
    label(`its keys go to ${heirs.size} different nodes`, V(CX, 0.4, 1.0), "tag teal", S(lt(3) + 0.8, lt(3) + 1.4, u));
    keyTag("A failure moves ~1/N of the keys", S(tD + 2.0, tD + 2.8, u), "teal");
  } };
})();

// 4 · Virtual nodes even out arcs; weight = more points; replicas on the next nodes clockwise (illustrative positions)
const B4 = (() => {
  const g = new THREE.Group(); const R = 3.2, CX = 0.6;
  const rp = (a, y = 0.3, r = R) => { const t = a * Math.PI / 180; return V(CX + Math.sin(t) * r, y, -Math.cos(t) * r); };
  const rg = ring(R, C.glass, 0.05); rg.position.set(CX, 0.3, 0); g.add(rg);
  const COL = [C.teal, C.violet, C.amber, C.blue];
  const ONE = [{ n: 0, a: 20 }, { n: 1, a: 60 }, { n: 2, a: 95 }, { n: 3, a: 300 }];
  setSeed(51); const MANY = []; for (let n = 0; n < 4; n++) for (let j = 0; j < 30; j++) MANY.push({ n, a: rnd() * 360 });
  setSeed(1); const W2 = MANY.concat(Array.from({ length: 30 }, () => ({ n: 3, a: rnd() * 360 })));
  const share = (L) => { const s = [...L].sort((p, q) => p.a - q.a); const out = [0, 0, 0, 0];
    s.forEach((p, i) => { const prev = i ? s[i - 1].a : s[s.length - 1].a - 360; out[p.n] += (p.a - prev) / 360; }); return out; };
  const S1 = share(ONE), S2 = share(MANY), S3 = share(W2);
  const big = ONE.map((p) => { const b = cell(COL[p.n], 0.5, 0.5, 0.5, 0.55); b.position.copy(rp(p.a, 0.5)); g.add(b); return b; });
  const small = W2.map((p) => { const b = cell(COL[p.n], 0.2, 0.2, 0.2, 0.55); b.position.copy(rp(p.a, 0.4)); g.add(b); return b; });
  const bars = COL.map((c) => { const b = box(0.7, 1, 0.7, glow(c, 0.5), 0.03); g.add(b); return b; });
  const key = sph(0.2, glow(C.white, 1.0)); g.add(key); const reps = [0, 1].map(() => { const r = sph(0.16, glow(C.pink, 1.0)); g.add(r); return r; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(CX + 3.4, 11, 10.5), V(CX + 3.4, 0, 0.4)]], 0.3);
    setOpacity(rg, S(0.3, 0.9, u));
    const tM = lt(1) + 0.3, tW = lt(2) + 0.4, m = S(tM, tM + 1.0, u), w = S(tW, tW + 1.0, u);
    big.forEach((b) => pop(b, S(0.4, 0.9, u) * (1 - m)));
    small.forEach((b, i) => pop(b, i < MANY.length ? S(tM + (i % 30) * 0.02, tM + 0.4 + (i % 30) * 0.02, u) : S(tW + (i % 30) * 0.02, tW + 0.4 + (i % 30) * 0.02, u)));
    const sh = [0, 1, 2, 3].map((i) => lerp(lerp(S1[i], S2[i], m), S3[i], w));
    bars.forEach((b, i) => { const h = 3.6 * sh[i]; b.scale.set(1, Math.max(0.001, h), 1); b.position.set(CX + 5.2 + i * 1.0, h / 2, -0.6); pop(b, S(0.6, 1.2, u)); b.scale.y = Math.max(0.001, h); });
    // replication: a key and copies on the next two distinct nodes clockwise
    const tR = lt(3) + (lt(4) - lt(3)) * 0.5, rv = S(tR, tR + 0.6, u);
    key.position.copy(rp(150, 0.6)); pop(key, rv);
    reps.forEach((r, j) => { r.position.copy(rp(150 + 14 + j * 22, 0.9)); pop(r, S(tR + 0.4 + j * 0.3, tR + 0.8 + j * 0.3, u)); });
    ["A", "B", "C", "D"].forEach((s, i) => label(`${s} ${Math.round(sh[i] * 100)}%`, V(CX + 5.2 + i * 1.0, 3.6 * sh[i] + 0.45, -0.6), "small", S(0.6, 1.2, u)));
    label("1 point each: uneven arcs", V(CX, 0.4, 0), "tag red", win(lt(0) + 2.0, tM + 0.4, u));
    label("many points each: arcs average out", V(CX, 0.4, 0), "tag teal", win(tM + 1.0, tW, u));
    label("D: 2× memory → 2× points → ~2× keys", V(CX, 0.4, 0), "tag blue", win(tW + 1.0, tR, u));
    label("copies on the next nodes clockwise", V(CX, 0.4, 0), "tag violet", rv);
    label("Dynamo · Cassandra · Riak · memcached clients", V(CX + 6.7, -0.6, 1.6), "small", S(lt(3) + 0.4, lt(3) + 1.0, u));
    keyTag("Share ∝ number of points", S(tW + 1.2, tW + 2.0, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 10, title: "Consistent hashing", color: C.teal,
  takeaway: "Next point clockwise, binary search, wrap, ~1/N moves, virtual nodes for balance.",
  beats: [
    { t: "The ring", scene: FILM[10] },
    { t: "The lookup, in code", scene: B2 },
    { t: "What moves", scene: B3 },
    { t: "Virtual nodes, weights", scene: B4 },
  ],
});
