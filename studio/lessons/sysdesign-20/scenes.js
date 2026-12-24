// Lesson video sysdesign-20 · Observability. Beat 1 reuses the film's observability scene; beats 2-4 cover RED/USE,
// label cardinality, traces + trace-id logs, SLI/SLO/error budget, and evaluating an alert rule with a 'for' clause (the code problem).
import { THREE, C, S, V, lerp, clamp, win, box, mat, glow, rod, setOpacity, tint, colLerp, label, screenLabel, keyTag, fx, camKeys, pop, cell, server, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, flow, mkPool } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · RED for services, USE for resources; small label sets; traces and trace-id logs
const B2 = (() => {
  const g = new THREE.Group();
  const p1 = new THREE.Group(); g.add(p1);
  const svc = server(C.glass, 1.1, 1.7, 1.1); svc.position.set(-4.2, 0, 0); p1.add(svc);
  const disk = dbCyl(C.blue, 0.8, 1.2); disk.position.set(4.4, 0, 0); p1.add(disk);
  const pool = mkPool(p1, 10, C.teal, 0.26);
  const series = Array.from({ length: 48 }, (_, i) => { const c = cell(C.teal, 0.36, 0.36, 0.36, 0.4); c.position.set(-2.6 + (i % 12) * 0.48, 0.2, -1.6 + Math.floor(i / 12) * 0.5); g.add(c); return c; });
  const SP = [[0, 1, "gateway"], [0.04, 0.16, "auth"], [0.18, 0.3, "cart"], [0.32, 0.9, "payments  620 ms"], [0.34, 0.42, "fraud"], [0.9, 0.97, "email"]];
  const tx = (f) => lerp(-3.4, 5.4, f);
  const spans = SP.map(([a, b], i) => { const m = box((b - a) * 8.8, 0.34, 0.5, mat(i === 3 ? C.red : C.teal, { e: i === 3 ? C.red : C.teal, ei: 0.4 }), 0.04); m.position.set(tx((a + b) / 2), 3.6 - i * 0.62, -1.0); g.add(m); return m; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.6, 9, 16), V(0.6, 0.8, 0)], [lt(3) - 0.4, V(-1.6, 6.5, 17), V(-1.6, 1.9, 0), 1.2]], 0.4);
    const ph2 = S(lt(2) - 0.3, lt(2) + 0.3, u), ph3 = S(lt(3) - 0.3, lt(3) + 0.3, u);
    setOpacity(p1, 1 - ph2); p1.visible = ph2 < 0.99;
    flow(pool, u, { t0: 0.6, gap: 0.35, dur: 1.4, t1: lt(2), path: (e, k) => V(lerp(-8.5, -4.6, k), 1.1, ((e * 3) % 5 - 2) * 0.35), color: (e) => (e % 7 === 3 ? C.red : C.teal) });
    // series: 6 with route × code; then a user_id label multiplies them
    const nS = u < lt(2) + 2.0 ? 6 : Math.min(48, 6 + Math.floor((u - lt(2) - 2.0) * 14));
    series.forEach((c, i) => { pop(c, (i < nS ? S(lt(2) + 0.3 + (i < 6 ? i * 0.12 : 0), lt(2) + 0.6 + (i < 6 ? i * 0.12 : 0), u) : 0) * (1 - ph3)); tint(c, i < 6 ? C.teal : C.red, 0.4); });
    spans.forEach((m, i) => { const k = S(lt(3) + 0.6 + i * 0.25, lt(3) + 1.0 + i * 0.25, u); m.scale.x = Math.max(0.001, k); m.visible = k > 0.01; });
    fx("spawn", V(2.0, 0.4, -0.6), u, lt(2) + 2.0, { size: 1.4, pal: "fire" });          // a user_id label spawns a new series per user
    // labels
    label("RED: rate · errors · duration", V(-4.2, 2.6, 0), "tag teal", S(lt(0) + 1.6, lt(0) + 2.3, u) * (1 - ph2));
    label("USE: utilisation · saturation · errors", V(4.4, 2.4, 0), "tag violet", S(lt(1) + 0.6, lt(1) + 1.3, u) * (1 - ph2));
    label("service", V(-4.2, -0.5, 1.2), "small", 1 - ph2); label("disk", V(4.4, -0.5, 1.2), "small", 1 - ph2);
    label('http_requests{route, code} → 6 series', V(0.2, 1.4, -1.6), "code teal", S(lt(2) + 0.6, lt(2) + 1.2, u) * (1 - ph3));
    label("+ user_id → one series per user ✗", V(0.2, 2.4, 0.6), "tag red", S(lt(2) + 2.4, lt(2) + 3.0, u) * (1 - ph3));
    SP.forEach(([a, b, n], i) => label(n, V(i === 0 ? tx(b) + 1.2 : tx(a) - 1.4, 3.6 - i * 0.62, -1.0), "small " + (i === 3 ? "red" : "dim"), S(lt(3) + 0.8 + i * 0.25, lt(3) + 1.2 + i * 0.25, u)));
    label("trace a1f3 · one span per hop", V(1.0, 4.5, -1.0), "small teal", S(lt(3) + 0.6, lt(3) + 1.2, u));
    panel('{"trace":"a1f3", "svc":"payments",\n "user":42, "msg":"card api 600 ms"}', S(lt(4) + 0.4, lt(4) + 1.0, u), "violet");
    keyTag("No user IDs in metric labels", S(lt(2) + 3.2, lt(2) + 4.0, u), "amber");
  } };
})();

// 3 · SLI → SLO → error budget (43 minutes in 30 days at 99.9%)
const B3 = (() => {
  const g = new THREE.Group(); const dx = (d) => -6.2 + d * 0.42;
  const days = Array.from({ length: 30 }, (_, d) => { const c = cell(C.teal, 0.34, 0.3, 0.8, 0.35); c.position.set(dx(d), 0.15, 1.6); g.add(c); return c; });
  const tank = box(8.0, 0.7, 0.9, mat(C.glass, { op: 0.15 }), 0.05); tank.position.set(0, 0.35, -3.4); g.add(tank);
  const fuel = box(1, 0.6, 0.8, mat(C.teal, { e: C.teal, ei: 0.4 }), 0.05); g.add(fuel);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.2, 8.5, 14), V(-0.2, 0.6, 0)]], 0.4);
    days.forEach((c, d) => pop(c, S(lt(1) + 0.4 + d * 0.04, lt(1) + 0.8 + d * 0.04, u)));
    const tb = S(lt(2) + 0.4, lt(2) + 1.0, u); pop(tank, tb);
    // incidents burn the budget: 20 min, then 30 min (exhausted)
    const i1 = S(lt(3) + 0.6, lt(3) + 1.4, u), i2 = S(lt(3) + 3.2, lt(3) + 4.0, u);
    const left = Math.max(0, 43 - 20 * i1 - 23 * i2), f = left / 43;
    fuel.scale.x = Math.max(0.001, 7.8 * f); fuel.position.set(-3.9 + 3.9 * f, 0.35, -3.4); fuel.visible = tb > 0.5 && f > 0.005;
    tint(fuel, colLerp(C.teal, C.red, 1 - f), 0.4);
    [[9, i1], [21, i2]].forEach(([d, k]) => tint(days[d], colLerp(C.teal, C.red, k), 0.4));
    fx("boom", V(dx(21), 0.4, 1.6), u, lt(3) + 3.2, { size: 1.0 });                    // the outage that spends the rest of the budget
    // labels
    label("SLI = requests OK in < 300 ms ÷ all requests", V(-0.2, 3.2, -2.0), "code", S(lt(0) + 2.6, lt(0) + 3.3, u));
    label("SLO: 99.9% over 30 days", V(-0.2, 1.1, 1.6), "tag violet", S(lt(1) + 0.6, lt(1) + 1.2, u));
    label("30 days", V(dx(29) + 1.1, 0.2, 1.6), "small dim", S(lt(1) + 1.2, lt(1) + 1.8, u));
    label("budget: 30 × 1,440 × 0.001 ≈ 43 min", V(-0.2, 1.4, -3.4), "code teal", S(lt(2) + 1.0, lt(2) + 1.6, u));
    label(`left: ${Math.round(left)} min`, V(5.0, 0.4, -3.4), "num s", S(lt(2) + 1.0, lt(2) + 1.6, u));
    label("budget left → ship features", V(-0.2, -0.9, 3.0), "tag teal", win(lt(3) + 1.0, lt(3) + 3.4, u));
    label("budget spent → fix reliability first", V(-0.2, -0.9, 3.0), "tag red", S(lt(3) + 4.0, lt(3) + 4.6, u));
    keyTag("Error budget = 1 − SLO", S(lt(2) + 2.0, lt(2) + 2.8, u), "teal");
  } };
})();

// 4 · Evaluating an alert: window average > threshold, for N consecutive evaluations
const B4 = (() => {
  const g = new THREE.Group(); const VAL = [1, 9, 9, 9, 1, 1], bx = (t) => 1.8 + t * 1.25, h = (v) => 0.2 + v * 0.42;
  const bars = VAL.map((v) => { const b = box(0.8, 1, 0.8, mat(C.blue, { e: C.blue, ei: 0.35 }), 0.05); g.add(b); return b; });
  const thr = rod(C.red, 0.03, 0.9); thr.userData.set(V(bx(-0.6), h(5), 0.5), V(bx(5.6), h(5), 0.5)); g.add(thr);
  const win2 = box(2.2, 4.8, 1.2, mat(C.violet, { op: 0.12 }), 0.05); g.add(win2);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16), glow(C.red, 1.2)); bell.position.set(bx(3), 5.6, 0); g.add(bell);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(3.4, 6.5, 16), V(3.4, 2.0, 0)]], 0.4);
    const on = S(lt(2) - 0.2, lt(2) + 0.4, u);
    VAL.forEach((v, t) => { const b = bars[t], k = S(lt(2) + 2.4 + t * 0.35, lt(2) + 2.8 + t * 0.35, u) , H = Math.max(0.01, h(v) * k); b.scale.y = H; b.position.set(bx(t), H / 2, 0); b.visible = k > 0.01; });
    setOpacity(thr, on);
    // evaluation steps: t = 1 at lt(3), t = 2, t = 3 in line 3; t = 4, 5 in line 4
    const E = [[1, lt(3) + 0.3], [2, lt(3) + 3.0], [3, lt(3) + 6.4], [4, lt(4) + 0.3], [5, lt(4) + 3.6]];
    let cur = null; E.forEach((e) => { if (u >= e[1]) cur = e[0]; });
    let streak = 0, firing = false, state = "inactive";
    for (let t = 1; cur !== null && t <= cur; t++) { const avg = (VAL[t - 1] + VAL[t]) / 2;
      if (avg > 5) { streak++; if (streak >= 2 && !firing) { firing = true; state = "FIRING"; } else if (!firing) state = "pending"; else state = "FIRING"; }
      else { streak = 0; state = firing ? "RESOLVED" : "inactive"; firing = false; } }
    const wt = cur === null ? 1 : cur; win2.position.set(bx(wt - 0.5), 2.4, 0); pop(win2, cur === null ? 0 : 1); win2.scale.set(1, 1, 1);
    const avg = cur === null ? 0 : (VAL[cur - 1] + VAL[cur]) / 2;
    tint(win2, avg > 5 ? C.red : C.violet, 0.2);
    pop(bell, state === "FIRING" ? 1 + 0.12 * Math.sin(u * 10) : 0);
    fx("zap", V(bx(3), h(9) + 0.3, 0), u, E[2][1] + 0.2, { to: V(bx(3), 5.6, 0), pal: "fire" });   // the second breach: the alert fires
    // labels
    panel("alert: checkout_error_rate\n  avg over window = 2  > 5\n  for 2 evaluations" + (u > lt(4) + 2.8 ? "\n\nevents:\n  [3, FIRING]\n  [4, RESOLVED]" : ""), S(lt(1) + 0.2, lt(1) + 0.8, u), "");
    label("symptom users feel: checkout errors > 2%", V(3.2, 5.6, 0), "tag teal", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("not: one host's CPU", V(3.2, 5.0, 0), "small red", S(lt(0) + 4.4, lt(0) + 5.0, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    VAL.forEach((v, t) => { label(String(v), V(bx(t), h(v) + 0.4, 0.2), "num s", S(lt(2) + 2.6 + t * 0.35, lt(2) + 3.0 + t * 0.35, u)); label(`t=${t}`, V(bx(t), -0.4, 0.9), "small dim", on); });
    label("threshold 5", V(bx(5.6) + 1.2, h(5), 0.5), "small red", on);
    if (cur !== null) label(`avg ${avg} ${avg > 5 ? "> 5 breach" : "≤ 5"} · streak ${streak}`, V(bx(cur - 0.5), 5.0, 0), "code " + (avg > 5 ? "red" : ""), 1);
    label(state, V(bx(5) + 0.6, 4.2, 0), "tag " + (state === "FIRING" ? "red" : state === "pending" ? "amber" : state === "RESOLVED" ? "teal" : "dim"), cur === null ? 0 : 1);
    label("a 1-sample spike never fires · every page needs an action", V(3.2, 5.6, 0), "tag violet", S(lt(5) + 0.4, lt(5) + 1.1, u));
    keyTag("Fire only after N breaches in a row", S(lt(3) + 7.2, lt(3) + 8.0, u), "amber");
  } };
})();

lessonRun({
  course: "System design", n: 20, title: "Observability", color: C.violet,
  takeaway: "RED and USE, traces to find the hop, SLO budgets, and alerts on symptoms with 'for'.",
  beats: [
    { t: "Logs, metrics, traces", scene: FILM[20] },
    { t: "What to measure", scene: B2 },
    { t: "SLOs and error budgets", scene: B3 },
    { t: "Alert rules", scene: B4 },
  ],
});
