// Lesson video sysdesign-15 · Rate limiting. Beat 1 reuses the film's token-bucket scene; beats 2-4 cover the lazy-refill
// token bucket step by step (the code problem), fixed vs sliding windows and the leaky bucket, and 429 + distributed limits.
import { THREE, C, S, V, lerp, clamp, win, box, mat, glow, cyl, glassBox, setOpacity, tint, colLerp, label, keyTag, fx, camKeys, pop, cell, server, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, legs, place, user, hop, ring, hurt } from "../../kits/sysdesign/kit.js";

const pk = (g, color, s = 0.3) => { const p = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), glow(color, 1.1)); p.visible = false; g.add(p); return p; };
function bucketMesh(g, x, z) {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.05, 2.1, 40, 1, true), mat(C.glass, { op: 0.16, r: 0.2 })); b.material.side = THREE.DoubleSide; b.position.set(x, 1.05, z); g.add(b);
  const r = ring(1.25, C.glass, 0.04); r.position.set(x, 2.1, z); g.add(r);
  return [b, r];
}

// 2 · Token bucket step by step: capacity 2, refill 1/s, lazy refill on each request
const B2 = (() => {
  const g = new THREE.Group(); const BX = 0, BZ = -1.0;
  const parts = bucketMesh(g, BX, BZ);
  const coins = Array.from({ length: 10 }, (_, i) => { const c = cyl(0.55, 0.17, glow(C.amber, 0.6)); c.position.set(BX, 0.12 + i * 0.2, BZ); g.add(c); return c; });
  const us = user(C.blue); us.position.set(-7.2, 0, 1.2); g.add(us);
  const sv = server(C.teal, 1, 1.6, 1); sv.position.set(6.4, 0, 1.2); g.add(sv);
  const P = Array.from({ length: 5 }, () => pk(g, C.blue));
  const U = V(-7.2, 1.0, 1.2), G = V(-1.9, 1.0, 1.2), SV = V(5.8, 1.0, 1.2);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.4, 7.5, 15.5), V(-0.4, 1.2, 0)]], 0.4);
    // request times and outcomes, in story order
    const R = [[lt(2) + 0.4, true], [lt(2) + 1.0, true], [lt(2) + 1.6, false], [lt(3) + 3.2, false], [lt(4) + 0.6, true]];
    const big = S(lt(6) - 0.3, lt(6) + 0.3, u);
    // tokens over story time
    let tok = 2;
    R.slice(0, 3).forEach(([t, ok]) => { if (u > t && ok) tok -= 1; });
    if (u > lt(3) - 0.2) tok = 0.999 * clamp((u - lt(3) - 0.2) / 2.0);
    if (u > lt(4) + 0.1) tok = u > R[4][0] + 1.0 ? 0 : 1;
    const full = S(lt(1) + 0.8, lt(1) + 1.4, u);
    coins.forEach((c, i) => {
      if (big > 0.5) { pop(c, S(lt(6) + 0.3 + i * 0.08, lt(6) + 0.6 + i * 0.08, u)); c.scale.y = 1; tint(c, C.amber); return; }
      const f = clamp(tok - i); c.visible = i < 2 && f > 0.01 && full > 0.01; c.scale.set(full, Math.max(0.01, f), full); c.position.y = 0.04 + i * 0.2 + 0.085 * f;
      tint(c, colLerp(C.amber, C.grey, f < 1 ? 0.6 : 0));
    });
    // requests
    P.forEach((p, i) => { const [t, ok] = R[i];
      let r = null;
      if (u >= t - 1.0 && u < t) r = { p: U.clone().lerp(G, clamp((u - t + 1.0) / 1.0)) };
      else if (u >= t && u < t + 1.0) r = { p: ok ? G.clone().lerp(SV, clamp(u - t)) : hop(G, V(-4.8, 1.0, 2.2), clamp(u - t), 0.8) };
      place(p, big > 0.5 ? null : r); tint(p, u < t ? C.blue : ok ? C.teal : C.red);
      if (r && u >= t && !ok) label("429", p.position.clone().add(V(0, 0.5, 0)), "small red", 1 - S(t + 0.6, t + 1.0, u)); });
    fx("boom", G, u, R[2][0], { size: 0.9 });                                       // the third request is rejected
    // labels
    const ms = u < lt(3) - 0.2 ? 0 : u < lt(4) + 0.1 ? Math.round(999 * clamp((u - lt(3) - 0.2) / 2.0)) : 1000;
    label(`t = ${ms} ms`, V(-4.6, 3.2, 0), "code", S(lt(1) + 0.8, lt(1) + 1.4, u) * (1 - big));
    label(`tokens: ${tok === Math.floor(tok) ? tok : tok.toFixed(3)} / 2`, V(BX, 3.0, BZ), "code amber", S(lt(1) + 0.8, lt(1) + 1.4, u) * (1 - big));
    label("capacity = burst · refill = steady rate", V(BX, 4.4, BZ), "tag violet", S(lt(0) + 1.4, lt(0) + 2.1, u) * (1 - S(lt(5) - 0.3, lt(5), u)));
    label("new key → full bucket", V(BX + 2.8, 0.6, BZ - 0.6), "small", win(lt(1) + 1.6, lt(2) + 0.3, u));
    label("0.999 < 1 → 429", V(-3.4, 2.3, 1.2), "tag red", win(lt(3) + 3.6, lt(4), u));
    label("1.000 → pass", V(1.8, 2.3, 1.2), "tag teal", win(R[4][0] + 0.2, lt(5), u));
    label("tokens = min(cap, tokens + Δt × rate)  then spend 1 if ≥ 1", V(0, 4.4, BZ), "code teal", S(lt(5) + 0.4, lt(5) + 1.1, u) * (1 - big));
    label("capacity 10 · idle 60 s → 10 tokens, not 60", V(0, 4.4, BZ), "code amber", S(lt(6) + 1.0, lt(6) + 1.6, u));
    keyTag("Burst = capacity · rate = refill", S(lt(2) + 2.6, lt(2) + 3.4, u), "teal");
  } };
})();

// 3 · Fixed windows double at the edge; a sliding window does not; a leaky bucket smooths
const B3 = (() => {
  const g = new THREE.Group();
  const w0 = box(6, 0.08, 2.4, mat(C.blue, { op: 0.25 }), 0.02), w1 = box(6, 0.08, 2.4, mat(C.violet, { op: 0.25 }), 0.02);
  w0.position.set(-3.2, 0.04, 0); w1.position.set(2.8, 0.04, 0); g.add(w0, w1);
  const colA = Array.from({ length: 10 }, (_, i) => { const c = cell(C.amber, 0.45, 0.3, 0.45, 0.4); c.position.set(-0.45, 0.2 + i * 0.33, 0); g.add(c); return c; });
  const colB = Array.from({ length: 10 }, (_, i) => { const c = cell(C.amber, 0.45, 0.3, 0.45, 0.4); c.position.set(0.15, 0.2 + i * 0.33, 0); g.add(c); return c; });
  const slide = glassBox(6.0, 3.8, 2.6, C.teal, 0.08); g.add(slide);
  const lk = new THREE.Group(); g.add(lk); const lb = bucketMesh(lk, 6.0, 0);
  const drops = Array.from({ length: 6 }, () => pk(lk, C.amber, 0.28));
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.6, 8, 16.5), V(0.6, 1.4, 0)]], 0.4);
    const lw = S(lt(4) - 0.3, lt(4) + 0.3, u), mainA = 1 - lw * 0.8;
    pop(w0, S(0.4, 0.9, u)); pop(w1, S(0.6, 1.1, u)); setOpacity(w0, mainA); setOpacity(w1, mainA);
    colA.forEach((c, i) => pop(c, S(lt(1) + 1.6 + i * 0.05, lt(1) + 1.9 + i * 0.05, u) * (1 - lw)));
    const sl = S(lt(3) + 0.4, lt(3) + 1.4, u), rej = S(lt(3) + 1.6, lt(3) + 2.4, u);
    colB.forEach((c, i) => { pop(c, S(lt(1) + 3.4 + i * 0.05, lt(1) + 3.7 + i * 0.05, u) * (1 - lw)); tint(c, colLerp(C.amber, C.red, rej), 0.45); c.position.set(0.15 + rej * 1.0, 0.2 + i * 0.33 - rej * 0.2, rej * 1.5); if (rej > 0) c.scale.setScalar(Math.max(0.001, 1 - rej * 0.7)); });
    slide.position.set(lerp(-9, -2.2, sl) + 0.0, 1.9, 0); setOpacity(slide, sl * (1 - lw));
    fx("fire", V(-0.15, 0.4, 0.3), u, lt(2) + 0.3, { until: lt(3) + 1.6, w: 18 });   // 200 requests in 2 seconds: an overload at the edge
    // leaky bucket: a burst in, a steady stream out
    setOpacity(lk, lw); lk.visible = lw > 0.01;
    drops.forEach((p, i) => { const tin = lt(4) + 1.0 + i * 0.12, tout = lt(4) + 2.2 + i * 0.7;
      let pos = null; if (u >= tin && u < tin + 0.6) pos = V(3.6, 2.8, 0).lerp(V(6.0, 1.0 + i * 0.12, 0), (u - tin) / 0.6); else if (u >= tin + 0.6 && u < tout) pos = V(6.0, 0.4 + (5 - i) * 0.0 + i * 0.25, 0); else if (u >= tout && u < tout + 1.2) pos = V(6.0, 0.3, 0).lerp(V(9.4, 0.3, 0), (u - tout) / 1.2);
      place(p, lw > 0.5 && pos ? { p: pos } : null); });
    // labels
    label("minute 0:00–1:00", V(-3.2, -0.5, 1.6), "small", S(0.4, 1.0, u) * mainA); label("minute 1:00–2:00", V(2.8, -0.5, 1.6), "small", S(0.6, 1.2, u) * mainA);
    label("limit 100 / window", V(0, 4.6, 0), "code", S(lt(1) + 0.2, lt(1) + 0.8, u) * (1 - lw));
    label("100 at 0:59", V(-2.4, 3.2, 0), "small amber", S(lt(1) + 1.8, lt(1) + 2.4, u) * (1 - lw)); label("100 at 1:00", V(2.6, 3.2, 0), "small amber", S(lt(1) + 3.6, lt(1) + 4.2, u) * (1 - lw));
    label("100 ✓", V(-3.2, 0.6, 1.4), "code teal", S(lt(2) + 0.2, lt(2) + 0.7, u) * (1 - lw)); label("100 ✓", V(2.8, 0.6, 1.4), "code teal", S(lt(2) + 0.4, lt(2) + 0.9, u) * (1 - sl));
    label("200 in 2 seconds ✗", V(-0.15, 4.0, 0), "tag red", win(lt(2) + 0.8, lt(3) + 0.6, u));
    label("sliding: last 60 s from now", V(-2.2, 4.0, 0), "tag teal", S(lt(3) + 1.0, lt(3) + 1.6, u) * (1 - lw));
    label("second 100 → 429", V(2.4, 1.6, 1.6), "small red", S(lt(3) + 2.2, lt(3) + 2.8, u) * (1 - lw));
    label("leaky bucket: burst in, steady rate out", V(6.0, 3.6, 0), "tag violet", S(lt(4) + 0.6, lt(4) + 1.2, u));
    keyTag("Fixed windows: 2× burst at the edge", S(lt(2) + 1.4, lt(2) + 2.2, u), "amber");
  } };
})();

// 4 · 429 + Retry-After, keys, the gateway, and one limit shared by 20 nodes
const B4 = (() => {
  const g = new THREE.Group(); const NX = [-6.4, -5.1, -3.8, -2.5, -1.2];
  const cu = user(C.blue); cu.position.set(-9.2, 0, 1.4); g.add(cu);
  const gws = NX.map((x) => { const s = server(C.violet, 0.9, 1.3, 0.9); s.position.set(x, 0, 0); g.add(s); return s; });
  const rd = dbCyl(C.red, 0.9, 1.5); rd.position.set(2.2, 0, 0); g.add(rd);
  const be = server(C.teal, 1.1, 1.8, 1.1); be.position.set(7.0, 0, 0); g.add(be);
  const r0 = pk(g, C.blue), inc = NX.map(() => pk(g, C.violet, 0.24));
  const CU = V(-9.2, 1.1, 1.4), GW = (i) => V(NX[i], 1.6, 0), RD = V(2.2, 1.7, 0);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.6, 9, 18), V(-0.6, 1.0, 0)]], 0.4);
    const t0 = lt(0) + 0.5; const r = legs(u, t0, [[1.0, CU, GW(2)], [1.0, GW(2), CU]]); place(r0, r); if (r) tint(r0, r.i ? C.red : C.blue);
    const shared = S(lt(3) - 0.2, lt(3) + 0.4, u);
    pop(rd, shared);
    inc.forEach((p, i) => { const tt = lt(3) + 0.6 + i * 0.35; place(p, legs(u, tt, [[0.9, GW(i).clone().add(V(0, 0.4, 0)), RD]])); });
    const count = 729 + Math.min(5, Math.max(0, Math.floor((u - lt(3) - 1.5) / 0.35) + 1)) * (u > lt(3) + 1.5 ? 1 : 0);
    // labels
    label("429 Too Many Requests · Retry-After: 2", V(-6.0, 3.0, 0), "code red", win(t0 + 1.0, lt(1) + 0.2, u));
    label("not 500: errors invite retries", V(-6.0, 2.1, 0), "small red", win(lt(0) + 4.0, lt(1) + 0.2, u));
    label("key: API key · user · IP", V(-3.8, 3.4, 0), "tag violet", win(lt(1) + 0.4, lt(2), u));
    label("limit at the gateway, before the expensive backend", V(1.8, 3.6, 0), "tag teal", win(lt(1) + 2.6, lt(2), u));
    label("gateway × 20", V(-3.8, -0.6, 1.2), "small violet", S(0.4, 1.0, u)); label("backend", V(7.0, -0.6, 1.0), "small", S(0.4, 1.0, u));
    const alone = win(lt(2) + 0.6, lt(3) + 0.2, u);
    NX.forEach((x, i) => label("1,000", V(x, 2.2, 0), "small red", alone));
    label("alone: 20 × 1,000 = 20,000/s ✗", V(-3.8, 3.4, 0), "tag red", alone);
    label("Redis", V(2.2, -0.6, 1.2), "small red", shared);
    label(`rl:key42:12:00 → ${count}`, V(2.2, 2.7, 0), "code", shared * (1 - S(lt(4) - 0.2, lt(4) + 0.2, u)));
    label("INCR + EXPIRE, atomic (or Lua)", V(2.2, 3.6, 0), "tag teal", S(lt(3) + 2.4, lt(3) + 3.0, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.2, u)));
    NX.forEach((x, i) => label("50/s", V(x, 2.2, 0), "small teal", S(lt(4) + 0.6 + i * 0.1, lt(4) + 1.0 + i * 0.1, u)));
    label("Redis down: fail open or fail closed?", V(2.2, 3.6, 0), "tag amber", S(lt(4) + 4.4, lt(4) + 5.0, u));
    keyTag("Share one atomic counter per key", S(lt(3) + 3.2, lt(3) + 4.0, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 15, title: "Rate limiting", color: C.violet,
  takeaway: "Capacity is the burst, refill the rate; answer 429 and count atomically across nodes.",
  beats: [
    { t: "Token bucket", scene: FILM[15] },
    { t: "Burst and refill", scene: B2 },
    { t: "Windows and edges", scene: B3 },
    { t: "429 and shared limits", scene: B4 },
  ],
});
