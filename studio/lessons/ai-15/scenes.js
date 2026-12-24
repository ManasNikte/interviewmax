// Lesson video ai-15 · Multi-agent systems. Beat 1 reuses the film's orchestrator scene (wrapped: in the kit the
// sub-task packets' trip() call ended up inside a comment, so they sat still at the origin; the wrapper re-applies
// that one trip, nothing else changes). Beats 2-4: time vs tokens, assigning subtasks (the code problem), briefs and
// the merge. Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, at, setOpacity, pop, tint, colLerp, box, mat, arrow, cell, packet, glassBox, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, mtop, slab, docCard, trip, hop } from "../../kits/ai/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const CAM = (u) => camKeys(u, [[0, V(3.6, 5.4, 15.5), V(3.6, 1.8, 0)]], 0.35);
const F = (lt, s) => (i, f = 0) => lt(i) + f * (s.le(i) - lt(i));      // time at fraction f through line i

// 1 · the film's scene 15, with its sub-task packets moving again (same path and timing as the film intended)
const B1 = (() => {
  const S15 = FILM[15]; const sub = S15.group.children.slice(4, 7); const WX = [-5, 0, 5];
  return { group: S15.group, update(u, lt, s) {
    S15.update(u, lt, s); const t1 = lt(1) + 0.4;
    sub.forEach((p, i) => trip(p, u, t1 + i * 0.1, 1.6, [V(0, 1.92, -3.4), V(WX[i] * 0.6, 3.6, 0), V(WX[i], 1.4, 2.4)]));
  } };
})();

// 2 · When it pays off: 4 parallel workers → 40 s wall-clock but 90k tokens; dependent steps → one agent
const B2 = (() => {
  const g = new THREE.Group(); const X0 = 2.4, KS = 0.17, KT = 0.045;
  const bar = (c) => { const b = box(1, 0.5, 0.8, mat(c, { e: c, ei: 0.45, r: 0.4 }), 0.03); g.add(b); return b; };
  const wk = [0, 1, 2, 3].map(() => bar(C.teal)); const orc = bar(C.violet);
  const tk = [0, 1, 2, 3, 4].map((i) => { const b = box(1.4, 1, 1.0, mat(i < 4 ? C.teal : C.violet, { e: i < 4 ? C.teal : C.violet, ei: 0.45, r: 0.4 }), 0.03); g.add(b); return b; });
  const chain = [0, 1, 2, 3].map(() => { const c = slab(C.blue, 2.0, 0.7, 1.0); g.add(c); return c; });
  const ca = [0, 1, 2].map(() => { const a = arrow(C.blue, 0.045); g.add(a); return a; });
  const WY = [3.1, 2.4, 1.7, 1.0];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const G = S(lt(1) - 0.3, lt(1) + 0.2, u) * (1 - S(lt(3) - 0.5, lt(3) - 0.1, u));
    const gw = S(f(1, 0.2), f(1, 0.55), u), go = S(f(1, 0.7), f(1, 0.9), u);
    wk.forEach((b, i) => { const w = 30 * KS * gw; b.scale.x = Math.max(0.001, w); b.position.set(X0 + w / 2, WY[i], 0); b.visible = G > 0.02 && gw > 0.01; setOpacity(b, G); });
    { const w = 10 * KS * go; orc.scale.x = Math.max(0.001, w); orc.position.set(X0 + 30 * KS + w / 2, 0.25, 0); orc.visible = G > 0.02 && go > 0.01; setOpacity(orc, G); }
    let y = 0; tk.forEach((b, i) => { const t = (i < 4 ? 20 : 10) * KT; const k = S(f(2, 0.5) + i * 0.15, f(2, 0.5) + i * 0.15 + 0.3, u) * G;
      b.scale.y = Math.max(0.001, t * k - 0.03); b.position.set(10.8, y + t * k / 2, 0); b.visible = k > 0.01; y += t * k; });
    WY.forEach((yy, i) => label(`worker ${i + 1} · 30 s · 20k`, V(X0 + 15 * KS, yy, 0.5), "small", G * gw));
    label("orchestrator · 10 s · 10k", V(X0 + 35 * KS, -0.35, 0.5), "small violet", G * go);
    label("wall-clock = 30 + 10 = 40 s", V(X0 + 20 * KS, 4.0, 0), "tag teal", G * S(f(2, 0.1), f(2, 0.1) + 0.5, u));
    label("tokens = 4 × 20k + 10k = 90k", V(9.2, 4.75, 0), "tag amber", G * S(f(2, 0.75), f(2, 0.75) + 0.5, u));
    label("independent subtasks ✓", V(4.6, 3.6, 0), "tag teal", win(f(0, 0.3), lt(1) - 0.2, u, 0.3));
    label("each needs lots of context ✓", V(8.6, 2.4, 0), "tag teal", win(f(0, 0.6), lt(1) - 0.2, u, 0.3));
    panel("4 workers in parallel\n  each        30 s · 20k tokens\norchestrator  10 s · 10k tokens\n\ntime   = slowest + orchestrator\n       = 30 + 10 = 40 s\ntokens = 4 × 20k + 10k = 90k".split("\n").slice(0, u < f(2, 0.1) ? 3 : u < f(2, 0.75) ? 6 : 7).join("\n"), G);
    // dependent steps → one agent
    const D = S(lt(3) - 0.2, lt(3) + 0.3, u);
    chain.forEach((c, i) => { at(c, 0.2 + i * 2.9, 1.4, 0); pop(c, D * S(f(3, 0.1) + i * 0.25, f(3, 0.1) + i * 0.25 + 0.4, u)); });
    ca.forEach((a, i) => { a.userData.set(V(1.3 + i * 2.9, 1.4, 0), V(2.0 + i * 2.9, 1.4, 0)); a.visible = D * S(f(3, 0.2) + i * 0.25, f(3, 0.2) + i * 0.25 + 0.3, u) > 0.5; });
    ["read test", "find bug", "fix code", "re-run"].forEach((t, i) => label(t, V(0.2 + i * 2.9, 1.4, 0.6), "code", D * S(f(3, 0.1) + i * 0.25, f(3, 0.1) + i * 0.25 + 0.4, u)));
    label("each step needs the last → one agent + tools", V(4.6, 3.2, 0), "tag violet", D * S(f(3, 0.6), f(3, 0.6) + 0.5, u));
    keyTag("Parallel time, summed tokens", S(f(2, 0.85), f(2, 0.85) + 0.8, u), "amber");
  } };
})();

// 3 · Assigning subtasks: biggest first, to the least-loaded eligible worker; makespan; unassigned reported
const B3 = (() => {
  const g = new THREE.Group(); const K = 0.35;
  const W = [model(C.teal, 0.6), model(C.amber, 0.6)]; at(W[0], 4.6, 0, -0.6); at(W[1], 8.8, 0, -0.6); W.forEach((m) => g.add(m));
  const CX = [6.1, 10.3];
  const cap = CX.map((x) => { const p = box(1.5, 0.03, 1.3, mat(C.red, { e: C.red, ei: 0.7, op: 0.45 }), 0); at(p, x, 10 * K, 0); g.add(p); return p; });
  const T = [["t2", "search", 5, C.teal], ["t1", "search", 3, C.teal], ["t3", "code", 2, C.amber], ["a", "sql", 4, C.red]];
  const blk = T.map(([, , , c]) => { const b = box(1.1, 1, 1.0, mat(c, { e: c, ei: 0.45, r: 0.4 }), 0.03); g.add(b); return b; });
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    W.forEach((m, i) => { pop(m, S(0.3 + i * 0.2, 0.8 + i * 0.2, u)); pulse(m, u + i); });
    cap.forEach((p) => setOpacity(p, S(f(0, 0.6), f(0, 0.6) + 0.5, u)));
    const tA = [f(2, 0.15), f(2, 0.62), f(3, 0.3), f(4, 0.62)];
    const DEST = [[0, 0], [1, 0], [1, 3], null];                    // [worker, base load] for each task
    blk.forEach((b, i) => {
      const h = T[i][2] * K; const q = V(2.6, 3.4 - i * 0.95, 0.8); const appear = i < 3 ? S(f(0, 0.25) + i * 0.2, f(0, 0.25) + i * 0.2 + 0.4, u) : S(tA[3] - 1.0, tA[3] - 0.6, u);
      const k = S(tA[i], tA[i] + 1.0, u);
      let p = q, sy = 0.6;
      if (DEST[i]) { const [w, base] = DEST[i]; const dst = V(CX[w], base * K + h / 2, 0); p = hop(q, dst, k, 1.4); sy = lerp(0.6, h - 0.03, k); }
      else { p = q.clone().lerp(V(2.6, 0.4, 0.8), k); }
      b.position.copy(p); b.scale.set(1, sy, 1); b.visible = appear > 0.02; if (appear < 1) b.scale.multiplyScalar(Math.max(0.001, appear));
      label(`${T[i][0]} · ${T[i][1]} · ${T[i][2]}`, p.clone().add(V(0, 0, 0.6)), "small", appear);
    });
    const loadR = 5 * S(tA[0] + 0.8, tA[0] + 1.0, u), loadC = 3 * S(tA[1] + 0.8, tA[1] + 1.0, u) + 2 * S(tA[2] + 0.8, tA[2] + 1.0, u);
    label("researcher · search", V(4.6, -0.4, 0.4), "small teal", S(0.6, 1.2, u)); label("coder · code, search", V(8.8, -0.4, 0.4), "small amber", S(0.8, 1.4, u));
    label(`load ${Math.round(loadR)}`, V(CX[0], 2.3, 0.5), "code", S(f(1, 0.6), f(1, 0.6) + 0.4, u));
    label(`load ${Math.round(loadC)}`, V(CX[1], 2.3, 0.5), "code", S(f(1, 0.6), f(1, 0.6) + 0.4, u));
    label("capacity 10", V(8.2, 10 * K + 0.35, 0), "small red", S(f(0, 0.6), f(0, 0.6) + 0.5, u));
    label("makespan = max(5, 5) = 5", V(8.2, 4.5, 0), "tag teal", S(f(4, 0.1), f(4, 0.1) + 0.5, u));
    label("no sql worker → unassigned: [a]", V(3.4, -0.6, 0.8), "tag red", S(tA[3] + 0.9, tA[3] + 1.3, u));
    panel("tasks, biggest first\n  t2  search  cost 5\n  t1  search  cost 3\n  t3  code    cost 2\nworkers\n  researcher  search        cap 10\n  coder       code, search  cap 10\n\nrule: has the skill, fits,\n      lowest load (tie: first)".split("\n").slice(0, u < f(1, 0.1) ? 7 : 10).join("\n"),
      S(f(0, 0.2), f(0, 0.2) + 0.5, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    const R = ["t2 (5) → researcher   0 → 5", "t1 (3) → coder        0 → 3", "t3 (2) → coder only   3 → 5", "makespan = 5", "a (4, sql) → unassigned"];
    const RT = [tA[0] + 0.6, tA[1] + 0.6, tA[2] + 0.6, f(4, 0.1), tA[3] + 0.9];
    panel(R.filter((_, i) => u >= RT[i]).join("\n") || " ", S(lt(2), lt(2) + 0.4, u));
    fx("spark", V(CX[1], 1.75, 0.4), u, tA[2] + 1.0, { size: 0.7 });
    keyTag("Biggest first, least loaded", S(f(1, 0.8), f(1, 0.8) + 0.8, u), "teal");
  } };
})();

// 4 · Briefs and the merge: vague brief → duplicated work; precise brief; context passed explicitly; merge reconciles
const B4 = (() => {
  const g = new THREE.Group();
  const O = model(C.violet, 0.9); at(O, 3.6, 0, -0.4); g.add(O);
  const WK = [7.0, 10.2].map((x) => { const m = model(C.teal, 0.6); at(m, x, 0, 1.0); g.add(m); return m; });
  const co = [7.0, 10.2].map((x) => { const c = docCard(0xdfe7ec, 1.1, 1.3); at(c, x, 0, -2.6); g.add(c); return c; });
  const ar = [0, 1].map(() => { const a = arrow(C.red, 0.05); g.add(a); return a; });
  const ctx = packet(C.amber, 0.42); g.add(ctx);
  const res = [0, 1].map(() => packet(C.teal, 0.4)); res.forEach((p) => g.add(p));
  const mergeBox = glassBox(2.4, 1.6, 1.6, C.teal, 0.08); at(mergeBox, 3.6, 3.2, -0.4); g.add(mergeBox);
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    pop(O, S(0.3, 0.8, u)); pulse(O, u); WK.forEach((m, i) => { pop(m, S(0.5 + i * 0.2, 1.0 + i * 0.2, u)); pulse(m, u + i); }); co.forEach((c, i) => pop(c, S(0.8 + i * 0.2, 1.3 + i * 0.2, u)));
    const fix = S(f(1, 0.3), f(1, 0.3) + 0.6, u);
    ar.forEach((a, i) => { const tgt = i === 0 ? V(7.0, 0.8, -2.2) : V(lerp(7.4, 10.2, fix), 0.8, -2.2); a.userData.set(mtop(WK[i], 2.4), tgt); a.visible = u > f(0, 0.55) + i * 0.3 && u < lt(3); tint(a, colLerp(C.red, C.teal, fix), 0.9); });
    trip(ctx, u, f(2, 0.5), 1.2, [mtop(O, 2.4), V(7.0, 3.4, 0.4), mtop(WK[1], 2.2)]);
    res.forEach((p, i) => trip(p, u, f(3, 0.05) + i * 0.3, 1.2, [mtop(WK[i], 2.0), V(5.5, 3.6, 0), V(3.6, 3.2, -0.4)]));
    setOpacity(mergeBox, S(f(3, 0), f(3, 0) + 0.4, u));
    label("orchestrator", V(3.6, -0.4, 0.6), "small violet", S(0.6, 1.2, u));
    ["worker 1", "worker 2"].forEach((t, i) => label(t, V([7.0, 10.2][i], -0.4, 1.6), "small teal", S(0.8, 1.4, u)));
    ["Acme", "Brightline"].forEach((t, i) => label(t, V([7.0, 10.2][i], 1.7, -2.6), "small", S(1.0, 1.6, u)));
    label("“research the competitors”", V(5.4, 4.4, 0), "code red", win(f(0, 0.4), lt(1), u, 0.3));
    label("both on Acme → duplicated work", V(8.6, 3.9, 0), "tag red", win(f(0, 0.75), f(1, 0.3), u, 0.3));
    label("budget €10k", V(7.0, 4.0, 0.4), "code amber", win(f(2, 0.5), lt(3), u, 0.3));
    label("merge", V(3.6, 4.35, -0.4), "tag teal", S(f(3, 0.1), f(3, 0.1) + 0.4, u));
    panel("brief · worker 2\ngoal:   Brightline's pricing\nscope:  Brightline only\n        (worker 1 has Acme)\nformat: JSON {plan, price_eur}\nknown:  budget €10,000 / year".split("\n").slice(0, u < f(1, 0.2) ? 2 : u < f(1, 0.45) ? 3 : u < f(1, 0.65) ? 5 : u < f(2, 0.4) ? 5 : 6).join("\n"),
      S(f(1, 0.05), f(1, 0.05) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "teal");
    panel("merge\n  w1: Acme €49/mo  (2024 page)\n  w2: Acme €59/mo  (2026 page)\n  conflict → keep €59, newer\n  duplicates removed: 2".split("\n").slice(0, u < f(3, 0.3) ? 3 : u < f(3, 0.55) ? 4 : 5).join("\n"), S(lt(3), lt(3) + 0.4, u));
    fx("poof", V(3.6, 3.2, 0.2), u, f(3, 0.55), { size: 0.9 });                                       // duplicates removed in the merge
    keyTag("Brief: goal, scope, format", S(f(1, 0.8), f(1, 0.8) + 0.8, u), "teal");
  } };
})();

lessonRun({
  course: "AI engineering", n: 15, title: "Multi-agent systems", color: C.teal,
  takeaway: "Split only independent work, brief each worker precisely, and merge with care.",
  beats: [
    { t: "Orchestrator and workers", scene: B1 },
    { t: "When splitting pays off", scene: B2 },
    { t: "Assigning subtasks", scene: B3 },
    { t: "Briefs and the merge", scene: B4 },
  ],
});
