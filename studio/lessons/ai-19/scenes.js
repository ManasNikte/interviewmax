// Lesson video ai-19 · Cost and latency. Beat 1 reuses the film's cost scene; beats 2-4 cover the cost formula with
// cache and batch discounts (the code problem) plus cache-friendly prompt order, latency (prefill + decode) and
// streaming, and cost per solved task (routing, batch, quantization). Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, at, setOpacity, pop, tint, colLerp, box, mat, rod, cell, packet, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, ring, slab, trip } from "../../kits/ai/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const CAM = (u) => camKeys(u, [[0, V(3.6, 5.4, 15.5), V(3.6, 1.8, 0)]], 0.35);
const F = (lt, s) => (i, f = 0) => lt(i) + f * (s.le(i) - lt(i));      // time at fraction f through line i
const blk = (g, c) => { const b = box(1, 1, 0.9, mat(c, { e: c, ei: 0.45, r: 0.4 }), 0.03); g.add(b); return b; };
const place = (b, x0, x1, y, h = 0.6, z = 0) => { b.scale.set(Math.max(0.001, x1 - x0 - 0.04), h, 1); b.position.set((x0 + x1) / 2, y, z); };

// 2 · The cost formula: 10,000 in + 500 out; 8,000 cached; batch halves; and the cache needs an identical prefix
const B2 = (() => {
  const g = new THREE.Group(); const X0 = 2.4, KT = 6 / 10000, KC = 0.7;
  const inFull = blk(g, C.blue), inCache = blk(g, C.teal), out = blk(g, C.amber);
  const cIn = blk(g, C.blue), cCa = blk(g, C.teal), cOut = blk(g, C.amber), cSaved = blk(g, C.red);
  const rows = [0, 1, 2].map(() => [blk(g, C.violet), blk(g, C.amber)]);
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const A = S(f(0, 0.2), f(0, 0.2) + 0.5, u) * (1 - S(lt(4) - 0.5, lt(4) - 0.1, u));
    const ca = S(f(2, 0.1), f(2, 0.1) + 0.8, u), bt = S(f(3, 0.45), f(3, 0.45) + 0.8, u);
    // token strip
    const xc = X0 + 8000 * KT * ca;
    place(inCache, X0, Math.max(X0 + 0.05, xc), 3.4); inCache.visible = A > 0.02 && ca > 0.02; setOpacity(inCache, A);
    place(inFull, xc, X0 + 10000 * KT, 3.4); inFull.visible = A > 0.02; setOpacity(inFull, A);
    place(out, X0 + 6.2, X0 + 6.2 + 500 * KT, 3.4); out.visible = A > 0.02; setOpacity(out, A);
    label(ca > 0.5 ? "8,000 cached" : "10,000 input tokens", V(X0 + (ca > 0.5 ? 2.4 : 3), 3.4, 0.6), "small", A);
    label(ca > 0.5 ? "2,000" : "", V(X0 + 5.4, 3.4, 0.6), "small", A * ca);
    label("500 out", V(X0 + 6.35, 4.05, 0), "small amber", A);
    // cost column (cents × KC), batch halves everything
    const m = 1 - 0.5 * bt, X = 10.4;
    const hIn = lerp(3.0, 0.6, ca) * KC * m, hCa = 0.24 * KC * ca * m, hOut = 0.75 * KC * m, hSv = 2.16 * KC * ca * m;
    let y = 0; [[cIn, hIn], [cCa, hCa], [cOut, hOut], [cSaved, hSv]].forEach(([b, h], i) => { b.scale.set(1.3, Math.max(0.001, h - 0.03), 1); b.position.set(X, y + h / 2, i === 3 ? -0.3 : 0); b.visible = A > 0.02 && h > 0.02; setOpacity(b, A * (i === 3 ? 0.35 : 1)); y += h; });
    const tot = bt > 0.5 ? "$0.00795" : ca > 0.5 ? "$0.0159" : "$0.0375";
    label(tot, V(X, (hIn + hCa + hOut) + 0.45, 0.4), "code " + (ca > 0.5 ? "teal" : ""), A * S(f(1, 0.75), f(1, 0.75) + 0.4, u));
    label("saved by the cache", V(X - 2.2, hIn + hCa + hOut + hSv / 2, -0.3), "small red", A * S(f(3, 0.05), f(3, 0.05) + 0.4, u));
    label("batch −50%", V(X, -0.4, 0.6), "tag amber", A * bt);
    const P = ["cost per 1M tokens (made-up prices)", "  in $3 · cached $0.30 · out $15", "", "10,000 × 3 + 500 × 15", "  = $0.0375", "2,000 × 3 + 8,000 × 0.3 + 500 × 15", "  = $0.0159", "saved 8,000 × (3 − 0.3) = $0.0216", "batch 50%: × 0.5 on both"];
    const T = [f(0, 0.2), f(0, 0.5), f(0, 0.5), f(1, 0.3), f(1, 0.75), f(2, 0.3), f(2, 0.8), f(3, 0.1), f(3, 0.5)];
    panel(P.filter((_, i) => u >= T[i]).join("\n"), A);
    // the prefix rule (line 4)
    const B = S(lt(4) - 0.2, lt(4) + 0.3, u); const bad = S(f(4, 0.65), f(4, 0.65) + 0.6, u);
    rows.forEach(([fx_, q], r) => { const y = 3.0 - r * 0.9; const k = B * S(f(4, 0.1) + r * 0.2, f(4, 0.1) + r * 0.2 + 0.4, u);
      const qx0 = lerp(X0 + 6.0, X0, bad), fx0 = lerp(X0, X0 + 1.4, bad);
      place(fx_, fx0, fx0 + 5.6, y, 0.55); place(q, qx0, qx0 + 1.2, y, 0.55); fx_.visible = q.visible = k > 0.02; setOpacity(fx_, k); setOpacity(q, k);
      tint(fx_, colLerp(C.violet, C.dim, bad), 0.45); tint(q, [C.amber, C.pink, C.green][r], 0.5);
      label(["“refund?”", "“shipping?”", "“invoice?”"][r], V(qx0 + 0.6, y, 0.6), "small", k); label("fixed 6,000", V(fx0 + 2.8, y, 0.6), "small", k);
      label(bad > 0.5 ? "miss ✗" : "hit ✓", V(X0 + 8.6, y, 0), "tag " + (bad > 0.5 ? "red" : "teal"), k * S(f(4, 0.25) + r * 0.2, f(4, 0.25) + r * 0.2 + 0.3, u)); });
    panel(bad > 0.5 ? "✗ [question][system · tools · docs]\n  every prefix differs" : "✓ [system · tools · docs][question]\n  same 6,000-token prefix", B, bad > 0.5 ? "red" : "teal");
    fx("sparkle", V(X, 1.4, 0.5), u, f(2, 0.9), { size: 0.9, pal: "teal" });                          // the cached bill
    keyTag("Static prefix first, question last", S(f(4, 0.85), f(4, 0.85) + 0.8, u), "teal");
  } };
})();

// 3 · Latency: time to first token (queue + prefill), then decoding; streaming shows words early; shorter prompt
const B3 = (() => {
  const g = new THREE.Group(); const X0 = 2.2, RY = [2.9, 1.2];
  const pre = RY.map(() => blk(g, C.blue)), dec = RY.map(() => Array.from({ length: 12 }, () => { const c = cell(C.amber, 0.38, 0.42, 0.6, 0.5); g.add(c); return c; }));
  const head = rod(C.teal, 0.03, 1.0); g.add(head);
  const W = ["Refunds", "take", "5–7", "business", "days.", "Start", "one", "from", "Orders", "→", "Help.", ""];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const pw = lerp(2.2, 1.0, S(f(2, 0.45), f(2, 0.45) + 0.6, u));       // prefill width shrinks with a shorter prompt
    const sweep = (t0) => clamp((u - t0) / 4.5) * (pw + 12 * 0.5 + 0.2);
    const t0 = u < lt(2) ? f(1, 0.0) : f(2, 0.6);
    const hx = X0 + (u < f(1, 0) ? 0 : sweep(t0));
    RY.forEach((y, r) => {
      place(pre[r], X0, X0 + pw, y, 0.5); pop(pre[r], S(f(0, 0.2), f(0, 0.2) + 0.4, u)); pre[r].scale.x = Math.max(0.001, pw - 0.04);
      dec[r].forEach((c, i) => { const x = X0 + pw + 0.25 + i * 0.5; c.position.set(x, y, 0); pop(c, S(f(0, 0.5) + i * 0.04, f(0, 0.5) + i * 0.04 + 0.3, u)); tint(c, hx > x ? C.teal : C.amber, 0.5); });
    });
    head.userData.set(V(hx, 0.4, 0.3), V(hx, 3.7, 0.3)); head.visible = u > f(1, 0);
    const done = hx >= X0 + pw + 12 * 0.5;
    const nW = Math.max(0, Math.floor((hx - X0 - pw - 0.05) / 0.5) + 1);
    label("no streaming", V(X0 - 0.2, RY[0] + 0.7, 0), "small", S(f(0, 0.2), f(0, 0.2) + 0.4, u));
    label("streaming", V(X0 - 0.4, RY[1] + 0.7, 0), "small teal", S(f(0, 0.2), f(0, 0.2) + 0.4, u));
    label("queue + prefill", V(X0 + pw / 2, RY[0] - 0.65, 0.4), "small blue", S(f(0, 0.3), f(0, 0.3) + 0.4, u));
    label("decoding · one token after another", V(X0 + pw + 3.2, RY[0] - 0.65, 0.4), "small amber", S(f(0, 0.6), f(0, 0.6) + 0.4, u));
    label("time to first token", V(X0 + pw / 2, 4.3, 0), "tag blue", S(f(0, 0.3), f(0, 0.3) + 0.4, u));
    label(done ? "“" + W.slice(0, 11).join(" ") + "”" : "…", V(X0 + 3.4, RY[0] + 1.35, 0), "code", u > f(1, 0) ? 1 : 0);
    label(nW > 0 ? "“" + W.slice(0, Math.min(11, nW)).join(" ") + "”" : "…", V(X0 + 3.4, RY[1] - 0.95, 0.4), "code teal", u > f(1, 0) ? 1 : 0);
    label("same total time", V(X0 + pw + 6.6, 4.3, 0), "tag amber", S(f(1, 0.7), f(1, 0.7) + 0.4, u));
    label("shorter prompt → shorter prefill", V(X0 + 1.6, -0.75, 0.6), "tag teal", S(f(2, 0.5), f(2, 0.5) + 0.4, u));
    fx("spark", V(X0 + pw + 0.25, RY[1], 0.3), u, t0 + (pw + 0.25) / (pw + 12 * 0.5 + 0.2) * 4.5, { size: 0.7, pal: "teal" });   // first streamed token
    keyTag("Streaming: sooner, not shorter", S(f(1, 0.85), f(1, 0.85) + 0.8, u), "teal");
  } };
})();

// 4 · Cheaper per solved task: route by difficulty, batch what can wait, quantize self-hosted weights, count solved tasks
const B4 = (() => {
  const g = new THREE.Group();
  const RT = ring(0.7, C.violet, 0.05); RT.rotation.y = Math.PI / 2 - 0.3; at(RT, 5.0, 1.3, 0); g.add(RT);
  const SMm = model(C.teal, 0.6), LGm = model(C.violet, 0.9); at(SMm, 9.0, 0, -1.6); at(LGm, 9.4, 0, 1.6); g.add(SMm, LGm);
  const rq = [0, 1, 2, 3].map(() => packet(C.amber, 0.38)); rq.forEach((p) => g.add(p));
  const docs = Array.from({ length: 40 }, (_, i) => { const c = cell(C.blue, 0.3, 0.3, 0.3, 0.45); at(c, 2.6 + (i % 10) * 0.42, 0.2 + Math.floor(i / 10) * 0.4, 0.8); g.add(c); return c; });
  const qb = [16, 8, 4].map((b) => blk(g, C.violet));
  const cost = [blk(g, C.teal), blk(g, C.amber), blk(g, C.red), blk(g, C.violet)];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const A = S(0.3, 0.8, u) * (1 - S(lt(1) - 0.5, lt(1) - 0.1, u));
    pop(RT, A); pop(SMm, A); pop(LGm, A); if (A > 0.01) { pulse(SMm, u); pulse(LGm, u); }
    rq.forEach((p, i) => { const easy = i % 2 === 0; trip(p, u, f(0, 0.2) + i * 0.5, 1.4, [V(2.4, 1.4, 0), V(5.0, 1.3, 0), easy ? V(9.0, 1.0, -1.6) : V(9.4, 1.4, 1.6)]); tint(p, easy ? C.teal : C.violet, 1.1); if (A < 0.3) p.visible = false; });
    label("router", V(5.0, 2.45, 0), "small violet", A);
    label("easy → small model", V(9.0, 2.2, -1.6), "tag teal", A * S(f(0, 0.3), f(0, 0.3) + 0.4, u));
    label("hard → large model", V(9.4, -0.45, 2.4), "tag violet", A * S(f(0, 0.55), f(0, 0.55) + 0.4, u));
    label("both checked with evals", V(6.6, 4.0, 0), "small", A * S(f(0, 0.8), f(0, 0.8) + 0.4, u));
    // batch (line 1)
    const B = S(lt(1) - 0.2, lt(1) + 0.3, u) * (1 - S(lt(2) - 0.5, lt(2) - 0.1, u));
    docs.forEach((c, i) => { const k = B * S(f(1, 0.05) + i * 0.02, f(1, 0.05) + i * 0.02 + 0.3, u); pop(c, k); const go = S(f(1, 0.55) + i * 0.03, f(1, 0.55) + i * 0.03 + 0.6, u);
      c.position.set(lerp(2.6 + (i % 10) * 0.42, 9.0, go), lerp(0.2 + Math.floor(i / 10) * 0.4, 1.0, go), lerp(0.8, -1.6, go)); c.visible = k > 0.02 && go < 0.97; });
    pop(SMm, Math.max(A, B));
    label("1,000,000 docs · no rush", V(4.5, 2.2, 0.8), "tag blue", B * S(f(1, 0.1), f(1, 0.1) + 0.4, u));
    label("discounted batch + small model", V(8.4, 3.4, 0), "tag teal", B * S(f(1, 0.5), f(1, 0.5) + 0.4, u));
    // quantize (line 2)
    const Q = S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.5, lt(3) - 0.1, u));
    [16, 8, 4].forEach((b, i) => { const k = Q * S(f(2, 0.2) + i * 0.35, f(2, 0.2) + i * 0.35 + 0.4, u); const h = b / 16 * 3.0; qb[i].scale.set(1.4, Math.max(0.001, h * k), 1); qb[i].position.set(4.4 + i * 2.4, h * k / 2, 0); qb[i].visible = k > 0.02;
      label(`${b}-bit weights`, V(4.4 + i * 2.4, -0.4, 0.6), "small", k); });
    label("less memory · often faster · some quality lost", V(6.8, 3.8, 0), "tag amber", Q * S(f(2, 0.75), f(2, 0.75) + 0.4, u));
    // cost per solved task (line 3) · illustrative shapes, no real prices
    const D = S(lt(3) - 0.2, lt(3) + 0.3, u);
    const segs = [[0, 0.5, f(3, 0.2)], [0, 0.9, f(3, 0.45)], [0, 2.0, f(3, 0.6)]];
    let y = 0; segs.forEach(([, h, t], i) => { const k = D * S(t, t + 0.4, u); const b = cost[i]; b.scale.set(1.4, Math.max(0.001, h * k - 0.03), 1); b.position.set(5.0, y + h * k / 2, 0); b.visible = k > 0.02; y += h * k; });
    { const k = D * S(f(3, 0.3), f(3, 0.3) + 0.4, u); const b = cost[3]; b.scale.set(1.4, Math.max(0.001, 1.6 * k), 1); b.position.set(8.6, 0.8 * k, 0); b.visible = k > 0.02; }
    label("cheap model", V(5.0, -0.4, 0.6), "small", D); label("solid model", V(8.6, -0.4, 0.6), "small", D * S(f(3, 0.3), f(3, 0.3) + 0.4, u));
    ["calls", "retries", "a person's fix"].forEach((t, i) => { const yy = [0.25, 0.95, 2.4][i]; label(t, V(6.6, yy, 0.4), "small " + ["teal", "amber", "red"][i], D * S(segs[i][2], segs[i][2] + 0.4, u)); });
    label("cost per solved task", V(6.8, 4.0, 0), "tag red", D * S(f(3, 0.75), f(3, 0.75) + 0.4, u));
    fx("boom", V(5.0, 2.4, 0.3), u, f(3, 0.62), { size: 0.8, pal: "fire" });
    keyTag("Count cost per solved task", S(f(3, 0.85), f(3, 0.85) + 0.8, u), "amber");
  } };
})();

lessonRun({
  course: "AI engineering", n: 19, title: "Cost and latency", color: C.amber,
  takeaway: "Pay for fewer tokens, cache a static prefix, stream, and count cost per solved task.",
  beats: [
    { t: "Where the money goes", scene: FILM[19] },
    { t: "Cost formula, caching", scene: B2 },
    { t: "Latency and streaming", scene: B3 },
    { t: "Cost per solved task", scene: B4 },
  ],
});
