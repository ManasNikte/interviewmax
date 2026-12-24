// Lesson video ai-04 · Embeddings. Beat 1 reuses the film's scene 4 (text → vector, near = similar, cosine); beats 2-5
// cover cosine by hand (incl. length ignored, zero vector: the code problem), normalising + top-k with ties, one model =
// one space (re-embedding, query prefixes, dimensions), and where embeddings fail (exact codes → hybrid). Pure in (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, sph, cell, glassBox, setOpacity, pop, tint, colLerp, label, screenLabel,
  keyTag, camKeys, fx, arrow } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, mtop, trip, hop, ring, mkPool, flow } from "../../kits/ai/kit.js";

const RIG = (u, p = V(0, 3.2, 17), l = V(0, 2.6, 0)) => camKeys(u, [[0, p, l]], 0.3);
const grow = (a, o, d, k) => a.userData.set(o, o.clone().add(d.clone().multiplyScalar(Math.max(0.001, k))));

// 2 · Cosine by hand: a·b / (|a||b|); same direction 1, 45° 0.707, right angle 0, opposite −1, length ignored, |v| = 0 → 0
const B2 = (() => {
  const g = new THREE.Group(); const O = V(2.6, 1.4, 0), SC = 2.6;
  const ax = [arrow(C.dim, 0.02, 0.3), arrow(C.dim, 0.02, 0.3)]; ax.forEach((a) => g.add(a));
  const q = arrow(C.amber, 0.06), a = arrow(C.teal, 0.045), c = arrow(C.teal, 0.045), b = arrow(C.blue, 0.045), n = arrow(C.red, 0.045), ten = arrow(C.teal, 0.03);
  g.add(q, a, c, b, n, ten);
  const zero = sph(0.14, glow(C.grey, 0.8)); g.add(zero);
  return { group: g, update(u, lt) {
    RIG(u);
    const on = S(lt(0) + 0.6, lt(0) + 1.2, u);
    ax[0].userData.set(O.clone().add(V(-3.2, 0, 0)), O.clone().add(V(6.2, 0, 0))); ax[1].userData.set(O.clone().add(V(0, -1.2, 0)), O.clone().add(V(0, 4.0, 0)));
    ax.forEach((x) => setOpacity(x, on));
    grow(q, O.clone().add(V(0, 0, 0.12)), V(SC, 0, 0), S(lt(1) + 0.2, lt(1) + 1.0, u));
    grow(a, O.clone().add(V(0, -0.15, 0)), V(SC, 0, 0), S(lt(1) + 1.4, lt(1) + 2.0, u));
    grow(c, O, V(SC, SC, 0).multiplyScalar(1), S(lt(1) + 4.2, lt(1) + 4.9, u));
    grow(b, O, V(0, SC, 0), S(lt(2) + 0.2, lt(2) + 0.8, u));
    grow(n, O, V(-SC, 0, 0), S(lt(2) + 2.6, lt(2) + 3.3, u));
    grow(ten, O.clone().add(V(0, -0.35, 0)), V(SC * 2.2, 0, 0), S(lt(3) + 0.2, lt(3) + 1.0, u));
    [q, a, c, b, n, ten].forEach((x) => { x.visible = x.visible && on > 0.5; });
    pop(zero, S(lt(3) + 2.8, lt(3) + 3.2, u)); zero.position.copy(O);
    // the worked numbers, one row per case
    const rows = [
      ["cos(a, b) = a·b / (|a| × |b|)", lt(0) + 1.4],
      ["q=[1,0]  a=[1,0]   1 / (1×1)     =  1", lt(1) + 2.0],
      ["         c=[1,1]   1 / (1×1.414) =  0.707", lt(1) + 5.0],
      ["         b=[0,1]   0 / (1×1)     =  0", lt(2) + 0.8],
      ["       [-1,0]     -1 / (1×1)     = -1", lt(2) + 3.2],
      ["       [10,0]     10 / (1×10)    =  1", lt(3) + 1.0],
      ["       [0,0]   |v| = 0 → return 0", lt(3) + 3.2],
    ];
    const txt = rows.filter(([, t]) => u > t).map(([s]) => s).join("\n");
    screenLabel(txt || " ", 110, 260, "panel", S(lt(0) + 1.2, lt(0) + 1.8, u));
    label("q", O.clone().add(V(SC + 0.35, 0.3, 0)), "small amber", S(lt(1) + 0.8, lt(1) + 1.2, u) * (1 - S(lt(3) + 0.3, lt(3) + 0.8, u)));
    label("c · 0.707", O.clone().add(V(SC + 0.6, SC + 0.3, 0)), "small teal", S(lt(1) + 5.0, lt(1) + 5.5, u));
    label("45°", O.clone().add(V(1.1, 0.45, 0)), "small", S(lt(1) + 5.4, lt(1) + 5.9, u));
    label("b · 0", O.clone().add(V(0.55, SC + 0.3, 0)), "small blue", S(lt(2) + 0.8, lt(2) + 1.3, u));
    label("−1", O.clone().add(V(-SC - 0.4, 0.3, 0)), "small red", S(lt(2) + 3.2, lt(2) + 3.7, u));
    label("[10, 0] · still 1", O.clone().add(V(SC * 2.2 - 0.2, -0.75, 0)), "tag teal", S(lt(3) + 1.0, lt(3) + 1.6, u));
    label("[0, 0]: no direction → 0", O.clone().add(V(-0.2, -1.0, 0.5)), "tag amber", S(lt(3) + 3.2, lt(3) + 3.8, u));
    fx("spark", O.clone().add(V(SC * 2.2, -0.35, 0)), u, lt(3) + 1.1, { size: 0.9 });
    keyTag("Cosine: direction, not length", S(lt(3) + 2.2, lt(3) + 3.0, u), "teal");
  } };
})();

// 3 · Normalise once (→ dot product), then top-k: score all, sort desc, ties by smaller id, keep k
const B3 = (() => {
  const g = new THREE.Group(); const O = V(-4.4, 2.4, 0), R = 2.0;
  const circ = ring(R, C.teal, 0.03); circ.position.copy(O); g.add(circ);
  const v34 = arrow(C.amber, 0.06); g.add(v34);
  const DIRS = [[1, 0.2], [-0.4, 1], [-1, -0.3], [0.7, -0.9]], others = DIRS.map(() => { const a = arrow(C.blue, 0.035); g.add(a); return a; });
  const DOCS = [["a", 1.0], ["b", 0.0], ["c", 0.707], ["d", 0.707], ["y", -1.0]];
  const order = DOCS.map((d, i) => i).sort((i, j) => DOCS[j][1] - DOCS[i][1] || (DOCS[i][0] < DOCS[j][0] ? -1 : 1));
  const rows = DOCS.map(() => { const c = cell(C.blue, 2.6, 0.62, 0.45, 0.35); g.add(c); return c; });
  const cut = box(3.4, 0.05, 0.8, glow(C.amber, 0.8), 0.01); g.add(cut);
  return { group: g, update(u, lt) {
    RIG(u);
    const out = S(lt(2) - 0.4, lt(2) + 0.3, u);
    setOpacity(circ, S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - out));
    const shrink = S(lt(0) + 3.4, lt(0) + 4.6, u), len = lerp(5 * 0.72, R, shrink);
    v34.userData.set(O, O.clone().add(V(0.6, 0.8, 0).multiplyScalar(Math.max(0.001, len * S(lt(0) + 1.0, lt(0) + 1.8, u))))); v34.visible = v34.visible && out < 0.99;
    setOpacity(v34, 1 - out);
    others.forEach((a, i) => { const d = V(...DIRS[i], 0); const L0 = d.length(); d.normalize(); const k = S(lt(1) + 0.2, lt(1) + 1.4, u);
      a.userData.set(O, O.clone().add(d.multiplyScalar(lerp(L0 * 1.9, R, k) * S(lt(0) + 1.2, lt(0) + 1.8, u)))); setOpacity(a, 1 - out); a.visible = a.visible && out < 0.99; });
    // top-k list: unsorted → sorted
    const srt = S(lt(2) + 2.0, lt(2) + 3.2, u);
    rows.forEach((c, i) => { const r = order.indexOf(i); const y = 5.2 - lerp(i, r, srt) * 0.9; c.position.set(4.4, y, lerp(0, 0.3, srt * (r < 2 ? 1 : 0)));
      pop(c, S(lt(2) + 0.4 + i * 0.15, lt(2) + 0.8 + i * 0.15, u)); tint(c, colLerp(C.blue, r < 2 ? C.teal : C.dim, S(lt(2) + 4.8, lt(2) + 5.4, u)), 0.4); });
    cut.position.set(4.4, 5.2 - 1.5 * 0.9, 0.3); pop(cut, S(lt(2) + 4.8, lt(2) + 5.3, u));
    // labels
    label("|v| = 1", O.clone().add(V(0, R + 0.45, 0)), "tag teal", S(lt(0) + 0.8, lt(0) + 1.4, u) * (1 - out));
    label(shrink < 0.5 ? "[3, 4] · length 5" : "[0.6, 0.8] · length 1", O.clone().add(V(2.6, 1.6, 0)), "code amber", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - out));
    label("÷ 5", O.clone().add(V(0.4, 3.4, 0)), "small amber", win(lt(0) + 2.6, lt(0) + 4.6, u, 0.3));
    label("cosine = a·b when |a| = |b| = 1", V(-4.4, -0.1, 0), "tag violet", S(lt(1) + 1.2, lt(1) + 1.8, u) * (1 - out));
    screenLabel("qn = |query|          # once\nscore = dot(q, d) / (qn × |d|)\nsort by (−score, id)\nkeep the first k", 110, 300, "panel teal", S(lt(2) + 0.2, lt(2) + 0.8, u));
    rows.forEach((c, i) => label(`${DOCS[i][0]}   ${DOCS[i][1].toFixed(DOCS[i][1] % 1 ? 3 : 1)}`, c.position.clone().add(V(0, 0, 0.35)), "code", c.visible ? c.scale.x : 0));
    label("tie 0.707: c before d", V(7.3, 5.2 - 1.5 * 0.9 + 0.5, 0), "small amber", S(lt(2) + 3.4, lt(2) + 4.0, u));
    label("k = 2", V(2.4, 5.2 - 1.5 * 0.9, 0.3), "tag amber", S(lt(2) + 5.0, lt(2) + 5.5, u));
    fx("sparkle", V(4.4, 4.7, 0.5), u, lt(2) + 5.1, { pal: "teal", size: 1.1 });
    keyTag("Normalise once → dot product", S(lt(1) + 3.0, lt(1) + 3.8, u), "violet");
  } };
})();

// 4 · One model, one space: incomparable spaces, re-embed on upgrade, query/document prefixes, dimension trade-off
const B4 = (() => {
  const g = new THREE.Group();
  const SA = glassBox(4.6, 3.6, 2.4, C.blue, 0.05), SB = glassBox(4.6, 3.6, 2.4, C.violet, 0.05); SA.position.set(-4.2, 3.0, 0); SB.position.set(4.2, 3.0, 0); g.add(SA, SB);
  const pts = (cx, col, seed) => Array.from({ length: 12 }, (_, i) => { const s = sph(0.12, glow(col, 0.9)); const a = i * 2.39 + seed; s.position.set(cx + Math.cos(a) * (0.6 + (i % 4) * 0.4), 3.0 + Math.sin(a * 1.3) * 1.2, Math.sin(a) * 0.8); g.add(s); return s; });
  const PA = pts(-4.2, C.blue, 0), PB = pts(4.2, C.violet, 1.1);
  const qB = sph(0.2, glow(C.amber, 1.1)); g.add(qB);
  const pool = mkPool(g, 6, C.violet, 0.2);
  const DIM = [["384", 384], ["1,024", 1024], ["3,072", 3072]], db = DIM.map(() => { const b = box(1, 0.5, 0.5, mat(C.teal, { e: C.teal, ei: 0.45 }), 0.04); g.add(b); return b; });
  return { group: g, update(u, lt) {
    RIG(u);
    const out = S(lt(3) - 0.4, lt(3) + 0.3, u);
    setOpacity(SA, S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - out)); setOpacity(SB, S(lt(0) + 1.2, lt(0) + 1.8, u) * (1 - out));
    PA.forEach((p, i) => pop(p, S(lt(0) + 0.8 + i * 0.05, lt(0) + 1.2 + i * 0.05, u) * (1 - out) * (1 - S(lt(1) + 3.0, lt(1) + 5.0, u))));
    PB.forEach((p, i) => pop(p, S(lt(0) + 1.4 + i * 0.05, lt(0) + 1.8 + i * 0.05, u) * (1 - out)));
    // a query from model B measured against model A's documents: meaningless
    qB.position.set(lerp(4.2, -3.6, S(lt(0) + 2.4, lt(0) + 3.6, u)), 3.4, 0.4); pop(qB, win(lt(0) + 2.0, lt(1) + 0.4, u, 0.4));
    tint(qB, colLerp(C.amber, C.red, S(lt(0) + 3.4, lt(0) + 3.9, u)), 1.1);
    // re-embed: documents stream from space A into space B
    flow(pool, u, { t0: lt(1) + 2.6, t1: lt(1) + 6.0, gap: 0.3, dur: 1.4, path: (e, k) => hop(V(-4.2 + Math.sin(e) * 1.2, 3.0 + Math.cos(e * 1.7) * 0.9, 0), V(4.2 + Math.cos(e) * 1.2, 3.0 + Math.sin(e * 1.3) * 0.9, 0), k, 1.2) });
    // dimensions
    DIM.forEach(([, d], i) => { const k = S(lt(3) + 0.6 + i * 0.6, lt(3) + 1.2 + i * 0.6, u), w = d / 3072 * 8; db[i].scale.set(Math.max(0.001, w * k), 1, 1); db[i].position.set(-3.6 + w * k / 2, 5.0 - i * 1.0, 0); db[i].visible = k > 0.01; });
    // labels
    label("model A", V(-4.2, 5.2, 0), "tag blue", S(lt(0) + 0.8, lt(0) + 1.4, u) * (1 - out));
    label("model B", V(4.2, 5.2, 0), "tag violet", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - out));
    label("B query vs A docs: meaningless ✗", V(0, 1.0, 0), "tag red", S(lt(0) + 3.6, lt(0) + 4.2, u) * (1 - S(lt(1) + 1.6, lt(1) + 2.2, u)));
    label("upgrade → re-embed every document", V(0, 1.0, 0), "tag amber", S(lt(1) + 2.6, lt(1) + 3.2, u) * (1 - S(lt(2) + 0.2, lt(2) + 0.8, u)));
    label("or: two indexes during the migration", V(0, 0.2, 0), "small", S(lt(1) + 5.4, lt(1) + 6.0, u) * (1 - S(lt(2) + 0.2, lt(2) + 0.8, u)));
    label("embed(\"query: how do refunds work\")", V(0, 0.8, 0), "code amber", win(lt(2) + 0.6, lt(3) - 0.2, u, 0.4));
    label("embed(\"passage: Refunds take 5–7 days\")", V(0, 0.2, 0), "code amber", win(lt(2) + 0.9, lt(3) - 0.2, u, 0.4));
    label("asymmetric model: follow its docs", V(0, -0.4, 0), "tag amber", win(lt(2) + 2.6, lt(3) - 0.2, u, 0.4));
    DIM.forEach(([n], i) => label(`${n} dims`, V(-5.0, 5.0 - i * 1.0, 0), "small", S(lt(3) + 0.6 + i * 0.6, lt(3) + 1.2 + i * 0.6, u)));
    label("1,000,000 × 1,024 × 4 bytes ≈ 4 GB", V(2.4, 1.6, 0), "code teal", S(lt(3) + 6.4, lt(3) + 7.0, u));
    label("more dims: better · bigger · slower", V(2.4, 0.6, 0), "tag amber", S(lt(3) + 8.2, lt(3) + 8.8, u));
    fx("boom", V(-3.6, 3.4, 0.4), u, lt(0) + 3.6, { size: 0.8, pal: "fire" });
    keyTag("Same model for queries and docs", S(lt(1) + 0.6, lt(1) + 1.4, u), "violet");
  } };
})();

// 5 · Where embeddings fail: paraphrases match, exact codes don't → BM25 → hybrid; other uses
const B5 = (() => {
  const g = new THREE.Group();
  const P = { "Refund policy": V(-5.0, 4.4, 0), "Shipping times": V(-2.2, 5.0, 0), "E1046: timeout": V(2.0, 3.6, 0), "E1048: auth failed": V(3.3, 4.5, 0), "E1047: upload quota": V(4.6, 2.9, 0), "E2001: disk full": V(1.6, 2.2, 0) };
  const K = Object.keys(P), dots = K.map((k) => { const s = sph(0.18, glow(k.startsWith("E") ? C.blue : C.teal, 0.9)); s.position.copy(P[k]); g.add(s); return s; });
  const q1 = sph(0.2, glow(C.amber, 1.1)), q2 = sph(0.2, glow(C.amber, 1.1)); g.add(q1, q2);
  const kw = cell(C.amber, 3.4, 0.6, 0.45, 0.4); kw.position.set(-4.2, 1.0, 0); g.add(kw);
  return { group: g, update(u, lt) {
    RIG(u);
    dots.forEach((d, i) => pop(d, S(lt(0) + 0.6 + i * 0.15, lt(0) + 1.0 + i * 0.15, u)));
    q1.position.copy(V(-7.4, 5.6, 0).lerp(V(-4.4, 4.9, 0), S(lt(0) + 3.8, lt(0) + 5.0, u))); pop(q1, S(lt(0) + 3.6, lt(0) + 4.0, u));
    q2.position.copy(V(7.6, 6.0, 0).lerp(V(2.6, 4.1, 0), S(lt(1) + 0.6, lt(1) + 2.0, u))); pop(q2, S(lt(1) + 0.4, lt(1) + 0.8, u));
    const wrong = S(lt(1) + 2.4, lt(1) + 3.0, u); tint(dots[2], colLerp(C.blue, C.red, wrong), 0.9); tint(dots[3], colLerp(C.blue, C.red, wrong), 0.9);
    pop(kw, S(lt(2) + 0.6, lt(2) + 1.1, u));
    tint(dots[4], colLerp(C.blue, C.teal, S(lt(2) + 1.6, lt(2) + 2.2, u)), 0.9);
    // labels
    K.forEach((k, i) => label(k, P[k].clone().add(V(0, -0.5, 0)), "small", dots[i].scale.x));
    label("“How do I get my money back?”", V(-4.4, 5.6, 0), "code amber", S(lt(0) + 4.0, lt(0) + 4.6, u));
    label("no shared words · still close ✓", V(-4.6, 3.4, 0), "tag teal", S(lt(0) + 6.6, lt(0) + 7.2, u));
    label("“E1047”", V(3.2, 6.0, 0), "code amber", S(lt(1) + 0.6, lt(1) + 1.2, u));
    label("nearest: E1046, E1048 ✗", V(4.4, 1.0, 0), "tag red", S(lt(1) + 2.8, lt(1) + 3.4, u));
    label("BM25: exact “E1047” ✓", kw.position.clone().add(V(0, 0, 0.4)), "small", kw.scale.x);
    label("vector + keyword = hybrid", V(-4.2, -0.1, 0), "tag violet", S(lt(2) + 3.0, lt(2) + 3.6, u));
    ["clustering", "deduplication", "classification"].forEach((s, i) => label(s, V(1.0 + i * 2.6, -0.1, 0), "tag blue", S(lt(3) + 0.6 + i * 0.6, lt(3) + 1.1 + i * 0.6, u)));
    fx("boom", V(2.6, 4.1, 0.3), u, lt(1) + 2.4, { size: 0.8, pal: "fire" });
    fx("sparkle", P["E1047: upload quota"], u, lt(2) + 1.6, { pal: "teal", size: 1.0 });
    keyTag("Exact codes: add keyword search", S(lt(2) + 3.6, lt(2) + 4.4, u), "amber");
  } };
})();

lessonRun({
  course: "AI engineering", n: 4, title: "Embeddings", color: C.teal,
  takeaway: "Cosine compares direction; normalise once, one model per index, keywords for exact codes.",
  beats: [
    { t: "Meaning as a vector", scene: FILM[4] },
    { t: "Cosine by hand", scene: B2 },
    { t: "Normalise, then top-k", scene: B3 },
    { t: "One model, one space", scene: B4 },
    { t: "Where embeddings fail", scene: B5 },
  ],
});
