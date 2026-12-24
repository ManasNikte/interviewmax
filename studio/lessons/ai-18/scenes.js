// Lesson video ai-18 · Fine-tuning. Beat 1 reuses the film's fine-tuning scene; beats 2-4 cover behaviour vs facts
// (+ SFT vs preference data), counting LoRA parameters (the code problem) with B starting at zero, and adapters +
// evaluation against the prompted baseline. Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, at, setOpacity, pop, tint, colLerp, box, mat, cell, dbCyl, packet, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, mtop, slab, docCard, trip, hop } from "../../kits/ai/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const CAM = (u) => camKeys(u, [[0, V(3.6, 5.4, 15.5), V(3.6, 1.8, 0)]], 0.35);
const F = (lt, s) => (i, f = 0) => lt(i) + f * (s.le(i) - lt(i));      // time at fraction f through line i

// 2 · Behaviour, not facts: style goes into weights; weekly prices come from a tool; when it pays off; SFT vs preference
const B2 = (() => {
  const g = new THREE.Group();
  const M = model(C.violet, 1.0); at(M, 6.2, 0, 0); g.add(M);
  const beh = [0, 1, 2].map(() => packet(C.teal, 0.42)); beh.forEach((p) => g.add(p));
  const price = packet(C.red, 0.42); g.add(price);
  const T = dbCyl(C.blue, 0.8, 1.4); at(T, 10.2, 0, 0); g.add(T);
  const live = packet(C.teal, 0.42); g.add(live);
  const ex = Array.from({ length: 30 }, (_, i) => { const c = cell(C.teal, 0.42, 0.3, 0.42, 0.45); at(c, 2.6 + (i % 6) * 0.5, 0.2 + Math.floor(i / 6) * 0.36, 1.4); g.add(c); return c; });
  const pr = [0, 1].map((i) => { const p = slab(i ? C.teal : C.blue, 2.2, 0.6, 0.9); g.add(p); return p; });
  const pf = [0, 1].map((i) => { const p = slab(i ? C.red : C.teal, 2.2, 0.6, 0.9); g.add(p); return p; });
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    pop(M, S(0.3, 0.8, u) * (1 - S(lt(2) - 0.5, lt(2) - 0.1, u))); pulse(M, u);
    beh.forEach((p, i) => trip(p, u, f(0, 0.25) + i * 0.4, 1.2, [V(2.4, 3.0 - i * 0.7, 0), mid(M)]));
    ["format", "tone", "style"].forEach((t, i) => label(t, V(2.4, 3.0 - i * 0.7 + 0.45, 0), "small teal", win(f(0, 0.25) + i * 0.4 - 0.2, f(0, 0.25) + i * 0.4 + 0.6, u, 0.2)));
    const A = 1 - S(lt(2) - 0.5, lt(2) - 0.1, u);
    trip(price, u, f(1, 0.2), 1.2, [V(2.6, 2.4, 0), mid(M)], true); if (u > f(1, 0.5) || A < 0.3) price.visible = false;
    pop(T, A * S(f(1, 0.45), f(1, 0.45) + 0.4, u));
    trip(live, u, f(1, 0.7), 1.2, [V(10.2, 1.6, 0), V(8.2, 2.6, 0), mid(M)]); if (A < 0.3) live.visible = false;
    label("price €49 baked into weights", V(3.4, 3.4, 0), "code red", A * win(f(1, 0.15), f(1, 0.6), u, 0.3));
    label("next week €59 → stale ✗", V(3.4, 2.7, 0), "tag red", A * win(f(1, 0.35), f(1, 0.65), u, 0.3));
    label("price tool / RAG: €59 now ✓", V(9.0, 3.2, 0), "tag teal", A * S(f(1, 0.75), f(1, 0.75) + 0.4, u));
    fx("poof", mid(M), u, f(1, 0.55), { size: 0.8 });
    // when it pays off (line 2)
    const B = S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.5, lt(3) - 0.1, u));
    ex.forEach((c, i) => pop(c, B * S(f(2, 0.05) + i * 0.04, f(2, 0.05) + i * 0.04 + 0.3, u)));
    label("thousands of consistent examples", V(3.9, 2.6, 1.4), "tag teal", B * S(f(2, 0.15), f(2, 0.15) + 0.4, u));
    panel("worth fine-tuning when:\n  ✓ thousands of consistent examples\n  ✓ prompting misses the format\n  ✓ you want shorter prompts\n  ✓ or a smaller, cheaper model".split("\n").slice(0, u < f(2, 0.4) ? 2 : u < f(2, 0.65) ? 3 : u < f(2, 0.85) ? 4 : 5).join("\n"), B * S(f(2, 0.1), f(2, 0.1) + 0.4, u), "teal");
    // SFT pairs vs preference comparisons (line 3)
    const Cc = S(lt(3) - 0.2, lt(3) + 0.3, u);
    pr.forEach((p, i) => { at(p, 3.0 + i * 3.0, 3.1, 0); pop(p, Cc * S(f(3, 0.05), f(3, 0.05) + 0.4, u)); });
    pf.forEach((p, i) => { at(p, 3.0 + i * 3.0, 1.0, 1.0); pop(p, Cc * S(f(3, 0.4), f(3, 0.4) + 0.4, u)); });
    label("input → ideal output", V(4.5, 4.0, 0), "tag blue", Cc * S(f(3, 0.1), f(3, 0.1) + 0.4, u));
    ["“Summarise PR #88”", "house-style notes"].forEach((t, i) => label(t, V(3.0 + i * 3.0, 3.1, 0.6), "code", Cc * S(f(3, 0.05), f(3, 0.05) + 0.4, u)));
    ["answer A", "answer B"].forEach((t, i) => label(t, V(3.0 + i * 3.0, 1.0, 1.6), "code", Cc * S(f(3, 0.4), f(3, 0.4) + 0.4, u)));
    label(">", V(4.5, 1.0, 1.6), "num", Cc * S(f(3, 0.6), f(3, 0.6) + 0.4, u));
    label("preference: A beats B (DPO, RLHF)", V(4.5, -0.2, 1.6), "tag amber", Cc * S(f(3, 0.65), f(3, 0.65) + 0.4, u));
    label("SFT", V(1.0, 3.1, 0), "small blue", Cc * S(f(3, 0.1), f(3, 0.1) + 0.4, u));
    keyTag("Behaviour in weights, facts outside", S(f(1, 0.85), f(1, 0.85) + 0.8, u), "amber");
  } };
})();

// 3 · Counting LoRA parameters: W (d_out × d_in) frozen, A (r × d_in), B (d_out × r); 65,536 vs 16.8M; layers; B = 0
const B3 = (() => {
  const g = new THREE.Group(); const WC = V(7.4, 2.0, 0), WS = 3.2, R = 0.32;
  const W = box(WS, WS, 0.25, mat(C.blue, { e: C.blue, ei: 0.35, r: 0.5 }), 0.03); at(W, WC.x, WC.y, WC.z); g.add(W);
  const Am = box(WS, R, 0.25, mat(C.amber, { e: C.amber, ei: 0.6, r: 0.4 }), 0.03); g.add(Am);
  const Bm = box(R, WS, 0.25, mat(C.amber, { e: C.amber, ei: 0.6, r: 0.4 }), 0.03); g.add(Bm);
  const layers = [0, 1, 2, 3].map(() => { const p = box(WS, WS, 0.12, mat(C.blue, { e: C.blue, ei: 0.3, op: 0.35 }), 0.02); g.add(p); return p; });
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const fr = S(f(0, 0.25), f(0, 0.25) + 0.5, u);
    pop(W, S(0.3, 0.8, u)); tint(W, colLerp(C.blue, C.dim, fr), 0.35 * (1 - fr) + 0.1);
    const ka = S(f(0, 0.55), f(0, 0.55) + 0.5, u), kb = S(f(0, 0.7), f(0, 0.7) + 0.5, u);
    at(Am, WC.x, WC.y + WS / 2 + 0.7, 0); pop(Am, ka);
    at(Bm, WC.x - WS / 2 - 0.7, WC.y, 0); pop(Bm, kb);
    const zero = 1 - S(f(4, 0.55), f(4, 0.55) + 1.2, u) * 1 + (u < lt(4) ? 0 : 0);
    tint(Bm, u > lt(4) - 0.2 ? colLerp(C.dim, C.amber, S(f(4, 0.55), f(4, 0.55) + 1.2, u)) : C.amber, 0.6);
    const L = S(lt(3) - 0.2, lt(3) + 0.4, u) * (1 - S(lt(4) - 0.5, lt(4) - 0.1, u));
    layers.forEach((p, i) => { at(p, WC.x + 0.35 * (i + 1), WC.y + 0.25 * (i + 1), -0.5 * (i + 1)); setOpacity(p, L); });
    label("W · frozen", V(WC.x, WC.y, 0.5), "tag", S(f(0, 0.25), f(0, 0.25) + 0.5, u));
    label("A · r × d_in", V(WC.x, WC.y + WS / 2 + 0.7, 0.4), "code amber", ka);
    label("B · d_out × r", V(WC.x - WS / 2 - 0.7, WC.y - WS / 2 - 0.45, 0.4), "code amber", kb);
    label("d_in = 4096", V(WC.x, WC.y - WS / 2 - 0.4, 0.4), "small", S(f(1, 0.05), f(1, 0.05) + 0.4, u));
    label("d_out = 4096", V(WC.x + WS / 2 + 1.1, WC.y, 0.4), "small", S(f(1, 0.05), f(1, 0.05) + 0.4, u));
    label("r = 8", V(WC.x + WS / 2 + 0.7, WC.y + WS / 2 + 0.7, 0.4), "small amber", S(f(1, 0.2), f(1, 0.2) + 0.4, u));
    label("× 32 layers", V(WC.x, WC.y - WS / 2 - 0.95, 0.4), "tag blue", L);
    label(u > lt(4) && u < f(4, 0.55) ? "B = 0 → B·A = 0" : "", V(WC.x - WS / 2 - 0.7, WC.y + WS / 2 + 0.45, 0.4), "tag teal", S(f(4, 0.05), f(4, 0.05) + 0.4, u) * (1 - S(f(4, 0.55), f(4, 0.6), u)));
    label("training moves B away from 0", V(WC.x - WS / 2 - 0.7, WC.y - WS / 2 - 0.75, 0.4), "small amber", S(f(4, 0.6), f(4, 0.6) + 0.4, u));
    const P1 = ["W     4096 × 4096 = 16,777,216", "A     r × d_in", "B     d_out × r", "LoRA  r × (d_in + d_out)", "    = 8 × (4096 + 4096)", "    = 65,536   ≈ 0.39% of W"];
    const T1 = [f(0, 0.25), f(1, 0.05), f(1, 0.35), f(1, 0.65), f(2, 0.1), f(2, 0.55)];
    panel(P1.filter((_, i) => u >= T1[i]).join("\n"), S(f(0, 0.25), f(0, 0.25) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    panel("whole model\n  total     = layers × Σ d_in·d_out\n              (every matrix)\n  trainable = layers × Σ r·(d_in+d_out)\n              (targets only)\n  percent   = trainable / total × 100",
      S(lt(3), lt(3) + 0.4, u) * (1 - S(lt(4) - 0.3, lt(4), u)), "teal");
    panel("init\n  A: small random values\n  B: zeros\n  ΔW = B·A = 0 at step 0\n  → starts exactly at the base model", S(lt(4), lt(4) + 0.4, u), "amber");
    fx("sparkle", V(WC.x, WC.y + WS / 2 + 0.7, 0.4), u, f(2, 0.55), { size: 1.0, pal: "teal" });
    keyTag("r × (d_in + d_out) per matrix", S(f(1, 0.75), f(1, 0.75) + 0.8, u), "amber");
  } };
})();

// 4 · Adapters and evaluation: swap or merge adapters; baseline vs fine-tuned on held-out cases; overfitting; general ability
const B4 = (() => {
  const g = new THREE.Group();
  const M = model(C.violet, 1.0); at(M, 4.2, 0, 0); g.add(M);
  const ad = [0, 1, 2].map((i) => { const c = slab([C.amber, C.teal, C.pink][i], 1.6, 0.4, 0.8); g.add(c); return c; });
  const BAR = [["baseline · held-out", 0.62, C.blue], ["tuned · held-out", 0.81, C.teal], ["tuned · training set", 0.98, C.amber], ["general · before", 0.80, C.blue], ["general · after", 0.66, C.red]];
  const bars = BAR.map(([, , c]) => { const b = box(1.0, 1, 0.8, mat(c, { e: c, ei: 0.45, r: 0.4 }), 0.04); g.add(b); return b; });
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const A = S(0.3, 0.8, u) * (1 - S(lt(1) - 0.5, lt(1) - 0.1, u));
    pop(M, A); if (A > 0.01) pulse(M, u);
    const sel = u < f(0, 0.45) ? -1 : u < f(0, 0.62) ? 0 : 1, mg = S(f(0, 0.75), f(0, 0.75) + 0.6, u);
    ad.forEach((c, i) => { const slot = V(8.4, 0.6 + i * 0.7, 0); const k = i === sel || (i === 1 && sel === 1) ? S(f(0, i ? 0.62 : 0.45), f(0, i ? 0.62 : 0.45) + 0.5, u) : 0;
      let p = slot.clone().lerp(mtop(M, 2.4), k * (i === 0 && sel === 1 ? 0 : 1)); if (i === 1) p = p.lerp(mid(M), mg);
      c.position.copy(p); pop(c, A * (i === 1 ? 1 - 0.9 * mg : 1)); });
    ["style.lora", "json.lora", "legal.lora"].forEach((t, i) => label(t, ad[i].position.clone().add(V(0, 0, 0.6)), "code", A * (i === 1 ? 1 - mg : 1)));
    label("swap per task", V(8.4, 3.0, 0), "tag amber", A * win(f(0, 0.3), f(0, 0.75), u, 0.3));
    label("merged for serving", V(4.2, 3.5, 0), "tag teal", A * S(f(0, 0.85), f(0, 0.85) + 0.4, u));
    // evaluation bars (lines 1-3) · example numbers
    const B = S(lt(1) - 0.2, lt(1) + 0.3, u);
    const tB = [f(1, 0.35), f(2, 0.1), f(2, 0.45), f(3, 0.1), f(3, 0.45)];
    bars.forEach((b, i) => { const h = BAR[i][1] * 3.4 * S(tB[i], tB[i] + 0.6, u) * B; b.scale.y = Math.max(0.001, h); b.position.set(3.0 + i * 1.9, h / 2, 0); b.visible = h > 0.01;
      label(BAR[i][1].toFixed(2), V(3.0 + i * 1.9, h + 0.35, 0), "num s", S(tB[i] + 0.4, tB[i] + 0.7, u) * B);
      label(BAR[i][0], V(3.0 + i * 1.9, -0.35 - (i % 2) * 0.45, 0.6), "small", S(tB[i], tB[i] + 0.4, u) * B); });
    label("example scores", V(2.6, 4.35, 0), "small dim", B);
    label("gap → overfitting", V(5.85, 4.4, 0), "tag amber", S(f(2, 0.7), f(2, 0.7) + 0.4, u));
    label("general ability eroded ✗", V(9.7, 4.0, 0), "tag red", S(f(3, 0.65), f(3, 0.65) + 0.4, u));
    fx("spark", V(10.6, 2.4, 0.3), u, tB[4] + 0.6, { size: 0.8, pal: "fire" });
    keyTag("Beat the prompted baseline", S(f(2, 0.3), f(2, 0.3) + 0.8, u), "teal");
  } };
})();

lessonRun({
  course: "AI engineering", n: 18, title: "Fine-tuning", color: C.amber,
  takeaway: "Fine-tune behaviour, not facts; count LoRA as r × (d_in + d_out); beat the baseline.",
  beats: [
    { t: "When to fine-tune", scene: FILM[18] },
    { t: "Behaviour, not facts", scene: B2 },
    { t: "Counting LoRA params", scene: B3 },
    { t: "Adapters and evals", scene: B4 },
  ],
});
