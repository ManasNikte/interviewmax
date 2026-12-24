// Lesson video ai-09 · Hybrid search and reranking. Beat 1 reuses the film's scene 9 (vector + BM25 → RRF → cross-encoder);
// beats 2-5 cover BM25's IDF / saturation / length normalisation, RRF by hand with weights, duplicates, ties and k (the
// code problem), bi- vs cross-encoders, and the retrieve → rerank → prompt shape with per-stage recall. Pure in (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, sph, cell, glassBox, setOpacity, pop, tint, colLerp, label, screenLabel,
  keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, mtop, trip, hop, slab, mkPool } from "../../kits/ai/kit.js";

const RIG = (u, p = V(0, 3.2, 17), l = V(0, 2.6, 0)) => camKeys(u, [[0, p, l]], 0.3);
const vbar = (g, color, w = 0.8) => { const b = box(w, 1, w * 0.8, mat(color, { e: color, ei: 0.45, r: 0.4 }), 0.04); g.add(b); return b; };
const setV = (b, x, h, y0 = 0.2) => { b.scale.y = Math.max(0.001, h); b.position.set(x, y0 + h / 2, 0); b.visible = h > 0.01; };

// 2 · BM25 in brief: IDF (rare terms weigh more), tf saturation (k1), length normalisation (b)
const B2 = (() => {
  const g = new THREE.Group();
  const idf = [vbar(g, C.amber, 1.1), vbar(g, C.dim, 1.1)];
  const TF = [1, 2, 5, 10], K1 = 1.2, sat = (f) => (f * (K1 + 1)) / (f + K1);
  const tfb = TF.map(() => vbar(g, C.teal, 0.7));
  const shortD = vbar(g, C.blue, 0.9), longD = vbar(g, C.blue, 0.9);
  return { group: g, update(u, lt) {
    RIG(u);
    const outI = S(lt(2) - 0.4, lt(2) + 0.2, u), outT = S(lt(2) + 3.4, lt(2) + 3.9, u);
    setV(idf[0], -0.2, 3.6 * S(lt(1) + 1.4, lt(1) + 2.2, u) * (1 - outI)); setV(idf[1], 1.6, 0.25 * S(lt(1) + 3.8, lt(1) + 4.4, u) * (1 - outI));
    TF.forEach((f, i) => setV(tfb[i], 0.0 + i * 1.3, sat(f) * 1.9 * S(lt(2) + 0.3 + i * 0.4, lt(2) + 0.8 + i * 0.4, u) * (1 - outT)));
    // length normalisation: same match in a short and a long document; b = 1 penalises the long one
    const on = S(lt(2) + 3.6, lt(2) + 4.2, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.4, u)), b1 = S(lt(2) + 6.2, lt(2) + 7.0, u);
    setV(shortD, 0.4, 2.4 * on); setV(longD, 2.4, lerp(2.4, 1.3, b1) * on);
    // labels
    label("query: “XJ-220B the”", V(3.0, 5.4, 0), "code amber", S(lt(0) + 0.8, lt(0) + 1.4, u) * (1 - outI));
    label("score = Σ over query terms: IDF × tf-part × length-part", V(3.0, 4.7, 0), "small", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - outI));
    label("XJ-220B · rare", V(-0.2, 0.0 - 0.2, 0.4), "small amber", S(lt(1) + 1.6, lt(1) + 2.2, u) * (1 - outI));
    label("the · everywhere", V(1.9, -0.2, 0.4), "small", S(lt(1) + 3.8, lt(1) + 4.4, u) * (1 - outI));
    label("IDF", V(4.2, 3.0, 0), "tag amber", S(lt(1) + 0.6, lt(1) + 1.2, u) * (1 - outI));
    TF.forEach((f, i) => label(`${f}×`, V(0.0 + i * 1.3, -0.2, 0.4), "small", S(lt(2) + 0.3 + i * 0.4, lt(2) + 0.8 + i * 0.4, u) * (1 - outT)));
    label("10 mentions ≠ 10× the score", V(6.2, 4.0, 0), "tag teal", S(lt(2) + 1.4, lt(2) + 2.0, u) * (1 - outT));
    label("k1: how fast it saturates", V(6.2, 3.1, 0), "small", S(lt(2) + 2.2, lt(2) + 2.8, u) * (1 - outT));
    label("short doc", V(0.4, -0.2, 0.4), "small", on); label("long doc", V(2.4, -0.2, 0.4), "small", on);
    label(b1 < 0.5 ? "b = 0: no length penalty" : "b = 1: full length penalty", V(6.0, 3.6, 0), "code violet", on * S(lt(2) + 4.4, lt(2) + 5.0, u));
    label("part numbers → keyword first (in a hybrid)", V(3.0, 3.4, 0), "tag amber", S(lt(3) + 0.4, lt(3) + 1.0, u));
    keyTag("BM25: exact terms, rare words count", S(lt(1) + 4.6, lt(1) + 5.4, u), "amber");
  } };
})();

// 3 · Fuse by rank: scores don't add; RRF = Σ w / (k + rank); [a b c] + [c a d] with k = 60; larger k flattens
const B3 = (() => {
  const g = new THREE.Group();
  const L1 = ["a", "b", "c"], L2 = ["c", "a", "d"], K = 60;
  const sc = {}; [L1, L2].forEach((L) => L.forEach((d, r) => { sc[d] = (sc[d] || 0) + 1 / (K + r + 1); }));
  const FU = Object.keys(sc).sort((x, y) => sc[y] - sc[x] || (x < y ? -1 : 1));
  const X1 = 0.4, X2 = 2.6, XF = 6.4, ry = (r) => 4.8 - r * 0.95;
  const c1 = L1.map(() => slab(C.amber, 1.6, 0.65, 0.6)), c2 = L2.map(() => slab(C.violet, 1.6, 0.65, 0.6)), cf = FU.map(() => slab(C.teal, 2.8, 0.65, 0.6));
  [...c1, ...c2, ...cf].forEach((s) => g.add(s));
  const kb = [vbar(g, C.teal, 0.7), vbar(g, C.teal, 0.7), vbar(g, C.amber, 0.7), vbar(g, C.amber, 0.7)];
  return { group: g, update(u, lt) {
    RIG(u);
    const outL = S(lt(3) + 7.0, lt(3) + 7.6, u);
    c1.forEach((s, r) => { s.position.set(X1, ry(r), 0); pop(s, S(lt(0) + 0.6 + r * 0.2, lt(0) + 1.0 + r * 0.2, u) * (1 - outL)); });
    c2.forEach((s, r) => { s.position.set(X2, ry(r), 0); pop(s, S(lt(0) + 1.2 + r * 0.2, lt(0) + 1.6 + r * 0.2, u) * (1 - outL)); });
    const tf = lt(3) + 0.2;
    cf.forEach((s, r) => { const d = FU[r], src = L1.includes(d) ? V(X1, ry(L1.indexOf(d)), 0) : V(X2, ry(L2.indexOf(d)), 0); const k = S(tf + r * 0.4, tf + 1.2 + r * 0.4, u);
      s.position.copy(hop(src, V(XF, ry(r), 0), k, 1.2)); pop(s, S(tf + r * 0.4, tf + 0.2 + r * 0.4, u) * (1 - outL)); });
    // k: rank 1 vs rank 10 at k = 60 and k = 1
    const kk = S(lt(3) + 7.6, lt(3) + 8.4, u), H = 3.6;
    [[1 / 61, 0], [1 / 70, 1], [1 / 2, 2.8], [1 / 11, 3.8]].forEach(([v, x], i) => { const h = (i < 2 ? v / (1 / 61) : v / 0.5) * H * kk; setV(kb[i], 1.0 + x, h); });
    // labels
    c1.forEach((s, r) => label(`${L1[r]}  ${[15.2, 9.1, 4.0][r]}`, s.position.clone().add(V(0, 0, 0.35)), "small", s.visible ? s.scale.x : 0));
    c2.forEach((s, r) => label(`${L2[r]}  ${[0.81, 0.78, 0.7][r]}`, s.position.clone().add(V(0, 0, 0.35)), "small", s.visible ? s.scale.x : 0));
    label("BM25", V(X1, 5.6, 0), "tag amber", S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - outL)); label("vector", V(X2, 5.6, 0), "tag violet", S(lt(0) + 1.2, lt(0) + 1.8, u) * (1 - outL));
    label("15.2 + 0.81? one scale swamps the other ✗", V(1.5, 1.2, 0), "tag red", win(lt(0) + 2.4, lt(1) + 0.4, u, 0.3));
    screenLabel("rrf(d) = Σᵢ wᵢ / (k + rankᵢ(d))\nrank starts at 1 · k = 60\nrepeated id: first position only\nties → smaller id", 110, 300, "panel teal", S(lt(1) + 0.2, lt(1) + 0.8, u) * (1 - outL));
    const RW = ["a = 1/61 + 1/62 = 0.03252", "c = 1/63 + 1/61 = 0.03227", "b = 1/62 = 0.01613"];
    const TR = [2.0, 5.6, 8.4]; RW.forEach((s, i) => label(s, V(4.4, 1.15 - i * 0.6, 0), "code " + (i < 2 ? "teal" : ""), S(lt(2) + TR[i], lt(2) + TR[i] + 0.6, u) * (1 - outL)));
    cf.forEach((s, r) => label(`${FU[r]}  ${sc[FU[r]].toFixed(5)}`, s.position.clone().add(V(0, 0, 0.35)), "small", s.visible ? s.scale.x : 0));
    label("fused", V(XF, 5.6, 0), "tag teal", S(tf, tf + 0.6, u) * (1 - outL));
    label("k = 60: rank 1 vs 10", V(1.5, 4.6, 0), "small teal", kk); label("k = 1: rank 1 vs 10", V(4.3, 4.6, 0), "small amber", kk);
    ["1/61", "1/70", "1/2", "1/11"].forEach((s, i) => label(s, V(1.0 + [0, 1, 2.8, 3.8][i], -0.15, 0.4), "small", kk));
    label("larger k → flatter", V(7.4, 2.4, 0), "tag violet", S(lt(3) + 8.6, lt(3) + 9.2, u));
    fx("sparkle", V(XF, ry(0), 0.4), u, tf + 1.2, { pal: "teal", size: 1.0 });
    keyTag("Fuse ranks, not scores", S(lt(3) + 2.6, lt(3) + 3.4, u), "teal");
  } };
})();

// 4 · Bi- vs cross-encoders: precomputed, indexable vectors vs a joint pass per (query, document) pair
const B4 = (() => {
  const g = new THREE.Group();
  const BI = model(C.blue, 0.65), CR = model(C.amber, 0.8); BI.position.set(0.2, 0, 0); CR.position.set(5.6, 0, 0); g.add(BI, CR);
  const idx = Array.from({ length: 12 }, () => { const c = cell(C.violet, 0.5, 0.18, 0.5, 0.5); g.add(c); return c; });
  const qv = mkPool(g, 1, C.amber, 0.3)[0], pair = slab(C.amber, 2.6, 0.6, 0.6); g.add(pair);
  return { group: g, update(u, lt) {
    RIG(u);
    pop(BI, S(lt(0) + 0.6, lt(0) + 1.2, u)); pulse(BI, u);
    idx.forEach((c, i) => { c.position.set(2.4, 0.3 + i * 0.22, 0); pop(c, S(lt(0) + 3.6 + i * 0.1, lt(0) + 3.9 + i * 0.1, u)); });
    trip(qv, u, lt(0) + 5.6, 1.2, [mid(BI), V(2.4, 3.4, 0.4)]);
    pop(CR, S(lt(1) + 0.2, lt(1) + 0.8, u)); pulse(CR, u, S(lt(1) + 1.6, lt(1) + 2.4, u));
    pair.position.set(5.6, lerp(4.6, 2.2, S(lt(1) + 0.8, lt(1) + 1.8, u)), 0); pop(pair, S(lt(1) + 0.4, lt(1) + 0.8, u) * (1 - S(lt(1) + 1.7, lt(1) + 1.9, u)));
    // labels
    label("bi-encoder", mtop(BI, 2.6), "tag blue", S(lt(0) + 1.0, lt(0) + 1.6, u));
    label("query → vector · docs → vectors", V(0.8, -0.5, 0.4), "small", S(lt(0) + 2.0, lt(0) + 2.6, u));
    label("precomputed index", V(2.4, 3.2, 0), "small violet", S(lt(0) + 5.0, lt(0) + 5.6, u));
    label("fast ✓", V(2.4, 4.1, 0), "tag teal", S(lt(0) + 6.8, lt(0) + 7.4, u));
    label("cross-encoder", mtop(CR, 2.9), "tag amber", S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("[query + document]", pair.position.clone().add(V(0, 0, 0.4)), "small", pair.visible ? pair.scale.x : 0);
    label("relevance 0.91 · accurate ✓", V(5.6, -0.5, 0.4), "code teal", S(lt(1) + 2.8, lt(1) + 3.4, u));
    label("1,000,000 docs → 1,000,000 passes per query ✗", V(4.4, 5.6, 0), "tag red", S(lt(2) + 1.6, lt(2) + 2.2, u));
    label("→ rerank a shortlist only", V(4.4, 4.7, 0), "tag teal", S(lt(2) + 4.0, lt(2) + 4.6, u));
    fx("boom", V(4.4, 5.6, 0), u, lt(2) + 1.8, { size: 0.8, pal: "fire" });
    keyTag("Cross-encoder: accurate, no index", S(lt(2) + 5.0, lt(2) + 5.8, u), "amber");
  } };
})();

// 5 · The pipeline's shape: corpus → hybrid top 100 → rerank → top 8 → prompt; recall after each stage
const B5 = (() => {
  const g = new THREE.Group();
  const corpus = Array.from({ length: 60 }, (_, i) => { const s = sph(0.08, glow(C.blue, 0.6)); s.position.set(-0.6 + (i % 10) * 0.32 + ((i * 7) % 3) * 0.05, 1.2 + Math.floor(i / 10) * 0.55, (i % 3) * 0.2); g.add(s); return s; });
  const top = Array.from({ length: 20 }, (_, i) => { const c = cell(C.violet, 0.28, 0.28, 0.28, 0.4); g.add(c); return c; });
  const fin = Array.from({ length: 8 }, () => { const c = cell(C.teal, 0.5, 0.5, 0.4, 0.45); g.add(c); return c; });
  const ans = sph(0.14, glow(C.amber, 1.2)); g.add(ans);
  return { group: g, update(u, lt) {
    RIG(u);
    corpus.forEach((s, i) => pop(s, S(lt(0) + 0.6 + i * 0.01, lt(0) + 1.0 + i * 0.01, u)));
    top.forEach((c, i) => { c.position.set(3.4 + (i % 5) * 0.38, 1.6 + Math.floor(i / 5) * 0.42, 0); pop(c, S(lt(0) + 2.2 + i * 0.03, lt(0) + 2.6 + i * 0.03, u)); });
    fin.forEach((c, i) => { c.position.set(6.4 + (i % 4) * 0.6, 2.0 + Math.floor(i / 4) * 0.62, 0); pop(c, S(lt(1) + 1.6 + i * 0.1, lt(1) + 2.0 + i * 0.1, u)); });
    // the answer chunk: present in the 100, lost by the rerank
    const p100 = V(3.4 + 3 * 0.38, 1.6 + 2 * 0.42, 0.3); ans.position.copy(p100); pop(ans, S(lt(2) + 0.6, lt(2) + 1.0, u));
    tint(ans, colLerp(C.amber, C.red, S(lt(2) + 2.6, lt(2) + 3.2, u)), 1.1);
    label("corpus", V(0.9, 4.9, 0), "small", S(lt(0) + 1.0, lt(0) + 1.6, u));
    label("hybrid: top 50–100", V(4.2, 4.9, 0), "tag violet", S(lt(0) + 2.4, lt(0) + 3.0, u));
    label("rerank → top 5–10 → prompt", V(7.3, 4.9, 0), "tag teal", S(lt(1) + 1.8, lt(1) + 2.4, u));
    label("answer in the 100? ✓", V(4.2, 0.6, 0.4), "code teal", S(lt(2) + 0.8, lt(2) + 1.4, u));
    label("in the final 8? ✗ → the reranker lost it", V(4.6, -0.3, 0.4), "code red", S(lt(2) + 2.8, lt(2) + 3.4, u));
    keyTag("Measure recall at every stage", S(lt(2) + 3.6, lt(2) + 4.4, u), "teal");
  } };
})();

lessonRun({
  course: "AI engineering", n: 9, title: "Hybrid search and reranking", color: C.amber,
  takeaway: "Keywords plus vectors, fused by rank; rerank a shortlist; measure every stage.",
  beats: [
    { t: "Hybrid, fused, reranked", scene: FILM[9] },
    { t: "BM25 in brief", scene: B2 },
    { t: "Fuse by rank", scene: B3 },
    { t: "Bi- vs cross-encoders", scene: B4 },
    { t: "The pipeline's shape", scene: B5 },
  ],
});
