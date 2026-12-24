// Lesson video ai-12 · AI agents. Beat 1 reuses the film's agent-loop scene; beats 2-4 cover stop conditions (budget
// first, loop detection: the code problem), errors as observations + logging, and workflow vs agent.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, at, setOpacity, pop, tint, colLerp, arrow, server, packet, cell, sph, glow, dbCyl, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, ring, slab, trip } from "../../kits/ai/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const CAM = (u) => camKeys(u, [[0, V(3.6, 5.4, 15.5), V(3.6, 1.8, 0)]], 0.35);
const F = (lt, s) => (i, f = 0) => lt(i) + f * (s.le(i) - lt(i));      // time at fraction f through line i

// 2 · When to stop: exits from the loop; budget 3 checked before each step; loop detection on the previous step only
const B2 = (() => {
  const g = new THREE.Group();
  const R = 2.0, RC = V(6.4, 0.3, 0);
  const track = ring(R, C.violet, 0.06); track.rotation.x = Math.PI / 2; at(track, RC.x, RC.y, RC.z); g.add(track);
  const bead = sph(0.28, glow(C.amber, 1.3)); g.add(bead);
  const SX = [3.0, 5.3, 7.6, 9.9], SY = 1.3;
  const cards = SX.map((x) => { const c = slab(C.blue, 2.0, 0.8, 1.0); at(c, x, SY, 0); g.add(c); return c; });
  const meter = [0, 1, 2].map((i) => { const b = cell(C.dim, 1.6, 0.3, 0.6, 0.3); at(b, SX[i], 0.1, 0.4); g.add(b); return b; });
  const EX = [["final answer", "teal", V(6.4, 3.3, 0)], ["step / token budget", "amber", V(10.2, 1.9, 0)], ["time runs out", "amber", V(10.0, -0.4, 0.6)], ["unrecoverable error", "red", V(2.8, 1.2, 0)]];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    // A · the ways out (line 0)
    const A = S(0.3, 0.9, u) * (1 - S(lt(1) - 0.5, lt(1) - 0.1, u));
    setOpacity(track, A); bead.visible = A > 0.05;
    bead.position.copy(RC).add(V(Math.sin(u * 2.2) * R, 0.3, Math.cos(u * 2.2) * R));
    EX.forEach(([t, c, p], i) => label(t, p, "tag " + c, A * S(f(0, [0.15, 0.4, 0.62, 0.8][i]), f(0, [0.15, 0.4, 0.62, 0.8][i]) + 0.4, u)));
    label("the loop", RC.clone().add(V(0, 0.3, 2.6)), "small violet", A);
    // B · budget 3 (lines 1-2), C · repeats (lines 3-4)
    const B = S(lt(1) - 0.2, lt(1) + 0.3, u) * (1 - S(lt(3) - 0.5, lt(3) - 0.1, u));
    const Cc = S(lt(3) - 0.2, lt(3) + 0.3, u);
    const ts = [f(1, 0.2), f(1, 0.36), f(1, 0.52)], tStop = f(1, 0.72);
    const abaT = f(4, 0.05);
    cards.forEach((c, i) => {
      let k = 0, col = C.blue;
      if (B > 0.01) { k = i < 3 ? S(ts[i], ts[i] + 0.4, u) : S(tStop, tStop + 0.4, u); col = i < 3 ? C.teal : C.red; k *= B; }
      else if (Cc > 0.01) {
        const aba = S(abaT, abaT + 0.5, u);
        if (i < 2) { k = S(f(3, 0.2) + i * 0.6, f(3, 0.2) + i * 0.6 + 0.4, u); col = i === 1 ? colLerp(C.red, C.teal, aba) : C.teal; }
        if (i === 2) { k = aba; col = C.teal; }
        k *= Cc;
      }
      pop(c, k); tint(c, col, 0.4);
    });
    meter.forEach((b, i) => { pop(b, B * S(lt(1), lt(1) + 0.4, u)); tint(b, u > ts[i] + 0.2 ? C.amber : C.dim, 0.5); });
    if (B > 0.01) {
      ["search a", "search b", "search c", "final x"].forEach((t, i) => label(t, V(SX[i], SY, 0.6), "code", B * (i < 3 ? S(ts[i], ts[i] + 0.4, u) : S(tStop, tStop + 0.4, u))));
      ["→ 1", "→ 2", "→ 3"].forEach((t, i) => label(t, V(SX[i], SY + 0.95, 0), "small teal", B * S(ts[i] + 0.3, ts[i] + 0.7, u)));
      label("budget 3", V(SX[1], -0.55, 0.6), "small amber", B * S(lt(1), lt(1) + 0.5, u));
      label("4 > 3 → budget_exceeded", V(SX[3], -0.2, 0.6), "tag red", B * S(tStop + 0.3, tStop + 0.8, u));
      label("steps = 3 · answer = null", V(6.4, 3.6, 0), "code amber", B * S(f(1, 0.85), f(1, 0.85) + 0.5, u));
      label("budget check comes first", V(4.2, 4.4, 0), "tag amber", B * S(f(2, 0.1), f(2, 0.1) + 0.5, u));
      label("maxSteps = 0 → stop before step 1", V(9.0, 4.4, 0), "code", B * S(f(2, 0.5), f(2, 0.5) + 0.5, u));
    }
    if (Cc > 0.01) {
      const aba = S(abaT, abaT + 0.5, u);
      label(aba > 0.5 ? "A" : "search flights", V(SX[0], SY, 0.6), "code", Cc * S(f(3, 0.2), f(3, 0.2) + 0.4, u));
      label(aba > 0.5 ? "B" : "search flights", V(SX[1], SY, 0.6), "code", Cc * S(f(3, 0.2) + 0.6, f(3, 0.2) + 1.0, u));
      label("A", V(SX[2], SY, 0.6), "code", Cc * aba);
      label("same as the step before → loop_detected", V(6.4, 3.4, 0), "tag red", Cc * S(f(3, 0.5), f(3, 0.5) + 0.5, u) * (1 - aba));
      label("tool not run · steps = 2", V(SX[1], -0.3, 0.6), "small red", Cc * S(f(3, 0.72), f(3, 0.72) + 0.5, u) * (1 - aba));
      label("A, B, A → no repeat: only the previous step counts", V(6.4, 3.4, 0), "tag teal", Cc * S(abaT + 0.5, abaT + 1.0, u));
    }
    const P1 = ["maxSteps = 3", '1  search "a"  → "1"', '2  search "b"  → "2"', '3  search "c"  → "3"', "4  check 4 > 3: stop", "   budget_exceeded"];
    const T1 = [lt(1), ts[0] + 0.3, ts[1] + 0.3, ts[2] + 0.3, tStop, tStop + 0.3];
    panel(P1.filter((_, i) => u >= T1[i]).join("\n"), B);
    const P2 = ['1  search "flights"  → 42', '2  search "flights"', "   same as step 1:", "   loop_detected (not run)"];
    const T2 = [f(3, 0.2), f(3, 0.2) + 0.6, f(3, 0.5), f(3, 0.5)];
    panel(P2.filter((_, i) => u >= T2[i]).join("\n") || " ", Cc * S(T2[0] - 0.3, T2[0], u) * (1 - S(abaT - 0.2, abaT + 0.2, u)));
    panel('1  A\n2  B   ≠ A\n3  A   ≠ B  → runs', Cc * S(abaT, abaT + 0.4, u), "teal");
    keyTag("Every loop needs a budget", S(f(2, 0.6), f(2, 0.6) + 0.8, u), "amber");
  } };
})();

// 3 · Errors are observations: timeout, unknown tool, no result → error strings; the transcript is memory; log it
const B3 = (() => {
  const g = new THREE.Group();
  const M = model(C.violet, 1); at(M, 4.4, 0, 0); g.add(M);
  const T = server(C.amber, 1.1, 1.8, 1.1); at(T, 10.0, 0, 0); g.add(T);
  const LOG = dbCyl(C.blue, 0.7, 1.2); at(LOG, 7.4, 0, -3.4); g.add(LOG);
  const N = 4; const calls = Array.from({ length: N }, () => packet(C.amber, 0.42)), obs = Array.from({ length: N }, () => packet(C.teal, 0.42)), logs = Array.from({ length: 4 }, () => packet(C.blue, 0.3));
  [...calls, ...obs, ...logs].forEach((p) => g.add(p));
  const TP = V(10.0, 1.3, 0.6);
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    pop(M, S(0.3, 0.9, u)); pulse(M, u); pop(T, S(0.5, 1.1, u)); pop(LOG, S(lt(3), lt(3) + 0.5, u));
    const tc = [f(0, 0.55), f(1, 0.85), f(2, 0.0), f(2, 0.45)];             // call times for steps 1-4
    const BAD = [true, false, true, true];
    calls.forEach((p, i) => trip(p, u, tc[i], 1.0, [mid(M), V(7.2, 1.8, 0), TP]));
    const tback = [f(1, 0.3), tc[1] + 1.3, tc[2] + 1.1, tc[3] + 1.1];
    obs.forEach((p, i) => { trip(p, u, tback[i], 1.0, [TP, V(7.2, 2.8, 0), mid(M)]); tint(p, BAD[i] ? C.red : C.teal, 1.1); });
    const waiting = win(tc[0] + 1.0, tback[0], u, 0.2);
    tint(T.children[0], colLerp(0x1c2a35, C.red, waiting * 0.5), waiting * 0.4);
    logs.forEach((p, i) => trip(p, u, f(3, 0.4) + i * 0.35, 0.8, [V(-0.6 + 0, 0, 0).add(V(4.4, 2.4, 0)), V(7.4, 2.4, -3.4), V(7.4, 0.9, -3.4)]));
    label("timeout ⏱", V(10.0, 2.6, 0), "tag red", waiting);
    label("crash ✗", V(6.4, 4.2, 0), "tag red", win(f(1, 0.02), f(1, 0.5), u, 0.3));
    label("pretend: no results ✗", V(9.4, 4.2, 0), "tag red", win(f(1, 0.12), f(1, 0.5), u, 0.3));
    ["retry", "switch tools", "explain"].forEach((t, i) => label(t, V(2.4 + i * 2.0, 3.45 + (i % 2) * 0.5, 0), "tag teal", win(f(1, 0.6) + i * 0.4, f(2, 0), u, 0.3)));
    label("web search", V(10.0, -0.35, 0.6), "small amber", S(0.6, 1.2, u));
    label("log: decision · input · output · tokens", V(7.2, -0.75, 0.8), "code", S(f(3, 0.45), f(3, 0.45) + 0.5, u));
    const P = ["working memory", '1 search "vector db benchmarks"', "  → error: timeout", '2 search "vector db comparison"', "  → 10 results",
      '3 browse "qdrant.tech"', "  → error: unknown tool browse", '4 read_page "qdrant.tech/x"', "  → error: no result for", "    qdrant.tech/x"];
    const TT = [lt(3), tc[0], tback[0] + 0.9, tc[1], tback[1] + 0.9, tc[2], tback[2] + 0.9, tc[3], tback[3] + 0.9, tback[3] + 0.9];
    const txt = P.map((l, i) => (u >= TT[i] ? l : null)).filter((l) => l !== null);
    panel(txt.join("\n") || " ", S(tc[0] - 0.4, tc[0], u), u > lt(3) ? "teal" : "");
    fx("spark", mid(M), u, tback[0] + 1.0, { size: 0.8, pal: "fire" });                                   // the timeout lands as an observation
    keyTag("Errors are observations", S(f(1, 0.6), f(1, 0.6) + 0.8, u), "teal");
  } };
})();

// 4 · Agent or workflow: known steps run as a fixed chain (or route / parallel); an agent only when the path varies
const B4 = (() => {
  const g = new THREE.Group();
  const WX = [0.2, 4.4, 8.6], WY = 1.4;
  const wf = WX.map((x) => { const b = slab(C.blue, 3.2, 0.8, 1.0); at(b, x, WY, 0); g.add(b); return b; });
  const wa = [0, 1].map(() => { const a = arrow(C.blue, 0.05); g.add(a); return a; });
  const wp = packet(C.amber, 0.42); g.add(wp);
  const route = slab(C.violet, 2.4, 0.8, 1.0); at(route, 0.2, WY, 0); g.add(route);
  const br = [2.8, 0.0].map((y) => { const b = slab(C.blue, 2.6, 0.7, 1.0); at(b, 4.2, y, 0); g.add(b); return b; });
  const par = [2.8, 0.0].map((y) => { const b = slab(C.teal, 2.6, 0.7, 1.0); at(b, 8.4, y, 0); g.add(b); return b; });
  const ra = [0, 1, 2, 3].map(() => { const a = arrow(C.violet, 0.045); g.add(a); return a; });
  const rp = packet(C.amber, 0.38); g.add(rp);
  const R = 2.4, RC = V(5.8, 0.3, 0);
  const track = ring(R, C.violet, 0.06); track.rotation.x = Math.PI / 2; at(track, RC.x, RC.y, RC.z); g.add(track);
  const bead = sph(0.28, glow(C.amber, 1.3)); g.add(bead);
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const A = S(f(0, 0.2), f(0, 0.2) + 0.5, u) * (1 - S(lt(2) - 0.5, lt(2) - 0.1, u));
    wf.forEach((b, i) => pop(b, A * S(f(0, 0.45 + i * 0.17), f(0, 0.45 + i * 0.17) + 0.4, u)));
    wa.forEach((a, i) => { a.userData.set(V(WX[i] + 1.7, WY, 0), V(WX[i + 1] - 1.7, WY, 0)); a.visible = A * S(f(0, 0.62 + i * 0.17), f(0, 0.62 + i * 0.17) + 0.3, u) > 0.5; });
    trip(wp, u, f(1, 0.15), 3.0, [V(-1.6, WY + 0.75, 0), V(WX[0], WY + 0.75, 0), V(WX[1], WY + 0.75, 0), V(WX[2], WY + 0.75, 0), V(10.4, WY + 0.75, 0)]); if (A < 0.3) wp.visible = false;
    wf.forEach((b, i) => tint(b, colLerp(C.blue, C.teal, S(f(1, 0.15) + 0.6 + i * 0.75, f(1, 0.15) + 0.9 + i * 0.75, u)), 0.4));
    ["classify ticket", "fetch order", "draft reply"].forEach((t, i) => label(t, V(WX[i], WY, 0.6), "code", A * S(f(0, 0.45 + i * 0.17), f(0, 0.45 + i * 0.17) + 0.4, u)));
    label("workflow: code runs the steps", V(4.4, 3.4, 0), "tag teal", A * S(f(1, 0.4), f(1, 0.4) + 0.5, u));
    label("cheaper · faster · predictable", V(4.4, -0.4, 0.6), "small teal", A * S(f(1, 0.7), f(1, 0.7) + 0.5, u));
    // B · route + parallel (line 2)
    const B = S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.5, lt(3) - 0.1, u));
    pop(route, B); br.forEach((b) => pop(b, B)); par.forEach((b, i) => pop(b, B * S(f(2, 0.55), f(2, 0.55) + 0.4, u)));
    const pg = S(f(2, 0.6), f(2, 0.6) + 0.5, u);
    par.forEach((b) => tint(b, colLerp(C.blue, C.teal, pg), 0.35 + 0.4 * pg * (0.5 + 0.5 * Math.sin(u * 6))));
    [[V(1.5, WY, 0), V(2.8, 2.8, 0)], [V(1.5, WY, 0), V(2.8, 0.0, 0)], [V(5.6, 2.8, 0), V(7.0, 2.8, 0)], [V(5.6, 2.8, 0), V(7.0, 0.0, 0)]].forEach(([a, b], i) => {
      ra[i].userData.set(a, b); ra[i].visible = B * (i < 2 ? 1 : S(f(2, 0.55), f(2, 0.55) + 0.4, u)) > 0.5; });
    trip(rp, u, f(2, 0.15), 1.4, [V(-1.4, WY, 0.6), V(0.2, WY, 0.6), V(4.2, 2.8, 0.6)], true); if (B < 0.3) rp.visible = false;
    label("route", V(0.2, WY, 0.6), "code", B); label("refund", V(4.2, 2.8, 0.6), "code", B); label("shipping", V(4.2, 0.0, 0.6), "code", B);
    label("fetch order", V(8.4, 2.8, 0.6), "code", B * S(f(2, 0.55), f(2, 0.55) + 0.4, u)); label("fetch customer", V(8.4, 0.0, 0.6), "code", B * S(f(2, 0.55), f(2, 0.55) + 0.4, u));
    label("in parallel", V(8.4, 1.4, 0.6), "tag teal", B * pg);
    // C · an agent when the path varies (line 3)
    const Cc = S(lt(3) - 0.2, lt(3) + 0.4, u);
    setOpacity(track, Cc); bead.visible = Cc > 0.05;
    const ang = (u - lt(3)) * 1.9; bead.position.copy(RC).add(V(Math.sin(ang) * R, 0.3, Math.cos(ang) * R));
    const ST = ["search", "read page", "search again", "compare 3 options"];
    ST.forEach((t, i) => { const a = (i / 4) * Math.PI * 2 + 0.8; label(`${i + 1} ${t}`, RC.clone().add(V(Math.sin(a) * (R + 1.0), 0.4, Math.cos(a) * (R + 0.6))), "code amber", Cc * S(f(3, 0.15) + i * 0.7, f(3, 0.15) + i * 0.7 + 0.4, u)); });
    label("agent: each step depends on the last result", V(5.8, 4.0, 0), "tag violet", Cc * S(f(3, 0.4), f(3, 0.4) + 0.5, u));
    keyTag("Known steps → a workflow", S(f(1, 0.85), f(1, 0.85) + 0.8, u), "teal");
  } };
})();

lessonRun({
  course: "AI engineering", n: 12, title: "AI agents", color: C.violet,
  takeaway: "Bound the loop, turn errors into observations, and use a workflow when steps are known.",
  beats: [
    { t: "The agent loop", scene: FILM[12] },
    { t: "When to stop", scene: B2 },
    { t: "Errors are observations", scene: B3 },
    { t: "Agent or workflow?", scene: B4 },
  ],
});
