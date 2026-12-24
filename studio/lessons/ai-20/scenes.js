// Lesson video ai-20 · Shipping an AI feature. Beat 1 reuses the film's shipping scene; beats 2-4 cover the fallback
// chain with timeouts, backoff and one deadline (the code problem), tracing and quality monitoring, and a safe
// rollout (flag, ramp, rollback, human review, failures → evals). Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, at, setOpacity, pop, tint, colLerp, box, mat, cell, packet, dbCyl, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, ring, slab, docCard, user, trip } from "../../kits/ai/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const CAM = (u) => camKeys(u, [[0, V(3.6, 5.4, 15.5), V(3.6, 1.8, 0)]], 0.35);
const F = (lt, s) => (i, f = 0) => lt(i) + f * (s.le(i) - lt(i));      // time at fraction f through line i
const blk = (g, c) => { const b = box(1, 1, 0.8, mat(c, { e: c, ei: 0.45, r: 0.4 }), 0.03); g.add(b); return b; };
const span = (b, x0, x1, y, a = 1) => { const w = x1 - x0; b.scale.set(Math.max(0.001, w - 0.03), 0.55, 1); b.position.set((x0 + x1) / 2, y, 0); b.visible = w > 0.02 && a > 0.02; setOpacity(b, a); };

// 2 · A fallback chain: primary times out at 2,000; small answers at 2,300; limit = min(timeout, time left); backoff; canned answer
const B2 = (() => {
  const g = new THREE.Group(); const X0 = 2.4, K = 0.002, DL = 4000;            // 4,000 ms → 8 units
  const X = (ms) => X0 + ms * K;
  const wall = box(0.06, 3.2, 1.4, mat(C.red, { e: C.red, ei: 0.8, op: 0.5 }), 0); at(wall, X(DL), 1.8, 0); g.add(wall);
  const pA = blk(g, C.violet), ghost = blk(g, C.violet), pB = blk(g, C.teal);
  const rE = blk(g, C.red), rBk = blk(g, C.dim), rOk = blk(g, C.teal);
  const canned = docCard(0xdfe7ec, 1.2, 1.4); at(canned, 8.2, 0, 0.6); g.add(canned);
  const RY = [3.0, 1.8];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const A = S(f(0, 0.2), f(0, 0.2) + 0.5, u) * (1 - S(lt(4) - 0.5, lt(4) - 0.1, u));
    setOpacity(wall, A * S(f(0, 0.6), f(0, 0.6) + 0.4, u));
    // primary: grows toward 5,000 but is cut at its 2,000 timeout
    const gA = clamp((u - f(1, 0.25)) / 2.0) * 2000;
    span(pA, X(0), X(gA), RY[0], A); tint(pA, gA >= 1999 ? C.red : C.violet, 0.45);
    span(ghost, X(2000), X(5000), RY[0], A * 0.18 * S(f(1, 0.4), f(1, 0.4) + 0.5, u));
    const gB = clamp((u - f(2, 0.1)) / 0.8) * 300;
    span(pB, X(2000), X(2000 + gB), RY[1], A * (u > f(2, 0.1) ? 1 : 0));
    label("primary · timeout 2,000", V(X(1000), RY[0] + 0.65, 0), "small violet", A * S(f(1, 0.1), f(1, 0.1) + 0.4, u));
    label("would need 5,000", V(X(3400), RY[0] + 0.65, 0), "small dim", A * S(f(1, 0.4), f(1, 0.4) + 0.5, u));
    label("timeout", V(X(2000), RY[0] - 0.6, 0.4), "tag red", A * S(f(1, 0.25) + 2.0, f(1, 0.25) + 2.3, u));
    label("small · 300 ok", V(X(2150), RY[1] - 0.6, 0.4), "tag teal", A * S(f(2, 0.1) + 0.8, f(2, 0.1) + 1.1, u));
    label("deadline 4,000 ms", V(X(DL), 0.0, 0.8), "small red", A * S(f(0, 0.6), f(0, 0.6) + 0.4, u));
    label(`elapsed ${Math.round(u < f(2, 0.1) ? gA : 2000 + gB).toLocaleString("en-US")} ms`, V(X(2000), 0.35, 0.6), "code", A * S(f(1, 0.25), f(1, 0.25) + 0.3, u));
    // a late attempt is clipped by the deadline (line 3)
    const L3 = win(lt(3), lt(4) - 0.2, u, 0.3);
    label("start at 3,000 · timeout 2,000 → limit = min(2,000, 1,000) = 1,000", V(X(2000), -0.35, 0.6), "code amber", L3 * A);
    const P1 = ["deadline 4,000 ms", "primary:timeout  at 2,000", "small:ok         at 2,300"];
    const T1 = [f(0, 0.6), f(1, 0.25) + 2.0, f(2, 0.1) + 1.0];
    panel(P1.filter((_, i) => u >= T1[i]).join("\n") + (u > lt(3) ? "\n\nlimit = min(timeout,\n            deadline − elapsed)" : ""), A * S(f(0, 0.5), f(0, 0.5) + 0.4, u));
    // retry with backoff (line 4): error at 50, backoff 100, ok in 400 → 550 (drawn ×4 so it is visible)
    const B = S(lt(4) - 0.2, lt(4) + 0.3, u) * (1 - S(lt(5) - 0.5, lt(5) - 0.1, u)); const Z = 4;
    const e1 = S(f(4, 0.2), f(4, 0.2) + 0.4, u), bk = S(f(4, 0.4), f(4, 0.4) + 0.4, u), ok = S(f(4, 0.6), f(4, 0.6) + 0.6, u);
    span(rE, X(0), X(50 * Z * e1), 2.4, B); span(rBk, X(50 * Z), X(50 * Z + 100 * Z * bk), 2.4, B * (bk > 0 ? 1 : 0)); span(rOk, X(150 * Z), X(150 * Z + 400 * Z * ok), 2.4, B * (ok > 0 ? 1 : 0));
    label("error 50", V(X(25 * Z), 3.05, 0), "small red", B * e1); label("backoff 100", V(X(100 * Z), 1.75, 0.4), "small", B * bk); label("ok 400", V(X(350 * Z), 3.05, 0), "small teal", B * ok);
    label("elapsed = 50 + 100 + 400 = 550 ms", V(X(1400), 4.1, 0), "tag teal", B * S(f(4, 0.85), f(4, 0.85) + 0.4, u));
    label("(scale × 4)", V(X(1400), 0.9, 0.4), "small dim", B);
    panel("primary: timeout 2,000 · 1 retry\n         backoff 100\n  try 1  error at 50   → primary:error\n  wait   backoff 100\n  try 2  ok after 400  → primary:ok\n  elapsed 550 ms", B);
    // everything failed (line 5)
    const D = S(lt(5) - 0.2, lt(5) + 0.3, u); pop(canned, D);
    label("“Sorry, I can't answer that right now.”", V(8.2, 2.2, 0.6), "code", D * S(f(5, 0.25), f(5, 0.25) + 0.4, u));
    label("status: fallback · event logged", V(8.2, -0.4, 0.8), "tag amber", D * S(f(5, 0.55), f(5, 0.55) + 0.4, u));
    panel("log: primary:timeout, small:error\nstatus: fallback\n→ canned or non-AI answer", D, "amber");
    fx("boom", V(X(2000), RY[0], 0.3), u, f(1, 0.25) + 2.0, { size: 0.8, pal: "elec" });                 // the primary's timeout fires
    fx("sparkle", V(X(2300), RY[1], 0.3), u, f(2, 0.1) + 0.8, { size: 0.9, pal: "teal" });               // the small model answers in time
    keyTag("Every call: timeout + fallback", S(f(3, 0.6), f(3, 0.6) + 0.8, u), "amber");
  } };
})();

// 3 · Trace and monitor: one trace per request; quality signals vs uptime; alert on drops
const B3 = (() => {
  const g = new THREE.Group();
  const M = model(C.violet, 0.8); at(M, 4.0, 0, -0.6); g.add(M);
  const rec = docCard(0xdfe7ec, 1.2, 1.5); at(rec, 7.4, 0, 0.4); g.add(rec);
  const rq = packet(C.amber, 0.4); g.add(rq);
  const NP = 12; const up = Array.from({ length: NP }, () => { const c = cell(C.teal, 0.36, 0.2, 0.3, 0.6); g.add(c); return c; });
  const ql = Array.from({ length: NP }, () => { const c = cell(C.amber, 0.36, 0.2, 0.3, 0.6); g.add(c); return c; });
  const QV = [3.5, 3.55, 3.5, 3.45, 3.5, 3.4, 3.2, 2.95, 2.7, 2.5, 2.3, 2.15];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const A = S(0.3, 0.8, u) * (1 - S(lt(2) - 0.5, lt(2) - 0.1, u));
    pop(M, A); if (A > 0.01) pulse(M, u); pop(rec, A * S(f(0, 0.3), f(0, 0.3) + 0.4, u));
    trip(rq, u, f(0, 0.1), 1.4, [V(1.8, 1.6, 0), mid(M), V(7.4, 1.6, 0.4)]); if (A < 0.3) rq.visible = false;
    label("trace", V(7.4, 2.0, 0.4), "tag teal", A * S(f(0, 0.3), f(0, 0.3) + 0.4, u));
    label("bad answer → replay with the same prompt v7 + chunks", V(6.2, 4.0, 0), "tag amber", A * S(f(1, 0.1), f(1, 0.1) + 0.4, u));
    label("quality dip → release r42", V(6.2, 3.3, 0), "small", A * S(f(1, 0.55), f(1, 0.55) + 0.4, u));
    const TR = ["trace 7f3a", "  prompt     v7", "  model      model-a", "  chunks     c12, c48, c51", "  tools      search_orders", "  tokens     1,820 in · 240 out", "  latency    1.9 s · cost $0.004", "  outcome    thumbs-down"];
    const TT = TR.map((_, i) => f(0, 0.05 + i * 0.11));
    panel(TR.filter((_, i) => u >= TT[i]).join("\n"), A);
    // uptime flat, quality dropping (lines 2-3)
    const B = S(lt(2) - 0.2, lt(2) + 0.3, u); const X0 = 2.6, DX = 0.62;
    up.forEach((c, i) => { at(c, X0 + i * DX, 1.0, 0); pop(c, B * S(f(2, 0.05) + i * 0.08, f(2, 0.05) + i * 0.08 + 0.3, u)); });
    ql.forEach((c, i) => { at(c, X0 + i * DX, QV[i], 0); pop(c, B * S(f(2, 0.25) + i * 0.12, f(2, 0.25) + i * 0.12 + 0.3, u)); tint(c, i > 5 ? colLerp(C.amber, C.red, (i - 5) / 6) : C.amber, 0.6); });
    label("uptime 100%", V(X0 + NP * DX + 0.9, 1.0, 0), "small teal", B * S(f(2, 0.2), f(2, 0.2) + 0.4, u));
    label("quality", V(X0 + NP * DX + 0.9, 2.2, 0), "small red", B * S(f(2, 0.4), f(2, 0.4) + 0.4, u));
    panel("quality signals\n  thumbs-down rate   ↑\n  user edits         ↑\n  escalations        ↑\n  sampled reviews    ↓\n  judge scores       ↓", B * S(f(2, 0.3), f(2, 0.3) + 0.4, u));
    label("ALERT: quality dropped", V(X0 + 9 * DX, 4.3, 0), "tag red", B * S(f(3, 0.2), f(3, 0.2) + 0.4, u));
    fx("zap", V(X0 + 9 * DX, 2.7, 0.3), u, f(3, 0.15), { to: [1700, 170], pal: "elec" });               // the quality alert fires
    keyTag("Monitor quality, not just uptime", S(f(3, 0.6), f(3, 0.6) + 0.8, u), "red");
  } };
})();

// 4 · Roll out safely: flag + ramp, rollback by flag, human review for costly mistakes, failures become evals
const B4 = (() => {
  const g = new THREE.Group();
  const grid = Array.from({ length: 100 }, (_, i) => { const c = cell(C.dim, 0.3, 0.3, 0.3, 0.4); at(c, 2.6 + (i % 10) * 0.42, 0.25 + Math.floor(i / 10) * 0.42, 0); g.add(c); return c; });
  const vs = [0, 1].map((i) => { const b = slab(i ? C.blue : C.teal, 2.6, 0.7, 1.0); at(b, 8.9, 2.4 - i * 1.1, 0); g.add(b); return b; });
  const lever = box(0.15, 1.0, 0.15, mat(C.amber, { e: C.amber, ei: 0.8 }), 0.03); g.add(lever);
  const doc = docCard(0xdfe7ec, 1.2, 1.5); at(doc, 4.6, 0, 0.6); g.add(doc);
  const P = user(C.green); at(P, 8.2, 0, 0.8); g.add(P);
  const gate = ring(0.7, C.grey, 0.05); gate.rotation.y = Math.PI / 2 - 0.3; at(gate, 6.4, 1.2, 0.6); g.add(gate);
  const ev = Array.from({ length: 8 }, (_, i) => { const c = cell(C.blue, 0.5, 0.5, 0.5, 0.45); at(c, 8.0 + (i % 4) * 0.65, 0.3 + Math.floor(i / 4) * 0.65, 0); g.add(c); return c; });
  const fail = packet(C.red, 0.4); g.add(fail);
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const A = S(0.3, 0.8, u) * (1 - S(lt(2) - 0.5, lt(2) - 0.1, u));
    const steps = [[f(0, 0.35), 1], [f(0, 0.55), 5], [f(0, 0.75), 25], [f(0, 0.95), 100]];
    let share = 0; steps.forEach(([t, p]) => { if (u >= t) share = p; });
    grid.forEach((c, i) => { pop(c, A * S(f(0, 0.1), f(0, 0.1) + 0.4, u)); tint(c, i < share ? C.teal : C.dim, i < share ? 0.6 : 0.3); });
    label(`flag on for ${share}% of users`, V(4.5, 4.9, 0), "tag teal", A * S(f(0, 0.35), f(0, 0.35) + 0.3, u));
    label("metrics hold ✓ → ramp", V(4.5, -0.45, 0.6), "small teal", A * S(f(0, 0.5), f(0, 0.5) + 0.4, u));
    const rb = S(f(1, 0.45), f(1, 0.45) + 0.5, u);
    vs.forEach((b, i) => { pop(b, A * S(f(1, 0.05) + i * 0.2, f(1, 0.05) + i * 0.2 + 0.4, u)); tint(b, (i === 0) === (rb < 0.5) ? C.teal : C.dim, 0.45); });
    lever.position.set(11.3, 1.85, 0); lever.rotation.z = lerp(-0.6, 0.6, rb); pop(lever, A * S(f(1, 0.05), f(1, 0.05) + 0.4, u));
    ["prompt v7 · model A", "prompt v6 · model A (previous)"].forEach((t, i) => label(t, V(8.9, 2.4 - i * 1.1, 0.6), "code", A * S(f(1, 0.05) + i * 0.2, f(1, 0.05) + i * 0.2 + 0.4, u)));
    label("rollback = flip the flag · no deploy", V(8.9, 3.6, 0), "tag amber", A * S(f(1, 0.55), f(1, 0.55) + 0.4, u));
    // human review for costly mistakes (line 2)
    const B = S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.5, lt(3) - 0.1, u));
    pop(doc, B); pop(P, B); pop(gate, B); const okk = S(f(2, 0.7), f(2, 0.7) + 0.4, u); tint(gate, colLerp(C.grey, C.teal, okk), 0.6 + 0.4 * okk);
    label("legal summary · AI-generated", V(4.6, 2.2, 0.6), "code amber", B * S(f(2, 0.3), f(2, 0.3) + 0.4, u));
    label("person reviews ✓", V(8.2, 2.4, 0.8), "tag teal", B * okk);
    label("measure the error rate while you ramp", V(6.4, 3.6, 0), "small", B * S(f(2, 0.8), f(2, 0.8) + 0.4, u));
    // failures → eval cases (line 3)
    const D = S(lt(3) - 0.2, lt(3) + 0.3, u);
    ev.forEach((c, i) => pop(c, D * (i < 7 ? 1 : S(f(3, 0.6), f(3, 0.6) + 0.3, u))));
    trip(fail, u, f(3, 0.2), 1.2, [V(3.0, 2.0, 0), V(6.0, 2.8, 0), V(8.0 + 3 * 0.65, 0.3 + 0.65, 0)]);
    label("production failure", V(3.0, 2.8, 0), "small red", D * win(f(3, 0.1), f(3, 0.7), u, 0.2));
    label("eval set +1", V(9.0, 2.1, 0), "tag teal", D * S(f(3, 0.65), f(3, 0.65) + 0.4, u));
    fx("spawn", V(8.0 + 3 * 0.65, 0.95, 0.3), u, f(3, 0.6), { size: 0.8, pal: "teal" });                 // a new eval case
    keyTag("Ramp behind a flag; roll back fast", S(f(1, 0.75), f(1, 0.75) + 0.8, u), "teal");
  } };
})();

lessonRun({
  course: "AI engineering", n: 20, title: "Shipping an AI feature", color: C.teal,
  takeaway: "Timeouts and fallbacks, traces and quality signals, flags and rollbacks.",
  beats: [
    { t: "Run it in production", scene: FILM[20] },
    { t: "A fallback chain", scene: B2 },
    { t: "Trace and monitor", scene: B3 },
    { t: "Roll out safely", scene: B4 },
  ],
});
