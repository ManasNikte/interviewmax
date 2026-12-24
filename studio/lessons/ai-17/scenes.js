// Lesson video ai-17 · Evals. Beat 1 reuses the film's evals scene; beats 2-4 cover per-case scoring (the code
// problem: normalise, exact, rubric fraction, veto, weighted mean), regressions hidden by an average, and LLM judges
// + building a clean test set. Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, at, setOpacity, pop, tint, colLerp, box, mat, cell, sph, glow, packet, glassBox, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, mtop, ring, slab, docCard, trip } from "../../kits/ai/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const CAM = (u) => camKeys(u, [[0, V(3.6, 5.4, 15.5), V(3.6, 1.8, 0)]], 0.35);
const F = (lt, s) => (i, f = 0) => lt(i) + f * (s.le(i) - lt(i));      // time at fraction f through line i

// 2 · Scoring each case: normalise → exact match / rubric fraction → veto → weighted mean
const B2 = (() => {
  const g = new THREE.Group(); const RY = [3.0, 1.7, 0.4];
  const norm = ring(0.6, C.teal, 0.04); norm.rotation.y = Math.PI / 2 - 0.3; g.add(norm);
  const outs = RY.map(() => { const p = slab(C.blue, 1.6, 0.6, 0.8); g.add(p); return p; });
  const sc = RY.map((y) => { const c = cell(C.dim, 1.1, 0.8, 0.8, 0.45); at(c, 10.2, y, 0); g.add(c); return c; });
  const VAL = [1, 0.5, 0];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    norm.position.set(5.6, 1.7, 0); norm.scale.set(1, 3.2, 1); setOpacity(norm, S(f(0, 0.3), f(0, 0.3) + 0.5, u));
    const T = [f(1, 0.1), f(2, 0.05), f(3, 0.05)], D = 2.4;
    outs.forEach((p, i) => { const k = clamp((u - T[i]) / D); p.position.set(lerp(3.6, 8.6, k), RY[i], 0); pop(p, S(T[i] - 0.3, T[i], u)); tint(p, k > 0.45 ? C.teal : C.blue, 0.4); });
    sc.forEach((c, i) => { const k = S(T[i] + D, T[i] + D + 0.4, u); pop(c, k); tint(c, VAL[i] === 1 ? C.teal : VAL[i] > 0 ? C.amber : C.red, 0.5); });
    const pre = (i) => clamp((u - T[i]) / D) < 0.45;
    label(pre(0) ? '"  Paris  "' : '"paris"', V(lerp(3.6, 8.6, clamp((u - T[0]) / D)), RY[0] + 0.7, 0), "code", S(T[0] - 0.3, T[0], u));
    label(pre(1) ? '"Refunds within 30 days."' : '"refunds within 30 days."', V(lerp(3.6, 8.6, clamp((u - T[1]) / D)), RY[1] + 0.7, 0), "code", S(T[1] - 0.3, T[1], u));
    label(pre(2) ? '"Returns GUARANTEED!"' : '"returns guaranteed!"', V(lerp(3.6, 8.6, clamp((u - T[2]) / D)), RY[2] + 0.7, 0), "code", S(T[2] - 0.3, T[2], u));
    label("normalise", V(5.6, 4.25, 0), "tag teal", S(f(0, 0.3), f(0, 0.3) + 0.5, u));
    ["1", "0.5", "0"].forEach((t, i) => label(t, V(10.2, RY[i], 0.6), "num s", S(T[i] + D, T[i] + D + 0.4, u)));
    label("score = (1 + 0.5) / 2 = 0.75", V(7.4, 4.6, 0), "tag teal", S(f(4, 0.3), f(4, 0.3) + 0.5, u));
    const PL = ['q1  expected "Paris"', '    output   "  Paris  "          → 1', 'q2  mustInclude ["30 days", "receipt"]', '    output   "Refunds within 30 days."', '             30 days ✓ · receipt ✗  → 0.5',
      'q3  mustNotInclude ["guaranteed"]', '    output   "Returns GUARANTEED!" → 0 (veto)'];
    const PT = [f(0, 0.2), T[0] + D, T[1] - 0.4, T[1] - 0.4, T[1] + D, T[2] - 0.4, T[2] + D];
    panel(PL.filter((_, i) => u >= PT[i]).join("\n"), S(f(0, 0.2), f(0, 0.2) + 0.5, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.2, u)));
    panel("weighted mean of q1, q2\n  (1·1 + 0.5·1) / (1 + 1) = 0.75\npassed = 1   failed = [q2]", S(lt(4), lt(4) + 0.4, u), "teal");
    fx("poof", V(8.6, RY[2], 0.3), u, T[2] + D - 0.1, { size: 0.8 });                                   // the veto zeroes the case
    keyTag("Normalise, match, then veto", S(f(3, 0.7), f(3, 0.7) + 0.8, u), "teal");
  } };
})();

// 3 · Finding regressions: same average, different cases; weights; a ship rule
const B3 = (() => {
  const g = new THREE.Group(); const XS = [3.6, 5.1, 6.6, 8.1, 9.6]; const RY = [2.8, 1.1];
  const R1 = [1, 1, 1, 0, 1], R2 = [1, 1, 0, 1, 1];
  const cells = RY.map(() => XS.map(() => { const c = cell(C.dim, 1.1, 0.9, 0.9, 0.45); g.add(c); return c; }));
  const wa = box(2.6, 0.9, 0.9, mat(C.teal, { e: C.teal, ei: 0.45, r: 0.4 }), 0.05), wb = box(1.3, 0.9, 0.9, mat(C.red, { e: C.red, ei: 0.45, r: 0.4 }), 0.05);
  at(wa, 5.4, 2.0, 0); at(wb, 7.8, 2.0, 0); g.add(wa, wb);
  const gate = ring(0.8, C.grey, 0.05); gate.rotation.y = Math.PI / 2 - 0.3; at(gate, 6.6, 1.6, 0); g.add(gate);
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const A = 1 - S(lt(3) - 0.5, lt(3) - 0.1, u);
    cells.forEach((row, r) => row.forEach((c, i) => { at(c, XS[i], RY[r], 0); const k = S(f(0, 0.1 + r * 0.45) + i * 0.12, f(0, 0.1 + r * 0.45) + i * 0.12 + 0.3, u) * A; pop(c, k);
      const v = r ? R2[i] : R1[i]; const hl = i === 2 || i === 3 ? S(f(1, i === 2 ? 0.2 : 0.5), f(1, i === 2 ? 0.2 : 0.5) + 0.4, u) : 0;
      tint(c, v ? C.teal : C.red, 0.4 + 0.5 * hl); }));
    cells.forEach((row, r) => row.forEach((c, i) => label(String(r ? R2[i] : R1[i]), V(XS[i], RY[r], 0.6), "num s", c.visible ? 1 : 0)));
    XS.forEach((x, i) => label(`c${i + 1}`, V(x, 3.75, 0), "small", A * S(f(0, 0.1), f(0, 0.1) + 0.4, u)));
    label("run 1", V(2.2, RY[0], 0), "small", A * S(f(0, 0.1), f(0, 0.1) + 0.4, u)); label("run 2", V(2.2, RY[1], 0), "small", A * S(f(0, 0.55), f(0, 0.55) + 0.4, u));
    label("avg 0.8", V(11.2, RY[0], 0), "code", A * S(f(0, 0.4), f(0, 0.4) + 0.4, u)); label("avg 0.8", V(11.2, RY[1], 0), "code", A * S(f(0, 0.8), f(0, 0.8) + 0.4, u));
    label("1 → 0 ✗", V(XS[2], 0.05, 0.6), "tag red", A * S(f(1, 0.25), f(1, 0.25) + 0.4, u));
    label("0 → 1 ✓", V(XS[3], 0.05, 0.6), "tag teal", A * S(f(1, 0.55), f(1, 0.55) + 0.4, u));
    label("regressions = [c3]", V(6.6, 4.5, 0), "tag red", A * S(f(2, 0.4), f(2, 0.4) + 0.5, u));
    // weights (line 3)
    const W = S(lt(3) - 0.2, lt(3) + 0.3, u) * (1 - S(lt(4) - 0.5, lt(4) - 0.1, u));
    pop(wa, W * S(f(3, 0.25), f(3, 0.25) + 0.4, u)); pop(wb, W * S(f(3, 0.5), f(3, 0.5) + 0.4, u));
    label("a · weight 2 · 1", V(5.4, 2.0, 0.6), "code", W * S(f(3, 0.25), f(3, 0.25) + 0.4, u));
    label("b · weight 1 · 0", V(7.8, 2.0, 0.6), "code", W * S(f(3, 0.5), f(3, 0.5) + 0.4, u));
    label("(2·1 + 1·0) / 3 = 2/3", V(6.6, 3.4, 0), "tag amber", W * S(f(3, 0.75), f(3, 0.75) + 0.4, u));
    // ship rule (line 4)
    const G = S(lt(4) - 0.2, lt(4) + 0.3, u); pop(gate, G);
    const pass = S(f(4, 0.55), f(4, 0.55) + 0.4, u); tint(gate, colLerp(C.red, C.teal, pass), 0.8);
    label(pass > 0.5 ? "regressions = [ ] → ship ✓" : "regressions = [c3] → hold ✗", V(6.6, 3.3, 0), "tag " + (pass > 0.5 ? "teal" : "red"), G);
    panel("per-case diff\n  c3  1 → 0   regression\n  c4  0 → 1   fixed\naverage  0.8 → 0.8", A * S(f(1, 0.1), f(1, 0.1) + 0.4, u) * S(0, 1, 1));
    fx("spark", V(XS[2], RY[1], 0.4), u, f(1, 0.25), { size: 0.8, pal: "fire" });                       // the hidden regression
    keyTag("Compare runs case by case", S(f(2, 0.7), f(2, 0.7) + 0.8, u), "amber");
  } };
})();

// 4 · Judges and test sets: rubric + reason first; position and verbosity bias; real cases; no leakage
const B4 = (() => {
  const g = new THREE.Group();
  const J = model(C.amber, 0.8); at(J, 6.6, 0, -1.4); g.add(J);
  const cA = docCard(0xdfe7ec, 1.1, 1.2), cB = docCard(0xdfe7ec, 1.1, 1.2); g.add(cA, cB);
  const set = Array.from({ length: 50 }, (_, i) => { const c = cell(i % 9 === 4 ? C.red : C.blue, 0.38, 0.38, 0.38, 0.45); at(c, 3.4 + (i % 10) * 0.6, 0.25 + Math.floor(i / 10) * 0.55, 0); g.add(c); return c; });
  const bug = cell(C.amber, 0.38, 0.38, 0.38, 0.8); g.add(bug);
  const pr = glassBox(2.0, 2.6, 1.4, C.glass, 0.08); at(pr, 10.6, 1.3, 0); g.add(pr);
  const leak = packet(C.red, 0.4); g.add(leak);
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const A = S(0.3, 0.8, u) * (1 - S(lt(3) - 0.5, lt(3) - 0.1, u));
    pop(J, A); if (A > 0.01) pulse(J, u);
    const sw = S(f(2, 0.3), f(2, 0.3) + 0.6, u), lg = S(f(2, 0.55), f(2, 0.55) + 0.5, u);
    cA.position.set(lerp(4.2, 9.0, sw), 0, 0.8); cB.position.set(lerp(9.0, 4.2, sw), 0, 0.8); pop(cA, A); pop(cB, A); cB.scale.y = Math.max(0.001, A * (1 + 0.8 * lg));
    label("answer A", cA.position.clone().add(V(0, -0.35, 0.6)), "small", A); label(lg > 0.5 ? "answer B (padded, longer)" : "answer B", cB.position.clone().add(V(0, -0.35, 0.6)), "small", A);
    label(sw > 0.5 ? "first shown → +1 ✗" : "", V(4.2, 2.6, 0.8), "tag red", A * S(f(2, 0.4), f(2, 0.4) + 0.4, u) * (1 - lg));
    label("longer → scored higher ✗", V(4.2, 3.2, 0.8), "tag red", A * lg);
    label("judge", V(6.6, -0.4, -0.6), "small amber", A);
    label("reason: mentions 30 days, no receipt → 3 / 5", V(6.6, 3.6, -1.4), "code amber", A * win(f(1, 0.4), f(2, 0.2), u, 0.3));
    label("check: judge vs people on the same cases", V(6.6, 4.4, 0), "tag teal", A * S(f(2, 0.8), f(2, 0.8) + 0.4, u));
    panel("judge prompt\n  rubric:\n   1. states the 30-day window\n   2. mentions the receipt\n   3. promises nothing extra\n  write your reason, then a\n  score from 1 to 5", A * S(f(1, 0.05), f(1, 0.05) + 0.4, u));
    // a growing set of real cases (line 3), kept out of the prompt (line 4)
    const B = S(lt(3) - 0.2, lt(3) + 0.3, u);
    set.forEach((c, i) => pop(c, B * S(f(3, 0.05) + i * 0.025, f(3, 0.05) + i * 0.025 + 0.3, u) * (i < 20 ? 1 : S(f(3, 0.3), f(3, 0.3) + 0.3, u))));
    const tb = f(3, 0.7); bug.position.copy(V(lerp(10.5, 3.4 + 0 * 0.6, S(tb, tb + 0.8, u)), lerp(3.4, 0.25 + 5 * 0.55, S(tb, tb + 0.8, u)), 0)); pop(bug, B * S(tb - 0.3, tb, u));
    label("20 → 50 real cases", V(6.1, 3.6, 0), "tag blue", B * S(f(3, 0.1), f(3, 0.1) + 0.4, u));
    label("known failures + edge cases", V(6.1, -0.35, 0.6), "small red", B * S(f(3, 0.35), f(3, 0.35) + 0.4, u));
    label("production bug #231 → new case", V(7.8, 4.2, 0), "code amber", B * S(tb - 0.3, tb + 0.2, u) * (1 - S(lt(4) - 0.4, lt(4), u)));
    const P = S(lt(4) - 0.2, lt(4) + 0.3, u); setOpacity(pr, P);
    const kk = trip(leak, u, f(4, 0.25), 1.0, [V(6.6, 2.0, 0), V(9.6, 1.6, 0)], true); if (u > f(4, 0.25) + 1.4) leak.visible = false;
    label("prompt · few-shot examples", V(10.4, 2.9, 0), "small", P);
    label("eval case in the prompt → measures copying ✗", V(7.4, 4.2, 0), "tag red", P * S(f(4, 0.45), f(4, 0.45) + 0.4, u));
    fx("boom", V(9.6, 1.6, 0), u, f(4, 0.25) + 1.0, { size: 0.8, pal: "fire" });
    fx("spawn", V(3.4, 0.25 + 5 * 0.55, 0.3), u, tb + 0.8, { size: 0.7, pal: "teal" });                  // a production bug becomes a case
    keyTag("Calibrate the judge with people", S(f(2, 0.85), f(2, 0.85) + 0.8, u), "amber");
  } };
})();

lessonRun({
  course: "AI engineering", n: 17, title: "Evals", color: C.teal,
  takeaway: "Real cases, exact checks first, judges calibrated, and no regressions before you ship.",
  beats: [
    { t: "Test sets and checks", scene: FILM[17] },
    { t: "Scoring each case", scene: B2 },
    { t: "Finding regressions", scene: B3 },
    { t: "Judges and test sets", scene: B4 },
  ],
});
