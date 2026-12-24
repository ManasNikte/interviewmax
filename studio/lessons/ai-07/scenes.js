// Lesson video ai-07 · Chunking. Beat 1 reuses the film's scene 7 (split, overlap, small vs large); beats 2-5 cover the
// size / step / overlap arithmetic and the stop rule (the code problem), structure-aware splitting (tables, code),
// self-describing chunks with heading paths, and choosing a size by testing questions. Pure function of (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, sph, cell, glassBox, rod, setOpacity, pop, tint, colLerp, label, screenLabel,
  keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, docCard, slab } from "../../kits/ai/kit.js";

const RIG = (u, p = V(0, 3.2, 17), l = V(0, 2.6, 0)) => camKeys(u, [[0, p, l]], 0.3);
const hbar = (g, color) => { const b = box(1, 0.45, 0.45, mat(color, { e: color, ei: 0.45, r: 0.4 }), 0.03); g.add(b); return b; };
const setH = (b, x0, w, y, z = 0) => { b.scale.set(Math.max(0.001, w), 1, 1); b.position.set(x0 + w / 2, y, z); b.visible = w > 0.01; };

// 2 · Size, step, overlap: step = size − overlap; a…g with size 3 / overlap 1 → starts 0, 2, 4; stop at the end
const B2 = (() => {
  const g = new THREE.Group();
  // 600 words, size 200, overlap 50 → spans [0,200] [150,350] [300,500] [450,600]
  const K = 9 / 600, RX = -0.6, SP = [[0, 200], [150, 350], [300, 500], [450, 600]];
  const ruler = hbar(g, C.dim), spans = SP.map(() => hbar(g, C.teal)), ovs = SP.slice(1).map(() => hbar(g, C.amber));
  const W = "abcdefg".split(""), WX = (i) => 0.0 + i * 1.15, WY = 1.6;
  const words = W.map(() => { const c = cell(C.blue, 0.95, 0.6, 0.45, 0.35); g.add(c); return c; });
  const frames = [0, 2, 4].map(() => { const f = glassBox(3.3, 0.8, 0.8, C.teal, 0.05); g.add(f); return f; });
  return { group: g, update(u, lt) {
    RIG(u);
    const outA = S(lt(1) - 0.4, lt(1) + 0.2, u), onA = S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - outA);
    setH(ruler, RX, 600 * K * onA, 2.4);
    SP.forEach(([a, b], i) => { const k = S(lt(0) + 4.6 + i * 0.6, lt(0) + 5.1 + i * 0.6, u) * (1 - outA); setH(spans[i], RX + a * K, (b - a) * K * k, 3.2 + i * 0.6); });
    ovs.forEach((o, i) => { const [a] = SP[i + 1], k = S(lt(0) + 6.0, lt(0) + 6.6, u) * (1 - outA); setH(o, RX + a * K, 50 * K * k, 3.2 + (i + 1) * 0.6, 0.05); });
    // a…g
    const onB = S(lt(1) + 0.2, lt(1) + 0.8, u);
    words.forEach((c, i) => { c.position.set(WX(i), WY, 0); pop(c, onB * S(lt(1) + 0.2 + i * 0.1, lt(1) + 0.6 + i * 0.1, u));
      const ov = (i === 2 || i === 4) ? S(lt(1) + 6.4, lt(1) + 7.0, u) : 0; tint(c, colLerp(C.blue, C.amber, ov), 0.4); });
    frames.forEach((f, j) => { const t = lt(1) + 5.2 + j * 1.0, s = j * 2; f.position.set(WX(s + 1), WY + 1.0 + j * 0.95, 0); setOpacity(f, S(t, t + 0.5, u)); });
    // labels
    label("step = size − overlap", V(4.2, 1.5, 0), "tag violet", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - outA));
    SP.forEach(([a], i) => label(`start ${a}`, V(RX + a * K - 0.5, 3.2 + i * 0.6, 0.3), "small", S(lt(0) + 4.8 + i * 0.6, lt(0) + 5.3 + i * 0.6, u) * (1 - outA)));
    label("600 words", V(RX + 4.5, 2.4, 0.4), "small", onA);
    label("+150 each time", V(RX + 10.0, 4.4, 0), "tag teal", S(lt(0) + 7.6, lt(0) + 8.2, u) * (1 - outA));
    label("overlap 50", V(RX + 150 * K + 0.4, 4.35, 0.4), "small amber", S(lt(0) + 6.2, lt(0) + 6.8, u) * (1 - outA));
    words.forEach((c, i) => label(W[i], c.position.clone().add(V(0, 0, 0.35)), "", c.scale.x));
    ["a b c", "c d e", "e f g"].forEach((s, j) => label(`${j}: "${s}"`, V(WX(j * 2 + 1) + 2.3, WY + 1.0 + j * 0.95, 0), "code teal", S(lt(1) + 5.4 + j * 1.0, lt(1) + 5.9 + j * 1.0, u)));
    label("reaches g → stop", V(WX(5), WY - 0.8, 0.4), "small amber", S(lt(2) + 0.8, lt(2) + 1.4, u));
    screenLabel("words = text.split()   # any whitespace run\nstep  = size - overlap\nstart = 0, step, 2·step, …\n  chunk = words[start : start + size]\n  stop when start + size ≥ len(words)\nno words → []", 110, 300, "panel teal", S(lt(2) - 0.2, lt(2) + 0.5, u));
    label("10–20% overlap: boundary sentence stays whole", V(3.6, 0.3, 0), "tag amber", S(lt(3) + 0.4, lt(3) + 1.0, u));
    fx("sparkle", V(WX(5), WY + 2.9, 0.4), u, lt(1) + 7.4, { pal: "teal", size: 1.0 });
    keyTag("200 / 50 → a chunk every 150", S(lt(0) + 8.2, lt(0) + 9.0, u), "violet");
  } };
})();

// 3 · Split by structure: sections → paragraphs → sentences; size only as fallback; never cut tables or code in half
const B3 = (() => {
  const g = new THREE.Group();
  const BL = [["# Refunds", C.violet, 0.5], ["paragraph", C.blue, 0.9], ["paragraph", C.blue, 0.9], ["| plan | price |  table", C.amber, 1.3], ["## API keys", C.violet, 0.5], ["```code block```", C.pink, 1.1], ["paragraph", C.blue, 0.8]];
  let y = 5.7; const YS = BL.map(([, , h]) => { const c = y - h / 2; y -= h + 0.12; return c; });
  const blocks = BL.map(([, c, h]) => { const b = slab(c, 5.6, h, 0.6); g.add(b); return b; });
  const cutR = [2.95, 1.2].map(() => { const r = box(7.0, 0.05, 0.9, glow(C.red, 0.9), 0.01); g.add(r); return r; });
  const cutT = [YS[3] + 1.3 / 2 + 0.06, YS[4] + 0.31, YS[6] + 0.46].map(() => { const r = box(7.0, 0.05, 0.9, glow(C.teal, 0.9), 0.01); g.add(r); return r; });
  const cutTY = [YS[1] + 0.51, YS[3] + 0.71, YS[5] + 0.61];
  return { group: g, update(u, lt) {
    RIG(u);
    blocks.forEach((b, i) => { b.position.set(3.4, YS[i], 0); pop(b, S(lt(0) + 0.6 + i * 0.15, lt(0) + 1.0 + i * 0.15, u)); });
    // naive size cuts slice the table and the code block
    const kr = S(lt(2) + 0.8, lt(2) + 1.4, u), gone = S(lt(2) + 3.6, lt(2) + 4.2, u);
    cutR[0].position.set(3.4, YS[3], 0.1); cutR[1].position.set(3.4, YS[5], 0.1); cutR.forEach((r) => pop(r, kr * (1 - gone)));
    tint(blocks[3], colLerp(C.amber, C.red, kr * (1 - gone)), 0.4); tint(blocks[5], colLerp(C.pink, C.red, kr * (1 - gone)), 0.4);
    // structure cuts between sections and around the table and code
    cutT.forEach((r, i) => { r.position.set(3.4, cutTY[i], 0.1); pop(r, S(lt(0) + 2.4 + i * 0.5, lt(0) + 2.8 + i * 0.5, u) * (1 - kr * (1 - gone))); });
    // labels
    BL.forEach(([n], i) => label(n, blocks[i].position.clone().add(V(0, 0, 0.4)), "small", blocks[i].visible ? blocks[i].scale.x : 0));
    screenLabel("1. sections (# headings)\n2. paragraphs\n3. sentences\n4. word count: fallback only", 110, 300, "panel violet", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    label("answer spans 2 paragraphs → keep the section together", V(-3.8, 0.8, 0), "tag teal", S(lt(1) + 2.2, lt(1) + 2.8, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("cut by size: half a table ✗", V(8.2, YS[3], 0), "small red", kr * (1 - gone));
    label("half a function ✗", V(7.8, YS[5], 0), "small red", kr * (1 - gone));
    screenLabel("keep tables, code, lists whole\nor repeat the table header\nin every piece", 110, 300, "panel amber", S(lt(2) + 3.4, lt(2) + 4.0, u));
    fx("boom", V(3.4, YS[3], 0.4), u, lt(2) + 1.0, { size: 0.8, pal: "fire" });
    keyTag("Structure first, size second", S(lt(1) + 3.2, lt(1) + 4.0, u), "violet");
  } };
})();

// 4 · Self-describing chunks: prefix "Security policy > API keys"; store source and position
const B4 = (() => {
  const g = new THREE.Group();
  const body = slab(C.blue, 7.6, 1.0, 0.6), head = slab(C.teal, 7.6, 0.7, 0.6); g.add(body, head);
  const meta = [0, 1, 2].map(() => { const c = cell(C.amber, 2.3, 0.55, 0.4, 0.4); g.add(c); return c; });
  return { group: g, update(u, lt) {
    RIG(u);
    body.position.set(2.0, 2.8, 0); pop(body, S(lt(0) + 0.8, lt(0) + 1.4, u));
    const kh = S(lt(1) + 0.8, lt(1) + 1.8, u); head.position.set(2.0, lerp(5.4, 3.7, kh), 0); pop(head, S(lt(1) + 0.4, lt(1) + 0.8, u));
    tint(body, colLerp(C.blue, C.red, win(lt(0) + 4.6, lt(1) + 1.6, u, 0.4) * 0.7), 0.4);
    meta.forEach((c, i) => { c.position.set(-0.4 + i * 2.5, 1.5, 0); pop(c, S(lt(2) + 0.4 + i * 0.4, lt(2) + 0.8 + i * 0.4, u)); });
    label("“It must be renewed every 12 months.”", V(2.0, 2.8, 0.4), "", body.scale.x);
    label("what must? ✗", V(6.6, 2.0, 0), "tag red", win(lt(0) + 4.6, lt(1) + 1.6, u, 0.4));
    label("Security policy > API keys", head.position.clone().add(V(0, 0, 0.4)), "", head.scale.x);
    label("better search · better answers", V(2.0, 5.0, 0), "tag teal", S(lt(1) + 5.0, lt(1) + 5.6, u));
    ["source: security.pdf", "position: 12", "section: API keys"].forEach((s, i) => label(s, meta[i].position.clone().add(V(0, 0, 0.35)), "small", meta[i].scale.x));
    label("cite it · update it", V(2.0, 0.6, 0), "small amber", S(lt(2) + 1.8, lt(2) + 2.4, u));
    fx("sparkle", V(2.0, 3.4, 0.4), u, lt(1) + 1.8, { pal: "teal", size: 1.2 });
    keyTag("Each chunk must stand alone", S(lt(1) + 3.4, lt(1) + 4.2, u), "teal");
  } };
})();

// 5 · Test to pick a size: one huge chunk = blurry vector + costly hits; tiny = no context; check real questions
const B5 = (() => {
  const g = new THREE.Group();
  const QP = [[-5.6, 4.6], [-3.6, 5.2], [-2.2, 3.4], [-5.2, 1.6], [-3.0, 1.2]].map(([x, y]) => V(x, y, 0));
  const qd = QP.map(() => { const s = sph(0.16, glow(C.amber, 0.9)); g.add(s); return s; });
  const blur = sph(0.42, glow(C.blue, 0.6)); blur.position.set(-4.0, 3.2, 0); g.add(blur);
  const links = QP.map((p) => { const r = rod(C.blue, 0.02, 0.4); r.userData.set(p, V(-4.0, 3.2, 0)); g.add(r); return r; });
  const SZ = ["200 words", "800 words"], RES = [[1, 1, 1, 1, 0], [1, 0, 1, 0, 0]];
  const grid = RES.map((r) => r.map(() => { const c = cell(C.blue, 0.7, 0.55, 0.4, 0.4); g.add(c); return c; }));
  return { group: g, update(u, lt) {
    RIG(u);
    const outA = S(lt(2) - 0.4, lt(2) + 0.2, u);
    qd.forEach((d, i) => { d.position.copy(QP[i]); pop(d, S(lt(0) + 0.6 + i * 0.1, lt(0) + 1.0 + i * 0.1, u) * (1 - outA)); });
    pop(blur, S(lt(0) + 1.6, lt(0) + 2.2, u) * (1 - outA) * (1 - S(lt(1) - 0.2, lt(1) + 0.4, u) * 0.6)); blur.scale.multiplyScalar(1 + 0.6 * S(lt(0) + 2.2, lt(0) + 4.2, u));
    links.forEach((r) => setOpacity(r, S(lt(0) + 5.0, lt(0) + 5.6, u) * 0.5 * (1 - outA)));
    grid.forEach((row, j) => row.forEach((c, i) => { c.position.set(2.4 + i * 1.0, 4.2 - j * 1.2, 0); const t = lt(2) + 3.6 + j * 1.4 + i * 0.15;
      pop(c, S(t, t + 0.3, u)); tint(c, colLerp(C.blue, RES[j][i] ? C.teal : C.red, S(t + 0.3, t + 0.6, u)), 0.4); }));
    // labels
    label("whole document = 1 vector", V(-4.0, 5.9, 0), "tag blue", S(lt(0) + 7.0, lt(0) + 7.6, u) * (1 - outA));
    label("matches all 5 questions weakly · 1 hit = thousands of tokens", V(-2.6, 0.3, 0), "small red", S(lt(0) + 7.6, lt(0) + 8.2, u) * (1 - outA));
    label("tiny chunks: precise · no context", V(4.6, 5.9, 0), "tag amber", win(lt(1) + 0.4, lt(2) + 0.2, u, 0.3));
    ["Q1", "Q2", "Q3", "Q4", "Q5"].forEach((s, i) => label(s, V(2.4 + i * 1.0, 5.0, 0), "small", S(lt(2) + 3.2, lt(2) + 3.6, u)));
    SZ.forEach((s, j) => label(s, V(0.6, 4.2 - j * 1.2, 0), "small", S(lt(2) + 3.4 + j * 1.4, lt(2) + 3.8 + j * 1.4, u)));
    label("4 / 5", V(7.6, 4.2, 0), "code teal", S(lt(2) + 5.0, lt(2) + 5.5, u));
    label("2 / 5", V(7.6, 3.0, 0), "code red", S(lt(2) + 6.4, lt(2) + 6.9, u));
    screenLabel("for each real question:\n  which chunk answers it?\n  did it come back?\ncompare sizes · keep the winner", 110, 300, "panel teal", S(lt(2) + 0.4, lt(2) + 1.0, u));
    label("your own test, your own numbers", V(4.6, 1.8, 0), "small dim", S(lt(2) + 7.0, lt(2) + 7.6, u));
    keyTag("Pick size by testing questions", S(lt(2) + 7.4, lt(2) + 8.2, u), "teal");
  } };
})();

lessonRun({
  course: "AI engineering", n: 7, title: "Chunking", color: C.teal,
  takeaway: "Step = size − overlap; split on structure; label every chunk; test the size.",
  beats: [
    { t: "Why we chunk", scene: FILM[7] },
    { t: "Size, step and overlap", scene: B2 },
    { t: "Split by structure", scene: B3 },
    { t: "Self-describing chunks", scene: B4 },
    { t: "Test to pick a size", scene: B5 },
  ],
});
