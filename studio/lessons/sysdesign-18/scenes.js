// Lesson video sysdesign-18 · Latency vs throughput. Beat 1 reuses the film's latency scene; beats 2-4 cover nearest-rank
// percentiles vs the mean (the code problem), Little's law and the utilisation knee, and fan-out tail amplification.
import { THREE, C, S, V, lerp, clamp, win, box, mat, glow, rod, tube, setOpacity, tint, colLerp, label, keyTag, fx, camKeys, pop, cell, server, setSeed, rnd } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, legs, place, flow, mkPool } from "../../kits/sysdesign/kit.js";

// 2 · Nearest-rank percentiles; the mean hides the tail
const B2 = (() => {
  const g = new THREE.Group(); const VAL = [40, 1000, 10, 70, 30, 90, 20, 60, 80, 50], SORTED = [...VAL].sort((a, b) => a - b);
  const h = (v) => (v >= 1000 ? 4.8 : 0.3 + v * 0.035), bx = (i) => -4.5 + i * 1.05;
  const bars = VAL.map((v) => { const b = box(0.75, 1, 0.75, mat(C.blue, { e: C.blue, ei: 0.35 }), 0.05); g.add(b); return b; });
  const mean = rod(C.amber, 0.035, 0.9); mean.userData.set(V(-5.2, h(145), 0.5), V(5.4, h(145), 0.5)); g.add(mean);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.6, 6.5, 18.5), V(0.6, 2.4, 0)]], 0.4);
    const so = S(lt(1) + 0.4, lt(1) + 1.8, u);
    VAL.forEach((v, i) => { const b = bars[i], j = SORTED.indexOf(v), k = S(lt(0) + 2.0 + i * 0.15, lt(0) + 2.5 + i * 0.15, u);
      const H = Math.max(0.01, h(v) * k); b.scale.y = H; b.position.set(lerp(bx(i), bx(j), so), H / 2, 0); b.visible = k > 0.01;
      const mark = (j === 4 ? win(lt(2) + 0.2, lt(3), u) : 0) + (j === 8 ? win(lt(2) + 2.6, lt(3), u) : 0) + (j === 9 ? S(lt(2) + 4.8, lt(2) + 5.3, u) : 0);
      tint(b, colLerp(C.blue, j === 9 ? C.red : C.teal, clamp(mark)), 0.4); });
    setOpacity(mean, S(lt(3) + 0.3, lt(3) + 0.9, u));
    fx("spark", V(bx(9), h(1000) + 0.2, 0), u, lt(2) + 4.8, { size: 1.0 });          // the rank lands on the slow request
    // labels
    VAL.forEach((v, i) => { const j = SORTED.indexOf(v); label(String(v), V(lerp(bx(i), bx(j), so), h(v) + 0.45, 0), "num s", S(lt(0) + 2.2 + i * 0.15, lt(0) + 2.7 + i * 0.15, u)); });
    SORTED.forEach((v, j) => label(String(j + 1), V(bx(j), -0.45, 0.8), "small dim", so));
    label("rank", V(bx(0) - 1.1, -0.45, 0.8), "small dim", so);
    label("rank = ⌈p × n / 100⌉", V(-3.0, 4.6, 0), "code violet", S(lt(1) + 2.0, lt(1) + 2.7, u));
    label("p50 → rank 5 = 50", V(bx(4), h(50) + 1.2, 0), "tag teal", win(lt(2) + 0.2, lt(3) + 0.2, u));
    label("p90 → rank 9 = 90", V(bx(8) - 0.6, h(90) + 1.2, 0), "tag teal", win(lt(2) + 2.6, lt(3) + 0.2, u));
    label("p99 → ⌈9.9⌉ = rank 10 = 1000", V(bx(9) + 2.7, h(1000) - 1.0, 0), "tag red", S(lt(2) + 4.8, lt(2) + 5.4, u));
    label("mean = 145 · nobody's latency", V(-2.6, h(145) + 0.5, 0.5), "tag amber", S(lt(3) + 0.6, lt(3) + 1.2, u));
    label("report p50 · p95 · p99 · max", V(-2.6, 3.6, 0), "code teal", S(lt(4) + 0.4, lt(4) + 1.0, u));
    keyTag("Watch the tail, not the mean", S(lt(3) + 2.6, lt(3) + 3.4, u), "amber");
  } };
})();

// 3 · Little's law (L = λ × W) and the utilisation knee
const B3 = (() => {
  const g = new THREE.Group(); const X0 = -7.0, X1 = -0.6, PY = 1.1;
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, X1 - X0, 32, 1, true), mat(C.glass, { op: 0.14 })); pipe.material.side = THREE.DoubleSide; pipe.rotation.z = Math.PI / 2; pipe.position.set((X0 + X1) / 2, PY, 0); g.add(pipe);
  const pool = mkPool(g, 14, C.blue, 0.28);
  // the knee: latency ∝ 1 / (1 − utilisation), drawn on the right
  const gx = (r) => 1.4 + r * 7.0, gy = (r) => 0.25 + Math.min(4.6, 0.35 / (1 - r));
  const pts = []; for (let r = 0; r <= 0.93; r += 0.03) pts.push(V(gx(r), gy(r), -0.5));
  const curve = tube(pts, 0.06, C.amber); g.add(curve); const NI = curve.geometry.index.count;
  const axX = rod(C.grey, 0.03, 0.4), axY = rod(C.grey, 0.03, 0.4); axX.userData.set(V(gx(0), 0.05, -0.5), V(gx(1), 0.05, -0.5)); axY.userData.set(V(gx(0), 0.05, -0.5), V(gx(0), 5.2, -0.5)); g.add(axX, axY);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), glow(C.red, 1.0)); g.add(dot);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-3.8, 6.5, 14.5), V(-3.8, 1.3, 0)], [lt(3) - 0.4, V(1.4, 7.5, 17.5), V(1.4, 1.8, 0), 2.2]], 0.4);
    flow(pool, u, { t0: lt(0) + 1.0, gap: 0.32, dur: 3.2, path: (e, k) => V(lerp(X0 - 0.6, X1 + 0.6, k), PY, 0) });
    const gr = S(lt(3) - 0.2, lt(3) + 0.6, u); [axX, axY].forEach((a) => setOpacity(a, gr));
    const rev = S(lt(3) + 0.6, lt(3) + 4.0, u); curve.geometry.setDrawRange(0, Math.floor(NI * rev / 6) * 6); curve.visible = rev > 0.01;
    const r = lerp(0.3, 0.93, S(lt(3) + 0.8, lt(3) + 4.2, u)); dot.position.set(gx(r), gy(r), -0.3); pop(dot, rev);
    // labels
    label("in flight ≈ 100   (each dot ≈ 10)", V((X0 + X1) / 2, 2.6, 0), "code", S(lt(1) + 0.6, lt(1) + 1.2, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("in: 2,000/s", V(X0 - 0.2, 0.0, 1.0), "small blue", S(lt(1) + 0.2, lt(1) + 0.8, u)); label("each inside 50 ms", V(X1 - 0.6, 0.0, 1.0), "small", S(lt(1) + 0.8, lt(1) + 1.4, u));
    label("L = λ × W = 2,000 × 0.05 = 100", V((X0 + X1) / 2, 3.6, 0), "tag teal", S(lt(1) + 2.6, lt(1) + 3.2, u));
    label("≈ 100 threads / connections at peak", V((X0 + X1) / 2, -1.0, 1.4), "small teal", S(lt(2) + 0.3, lt(2) + 0.9, u));
    label("utilisation →", V(gx(0.8), -0.5, 0.2), "small dim", gr); label("latency", V(gx(0) - 0.9, 5.0, -0.5), "small dim", gr);
    label(`${Math.round(r * 100)}%`, dot.position.clone().add(V(0.7, 0.3, 0)), "num s", rev);
    label("knee: ~70–80%", V(gx(0.75), gy(0.75) + 1.2, -0.5), "tag red", S(lt(3) + 3.0, lt(3) + 3.6, u));
    keyTag("L = λ × W", S(lt(1) + 3.2, lt(1) + 4.0, u), "teal");
  } };
})();

// 4 · Fan-out: 100 backends, each slow 1% of the time; most pages hit someone's tail
const B4 = (() => {
  const g = new THREE.Group(); const GX = (i) => 1.2 + (i % 10) * 0.75, GZ = (i) => -3.4 + Math.floor(i / 10) * 0.75;
  const page = server(C.violet, 1.1, 1.6, 1.1); page.position.set(-5.6, 0, 0); g.add(page);
  const be = Array.from({ length: 100 }, (_, i) => { const c = cell(C.teal, 0.5, 0.4, 0.5, 0.35); c.position.set(GX(i), 0.2, GZ(i)); g.add(c); return c; });
  const pages = Array.from({ length: 10 }, (_, i) => { const c = cell(C.teal, 0.55, 0.75, 0.2, 0.4); c.position.set(-8.6 + i * 0.75, 0.4, 3.6); g.add(c); return c; });
  // ten simulated page loads: which backend (if any) is slow; 6 of 10 hit at least one slow backend (≈ 63%)
  const SLOW = [[17], [], [42, 88], [5], [], [63], [], [71], [29], []];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.2, 10, 15.5), V(-1.2, 0.4, 0)]], 0.4);
    be.forEach((c, i) => pop(c, S(lt(0) + 1.4 + (i % 10) * 0.05 + Math.floor(i / 10) * 0.05, lt(0) + 1.9 + (i % 10) * 0.05 + Math.floor(i / 10) * 0.05, u)));
    // page loads, one every 0.8 s, from line 3 on
    const tp = lt(3) + 0.3, gp = 0.8; const n = clamp(Math.floor((u - tp) / gp) + 1, 0, 10);
    const cur = n > 0 ? n - 1 : -1;
    be.forEach((c, i) => tint(c, colLerp(C.teal, C.red, (lt(1) < u && u < lt(3) && i === 37 ? win(lt(1) + 0.4, lt(3), u, 0.3) : 0) + (cur >= 0 && SLOW[cur].includes(i) ? 1 : 0)), 0.4));
    pages.forEach((c, i) => { pop(c, i < n ? 1 : 0); tint(c, SLOW[i].length ? C.red : C.teal, 0.4); });
    fx("ring", V(GX(45), 0.3, GZ(45)), u, lt(0) + 2.4, { flat: 0.4, pal: "arcane", size: 1.6 });   // one page fans out to 100 calls
    // labels
    label("page", V(-5.6, 2.2, 0), "small violet", S(0.4, 1.0, u)); label("100 backends", V(4.6, 0.9, -4.4), "small teal", S(lt(0) + 1.6, lt(0) + 2.2, u));
    label("waits for the slowest", V(-5.6, 3.0, 0), "tag violet", S(lt(0) + 3.4, lt(0) + 4.0, u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    label("each: slow 1% of the time", V(4.6, 0.3, 4.3), "tag amber", win(lt(1) + 0.4, lt(2) + 0.6, u));
    label("all fast: 0.99¹⁰⁰ ≈ 37%", V(4.6, 0.3, 4.3), "tag teal", win(lt(2) + 1.0, lt(3) + 0.2, u));
    label(`slow pages: ${pages.filter((_, i) => i < n && SLOW[i].length).length} of ${n}`, V(-5.2, 1.6, 3.6), "code red", S(tp + 0.2, tp + 0.6, u));
    label("≈ 63% slow", V(4.6, 0.3, 4.3), "tag red", S(lt(3) + 3.2, lt(3) + 3.8, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.3, u)));
    label("timeouts · hedged requests · fewer calls", V(4.6, 0.3, 4.3), "code teal", S(lt(4) + 0.6, lt(4) + 1.3, u));
    label("cost: extra load, complexity", V(-5.6, 3.2, 0), "small amber", S(lt(4) + 5.0, lt(4) + 5.6, u));
    keyTag("Fan-out makes the tail common", S(lt(3) + 4.0, lt(3) + 4.8, u), "amber");
  } };
})();

lessonRun({
  course: "System design", n: 18, title: "Latency vs throughput", color: C.violet,
  takeaway: "Measure tails by rank, size with Little's law, and expect fan-out to find the p99.",
  beats: [
    { t: "Two different numbers", scene: FILM[18] },
    { t: "Percentiles by rank", scene: B2 },
    { t: "Little's law and load", scene: B3 },
    { t: "Fan-out finds the tail", scene: B4 },
  ],
});
