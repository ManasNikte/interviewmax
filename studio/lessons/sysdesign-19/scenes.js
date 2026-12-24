// Lesson video sysdesign-19 · Back-of-the-envelope estimation. Beat 1 reuses the film's URL-shortener estimate; beats 2-4
// cover QPS (average, read/write, peak: the code problem), storage with retention and replication, and latency numbers.
import { THREE, C, S, V, lerp, clamp, win, box, mat, glow, rod, tube, setOpacity, tint, colLerp, label, screenLabel, keyTag, fx, camKeys, pop, cell, server } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, flow, mkPool } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const build = (u, L) => L.filter(([, t]) => u >= t).map(([s]) => s).join("\n") || " ";

// 2 · Requests per second: 86,400 ≈ 10^5; reads vs writes; the peak
const B2 = (() => {
  const g = new THREE.Group();
  const sv = server(C.teal, 1.2, 1.9, 1.2); sv.position.set(7.6, 0, 0); g.add(sv);
  const pool = mkPool(g, 12, C.amber, 0.26), rpool = mkPool(g, 12, C.blue, 0.22);
  // a day of traffic: a curve with a peak, an average line
  const dx = (h) => 1.6 + h * 0.3, dy = (h) => 0.3 + 1.4 * (0.55 + 0.45 * Math.sin((h - 9) / 24 * Math.PI * 2)) * (h > 18 && h < 22 ? 1.0 + 0.9 * Math.sin((h - 18) / 4 * Math.PI) : 1);
  const pts = []; for (let h = 0; h <= 24; h += 0.5) pts.push(V(dx(h), dy(h), -2.4));
  const curve = tube(pts, 0.06, C.violet); g.add(curve); const NI = curve.geometry.index.count;
  let avg = 0; for (let h = 0; h <= 24; h += 0.5) avg += dy(h); avg /= 49;
  const avgL = rod(C.teal, 0.03, 0.8); avgL.userData.set(V(dx(0), avg, -2.4), V(dx(24), avg, -2.4)); g.add(avgL);
  let pk = 0, ph = 0; for (let h = 0; h <= 24; h += 0.5) if (dy(h) > pk) { pk = dy(h); ph = h; }
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(3.0, 7.5, 16), V(3.0, 1.4, -0.6)]], 0.4);
    const pkOn = S(lt(4) - 0.3, lt(4) + 0.3, u), main = 1 - pkOn;
    flow(pool, u, { t0: lt(1), gap: 0.3, dur: 1.6, t1: lt(4) - 0.4, path: (e, k) => V(lerp(2.0, 7.0, k), 1.2 + ((e * 37) % 5) * 0.12, ((e * 53) % 7 - 3) * 0.25) });
    flow(rpool, u, { t0: lt(3) + 2.4, gap: 0.12, dur: 1.2, t1: lt(4) - 0.4, path: (e, k) => V(lerp(7.0, 2.0, k), 0.6 + ((e * 31) % 5) * 0.1, ((e * 41) % 7 - 3) * 0.3) });
    setOpacity(sv, 1 - pkOn);
    const rev = S(lt(4) + 0.2, lt(4) + 2.2, u); curve.geometry.setDrawRange(0, Math.floor(NI * rev / 6) * 6); curve.visible = rev > 0.01; setOpacity(avgL, S(lt(4) + 2.0, lt(4) + 2.6, u));
    fx("fire", V(dx(ph), pk + 0.2, -2.4), u, lt(4) + 3.2, { until: lt(4) + 6.0, w: 14 });   // the busiest hour: what you must size for
    const P = build(u, [["1 day = 86,400 s ≈ 10⁵ s", lt(0) + 2.0], ["1M / day ≈ 12 / s", lt(1) + 0.4], ["", lt(2) + 0.2], ["10M users × 10 = 10⁸ / day", lt(2) + 0.6], ["10⁸ ÷ 10⁵ ≈ 1,000 / s", lt(2) + 3.6], ["", lt(3)], ["writes = 100M × 2 ÷ 86,400", lt(3) + 0.4], ["       ≈ 2,300 / s", lt(3) + 2.4], ["reads  = 2,300 × 100 ≈ 230,000 / s", lt(3) + 5.0], ["peak   = average × 2–5", lt(4) + 1.6]]);
    panel(P, S(lt(0) + 1.6, lt(0) + 2.3, u), "");
    label("≈ 1,000 requests / s", V(4.6, 2.8, 0), "tag amber", win(lt(2) + 3.6, lt(3) + 0.2, u));
    label("reads ≫ writes", V(4.6, 2.8, 0), "tag blue", win(lt(3) + 5.0, lt(4) - 0.2, u));
    label("one day of traffic", V(dx(12), -0.5, -1.2), "small dim", rev); label("average", V(dx(24) + 1.0, avg, -2.4), "small teal", S(lt(4) + 2.2, lt(4) + 2.8, u));
    label("peak ≈ 3× average", V(dx(ph), pk + 1.1, -2.4), "tag red", S(lt(4) + 3.4, lt(4) + 4.0, u));
    keyTag("1M a day ≈ 12 a second", S(lt(1) + 1.0, lt(1) + 1.8, u), "teal");
  } };
})();

// 3 · Storage = writes/day × bytes × days × replicas
const B3 = (() => {
  const g = new THREE.Group(); const cx = (c) => 2.6 + c * 0.55, rz = (r) => -1.2 + r * 0.6;
  const one = cell(C.blue, 0.5, 0.5, 0.5, 0.4); g.add(one);
  const days = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) { const b = cell(C.blue, 0.45, 0.45, 0.45, 0.4); g.add(b); days.push({ b, r, c }); }
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(3.4, 8.5, 14.5), V(3.4, 0.8, 0)]], 0.4);
    const t1 = lt(1) + 2.4, t2 = lt(2) + 0.6, t3 = lt(3) + 0.4;
    one.position.set(cx(0), 0.25, rz(0)); pop(one, S(t1, t1 + 0.5, u) * (1 - S(t2, t2 + 0.3, u)));
    days.forEach(({ b, r, c }) => { const st = r === 0 ? t2 + c * 0.08 : t3 + (r - 1) * 0.4 + c * 0.03, k = S(st, st + 0.35, u);
      b.position.set(cx(c), 0.25 + (r > 0 ? 0 : 0), rz(0) + r * 1.1); pop(b, k); tint(b, r === 0 ? C.blue : colLerp(C.blue, C.violet, 0.6), 0.4); });
    const P = build(u, [["storage = writes/day × bytes × days × copies", lt(0) + 2.0], ["", lt(1)], ["10⁸ × 1 KB      = 100 GB / day", lt(1) + 2.0], ["× 1,825 days    ≈ 180 TB", lt(2) + 2.4], ["× 3 replicas    ≈ 550 TB", lt(3) + 1.2]]);
    panel(P, S(lt(0) + 1.6, lt(0) + 2.3, u), u > lt(3) + 1.2 ? "teal" : "");
    label("100 GB = 1 day", V(cx(0), 1.1, rz(0)), "small", win(t1 + 0.3, t2 + 0.2, u));
    label("each cube ≈ 150 days · 5 years", V(cx(5.5), 1.2, rz(0) - 0.4), "small dim", S(t2 + 1.0, t2 + 1.6, u));
    label("replica 2", V(cx(12) + 0.9, 0.3, rz(0) + 1.1), "small violet", S(t3 + 0.4, t3 + 0.9, u)); label("replica 3", V(cx(12) + 0.9, 0.3, rz(0) + 2.2), "small violet", S(t3 + 0.8, t3 + 1.3, u));
    label("≈ 550 TB", V(cx(5.5), 2.4, rz(1)), "big", S(t3 + 1.4, t3 + 2.1, u));
    label("units on every line · round · sanity-check", V(cx(5.5), -0.8, 3.2), "tag teal", S(lt(4) + 0.4, lt(4) + 1.1, u));
    keyTag("Writes × bytes × days × copies", S(lt(3) + 2.4, lt(3) + 3.2, u), "teal");
  } };
})();

// 4 · Latency numbers by order of magnitude (log scale)
const B4 = (() => {
  const g = new THREE.Group(); const T = [1e-7, 1e-4, 5e-4, 0.1, 0.2], N = ["memory read", "SSD random read", "round trip, same region", "round trip, cross-continent", "Mumbai ↔ California"];
  const V2 = ["≈ 100 ns", "≈ 100 µs", "≈ 0.5 ms", "≈ 100 ms", "≈ 150–250 ms"], COL = [C.teal, C.teal, C.blue, C.amber, C.red];
  const len = (t) => (Math.log10(t) + 8) * 1.35, x0 = -5.2, rowZ = (i) => -2.6 + i * 1.3;
  const bars = T.map((t, i) => { const b = box(1, 0.5, 0.8, mat(COL[i], { e: COL[i], ei: 0.4 }), 0.05); g.add(b); return b; });
  const ticks = [-7, -6, -5, -4, -3, -2, -1].map((e) => { const r = rod(C.grey, 0.015, 0.3); r.userData.set(V(x0 + (e + 8) * 1.35, 0.02, -3.4), V(x0 + (e + 8) * 1.35, 0.02, 3.6)); g.add(r); return r; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(1.0, 10, 13.5), V(1.0, 0, 0.2)]], 0.4);
    ticks.forEach((r) => setOpacity(r, S(lt(0) + 1.4, lt(0) + 2.0, u) * 0.6));
    const st = [lt(1) + 0.2, lt(2) + 0.2, lt(3) + 0.2, lt(4) + 0.2, lt(4) + 3.4];
    bars.forEach((b, i) => { const k = S(st[i], st[i] + 1.0, u), L = Math.max(0.001, len(T[i]) * k); b.scale.x = L; b.position.set(x0 + L / 2, 0.25, rowZ(i)); b.visible = k > 0.01; });
    fx("zap", V(x0, 0.4, rowZ(0)), u, st[0] + 0.2, { to: V(x0 + len(T[0]), 0.4, rowZ(0)), pal: "elec" });   // memory: the fast path
    // labels
    ["100 ns", "1 µs", "10 µs", "100 µs", "1 ms", "10 ms", "100 ms"].forEach((s, i) => label(s, V(x0 + (i + 1) * 1.35, 0, 4.2), "small dim", S(lt(0) + 1.4, lt(0) + 2.0, u)));
    label("log scale: each tick ×10", V(x0 + 4.7, 0, 5.0), "small dim", S(lt(0) + 1.8, lt(0) + 2.4, u));
    bars.forEach((b, i) => { const a = S(st[i] + 0.8, st[i] + 1.3, u); label(`${N[i]} ${V2[i]}`, V(x0 + len(T[i]) + 0.4 + 2.2, 0.6, rowZ(i)), "small " + (i >= 3 ? "amber" : ""), a); });
    label("×1,000", V(x0 + len(1e-5), 1.2, rowZ(0.5)), "tag violet", S(lt(2) + 2.6, lt(2) + 3.2, u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("every request across an ocean: budget gone", V(4.6, 0.6, -4.2), "tag red", S(lt(5) + 0.4, lt(5) + 1.1, u));
    keyTag("Memory ≪ SSD ≪ region ≪ continent", S(lt(4) + 1.6, lt(4) + 2.4, u), "amber");
  } };
})();

lessonRun({
  course: "System design", n: 19, title: "Back-of-the-envelope estimation", color: C.violet,
  takeaway: "10⁵ seconds a day, peak × average, writes × bytes × days × copies: round boldly.",
  beats: [
    { t: "A worked estimate", scene: FILM[19] },
    { t: "Requests per second", scene: B2 },
    { t: "Storage", scene: B3 },
    { t: "Latency numbers", scene: B4 },
  ],
});
