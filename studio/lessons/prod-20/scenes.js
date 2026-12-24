// Lesson video prod-20 · Monitoring. Beat 1 reuses the film's monitoring scene; beats 2-5 cover which signal answers
// which question (and label cardinality), percentiles vs averages, the error budget in time and in requests, and
// multi-window burn-rate alerts (the code problem). Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, mat, box, cell, glow, tint, colLerp, setOpacity, label, screenLabel, keyTag, camKeys, fx, pop, rod } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, screen, graphLine, gauge } from "../../kits/prod/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const ringAt = (g, color, x, y, z, r = 0.42) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 32), glow(color, 1)); m.rotation.x = Math.PI / 2; at3(m, x, y, z); g.add(m); return m; };

// 2 · Which signal answers which question; a user-id label explodes the number of series
const B2 = (() => {
  const g = new THREE.Group(); const SX = [-1.0, 5.4, 11.8];
  const scr = SX.map((x) => { const s = screen(5.4, 3.0, C.blue); at3(s, x, 2.6, -2.4); g.add(s); return s; });
  const gl = graphLine(g, 12, C.teal); const GY = [0.1, 0.0, 0.15, 0.05, 0.1, 0.0, 0.9, 1.0, 0.95, 0.2, 0.1, 0.05];
  const logs = Array.from({ length: 5 }, (_, i) => { const b = box(4.0 - (i % 3) * 0.7, 0.24, 0.05, mat(i === 2 ? C.red : C.grey, { e: i === 2 ? C.red : C.grey, ei: 0.4 }), 0.03); g.add(b); return b; });
  const WF = [[0, 4.2, C.violet], [0.3, 1.0, C.teal], [1.1, 3.9, C.red], [3.95, 4.15, C.blue]];
  const wf = WF.map(([a, b, c]) => { const m = box(b - a, 0.36, 0.1, mat(c, { e: c, ei: 0.55 }), 0.04); g.add(m); return m; });
  const series = Array.from({ length: 48 }, () => { const c = cell(C.teal, 0.3, 0.3, 0.3, 0.6); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.4, 6.0, 15.5), V(5.4, 2.0, -1.0)], [lt(1) - 0.3, V(5.4, 6.5, 14), V(5.4, 1.0, 0.6), 2.5]], 0.3);
    const fade = 1 - S(lt(1) - 0.4, lt(1) + 0.2, u);
    scr.forEach((s, i) => setOpacity(s, S(lt(0) + 0.4 + i * 1.8, lt(0) + 0.9 + i * 1.8, u) * fade));
    gl(GY.map((y, i) => V(SX[0] - 2.3 + i * 0.42, 1.6 + y * 1.8, -2.3)), fade > 0.01 ? S(lt(0) + 0.6, lt(0) + 2.0, u) : 0);
    logs.forEach((b, i) => { at3(b, SX[1] - 2.0 + (4.0 - (i % 3) * 0.7) / 2, 3.6 - i * 0.42, -2.3); pop(b, S(lt(0) + 2.4 + i * 0.2, lt(0) + 2.6 + i * 0.2, u) * fade); });
    wf.forEach((m, i) => { at3(m, SX[2] - 2.1 + (WF[i][0] + WF[i][1]) / 2, 3.5 - i * 0.55, -2.3); pop(m, S(lt(0) + 4.4 + i * 0.3, lt(0) + 4.7 + i * 0.3, u) * fade); });
    // cardinality: 4 series (route × status class), then × 12 user ids
    const boom = S(lt(1) + 3.0, lt(1) + 5.0, u);
    series.forEach((c, i) => { const col = i % 12, row = Math.floor(i / 12); at3(c, 5.4 - 3.3 + col * 0.6, 0.2 + row * 0.42, 0.6); const on = i < 4 ? S(lt(1) + 0.6, lt(1) + 1.0, u) : S(lt(1) + 3.0 + (i / 48) * 2.0, lt(1) + 3.2 + (i / 48) * 2.0, u); pop(c, on); tint(c, colLerp(C.teal, C.red, boom), 0.6); });
    label("metrics: is something wrong?", V(SX[0], 4.5, -2.4), "tag teal", S(lt(0) + 0.6, lt(0) + 1.2, u) * fade);
    label("logs: what exactly happened?", V(SX[1], 4.5, -2.4), "tag", S(lt(0) + 2.4, lt(0) + 3.0, u) * fade);
    label("traces: where did the time go?", V(SX[2], 4.5, -2.4), "tag violet", S(lt(0) + 4.4, lt(0) + 5.0, u) * fade);
    label("payments call: 2.8 s", V(SX[2] + 0.4, 2.0, -2.2), "small red", S(lt(0) + 5.4, lt(0) + 6.0, u) * fade);
    label("http_requests{route, status}: 4 series", V(5.4, 2.4, 0.6), "code teal", S(lt(1) + 1.0, lt(1) + 1.6, u) * (1 - S(lt(1) + 2.8, lt(1) + 3.2, u)));
    label("+ user_id → one series per user", V(5.4, 2.4, 0.6), "code red", S(lt(1) + 3.0, lt(1) + 3.6, u));
    label("user ids → logs and traces", V(5.4, -0.6, 2.4), "small teal", S(lt(1) + 7.0, lt(1) + 7.6, u));
    fx("fire", V(5.4, 1.0, 0.6), u, lt(1) + 4.2, { until: lt(1) + 7.0, w: 2.0, size: 1.2 });
    keyTag("Bounded labels only", S(lt(1) + 5.0, lt(1) + 5.8, u), "red");
  } };
})();

// 3 · Percentiles: the average hides the tail (histogram of request latency)
const B3 = (() => {
  const g = new THREE.Group();
  const HB = [9, 30, 26, 12, 6, 3, 1.4, 0.8, 0.5, 0.4, 0.5, 0.7];   // relative counts per latency bucket (log-ish spacing)
  const bars = HB.map((h, i) => { const b = box(0.7, 1, 0.7, mat(i >= 10 ? C.red : C.blue, { e: i >= 10 ? C.red : C.blue, ei: 0.35 }), 0.04); g.add(b); return b; });
  const avg = rod(C.amber, 0.05, 1.0), p99 = rod(C.red, 0.05, 1.0); g.add(avg, p99);
  const BX = (i) => 4.6 + i * 0.95;
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(9.8, 5.5, 13), V(9.8, 1.6, 0)]], 0.3);
    bars.forEach((b, i) => { const k = S(lt(0) + 0.4 + i * 0.12, lt(0) + 0.8 + i * 0.12, u), h = Math.max(0.05, HB[i] / 30 * 2.6) * k; b.scale.y = Math.max(0.001, h); b.position.set(BX(i), h / 2, 0); b.visible = k > 0.01; });
    const ak = S(Math.max(lt(0) + 2.4, 7.2), Math.max(lt(0) + 3.0, 7.8), u); avg.visible = ak > 0.01; avg.userData.set(V(BX(1.6), 0, 0.5), V(BX(1.6), 3.0 * ak, 0.5));
    const pk = S(lt(1) + 0.6, lt(1) + 1.2, u); p99.visible = pk > 0.01; p99.userData.set(V(BX(10.5), 0, 0.5), V(BX(10.5), 3.0 * pk, 0.5));
    label("request latency →", V(9.8, -0.6, 1.2), "small", S(0.6, 1.2, u));
    label("average 120 ms · looks fine", V(BX(1.6) + 2.6, 3.0, 0.5), "code amber", ak);
    label("p99 = 4 s", V(BX(10.5), 3.4, 0.5), "code red", pk);
    label("1 in 100 requests", V(BX(10.5), 1.4, 1.2), "small red", S(lt(1) + 2.4, lt(1) + 3.0, u));
    label("a session of 100 requests → likely hits one", V(9.8, 5.2, 0), "tag red", S(lt(1) + 4.6, lt(1) + 5.2, u));
    fx("spark", V(BX(10.5), 3.8, 0.5), u, lt(1) + 1.2, { size: 0.9 });
    keyTag("Percentiles, not averages", S(lt(1) + 1.8, lt(1) + 2.6, u), "amber");
  } };
})();

// 4 · Error budget: SLI, 1 − SLO, 43.2 minutes of 30 days; in requests: 110 allowed, 250 spent
const B4 = (() => {
  const g = new THREE.Group();
  const strip = box(9.0, 0.4, 0.6, mat(C.teal, { e: C.teal, ei: 0.3 }), 0.05); at3(strip, 10.6, 3.0, -3.0); g.add(strip);
  const slice = box(0.12, 0.46, 0.66, mat(C.amber, { e: C.amber, ei: 0.8 }), 0.02); at3(slice, 15.04, 3.0, -3.0); g.add(slice);
  const hrs = Array.from({ length: 11 }, () => { const b = box(0.55, 1, 0.55, mat(C.blue, { e: C.blue, ei: 0.35 }), 0.04); g.add(b); return b; });
  const budget = rod(C.amber, 0.05, 1.0); g.add(budget);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(10.8, 6.5, 13), V(10.8, 1.6, -0.6)]], 0.3);
    pop(strip, S(lt(1) - 0.2, lt(1) + 0.3, u)); strip.scale.set(1, 1, 1); strip.visible = S(lt(1) - 0.2, lt(1) + 0.3, u) > 0.01;
    pop(slice, S(lt(1) + 2.0, lt(1) + 2.4, u)); slice.scale.set(1, 1, 1); slice.visible = u > lt(1) + 2.0;
    // 11 hours × 10,000 requests; errors 5 per hour, then 200 in the last hour; stacked height = cumulative errors (1 unit = 50)
    const t0 = lt(2) + 0.4; let cum = 0;
    hrs.forEach((b, i) => { const e = i < 10 ? 5 : 200; cum += e; const k = S(t0 + i * 0.25, t0 + 0.25 + i * 0.25, u); const h = Math.max(0.04, cum / 80) * k; b.scale.y = Math.max(0.001, h); b.position.set(7.0 + i * 0.8, h / 2, 1.2); b.visible = k > 0.01; tint(b, cum > 110 ? C.red : C.blue, 0.4); });
    const bk = S(t0 + 1.0, t0 + 1.6, u); budget.visible = bk > 0.01; budget.userData.set(V(6.4, 110 / 80, 1.2), V(6.4 + 9.0 * bk, 110 / 80, 1.2));
    panel("SLI    = good / valid\nbudget = 1 − SLO\n       = 1 − 0.999 = 0.1%", S(lt(0) + 0.4, lt(0) + 1.0, u) * (1 - S(lt(1) - 0.5, lt(1) - 0.1, u)), "teal");
    label("30 days = 43,200 min", V(10.6, 3.7, -3.0), "code", S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("0.1% → 43.2 min", V(15.4, 2.3, -3.0), "tag amber", S(lt(1) + 2.4, lt(1) + 3.0, u));
    label("11 h × 10,000 × 0.1% = 110 errors allowed", V(10.6, -0.2, 3.2), "code amber", S(t0 + 1.4, t0 + 2.0, u) * (1 - S(lt(2) + 7.0, lt(2) + 7.4, u)));
    label("250 errors · consumed 2.27×", V(16.4, 1.6, 1.2), "tag red", S(lt(2) + 5.0, lt(2) + 5.6, u));
    label("budget spent → reliability before features", V(10.6, -0.2, 3.2), "tag amber", S(lt(2) + 7.4, lt(2) + 8.0, u));
    fx("boom", V(15.0, 3.2, 1.2), u, t0 + 2.6, { size: 1.0 });
    keyTag("Error budget = 1 − SLO", S(lt(0) + 4.0, lt(0) + 4.8, u), "teal");
  } };
})();

// 5 · Burn-rate alerts: 1 h, 6 h, 72 h windows against 14.4 / 6 / 1 (gauge scale 0-24 on 3 units)
const B5 = (() => {
  const g = new THREE.Group();
  const GX = [7.4, 10.2, 13.0], H = 3, sc = (v) => Math.min(v, 24) / 24 * H;
  const gs = GX.map((x) => { const q = gauge(H, 0.34, C.teal); at3(q, x, 0, 0); g.add(q); return q; });
  const TH = [14.4, 6, 1]; const rings = GX.map((x, i) => ringAt(g, i < 2 ? C.red : C.amber, x, sc(TH[i]), 0));
  const pager = new THREE.Group(); pager.add(at3(box(1.0, 1.4, 0.3, mat(0x22323e, { e: C.red, ei: 0.2 }), 0.12), 0, 0.7, 0)); at3(pager, 15.6, 0, 1.0); g.add(pager);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(11.0, 5.5, 12), V(11.0, 1.6, 0)]], 0.3);
    const V3 = [20, 3.75, 2.27], vk = S(lt(1) + 0.6, lt(1) + 2.4, u), base = 1 * (1 - vk);
    gs.forEach((q, i) => { const v = lerp(base, V3[i], i === 0 ? vk : S(lt(2) + 1.0 + i * 1.6, lt(2) + 2.0 + i * 1.6, u)); q.userData.set(Math.max(0.01, sc(v) / H), v >= TH[i] ? (i < 2 ? C.red : C.amber) : C.teal); });
    rings.forEach((r, i) => pop(r, S(lt(2) + 0.2 + i * 1.6, lt(2) + 0.6 + i * 1.6, u)));
    const page = lt(2) + 1.2; pop(pager, S(page, page + 0.4, u)); pager.rotation.z = Math.sin(u * 30) * 0.08 * win(page + 0.2, page + 2.2, u, 0.2);
    ["1 h", "6 h", "72 h"].forEach((n, i) => label(n, V(GX[i], -0.5, 0.8), "small", S(0.6, 1.2, u)));
    label("burn = (errors / requests) / 0.1%", V(10.2, 4.4, 0), "code", S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("1 = budget lasts exactly the window", V(10.2, -1.2, 1.4), "small teal", S(lt(0) + 3.0, lt(0) + 3.6, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("200 / 10,000 = 2% → burn 20", V(GX[0], 3.6, 0), "code red", S(lt(1) + 2.4, lt(1) + 3.0, u));
    label("≥ 14.4 page", V(GX[0] + 1.5, sc(14.4), 0), "small red", S(lt(2) + 0.4, lt(2) + 0.9, u));
    label("≥ 6 page", V(GX[1] + 1.3, sc(6), 0), "small red", S(lt(2) + 2.0, lt(2) + 2.5, u));
    label("≥ 1 ticket", V(GX[2] + 1.3, sc(1) + 0.2, 0), "small amber", S(lt(2) + 3.6, lt(2) + 4.1, u));
    label("3.75", V(GX[1], 1.4, 0.6), "num s", S(lt(2) + 3.0, lt(2) + 3.4, u));
    label("2.27", V(GX[2], 1.2, 0.6), "num s", S(lt(2) + 4.6, lt(2) + 5.0, u));
    label("PAGE", V(15.6, 2.0, 1.0), "tag red", S(page + 0.2, page + 0.6, u));
    label("action + runbook", V(15.6, -0.5, 1.6), "small teal", S(lt(3) + 0.4, lt(3) + 1.0, u));
    fx("zap", V(GX[0], 3.0, 0), u, page, { to: V(15.6, 1.4, 1.0), pal: "elec", size: 1.0 });
    keyTag("Page on fast burns, ticket on slow", S(lt(2) + 5.4, lt(2) + 6.2, u), "red");
  } };
})();

lessonRun({
  course: "Production", n: 20, title: "Monitoring", color: C.violet,
  takeaway: "Right signal for the question, percentiles, an error budget, and pages only for fast burns.",
  beats: [
    { t: "Three signals", scene: FILM[20] },
    { t: "Which signal when", scene: B2 },
    { t: "Percentiles", scene: B3 },
    { t: "The error budget", scene: B4 },
    { t: "Burn-rate alerts", scene: B5 },
  ],
});
