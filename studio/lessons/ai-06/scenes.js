// Lesson video ai-06 · Approximate nearest neighbour search. Beat 1 reuses the film's scene 6 (O(n) vs the HNSW layered
// walk); beats 2-5 cover best-first search with ef (the code problem, traced on its own example), recall@k and the HNSW
// knobs, IVF with nlist / nprobe, and memory + product quantization. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, sph, cell, rod, setOpacity, pop, tint, colLerp, label, screenLabel,
  keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, ring } from "../../kits/ai/kit.js";

const RIG = (u, p = V(0, 3.2, 17), l = V(0, 2.6, 0)) => camKeys(u, [[0, p, l]], 0.3);

// 2 · Best-first search: candidates + ef results; stop when the best candidate is worse than the worst result
const B2 = (() => {
  const g = new THREE.Group(); const NX = (i) => -0.4 + i * 1.5, NY = 2.2;
  const nodes = [0, 1, 2, 3, 4, 5].map(() => { const s = sph(0.32, glow(C.blue, 0.8)); g.add(s); return s; });
  const edges = [0, 1, 2, 3, 4].map((i) => { const r = rod(C.blue, 0.03, 0.4); r.userData.set(V(NX(i), NY, 0), V(NX(i + 1), NY, 0)); g.add(r); return r; });
  const rings = nodes.map(() => { const r = ring(0.5, C.teal, 0.04); g.add(r); return r; });
  const q = box(0.4, 0.4, 0.4, glow(C.amber, 1.0), 0.05); q.rotation.z = 0.78; g.add(q);
  // the ef = 1 trace (the problem's first example): after each step, C, R, evaluations
  const TR = [["[0]", "[0]", 1, [0]], ["[1]", "[1]", 2, [1]], ["[2]", "[2]", 3, [2]], ["[3]", "[3]", 4, [3]], ["[4]", "[4]", 5, [4]], ["[ ]", "[4]", 6, [4]]];
  return { group: g, update(u, lt) {
    RIG(u);
    const on = S(lt(0) + 0.6, lt(0) + 1.2, u);
    nodes.forEach((s, i) => { s.position.set(NX(i), NY, 0); pop(s, S(lt(0) + 0.6 + i * 0.1, lt(0) + 1.0 + i * 0.1, u)); });
    edges.forEach((e) => setOpacity(e, on));
    q.position.set(NX(4), NY + 1.3, 0); pop(q, S(lt(0) + 1.2, lt(0) + 1.6, u));
    const t0 = lt(2) + 3.0, dt = 0.55; const st = Math.max(-1, Math.min(5, Math.floor((u - t0) / dt)));
    const beam = S(lt(3) + 0.8, lt(3) + 1.6, u);
    nodes.forEach((s, i) => { const vis = st >= 0 && i <= Math.min(st + (st >= 4 ? 1 : 0), 5) && (i <= st || (st >= 4 && i === 5));
      const inR = st >= 0 && TR[st][3].includes(i);
      tint(s, inR ? C.teal : vis ? (i === 5 ? C.red : C.violet) : C.blue, 0.8); });
    rings.forEach((r, i) => { r.position.set(NX(i), NY, 0); const inR = st >= 0 && TR[st][3].includes(i) ? 1 : 0; const b3 = [3, 4, 5].includes(i) ? beam : 0;
      setOpacity(r, Math.max(inR * (1 - beam), b3)); });
    // panels: the rules, then the live trace
    const code = "visited = {entry}; C = [entry]; R = [entry]\nwhile C:\n  c = closest(C)\n  if c farther than farthest(R): stop\n  for e in neighbours(c), not visited:\n    evals += 1\n    if len(R) < ef or e closer than worst(R):\n      add e to C and R; trim R to ef";
    screenLabel(code, 110, 300, "panel", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    const s = Math.max(0, st), tr = TR[s];
    screenLabel(`ef = 1, query = 4\nC: ${tr[0]}\nR: ${tr[1]}\nevaluations: ${tr[2]}`, 110, 300, "panel teal", S(lt(2) + 0.2, lt(2) + 0.8, u) * (1 - S(lt(3) + 0.6, lt(3) + 1.0, u)));
    screenLabel("ef = 3, k = 2\nR: [3, 4, 5] → return [4, 3]\nevaluations: 6", 110, 300, "panel violet", S(lt(3) + 1.0, lt(3) + 1.6, u));
    nodes.forEach((n, i) => label(String(i), V(NX(i), NY - 0.75, 0), "num s", n.scale.x));
    label("query: 4", q.position.clone().add(V(0, 0.6, 0)), "small amber", q.scale.x);
    label("candidates · results (≤ ef)", V(3.4, 4.8, 0), "tag violet", win(lt(0) + 1.6, lt(1) + 0.2, u, 0.3));
    label("best candidate worse than worst result → stop", V(3.4, 4.8, 0), "tag amber", win(lt(1) + 0.4, lt(1) + 4.0, u, 0.3));
    label("1 neighbour checked = 1 distance computation", V(3.4, 4.8, 0), "tag blue", win(lt(1) + 4.2, lt(2) + 0.2, u, 0.3));
    label("5 checked, not closer → not kept", V(NX(5), NY + 1.0, 0), "small red", st >= 5 ? win(t0 + 5 * dt, lt(3) + 0.8, u, 0.3) : 0);
    label("wider beam: more checks, fewer misses", V(3.4, 4.8, 0), "tag teal", S(lt(3) + 1.6, lt(3) + 2.2, u));
    fx("sparkle", V(NX(4), NY, 0.4), u, t0 + 4 * dt + 0.2, { pal: "teal", size: 1.0 });
    keyTag("ef: the recall vs cost knob", S(lt(3) + 2.2, lt(3) + 3.0, u), "violet");
  } };
})();

// 3 · Measuring recall: recall@10 against exact search; efSearch raises recall and latency; M, efConstruction, memory
const B3 = (() => {
  const g = new THREE.Group();
  const EX = [12, 7, 31, 4, 19, 26, 8, 40, 2, 15], AN = [12, 7, 31, 4, 19, 26, 8, 40, 33, 51];
  const X = (i) => -0.6 + i * 0.86;
  const er = EX.map(() => { const c = cell(C.blue, 0.74, 0.6, 0.4, 0.35); g.add(c); return c; }), ar = AN.map(() => { const c = cell(C.violet, 0.74, 0.6, 0.4, 0.35); g.add(c); return c; });
  const EF = [16, 32, 64, 128], RC = [0.7, 0.82, 0.93, 0.97], LT = [0.5, 0.8, 1.4, 2.6];   // illustrative shape only
  const lat = EF.map(() => { const b = box(0.7, 1, 0.5, mat(C.amber, { e: C.amber, ei: 0.4, op: 0.8 }), 0.04); g.add(b); return b; });
  const dots = EF.map(() => { const s = sph(0.17, glow(C.teal, 1.0)); g.add(s); return s; });
  const tgt = box(7.0, 0.04, 0.04, glow(C.teal, 0.8), 0.01); g.add(tgt);
  const CX = (i) => 0.6 + i * 1.9, CY = (r) => 0.2 + (r - 0.6) * 9;
  return { group: g, update(u, lt) {
    RIG(u);
    const out = S(lt(1) + 1.6, lt(1) + 2.2, u);
    er.forEach((c, i) => { c.position.set(X(i), 5.0, 0); pop(c, S(lt(0) + 0.6 + i * 0.08, lt(0) + 1.0 + i * 0.08, u) * (1 - out)); });
    ar.forEach((c, i) => { c.position.set(X(i), 3.9, 0); pop(c, S(lt(0) + 2.4 + i * 0.08, lt(0) + 2.8 + i * 0.08, u) * (1 - out));
      tint(c, colLerp(C.violet, EX.includes(AN[i]) ? C.teal : C.red, S(lt(0) + 4.0 + i * 0.15, lt(0) + 4.4 + i * 0.15, u)), 0.4); });
    // efSearch sweep (illustrative shape: recall rises, latency rises)
    const on = S(lt(1) + 1.8, lt(1) + 2.4, u);
    EF.forEach((e, i) => { const k = S(lt(1) + 2.6 + i * 0.5, lt(1) + 3.1 + i * 0.5, u) * on; const h = LT[i] * k;
      lat[i].scale.y = Math.max(0.001, h); lat[i].position.set(CX(i), 0.1 + h / 2, -0.3); lat[i].visible = h > 0.01;
      dots[i].position.set(CX(i), CY(RC[i]), 0.2); pop(dots[i], k); });
    tgt.position.set(3.4, CY(0.95), 0); setOpacity(tgt, S(lt(1) + 2.0, lt(1) + 2.6, u) * on);
    // labels
    er.forEach((c, i) => label(String(EX[i]), c.position.clone().add(V(0, 0, 0.3)), "small", c.visible ? c.scale.x : 0));
    ar.forEach((c, i) => label(String(AN[i]), c.position.clone().add(V(0, 0, 0.3)), "small", c.visible ? c.scale.x : 0));
    label("exact top 10 · ground truth", V(X(4.5), 5.8, 0), "tag blue", S(lt(0) + 1.2, lt(0) + 1.8, u) * (1 - out));
    label("index top 10", V(X(-1.6), 3.9, 0), "small violet", S(lt(0) + 2.6, lt(0) + 3.1, u) * (1 - out));
    label("recall@10 = 8 / 10 = 0.8", V(X(4.5), 2.8, 0), "code teal", S(lt(0) + 6.4, lt(0) + 7.0, u) * (1 - out));
    label("approximate by design · not a bug", V(X(4.5), 2.0, 0), "tag amber", S(lt(1) + 0.2, lt(1) + 0.8, u) * (1 - out));
    EF.forEach((e, i) => label(`ef ${e}`, V(CX(i), -0.4, 0.3), "small", dots[i].scale.x));
    label("0.82", V(CX(1) + 0.5, CY(0.82), 0.3), "small teal", dots[1].scale.x);
    label("target 0.95", V(7.6, CY(0.95), 0), "small teal", S(lt(1) + 2.0, lt(1) + 2.6, u) * on);
    label("recall ↑", V(-0.8, 4.2, 0), "tag teal", S(lt(1) + 4.6, lt(1) + 5.2, u));
    label("latency ↑", V(-0.8, 1.2, 0), "tag amber", S(lt(1) + 5.0, lt(1) + 5.6, u));
    label("illustrative curve", V(3.4, 5.6, 0), "small dim", S(lt(1) + 2.6, lt(1) + 3.2, u));
    screenLabel("build:  M = links per node\n        efConstruction = graph quality\nquery:  efSearch = beam width\nmemory: full vectors + links", 110, 300, "panel violet", S(lt(2) + 0.4, lt(2) + 1.0, u));
    keyTag("efSearch ↑: recall ↑, latency ↑", S(lt(1) + 5.4, lt(1) + 6.2, u), "amber");
  } };
})();

// 4 · IVF: k-means centroids (nlist = 8, trained at build); a query scans its nprobe nearest clusters
const B4 = (() => {
  const g = new THREE.Group();
  const CEN = [[0.8, 1.6], [3.0, 1.6], [5.2, 1.6], [7.4, 1.6], [0.8, 4.3], [3.0, 4.3], [5.2, 4.3], [7.4, 4.3]].map(([x, y]) => V(x, y, 0));
  const OFF = [[0.5, 0.3], [-0.4, 0.5], [0.3, -0.5], [-0.5, -0.3], [0.1, 0.7]];
  const PTS = []; CEN.forEach((c, k) => OFF.forEach(([dx, dy], j) => PTS.push([c.clone().add(V(dx * (1 + (k % 3) * 0.1), dy, 0)), k])));
  const TRUE = V(4.35, 3.8, 0); PTS.push([TRUE, 6]);
  const Q = V(4.0, 3.95, 0);
  const cd = CEN.map(() => { const b = box(0.36, 0.36, 0.36, glow(C.violet, 0.9), 0.04); g.add(b); return b; });
  const pd = PTS.map(() => { const s = sph(0.12, glow(C.blue, 0.8)); g.add(s); return s; });
  const q = box(0.36, 0.36, 0.36, glow(C.amber, 1.1), 0.05); q.rotation.z = 0.78; g.add(q);
  const order = CEN.map((c, k) => k).sort((a, b) => CEN[a].distanceTo(Q) - CEN[b].distanceTo(Q));
  const halo = CEN.map(() => { const r = ring(1.05, C.amber, 0.03); g.add(r); return r; });
  return { group: g, update(u, lt) {
    RIG(u);
    cd.forEach((b, k) => { b.position.copy(CEN[k]); pop(b, S(lt(0) + 2.4 + k * 0.12, lt(0) + 2.8 + k * 0.12, u)); });
    pd.forEach((s, i) => { s.position.copy(PTS[i][0]); pop(s, S(lt(0) + 0.6 + i * 0.03, lt(0) + 1.0 + i * 0.03, u)); });
    pop(q, S(lt(1) + 0.4, lt(1) + 0.8, u)); q.position.copy(Q);
    const np = u < lt(1) + 6.0 ? 1 : 3, kp = u < lt(1) + 6.0 ? S(lt(1) + 1.4, lt(1) + 2.0, u) : S(lt(1) + 6.0, lt(1) + 6.6, u);
    halo.forEach((r, k) => { r.position.copy(CEN[k]); setOpacity(r, order.indexOf(k) < np ? kp : 0); });
    const found = S(lt(1) + 6.8, lt(1) + 7.3, u), missed = S(lt(1) + 4.0, lt(1) + 4.6, u) * (1 - found);
    pd.forEach((s, i) => { const k = PTS[i][1], scanned = order.indexOf(k) < np && kp > 0.5;
      const col = PTS[i][0] === TRUE ? (found > 0.5 ? C.teal : missed > 0.5 ? C.red : scanned ? C.amber : C.blue) : scanned ? C.amber : C.blue; tint(s, col, 0.8); });
    // labels
    screenLabel(`nlist = 8   (set at build, k-means trained)\nnprobe = ${np}  → scan ${np} of 8 clusters`, 110, 300, "panel violet", S(lt(0) + 3.0, lt(0) + 3.6, u));
    label("centroid", CEN[4].clone().add(V(0, 0.95, 0)), "small violet", S(lt(0) + 3.0, lt(0) + 3.6, u) * (1 - S(lt(1), lt(1) + 0.5, u)));
    label("query", Q.clone().add(V(-0.5, 0.55, 0)), "small amber", q.scale.x);
    label("true nearest · other cluster ✗ missed", TRUE.clone().add(V(0.6, -0.8, 0)), "tag red", missed);
    label("nprobe 3: found ✓ · 3× the scanning", TRUE.clone().add(V(0.6, -0.8, 0)), "tag teal", found);
    fx("sparkle", TRUE, u, lt(1) + 6.8, { pal: "teal", size: 1.0 });
    keyTag("nprobe: per-query recall knob", S(lt(1) + 2.2, lt(1) + 3.0, u), "amber");
  } };
})();

// 5 · Compressing vectors: 1B × 768 × 4 B ≈ 3 TB; PQ: 96 one-byte codes per vector (32× smaller); IVF-PQ when memory is tight
const B5 = (() => {
  const g = new THREE.Group(); const N = 96, W = 12, X0 = -5.4;
  const seg = Array.from({ length: N }, (_, i) => { const b = box(1, 0.6, 0.5, mat(i % 2 ? C.blue : C.violet, { e: C.blue, ei: 0.4 }), 0.01); g.add(b); return b; });
  const raw = box(1, 0.55, 0.5, mat(C.red, { e: C.red, ei: 0.4 }), 0.03), pq = box(1, 0.55, 0.5, mat(C.teal, { e: C.teal, ei: 0.5 }), 0.03); g.add(raw, pq);
  return { group: g, update(u, lt) {
    RIG(u);
    const split = S(lt(1) + 0.4, lt(1) + 1.6, u), shrink = S(lt(1) + 3.4, lt(1) + 5.0, u);
    const on = S(lt(0) + 0.6, lt(0) + 1.4, u);
    seg.forEach((b, i) => { const w0 = W / N, gap = 0.035 * split, wq = 0.375 / N;
      const x = lerp(X0 + i * w0 + w0 / 2 + (i - N / 2) * gap, X0 + i * wq + wq / 2, shrink);
      b.scale.set(Math.max(0.001, lerp(w0 - gap * 0.5, wq * 0.9, shrink)), 1, 1); b.position.set(x, lerp(5.0, 4.6, shrink), 0); b.visible = on > 0.02 && (i === 0 || shrink < 0.9); b.scale.y = Math.max(0.001, on);
      if (i === 0 && shrink >= 0.9) { b.scale.x = 0.375; b.position.x = X0 + 0.1875; } });
    // memory at a billion vectors
    const km = S(lt(2) - 0.2, lt(2) + 0.8, u);
    const wr = 12 * km, wp = 12 / 32 * km; raw.scale.set(Math.max(0.001, wr), 1, 1); raw.position.set(X0 + wr / 2, 2.0, 0); raw.visible = km > 0.01;
    pq.scale.set(Math.max(0.001, wp), 1, 1); pq.position.set(X0 + wp / 2, 0.7, 0); pq.visible = km > 0.01;
    // labels
    label("1 vector: 768 floats × 4 B = 3,072 B", V(0.6, 5.85, 0), "code", on * (1 - shrink));
    label("× 1 billion ≈ 3 TB (+ graph links)", V(0.6, 3.9, 0), "tag red", S(lt(0) + 4.4, lt(0) + 5.0, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("96 pieces → 96 one-byte codes", V(0.6, 3.9, 0), "tag violet", S(lt(1) + 1.4, lt(1) + 2.0, u) * (1 - S(lt(1) + 3.2, lt(1) + 3.6, u)));
    label("96 B · 32× smaller · some accuracy lost", V(-1.6, 4.6, 0), "tag teal", S(lt(1) + 5.0, lt(1) + 5.6, u));
    label("HNSW: full vectors + links ≈ 3 TB+", V(X0 + 6, 2.75, 0), "small red", km);
    label("IVF-PQ codes: 96 GB", V(X0 + 2.4, 1.25, 0), "small teal", km);
    label("memory-tight at a billion → IVF-PQ", V(3.6, 0.4, 0), "tag teal", S(lt(2) + 1.6, lt(2) + 2.2, u));
    fx("sparkle", V(X0 + 0.2, 4.6, 0.4), u, lt(1) + 5.0, { pal: "teal", size: 1.0 });
    keyTag("PQ: far less memory, a bit less accuracy", S(lt(1) + 5.6, lt(1) + 6.4, u), "teal");
  } };
})();

lessonRun({
  course: "AI engineering", n: 6, title: "Approximate nearest neighbour search", color: C.violet,
  takeaway: "Approximate on purpose: measure recall@k, then tune ef or nprobe to your target.",
  beats: [
    { t: "The HNSW graph", scene: FILM[6] },
    { t: "Best-first search", scene: B2 },
    { t: "Measuring recall", scene: B3 },
    { t: "IVF clusters", scene: B4 },
    { t: "Compressing vectors", scene: B5 },
  ],
});
