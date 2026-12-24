// Lesson video ai-01 · How an LLM works. Beat 1 reuses the film's scene 1 (next token, context window); beats 2-5 cover
// tokenization (the code problem's greedy longest match), prefill vs decode and attention cost, statelessness and the
// context budget, and training + hallucination. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, ease, win, mat, glow, box, cell, glassBox, setOpacity, pop, tint, colLerp, label, screenLabel,
  keyTag, camKeys, fx, tube } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, mtop, trip, hop, docCard, slab, ring, mkPool, flow } from "../../kits/ai/kit.js";

// one steady framing for the new beats: z = 0 plane, x ≈ ±8.8 and y ≈ -0.6 … 7.5 on screen
const RIG = (u, p = V(0, 3.2, 17), l = V(0, 2.6, 0)) => camKeys(u, [[0, p, l]], 0.3);
// a horizontal bar from x0, length w (scaled box), centred at y, z
const bar = (color) => box(1, 0.55, 0.55, mat(color, { e: color, ei: 0.45, r: 0.4 }), 0.04);
const setBar = (b, x0, w, y, z = 0) => { b.scale.set(Math.max(0.001, w), 1, 1); b.position.set(x0 + w / 2, y, z); b.visible = w > 0.01; };

// 2 · Tokens, not words: greedy longest match over a small vocabulary; -1 for unknown; limits are in tokens
const B2 = (() => {
  const g = new THREE.Group();
  const TA = "unbelievable", TB = "un?able", DX = 0.68, X0 = -0.6, YC = 4.3;
  const mkRow = (s, col) => [...s].map(() => { const c = cell(col, 0.6, 0.6, 0.4, 0.3); g.add(c); return c; });
  const RA = mkRow(TA, C.blue), RB = mkRow(TB, C.blue);
  const SEGA = [[0, 2, 0, "un"], [2, 8, 1, "believ"], [8, 12, 2, "able"]];
  const SEGB = [[0, 2, 0, "un"], [2, 3, -1, "?"], [3, 7, 2, "able"]];
  const brA = SEGA.map(() => { const b = glassBox(1, 0.9, 0.7, C.amber, 0.06); g.add(b); return b; });
  const tkA = SEGA.map(([a, b]) => { const s = slab(C.teal, (b - a) * DX - 0.1, 0.6, 0.6); g.add(s); return s; });
  const tkB = SEGB.map(([a, b, id]) => { const s = slab(id < 0 ? C.red : C.teal, (b - a) * DX - 0.1, 0.6, 0.6); g.add(s); return s; });
  const lim = glassBox(9.0, 0.8, 0.8, C.teal, 0.05); g.add(lim);
  const est = bar(C.blue), real = bar(C.teal);  g.add(est, real);
  const cx = (a, b) => X0 + ((a + b - 1) / 2) * DX;
  return { group: g, update(u, lt) {
    RIG(u);
    const outA = S(lt(2) - 0.4, lt(2) + 0.2, u), inB = S(lt(2) + 0.1, lt(2) + 0.6, u), outB = S(lt(3) - 0.4, lt(3) + 0.2, u);
    RA.forEach((c, i) => { pop(c, S(0.8 + i * 0.06, 1.3 + i * 0.06, u) * (1 - outA)); c.position.set(X0 + i * DX, YC, 0); });
    RB.forEach((c, i) => { pop(c, inB * (1 - outB)); c.position.set(X0 + i * DX, YC, 0); tint(c, colLerp(C.blue, C.red, i === 2 ? S(lt(2) + 1.2, lt(2) + 1.6, u) : 0), 0.3); });
    // A: un → believ → able, one bracket and one token at a time
    const tA = (s) => lt(1) + 4.0 + s * 0.7;
    SEGA.forEach(([a, b], s) => {
      const k = S(tA(s), tA(s) + 0.4, u), d = S(tA(s) + 0.5, tA(s) + 1.1, u);
      const br = brA[s]; br.position.set(cx(a, b), YC, 0); br.scale.set((b - a) * DX + 0.05, 1, 1); setOpacity(br, win(tA(s), tA(s) + 1.3, u, 0.25) * (1 - outA));
      const t = tkA[s]; t.position.set(cx(a, b), lerp(YC, 2.7, d), 0); pop(t, Math.min(k, 1 - outA));
    });
    const tB = (s) => lt(2) + 0.6 + s * 0.8;
    SEGB.forEach(([a, b], s) => { const t = tkB[s]; const d = S(tB(s), tB(s) + 0.6, u); t.position.set(cx(a, b), lerp(YC, 2.7, d), 0); pop(t, S(tB(s), tB(s) + 0.3, u) * (1 - outB)); });
    // limits are counted in tokens: a character estimate fits, the real token count does not
    const L0 = -0.6, LW = 9.0, kE = S(lt(3) + 0.6, lt(3) + 1.8, u), kR = S(lt(3) + 5.2, lt(3) + 6.4, u), inL = S(lt(3) - 0.2, lt(3) + 0.4, u);
    lim.position.set(L0 + LW / 2, 3.6, 0); setOpacity(lim, inL);
    setBar(est, L0, LW * 0.95 * kE, 3.6, 0.0); setOpacity(est, inL * (1 - 0.6 * kR));
    setBar(real, L0, LW * 1.1 * kR, 2.2, 0); tint(real, colLerp(C.teal, C.red, S(lt(3) + 6.0, lt(3) + 6.5, u)), 0.5);
    // labels
    screenLabel("vocab  (id: piece)\n 0 \"un\"    1 \"believ\"\n 2 \"able\"  3 \"a\"\n 4 \"b\"     5 \"e\"   …", 110, 300, "panel", S(lt(0) + 2.5, lt(0) + 3.2, u) * (1 - outB));
    RA.forEach((c, i) => label(TA[i], c.position.clone().add(V(0, 0, 0.3)), "", c.visible ? c.scale.x : 0));
    RB.forEach((c, i) => label(TB[i], c.position.clone().add(V(0, 0, 0.3)), "", c.visible ? c.scale.x : 0));
    label("common word → 1 token", V(1.4, 1.2, 0), "tag teal", win(lt(0) + 4.0, lt(1) + 3.6, u));
    label("rare word → pieces", V(5.6, 1.2, 0), "tag amber", win(lt(0) + 4.8, lt(1) + 3.6, u));
    label("longest match first", V(3.2, 5.6, 0), "tag amber", win(lt(1) + 1.2, lt(2), u));
    SEGA.forEach(([a, b, id, p], s) => label(`${p} → ${id}`, tkA[s].position.clone().add(V(0, 0, 0.45)), "code teal", tkA[s].visible ? S(tA(s) + 0.6, tA(s) + 1.0, u) * (1 - outA) : 0));
    SEGB.forEach(([a, b, id, p], s) => label(`${id}`, tkB[s].position.clone().add(V(0, 0, 0.45)), "code " + (id < 0 ? "red" : "teal"), tkB[s].visible ? S(tB(s) + 0.4, tB(s) + 0.8, u) * (1 - outB) : 0));
    label("[0, 1, 2]", V(cx(0, 12), 1.5, 0), "num teal", S(tA(2) + 1.2, tA(2) + 1.7, u) * (1 - outA));
    label("no match → -1, advance 1 char", V(cx(0, 7), 1.5, 0), "tag red", S(lt(2) + 1.6, lt(2) + 2.2, u) * (1 - outB));
    label("limit: 8,000 tokens", V(L0 + LW / 2, 4.55, 0), "tag teal", inL);
    label("characters ÷ 4 ≈ 7,600 · fits?", V(L0 + LW * 0.47, 3.6, 0.5), "small", S(lt(3) + 1.2, lt(3) + 1.8, u) * (1 - kR));
    label("tokenizer count: 8,800 ✗ over", V(L0 + LW * 0.5, 2.2, 0.5), "code red", S(lt(3) + 6.2, lt(3) + 6.8, u));
    label("code · numbers · other languages: more tokens per word", V(3.9, 0.9, 0), "small amber", S(lt(3) + 2.6, lt(3) + 3.2, u));
    fx("sparkle", V(cx(0, 12), 2.7, 0.4), u, tA(2) + 1.1, { pal: "teal", size: 1.2 });
    keyTag("Limits and prices are in tokens", S(lt(3) + 7.0, lt(3) + 7.8, u), "teal");
  } };
})();

// 3 · Prefill, then decode: the prompt in one parallel pass; one pass per output token; stop; attention cost ~ n²
const B3 = (() => {
  const g = new THREE.Group();
  const P = ["Explain", "tokens", "in", "one", "line", "."], O = ["Text", "is", "split", "into", "pieces", "<end>"];
  const px = (i) => -8.0 + i * 1.18, ox = (j) => 2.9 + j * 1.15, Y = 0.5;
  const pc = P.map(() => { const c = cell(C.blue, 1.05, 0.6, 0.6, 0.3); g.add(c); return c; });
  const oc = O.map((_, j) => { const c = cell(j === 5 ? C.amber : C.teal, 1.0, 0.6, 0.6, 0.3); g.add(c); return c; });
  const M = model(C.violet, 0.95); M.position.set(0.3, 0, 0); g.add(M);
  const pk = P.map(() => { const p = mkPool(g, 1, C.blue, 0.26)[0]; return p; });
  const dp = O.map(() => mkPool(g, 1, C.violet, 0.24)[0]);
  const pre = bar(C.teal), dec = bar(C.amber); g.add(pre, dec);
  // attention: arcs from the newest token ("pieces") to every earlier token
  const tops = [...P.map((_, i) => V(px(i), Y + 0.35, 0)), ...O.slice(0, 4).map((_, j) => V(ox(j), Y + 0.35, 0))], src = V(ox(4), Y + 0.35, 0);
  const arcs = tops.map((p) => { const m = p.clone().lerp(src, 0.5); m.y += 0.6 + src.distanceTo(p) * 0.18; const t = tube([src, m, p], 0.025, C.pink, { ei: 0.9 }); g.add(t); return t; });
  const grid = (n, x0) => { const a = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const b = box(0.24, 0.24, 0.24, glow(C.pink, 0.6), 0.03); b.position.set(x0 + c * 0.3, 5.6 - r * 0.3, 0); g.add(b); a.push(b); } return a; };
  const G4 = grid(4, -6.8), G8 = grid(8, -3.0);
  return { group: g, update(u, lt) {
    RIG(u);
    pop(M, S(0.4, 1.0, u)); pulse(M, u);
    pc.forEach((c, i) => { c.position.set(px(i), Y, 0); pop(c, S(0.8 + i * 0.12, 1.3 + i * 0.12, u)); });
    // prefill: all prompt tokens enter together
    const tp = lt(0) + 3.0;
    pk.forEach((p, i) => trip(p, u, tp, 1.2, [V(px(i), Y + 0.5, 0), V(px(i), 2.2, 0), mid(M)]));
    pc.forEach((c, i) => tint(c, colLerp(C.blue, C.teal, win(tp, tp + 1.3, u, 0.3)), 0.3 + 0.4 * win(tp, tp + 1.3, u, 0.3)));
    // decode: one pass per token
    const tj = (j) => (j < 5 ? lt(1) + 0.9 + j * 1.0 : lt(2) + 0.6);
    let passes = 0;
    oc.forEach((c, j) => {
      const t = tj(j); trip(dp[j], u, t - 0.9, 0.9, [V(px(0), Y + 0.9, 0.5), V(-2.5, 2.0, 0.5), mid(M)]);
      if (u < t) { c.visible = false; return; } passes = j + 1;
      const k = ease((u - t) / 0.9); c.position.copy(hop(mtop(M, 2.2), V(ox(j), Y, 0), k, 1.0)); pop(c, 1);
    });
    // timeline bars: one short prefill, a long decode
    const kb = S(lt(1) + 0.3, lt(1) + 0.9, u), kd = S(lt(1) + 1.0, lt(1) + 5.6, u), outBars = 1 - S(lt(3) - 0.3, lt(3) + 0.3, u);
    setBar(pre, -6.5, 1.0 * kb, 4.6); setOpacity(pre, outBars); setBar(dec, -6.5, 12 * kd, 3.5); setOpacity(dec, outBars);
    // attention arcs and the n² grids
        arcs.forEach((a, i) => setOpacity(a, S(lt(3) + 1.0 + i * 0.12, lt(3) + 1.4 + i * 0.12, u)));
    G4.forEach((b, i) => pop(b, S(lt(3) + 4.0 + i * 0.03, lt(3) + 4.3 + i * 0.03, u)));
    G8.forEach((b, i) => pop(b, S(lt(3) + 5.4 + i * 0.012, lt(3) + 5.7 + i * 0.012, u)));
    // labels
    P.forEach((s, i) => label(s, V(px(i), Y, 0.4), "small", pc[i].scale.x));
    O.forEach((s, j) => label(s, V(ox(j), oc[j].position.y, 0.4), j === 5 ? "small amber" : "small", oc[j].visible ? 1 : 0));
    label("prompt", V(px(2.5), -0.4, 0.4), "tag blue", S(1.4, 2.0, u));
    label("prefill: 1 parallel pass", mtop(M, 3.0), "tag teal", win(tp + 0.4, lt(1) + 0.6, u));
    label(`forward pass ${passes}`, mtop(M, 3.0), "tag violet", passes > 0 && u < lt(3) ? 1 : 0);
    label("prompt → 1 pass", V(-3.2, 4.6, 0), "code teal", kb * outBars);
    label("answer → 1 pass per token", V(-1.2, 3.5, 0.4), "code amber", S(lt(1) + 2.0, lt(1) + 2.6, u) * outBars);
    label("stop: <end> token or max_tokens", V(ox(3), 2.3, 0), "tag amber", S(lt(2) + 1.2, lt(2) + 1.8, u) * outBars);
    label("self-attention: each token looks back at every earlier one", V(-1.2, 2.6, 0), "small", S(lt(3) + 1.6, lt(3) + 2.2, u));
    label("4 tokens: 16", V(-6.35, 6.3, 0), "code", S(lt(3) + 4.2, lt(3) + 4.7, u));
    label("8 tokens: 64 → ×4", V(-1.95, 6.3, 0), "code amber", S(lt(3) + 6.0, lt(3) + 6.5, u));
    fx("spark", mid(M), u, tp + 1.15, { size: 1.0 });
    keyTag("Output length drives latency", S(lt(1) + 3.6, lt(1) + 4.4, u), "amber");
  } };
})();

// 4 · No memory between calls: the app resends history; the context budget; overflow → summarise the oldest turns
const B4 = (() => {
  const g = new THREE.Group();
  const M = model(C.violet, 0.95); M.position.set(6.6, 0, 0); g.add(M);
  const ROWS = [["sys", "U1"], ["sys", "U1", "A1", "U2"], ["sys", "U1", "A1", "U2", "A2", "U3"]];
  const COL = { sys: C.violet, U: C.blue, A: C.teal };
  const rows = ROWS.map((r) => r.map((s) => { const c = cell(COL[s[0]] ?? COL.sys, 0.85, 0.6, 0.5, 0.3); g.add(c); return c; }));
  const sends = ROWS.map(() => mkPool(g, 1, C.amber, 0.3)[0]);
  const ry = (k) => 4.9 - k * 1.45, rx = (i) => -6.8 + i * 0.95;
  // budget: system · old history · recent history · documents · reserved output, in an 8,000-token window
  const SEG = [["system", C.violet], ["older turns", C.blue], ["recent turns", C.blue], ["documents", C.teal], ["answer", C.amber]];
  const segs = SEG.map(([, c]) => { const b = bar(c); g.add(b); return b; });
  const frame = glassBox(12, 1.1, 0.9, C.teal, 0.04); g.add(frame);
  const K = 12 / 8000, BX = -7.0, BY = 2.4;
  return { group: g, update(u, lt) {
    RIG(u);
    const outRows = S(lt(2) - 0.4, lt(2) + 0.2, u);
    pop(M, S(0.4, 1.0, u) * (1 - S(lt(2) - 0.4, lt(2) + 0.2, u))); pulse(M, u);
    ROWS.forEach((r, k) => {
      const t = lt(1) + 0.3 + k * 1.3;
      rows[k].forEach((c, i) => { c.position.set(rx(i), ry(k), 0); pop(c, S(t + i * 0.08, t + 0.4 + i * 0.08, u) * (1 - outRows)); });
      trip(sends[k], u, t + 0.6, 1.0, [V(rx(r.length - 1) + 0.6, ry(k), 0), mid(M)]);
    });
    // budget bar
    const inB = S(lt(2) - 0.2, lt(2) + 0.5, u);
    const grow = S(lt(3) + 0.1, lt(3) + 1.3, u), squash = S(lt(3) + 2.4, lt(3) + 3.4, u);
    const T = [1000, lerp(1500, 300, squash), lerp(1500, 2700, grow), 2500, 1500];
    const T0 = [1.9, 3.1, 3.3, 4.2, 5.6]; const ks = T0.map((t) => S(lt(2) + t, lt(2) + t + 0.5, u));
    let x = BX;
    segs.forEach((b, i) => { const w = T[i] * K * ks[i]; setBar(b, x, w, BY, 0); setOpacity(b, inB); x += w; });
    const total = T.reduce((a, b) => a + b, 0), over = total > 8001 && ks[4] > 0.99;
    tint(segs[1], colLerp(C.blue, C.red, over ? S(lt(3) + 1.0, lt(3) + 1.4, u) : 0).lerp(new THREE.Color(C.pink), squash), 0.45);
    frame.position.set(BX + 6, BY, 0); setOpacity(frame, inB);
    tint(frame, colLerp(C.teal, C.red, over ? S(lt(3) + 1.0, lt(3) + 1.4, u) : 0), 0.6);
    // labels
    label("weights fixed while you chat", mtop(M, 2.9), "tag violet", S(lt(0) + 2.2, lt(0) + 2.8, u) * (1 - outRows));
    ROWS.forEach((r, k) => { label(`call ${k + 1}`, V(rx(-1) - 0.1, ry(k), 0), "small amber", rows[k][0].visible ? rows[k][0].scale.x : 0);
      r.forEach((s, i) => label(s, rows[k][i].position.clone().add(V(0, 0, 0.35)), "small", rows[k][i].visible ? rows[k][i].scale.x : 0)); });
    label("the app resends the history every call", V(0.4, 0.4, 0), "tag teal", S(lt(1) + 3.6, lt(1) + 4.2, u) * (1 - outRows));
    label("window: 8,000 tokens", V(BX + 6, BY + 1.2, 0), "tag teal", inB);
    let xl = BX; SEG.forEach(([n], i) => { const w = T[i] * K; const a = inB * S(lt(2) + T0[i] + 0.3, lt(2) + T0[i] + 0.8, u);
      if (!(i === 1 && squash > 0.5)) label(i === 2 ? "" : n, V(xl + w / 2, BY - 0.85 - (i % 2) * 0.55, 0), "small", i === 2 ? 0 : a);
      label(`${Math.round(T[i]).toLocaleString("en-US")}`, V(xl + w / 2, BY, 0.5), "num s", a * (i === 1 && squash > 0.3 ? 0 : 1)); xl += w; });
    label("history", V(BX + (1000 + 1500) * K, BY + 1.0, 0), "small blue", inB * S(lt(2) + 3.4, lt(2) + 3.9, u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    label(`${Math.round(total).toLocaleString("en-US")} > 8,000 ✗`, V(4.5, 4.2, 0), "code red", over ? win(lt(3) + 1.1, lt(3) + 2.8, u, 0.3) : 0);
    label("older turns → short summary", V(BX + 1000 * K + 0.6, BY + 1.9, 0), "tag amber", S(lt(3) + 2.8, lt(3) + 3.4, u));
    fx("poof", V(BX + (1000 + 900) * K, BY, 0.4), u, lt(3) + 2.4, { size: 1.2 });
    keyTag("Stateless: resend what it needs", S(lt(1) + 4.4, lt(1) + 5.2, u), "teal");
  } };
})();

// 5 · Trained to sound right: pre-training → instruction + preference tuning; plausible ≠ true; ground and check
const B5 = (() => {
  const g = new THREE.Group();
  const docs = Array.from({ length: 9 }, (_, i) => { const d = docCard(0xdfe7ec, 0.9, 1.1); d.position.set(-7.6 + (i % 3) * 0.55, 0, -0.9 + Math.floor(i / 3) * 0.7); g.add(d); return d; });
  const M = model(C.violet, 0.95); g.add(M);
  const r1 = ring(1.45, C.blue, 0.06), r2 = ring(1.45, C.amber, 0.06); [r1, r2].forEach((r, i) => { r.rotation.y = Math.PI / 2; r.position.set(i ? 2.6 : -0.2, 1.1, 0); g.add(r); });
  const pk = mkPool(g, 8, C.blue, 0.2);
  const SH = ["retrieved sources", "tools", "checks in code"];
  const sh = SH.map(() => { const c = cell(C.teal, 1.0, 1.0, 0.25, 0.5); g.add(c); return c; });
  return { group: g, update(u, lt) {
    RIG(u);
    const outD = S(lt(1) - 0.2, lt(1) + 0.6, u);
    docs.forEach((d, i) => pop(d, S(0.8 + i * 0.08, 1.2 + i * 0.08, u) * (1 - outD)));
    const mv = S(lt(1) + 0.4, lt(1) + 4.4, u); M.position.set(lerp(-3.0, 5.6, mv), 0, 0); pop(M, S(0.5, 1.1, u)); pulse(M, u);
    tint(M.userData.core, colLerp(C.violet, C.teal, S(lt(1) + 2.6, lt(1) + 4.2, u)), 1.1);
    flow(pk, u, { t0: lt(0) + 2.0, t1: lt(1) - 0.3, gap: 0.3, dur: 1.0, path: (e, k) => hop(V(-7.0 + (e % 3) * 0.5, 1.0, -0.2), mid(M), ease(k), 1.2) });
    [r1, r2].forEach((r, i) => { const t = lt(1) + (i ? 2.7 : 1.3); setOpacity(r, S(t - 0.8, t - 0.2, u) * (1 - S(lt(2) + 0.5, lt(2) + 1.2, u))); tint(r, colLerp(i ? C.amber : C.blue, C.teal, win(t, t + 1.2, u, 0.3)), 0.9); });
    // fixes: three shields slide in beside the answer
    const tf = lt(3) + 2.0;
    sh.forEach((c, i) => { const k = S(tf + i * 0.5, tf + 0.4 + i * 0.5, u); c.position.set(-2.2 + i * 1.9, lerp(-1, 0.9, k), 0.6); pop(c, k); });
    const fixed = S(tf + 1.8, tf + 2.3, u);
    // labels
    label("huge amount of text", V(-7.05, 2.3, 0), "tag blue", S(1.2, 1.8, u) * (1 - outD));
    label("pre-training: predict the next token", V(-2.6, 4.0, 0), "tag violet", win(lt(0) + 2.6, lt(1) + 0.8, u));
    label("instruction tuning", V(-0.2, 3.1, 0), "tag blue", S(lt(1) + 0.5, lt(1) + 1.1, u) * (1 - S(lt(2) + 0.5, lt(2) + 1.2, u)));
    label("preference tuning (RLHF)", V(2.9, 3.6, 0), "tag amber", S(lt(1) + 1.6, lt(1) + 2.2, u) * (1 - S(lt(2) + 0.5, lt(2) + 1.2, u)));
    label("chat model", mtop(M, 2.7), "small teal", S(lt(1) + 4.0, lt(1) + 4.6, u));
    const ans = fixed < 0.5 ? "“The Eiffel Tower opened in 1899.”" : "“It opened in 1889 [source 1].”";
    label(ans, V(1.6, 4.4, 0), "code " + (fixed < 0.5 ? "red" : "teal"), S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("fluent · confident · wrong (it was 1889)", V(1.6, 3.4, 0), "tag red", S(lt(2) + 2.6, lt(2) + 3.2, u) * (1 - fixed));
    label("plausible ≠ true", V(-5.6, 4.1, 0), "tag amber", S(lt(2) + 0.3, lt(2) + 0.9, u));
    label("temperature ↓  ✗ doesn't fix it", V(-5.6, 3.2, 0), "tag dim", S(lt(3) + 0.4, lt(3) + 1.0, u));
    SH.forEach((s, i) => label(s, sh[i].position.clone().add(V(0, -0.85, 0.5)), "small teal", sh[i].visible ? sh[i].scale.x : 0));
    fx("boom", V(1.6, 4.4, 0), u, lt(2) + 2.4, { size: 0.9, pal: "fire" });
    fx("sparkle", V(1.6, 4.4, 0), u, tf + 1.9, { size: 1.1, pal: "teal" });
    keyTag("Predicts plausible text, not facts", S(lt(2) + 3.4, lt(2) + 4.2, u), "amber");
  } };
})();

lessonRun({
  course: "AI engineering", n: 1, title: "How an LLM works", color: C.violet,
  takeaway: "Tokens in, one token per pass out; resend what it needs, and check what it says.",
  beats: [
    { t: "One token at a time", scene: FILM[1] },
    { t: "Tokens, not words", scene: B2 },
    { t: "Prefill, then decode", scene: B3 },
    { t: "No memory between calls", scene: B4 },
    { t: "Trained to sound right", scene: B5 },
  ],
});
