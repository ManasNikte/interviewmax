// Lesson video ai-02 · Sampling. Beat 1 reuses the film's scene 2 (logits → softmax → temperature → top-p draw);
// beats 2-5 cover softmax by hand + the max trick, temperature maths and greedy ties (the code problem), top-k vs top-p
// with renormalising, and max_tokens / stop sequences / settings per task. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, cell, glassBox, setOpacity, pop, tint, colLerp, label, screenLabel,
  keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, mtop, hop, slab } from "../../kits/ai/kit.js";

const RIG = (u, p = V(0, 3.2, 17), l = V(0, 2.6, 0)) => camKeys(u, [[0, p, l]], 0.3);
// vertical bars standing on y = 0 (height set per frame)
const vbar = (g, color, w = 1.1) => { const b = box(w, 1, w * 0.8, mat(color, { e: color, ei: 0.45, r: 0.4 }), 0.05); g.add(b); return b; };
const setV = (b, x, h, y0 = 0.1) => { b.scale.y = Math.max(0.001, h); b.position.set(x, y0 + h / 2, 0); b.visible = h > 0.01; };
const bar = (g, color) => { const b = box(1, 0.55, 0.55, mat(color, { e: color, ei: 0.45, r: 0.4 }), 0.04); g.add(b); return b; };
const setH = (b, x0, w, y) => { b.scale.set(Math.max(0.001, w), 1, 1); b.position.set(x0 + w / 2, y, 0); b.visible = w > 0.01; };
const soft = (z, T = 1) => { const m = Math.max(...z.map((x) => x / T)); const e = z.map((x) => Math.exp(x / T - m)); const s = e.reduce((a, b) => a + b); return e.map((x) => x / s); };
const pct = (p) => `${Math.round(p * 100)}%`;

// 2 · Softmax by hand: logits → e^z → ÷ sum; subtracting the max changes nothing but avoids overflow
const B2 = (() => {
  const g = new THREE.Group(); const X = [1.6, 4.4];
  const lb = X.map(() => vbar(g, C.blue)), eb = X.map(() => vbar(g, C.violet)), pb = X.map(() => vbar(g, C.teal));
  return { group: g, update(u, lt) {
    RIG(u);
    const kL = S(lt(0) + 1.0, lt(0) + 1.8, u), kE = S(lt(1) + 0.4, lt(1) + 1.6, u), kP = S(lt(1) + 4.6, lt(1) + 5.8, u);
    const Z = [2, 1], E = Z.map(Math.exp), P = soft(Z);
    X.forEach((x, i) => {
      setV(lb[i], x - 0.0, Z[i] * 1.1 * kL * (1 - kE)); setV(eb[i], x, E[i] * 0.55 * kE * (1 - kP)); setV(pb[i], x, P[i] * 5.5 * kP);
    });
    // labels on the bars
    const tag = (i, s, h, a, cls = "num s") => label(s, V(X[i], h + 0.55, 0), cls, a);
    X.forEach((_, i) => {
      tag(i, `z = ${Z[i]}`, Z[i] * 1.1 * kL, kL * (1 - kE));
      tag(i, `e^${Z[i]} ≈ ${E[i].toFixed(2)}`, E[i] * 0.55 * kE, kE * (1 - kP) * S(lt(1) + 1.0, lt(1) + 1.6, u));
      tag(i, pct(P[i]), P[i] * 5.5, kP, "num teal");
      label(["“yes”", "“no”"][i], V(X[i], -0.35, 0.5), "small", kL);
    });
    label("sum ≈ 10.11 · divide each by it", V(3.0, 5.4, 0), "tag violet", win(lt(1) + 3.4, lt(1) + 6.2, u));
    label("73% + 27% = 100%", V(3.0, 5.4, 0), "tag teal", S(lt(1) + 6.2, lt(1) + 6.8, u));
    screenLabel("softmax(z)ᵢ = e^zᵢ / Σⱼ e^zⱼ", 110, 300, "panel violet", S(lt(1) - 0.2, lt(1) + 0.5, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    const a2 = S(lt(2) - 0.1, lt(2) + 0.5, u);
    screenLabel("m = max(z)          # 2\ne = exp(z - m)       # [1, 0.37]\np = e / sum(e)       # [0.73, 0.27]", 110, 300, "panel teal", a2);
    label("exp(1000) → overflow ✗", V(-4.4, 1.8, 0), "code red", win(lt(2) + 5.0, lt(2) + 6.9, u, 0.3));
    label("exp(1000 − 1000) = 1 ✓", V(-4.4, 1.8, 0), "code teal", S(lt(2) + 6.9, lt(2) + 7.3, u));
    fx("boom", V(-4.4, 1.8, 0), u, lt(2) + 5.2, { size: 0.8, pal: "fire" });
    keyTag("Probabilities always sum to 1", S(lt(1) + 6.6, lt(1) + 7.4, u), "teal");
  } };
})();

// 3 · Temperature: z / T; 0.5 sharpens (73 → 88%), 2 flattens (62/38), 0 = greedy argmax, ties → lowest index
const B3 = (() => {
  const g = new THREE.Group(); const X = [-4.6, -2.0];
  const pb = X.map(() => vbar(g, C.teal));
  const TZ = [1, 3, 3, 0.5], TX = [2.2, 3.7, 5.2, 6.7];
  const tb = TZ.map(() => vbar(g, C.blue, 1.0));
  const runs = [0, 1, 2].map(() => { const c = cell(C.teal, 1.6, 0.6, 0.5, 0.4); g.add(c); return c; });
  return { group: g, update(u, lt) {
    RIG(u);
    // temperature path: 1 → 0.5 → 2 → ~0
    const a = S(lt(0) + 3.0, lt(0) + 4.4, u), b = S(lt(1) + 0.5, lt(1) + 1.7, u), c = S(lt(2) + 0.4, lt(2) + 1.6, u);
    let T = lerp(1, 0.5, a); T = lerp(T, 2, b); T = lerp(T, 0.06, c);
    const P = soft([2, 1], T), on = S(lt(0) + 1.0, lt(0) + 1.6, u);
    X.forEach((x, i) => { setV(pb[i], x, P[i] * 5.0 * on); tint(pb[i], colLerp(C.teal, C.amber, i === 0 ? c : 0), 0.45); });
    // tie example for greedy decoding
    const kt = S(lt(2) + 1.4, lt(2) + 2.0, u), pick = S(lt(2) + 3.0, lt(2) + 3.5, u), outT = S(lt(3) - 0.3, lt(3) + 0.3, u);
    TZ.forEach((z, i) => { setV(tb[i], TX[i], z * 1.1 * kt * (1 - outT)); tint(tb[i], colLerp(C.blue, C.amber, i === 1 ? pick : 0), 0.45); });
    runs.forEach((r, i) => { r.position.set(3.0 + i * 2.0, 1.2, 0); pop(r, S(lt(3) + 0.6 + i * 0.5, lt(3) + 1.0 + i * 0.5, u)); });
    // labels
    X.forEach((x, i) => {
      label(pct(P[i]), V(x, P[i] * 5.0 * on + 0.6, 0), "num teal", on);
      label(`${(2 - i) / 1}/T = ${((2 - i) / T).toFixed(T < 0.1 ? 0 : 1)}`, V(x, -0.35, 0.5), "small", on * (1 - c));
    });
    label(`T = ${T < 0.1 ? "0" : T.toFixed(2)}`, V(-7.0, 3.4, 0), "code amber", S(lt(0) + 1.4, lt(0) + 2.0, u));
    label("sharper", V(-7.0, 2.5, 0), "tag teal", win(lt(0) + 4.2, lt(1) + 0.4, u, 0.3));
    label("flatter", V(-7.0, 2.5, 0), "tag amber", win(lt(1) + 1.4, lt(2) + 0.4, u, 0.3));
    label("greedy: argmax", V(-7.0, 2.5, 0), "tag violet", S(lt(2) + 1.2, lt(2) + 1.8, u));
    TZ.forEach((z, i) => { label(`[${i}] ${z}`, V(TX[i], z * 1.1 * kt + 0.5, 0), "small", kt * (1 - outT)); });
    label("tie: 3 = 3 → lowest index, 1", V(4.45, 4.4, 0), "tag amber", pick * (1 - outT));
    ["run 1: 1042", "run 2: 1042", "run 3: 1041"].forEach((s, i) => label(s, runs[i].position.clone().add(V(0, 0, 0.4)), "small", runs[i].visible ? runs[i].scale.x : 0));
    label("T = 0 on a server: batching · floating point → rare tiny differences", V(5.0, 2.5, 0), "small amber", S(lt(3) + 2.0, lt(3) + 2.6, u));
    fx("spark", V(TX[1], 3.6, 0.4), u, lt(2) + 3.0, { size: 0.9 });
    keyTag("T < 1 sharpens · T > 1 flattens", S(lt(1) + 2.4, lt(1) + 3.2, u), "amber");
  } };
})();

// 4 · Top-k vs top-p: a fixed k is wrong in both cases; top-p adapts; keep the crossing token; renormalise
const B4 = (() => {
  const g = new THREE.Group();
  const A = [0.92, 0.04, 0.02, 0.01, 0.01], B = [0.30, 0.25, 0.20, 0.15, 0.10];
  const XA = (i) => -7.2 + i * 1.15, XB = (i) => 1.6 + i * 1.4, H = 4.6;
  const ab = A.map(() => vbar(g, C.blue, 0.85)), bb = B.map(() => vbar(g, C.blue, 1.05));
  const cutA = box(0.06, 6, 1.6, mat(C.amber, { e: C.amber, ei: 0.4, op: 0.55 }), 0.02), cutB = cutA.clone(); g.add(cutA, cutB);
  return { group: g, update(u, lt) {
    RIG(u);
    const on = S(lt(0) + 0.6, lt(0) + 1.4, u);
    const kK = win(lt(0) + 2.4, lt(1) + 0.2, u, 0.4), kP = S(lt(1) + 2.8, lt(1) + 3.4, u), rn = S(lt(2) + 3.0, lt(2) + 4.4, u);
    // top-k = 2 cut, then top-p 0.9 cut
    const keptA = kP > 0.5 ? 1 : 2, keptB = kP > 0.5 ? 4 : 2;
    const cutOn = Math.max(kK, kP);
    cutA.position.set(XA(keptA - 0.5), 3, 0); cutB.position.set(XB(keptB - 0.5), 3, 0); [cutA, cutB].forEach((c) => { setOpacity(c, cutOn * on); c.scale.y = Math.max(0.001, cutOn); });
    const sumB = 0.9;
    A.forEach((p, i) => { setV(ab[i], XA(i), p * H * on); tint(ab[i], colLerp(C.blue, i < keptA ? C.teal : C.dim, cutOn), 0.45); });
    B.forEach((p, i) => { const q = i < 4 ? lerp(p, p / sumB, rn) : p * (1 - rn); setV(bb[i], XB(i), q * H * on); tint(bb[i], colLerp(C.blue, i < keptB ? C.teal : C.dim, cutOn), 0.45); });
    // labels
    label("confident", V(XA(2), 5.5, 0), "tag teal", on); label("unsure", V(XB(2), 5.5, 0), "tag amber", on);
    A.forEach((p, i) => label(p.toFixed(2), V(XA(i), p * H * on + 0.45, 0), "small", on));
    B.forEach((p, i) => { const q = i < 4 ? lerp(p, p / sumB, rn) : p * (1 - rn); label(q.toFixed(2), V(XB(i), q * H * on + 0.45, 0), rn > 0.5 && i < 4 ? "small teal" : "small", on * (i === 4 ? 1 - rn : 1)); });
    label("top-k = 2", V(-0.6, 3.6, 0), "code amber", kK);
    label("keeps junk 0.04", V(XA(1.5), -0.5, 0.4), "small red", kK);
    label("drops 0.20 and 0.15", V(XB(3), -0.5, 0.4), "small red", kK);
    label("top-p = 0.9", V(-0.6, 3.6, 0), "code teal", S(lt(1) + 2.6, lt(1) + 3.2, u));
    label("0.92 ≥ 0.9 → 1 kept", V(XA(1.5), -0.5, 0.4), "small teal", S(lt(1) + 3.6, lt(1) + 4.2, u));
    const cum = ["0.30", "0.55", "0.75", "0.90 ✓"];
    cum.forEach((s, i) => label(`Σ ${s}`, V(XB(i), -0.5 - (i % 2) * 0.0, 0.4), "small " + (i === 3 ? "teal" : ""), S(lt(1) + 4.4 + i * 0.4, lt(1) + 4.8 + i * 0.4, u)));
    label("÷ 0.90 → sums to 1 again", V(XB(1.5), 3.2, 0), "tag teal", S(lt(2) + 3.6, lt(2) + 4.2, u));
    fx("sparkle", V(XB(1.5), 1.5, 0.4), u, lt(2) + 4.0, { pal: "teal", size: 1.2 });
    keyTag("Top-p adapts to confidence", S(lt(1) + 5.6, lt(1) + 6.4, u), "teal");
  } };
})();

// 5 · Stops and settings: max_tokens cut-off (finish reason "length"), a stop sequence, temperature per task
const B5 = (() => {
  const g = new THREE.Group();
  const M = model(C.violet, 0.9); M.position.set(-6.6, 0, 0); g.add(M);
  const W = ["Refunds", "take", "five", "to", "seven", "business", "days", "once", "the", "item"];
  const ox = (j) => -4.0 + j * 1.25;
  const oc = W.map(() => { const c = cell(C.teal, 1.12, 0.6, 0.5, 0.3); g.add(c); return c; });
  const ST = [["SQL · extraction", 0.05, C.teal], ["support reply", 0.3, C.blue], ["taglines · ideas", 0.95, C.amber]];
  const sb = ST.map(([, , c]) => bar(g, c));
    return { group: g, update(u, lt) {
    RIG(u);
    const out1 = S(lt(2) - 0.4, lt(2) + 0.2, u);
    pop(M, S(0.4, 1.0, u) * (1 - out1)); pulse(M, u);
    const tj = (j) => lt(0) + 0.6 + j * 0.45;
    oc.forEach((c, j) => { const t = tj(j); if (u < t) { c.visible = false; return; } const k = S(t, t + 0.5, u);
      c.position.copy(hop(mtop(M, 2.0), V(ox(j), 0.6, 0), k, 0.8)); pop(c, 1 - out1); tint(c, colLerp(C.teal, C.red, j === 9 ? S(lt(0) + 4.8, lt(0) + 5.3, u) : 0), 0.3); });
    // settings: temperature per task
    const TS = [0.4, 4.8, 6.4]; ST.forEach(([, t], i) => { const k = S(lt(2) + TS[i], lt(2) + TS[i] + 0.8, u); setH(sb[i], -0.6, 6 * t * k, 4.4 - i * 1.4); });
        // labels
    oc.forEach((c, j) => label(W[j], c.position.clone().add(V(0, 0, 0.35)), "small", c.visible ? c.scale.x : 0));
    label("max_tokens = 10", mtop(M, 2.9), "code amber", S(lt(0) + 0.4, lt(0) + 1.0, u) * (1 - out1));
    label("finish_reason: \"length\"", V(ox(7), 2.4, 0), "code red", S(lt(0) + 5.2, lt(0) + 5.8, u) * (1 - out1));
    label("cut mid-sentence ✗", V(ox(9), -0.5, 0.4), "small red", S(lt(0) + 5.0, lt(0) + 5.6, u) * (1 - out1));
    label("stop = [\"\\n\\n\"] → ends early, finish_reason: \"stop\"", V(ox(4.5), 4.0, 0), "code teal", S(lt(1) + 0.4, lt(1) + 1.0, u) * (1 - out1));
    ST.forEach(([n, t], i) => { const a = S(lt(2) + TS[i] + 0.2, lt(2) + TS[i] + 0.8, u);
      label(n, V(-3.4, 4.4 - i * 1.4, 0), "tag " + ["teal", "blue", "amber"][i], a);
      label(`T ≈ ${t < 0.1 ? "0" : t.toFixed(1)}`, V(-0.6 + 6 * t + 1.0, 4.4 - i * 1.4, 0.4), "code", a); });
    label("+ validate the output", V(4.6, 4.4, 0), "small teal", S(lt(2) + 2.6, lt(2) + 3.2, u));
    label("cost of a wrong token ↑  →  temperature ↓", V(1.0, 0.6, 0), "tag amber", S(lt(2) + 8.2, lt(2) + 8.8, u));
    fx("spark", V(ox(9), 0.6, 0.4), u, lt(0) + 4.7, { size: 0.9 });
    keyTag("Cut off? Check finish_reason", S(lt(0) + 6.4, lt(0) + 7.2, u), "amber");
  } };
})();

lessonRun({
  course: "AI engineering", n: 2, title: "Sampling", color: C.teal,
  takeaway: "Softmax, divide by temperature, keep the top-p set; lower randomness when mistakes cost.",
  beats: [
    { t: "Picking the next token", scene: FILM[2] },
    { t: "Softmax by hand", scene: B2 },
    { t: "Temperature", scene: B3 },
    { t: "Top-k and top-p", scene: B4 },
    { t: "Stops and settings", scene: B5 },
  ],
});
