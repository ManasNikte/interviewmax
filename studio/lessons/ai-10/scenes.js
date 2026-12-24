// Lesson video ai-10 · Evaluating RAG. Beat 1 reuses the film's scene 10 (recall@5 and faithfulness on a fixed set);
// beats 2-5 cover recall@k / MRR / hit rate on the problem's own example (the code problem), faithfulness vs correctness
// and diagnosis, building and freezing the test set with release gates, and validating an LLM judge. Pure in (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, cell, rod, setOpacity, pop, tint, colLerp, label, screenLabel,
  keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, docCard, slab } from "../../kits/ai/kit.js";

const RIG = (u, p = V(0, 3.2, 17), l = V(0, 2.6, 0)) => camKeys(u, [[0, p, l]], 0.3);
const hbar = (g, color) => { const b = box(1, 0.5, 0.5, mat(color, { e: color, ei: 0.45, r: 0.4 }), 0.03); g.add(b); return b; };
const setH = (b, x0, w, y, z = 0) => { b.scale.set(Math.max(0.001, w), 1, 1); b.position.set(x0 + w / 2, y, z); b.visible = w > 0.01; };

// 2 · recall@k, reciprocal rank, hit; averaged over scored queries
const B2 = (() => {
  const g = new THREE.Group();
  const Q = [["a", "b", "c"], ["x", "y", "z"]], REL = [["b"], ["q"]];
  const rx = (i) => 1.4 + i * 1.15, ry = (q) => 4.6 - q * 1.6;
  const cells = Q.map((r, q) => r.map((id) => { const c = cell(C.blue, 0.95, 0.75, 0.45, 0.35); g.add(c); return c; }));
  const r4 = [0, 1, 2, 3].map(() => { const c = cell(C.blue, 0.7, 0.6, 0.4, 0.35); g.add(c); return c; });
  return { group: g, update(u, lt) {
    RIG(u);
    cells.forEach((row, q) => row.forEach((c, i) => { c.position.set(rx(i), ry(q), 0); pop(c, S(lt(0) + 0.6 + q * 0.4 + i * 0.12, lt(0) + 1.0 + q * 0.4 + i * 0.12, u));
      const hit = REL[q].includes(Q[q][i]); tint(c, colLerp(C.blue, hit ? C.teal : C.dim, S(lt(1) + 1.0, lt(1) + 1.6, u)), 0.4); }));
    // rank-4 example
    const k4 = win(lt(2) + 0.1, lt(3) - 0.2, u, 0.3);
    r4.forEach((c, i) => { c.position.set(0.8 + i * 0.9, 0.6, 0); pop(c, k4); tint(c, i === 3 ? C.teal : C.dim, 0.4); });
    // labels
    cells.forEach((row, q) => row.forEach((c, i) => label(Q[q][i], c.position.clone().add(V(0, 0, 0.35)), "", c.scale.x)));
    [0, 1].forEach((q) => label(`q${q + 1} (rel: ${REL[q][0]})`, V(0.1, ry(q), 0), "small", S(lt(0) + 0.8 + q * 0.4, lt(0) + 1.2 + q * 0.4, u)));
    [1, 2, 3].forEach((r, i) => label(`rank ${r}`, V(rx(i), 5.5, 0), "small dim", S(lt(0) + 1.2, lt(0) + 1.8, u)));
    const M = [["recall 1/1 = 1", "RR 1/2 = 0.5", "hit 1"], ["recall 0/1 = 0", "RR 0", "hit 0"]];
    const tq = [lt(3) + 0.8, lt(3) + 1.4, lt(3) + 2.0];
    M.forEach((row, q) => { const shown = row.filter((s, j) => u > tq[j] + q * 1.4); if (shown.length) label(shown.join(" · "), V(6.6, ry(q), 0), "code " + (q === 0 ? "teal" : "red"), S(tq[0] + q * 1.4, tq[0] + 0.5 + q * 1.4, u)); });
    label("first relevant at rank 4 → 1/4 = 0.25", V(3.8, -0.3, 0.4), "tag amber", k4);
    label("average: recall 0.5 · MRR 0.25 · hit rate 0.5", V(4.6, 1.6, 0), "tag teal", S(lt(3) + 5.4, lt(3) + 6.0, u));
    screenLabel("top = results[q][:k]          # cut first\nrel = set(relevant[q])\nif not rel: skip\nrecall = |rel ∩ top| / |rel|\nrr  = 1 / first relevant pos, else 0\nhit = 1 if any relevant in top\naverage over scored queries (none → 0)", 110, 300, "panel teal", S(lt(1) - 0.1, lt(1) + 0.5, u));
    keyTag("MRR rewards an early first hit", S(lt(2) + 2.0, lt(2) + 2.8, u), "teal");
  } };
})();

// 3 · Faithful and correct: claims vs sources, answer vs reference, citations; diagnose high recall + low faithfulness
const B3 = (() => {
  const g = new THREE.Group();
  const SRC = [0, 1].map(() => { const d = docCard(0xdfe7ec, 1.2, 1.4); g.add(d); return d; });
  const CL = [0, 1, 2].map((i) => { const s = slab(C.blue, 3.4, 0.6, 0.6); g.add(s); return s; });
  const lk = [0, 1].map(() => { const r = rod(C.teal, 0.03, 0.8); g.add(r); return r; });
  const rec = hbar(g, C.teal), fai = hbar(g, C.amber);
  return { group: g, update(u, lt) {
    RIG(u);
    const outA = S(lt(2) - 0.4, lt(2) + 0.2, u);
    SRC.forEach((d, i) => { d.position.set(-0.4 + i * 1.6, 0.2, 0); pop(d, S(lt(0) + 0.6 + i * 0.3, lt(0) + 1.0 + i * 0.3, u) * (1 - outA)); });
    CL.forEach((s, i) => { s.position.set(5.6, 4.8 - i * 0.9, 0); pop(s, S(lt(0) + 1.2 + i * 0.4, lt(0) + 1.6 + i * 0.4, u) * (1 - outA));
      tint(s, colLerp(C.blue, i === 2 ? C.red : C.teal, S(lt(0) + 3.4 + i * 0.5, lt(0) + 3.9 + i * 0.5, u)), 0.4); });
    lk.forEach((r, i) => { const a = V(3.9, 4.8 - i * 0.9, 0), b = V(-0.4 + i * 1.6, 1.7, 0); const k = S(lt(0) + 2.6 + i * 0.6, lt(0) + 3.2 + i * 0.6, u) * (1 - outA); r.userData.set(a, a.clone().lerp(b, Math.max(0.001, k))); r.visible = k > 0.02; });
    // diagnosis
    const kd = S(lt(2) + 0.4, lt(2) + 1.6, u);
    setH(rec, -0.6, 8 * 0.95 * kd, 4.2); setH(fai, -0.6, 8 * 0.6 * S(lt(2) + 2.0, lt(2) + 3.2, u), 3.0);
    // labels
    ["Refunds within 30 days [1]", "Start from Orders → Help [2]", "Return shipping is free"].forEach((s, i) => label(s, CL[i].position.clone().add(V(0, 0, 0.35)), "small", CL[i].visible ? CL[i].scale.x : 0));
    label("faithfulness: 2 / 3 claims supported", V(5.6, 5.7, 0), "tag amber", S(lt(0) + 4.6, lt(0) + 5.2, u) * (1 - outA));
    label("correctness: matches the reference?", V(3.0, -0.4, 0.4), "tag blue", win(lt(1) + 0.4, lt(1) + 2.9, u, 0.3) * (1 - outA));
    label("citation accuracy: does [n] back the claim?", V(3.0, -0.4, 0.4), "tag violet", S(lt(1) + 3.0, lt(1) + 3.6, u) * (1 - outA));
    label("recall@5 = 0.95", V(-0.6 + 8 * 0.95 + 1.3, 4.2, 0), "code teal", S(lt(2) + 1.4, lt(2) + 2.0, u));
    label("faithfulness = 0.6", V(-0.6 + 8 * 0.6 + 1.5, 3.0, 0), "code amber", S(lt(2) + 3.0, lt(2) + 3.6, u));
    label("evidence arrives · model strays → fix the prompt or model", V(3.4, 1.4, 0), "tag amber", S(lt(2) + 5.6, lt(2) + 6.2, u));
    fx("boom", V(5.6, 4.8 - 2 * 0.9, 0.4), u, lt(0) + 4.4, { size: 0.7, pal: "fire" });
    keyTag("Retrieval fine? Then fix generation", S(lt(2) + 7.0, lt(2) + 7.8, u), "amber");
  } };
})();

// 4 · Build the test set: real questions of four kinds (≥ 4 unanswerable, ≥ 4 two-chunk), frozen, gated releases
const B4 = (() => {
  const g = new THREE.Group();
  const KIND = [...Array(8).fill(0), ...Array(4).fill(1), ...Array(4).fill(2), ...Array(4).fill(3)], COL = [C.blue, C.violet, C.amber, C.red];
  const cards = KIND.map((k) => { const c = cell(COL[k], 0.8, 0.8, 0.35, 0.4); g.add(c); return c; });
  const r1 = hbar(g, C.teal), r2 = hbar(g, C.red);
  return { group: g, update(u, lt) {
    RIG(u);
    cards.forEach((c, i) => { c.position.set(-0.6 + (i % 10) * 0.95, 4.8 - Math.floor(i / 10) * 1.0, 0);
      pop(c, S(lt(0) + 0.6 + i * 0.06, lt(0) + 1.0 + i * 0.06, u)); tint(c, colLerp(C.blue, COL[KIND[i]], S(lt(1) + 0.4, lt(1) + 1.4, u)), 0.4);
      if (KIND[i] === 3) tint(c, colLerp(C.red, C.teal, S(lt(1) + 5.6, lt(1) + 6.2, u)), 0.4); });
    const kr = S(lt(2) + 4.4, lt(2) + 5.4, u);
    setH(r1, -0.6, 8 * 0.91 * kr, 1.6); setH(r2, -0.6, 8 * 0.88 * S(lt(2) + 5.8, lt(2) + 6.8, u), 0.8);
    // labels
    label("20 real questions · chunk IDs · reference answers", V(3.7, 5.6, 0), "tag blue", S(lt(0) + 2.4, lt(0) + 3.0, u));
    [["1 chunk × 8", C.blue, "blue"], ["2 chunks × 4", C.violet, "violet"], ["ambiguous × 4", C.amber, "amber"], ["unanswerable × 4", C.red, "red"]].forEach(([s, , cl], j) =>
      label(s, V(-0.2 + j * 2.4, 3.0, 0), "small " + cl, S(lt(1) + 0.6 + j * 0.9, lt(1) + 1.1 + j * 0.9, u)));
    label("expect “I don't know” ✓", V(6.0, 2.3, 0), "tag teal", S(lt(1) + 6.0, lt(1) + 6.6, u) * (1 - S(lt(2) + 3.6, lt(2) + 4.2, u)));
    screenLabel("testset v3 (frozen)\ngate: recall@5 drop ≤ 0.02\n      faithfulness drop ≤ 0.02", 110, 300, "panel violet", S(lt(2) + 0.4, lt(2) + 1.0, u));
    label("main: recall@5 0.91", V(2.6, 1.6, 0.5), "code teal", S(lt(2) + 5.2, lt(2) + 5.8, u));
    label("PR: 0.88 → −0.03 → blocked ✗", V(2.6, 0.8, 0.5), "code red", S(lt(2) + 6.6, lt(2) + 7.2, u));
    fx("boom", V(-0.6 + 8 * 0.88, 0.8, 0.3), u, lt(2) + 6.8, { size: 0.7, pal: "fire" });
    keyTag("Gate releases on a frozen set", S(lt(2) + 7.4, lt(2) + 8.2, u), "violet");
  } };
})();

// 5 · Check the judge: LLM-as-judge vs human labels on a sample (46 / 50 agree = 92%)
const B5 = (() => {
  const g = new THREE.Group();
  const DIS = new Set([7, 19, 31, 44]);
  const hum = Array.from({ length: 50 }, () => { const c = cell(C.blue, 0.26, 0.26, 0.26, 0.4); g.add(c); return c; });
  const jud = Array.from({ length: 50 }, () => { const c = cell(C.violet, 0.26, 0.26, 0.26, 0.4); g.add(c); return c; });
  const X = (i) => -0.4 + (i % 25) * 0.33;
  return { group: g, update(u, lt) {
    RIG(u);
    hum.forEach((c, i) => { c.position.set(X(i), 4.8 - Math.floor(i / 25) * 0.4, 0); pop(c, S(lt(1) + 0.4 + i * 0.02, lt(1) + 0.7 + i * 0.02, u)); });
    jud.forEach((c, i) => { c.position.set(X(i), 3.0 - Math.floor(i / 25) * 0.4, 0); pop(c, S(lt(0) + 0.6 + i * 0.02, lt(0) + 0.9 + i * 0.02, u));
      tint(c, colLerp(C.violet, DIS.has(i) ? C.red : C.teal, S(lt(1) + 2.6 + (i % 25) * 0.04, lt(1) + 3.0 + (i % 25) * 0.04, u)), 0.45); });
    label("LLM judge: faithful?", V(-0.4 + 12 * 0.33, 2.0, 0), "tag violet", S(lt(0) + 1.0, lt(0) + 1.6, u));
    label("people: 50 labelled answers", V(-0.4 + 12 * 0.33, 5.5, 0), "tag blue", S(lt(1) + 0.8, lt(1) + 1.4, u));
    label("46 / 50 agree = 92%", V(3.6, 1.0, 0), "code teal", S(lt(1) + 4.0, lt(1) + 4.6, u));
    label("re-check after changing the judge", V(3.6, 0.2, 0), "small amber", S(lt(1) + 6.0, lt(1) + 6.6, u));
    fx("sparkle", V(3.6, 2.8, 0.4), u, lt(1) + 4.2, { pal: "teal", size: 1.2 });
    keyTag("Calibrate the judge against people", S(lt(1) + 6.6, lt(1) + 7.4, u), "teal");
  } };
})();

lessonRun({
  course: "AI engineering", n: 10, title: "Evaluating RAG", color: C.teal,
  takeaway: "Score retrieval and generation apart, on a frozen set, with a judge you've checked.",
  beats: [
    { t: "Two halves, scored", scene: FILM[10] },
    { t: "Recall, MRR, hit rate", scene: B2 },
    { t: "Faithful and correct", scene: B3 },
    { t: "Build the test set", scene: B4 },
    { t: "Check the judge", scene: B5 },
  ],
});
