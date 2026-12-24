// Lesson video micro-19 · Centralised logging and monitoring. Beat 1 reuses the film's logging scene; beats 2-4 cover
// structured logs + the three signals + RED/USE, the alert rule from the code problem (window, threshold, minimum
// volume, firing/resolved), and label cardinality plus SLOs and error budgets. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, mat, box, sph, at, setOpacity, pop, tint, colLerp, cell, dbCyl, rod, glassBox,
  label, screenLabel, keyTag, camKeys, fx, setSeed, rnd } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, fly, pool, orb, stream } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · Three signals, joined by trace_id; RED and USE
const B2 = (() => {
  const g = new THREE.Group();
  const BH = [0.9, 0.5, 1.4];
  const bars = BH.map((h, i) => { const b = cell([C.teal, C.red, C.amber][i], 0.55, h, 0.55, 0.5); at(b, 4.0 + i * 0.8, h / 2, 0); g.add(b); return b; });
  setSeed(4); const SV = ["orders", "payments", "cart"], HIT = [1, 4, 6];
  const slips = Array.from({ length: 8 }, (_, i) => { const c = [C.teal, C.violet, C.blue][i % 3]; const s = box(2.2, 0.16, 1.0, mat(c, { e: c, ei: 0.35 }), 0.04); at(s, 8.0, 0.2 + i * 0.32, 0); g.add(s); return s; });
  const TN = [V(10.8, 2.8, 0), V(11.6, 1.8, 0), V(10.8, 0.8, 0)], tn = TN.map((p) => { const s = sph(0.22, glow(C.amber, 1.0)); s.position.copy(p); g.add(s); return s; });
  const tr = TN.slice(1).map(() => { const r = rod(C.amber, 0.04, 0.8); g.add(r); return r; });
  const res = dbCyl(C.grey, 0.45, 0.9); at(res, 11.4, 0, 2.4); g.add(res);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(6.4, 5.6, 14.0), V(6.4, 1.5, 0.3)]], 0.5);
    const a = [lt(1) + 0.3, lt(1) + 2.6, lt(1) + 4.6];
    bars.forEach((b, i) => pop(b, S(a[0] + i * 0.15, a[0] + 0.4 + i * 0.15, u)));
    slips.forEach((s, i) => pop(s, S(a[1] + i * 0.08, a[1] + 0.3 + i * 0.08, u)));
    tn.forEach((s, i) => pop(s, S(a[2] + i * 0.2, a[2] + 0.4 + i * 0.2, u)));
    tr.forEach((r, i) => { r.userData.set(TN[i], TN[i + 1]); setOpacity(r, S(a[2] + 0.4 + i * 0.2, a[2] + 0.8 + i * 0.2, u)); });
    // search by trace_id: three lines from three services light up, the rest dim
    const hit = S(lt(2) + 2.0, lt(2) + 2.8, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u));
    slips.forEach((s, i) => { const on = HIT.includes(i); tint(s, on ? colLerp([C.teal, C.violet, C.blue][i % 3], C.amber, hit) : [C.teal, C.violet, C.blue][i % 3], 0.35 + (on ? hit * 0.6 : 0)); setOpacity(s, (1 - (on ? 0 : 0.6 * hit)) * S(a[1] + i * 0.08, a[1] + 0.3 + i * 0.08, u)); });
    HIT.forEach((i, j) => label(`${SV[i % 3]} · 7f3a9c`, V(10.4, 0.2 + i * 0.32, 0.5), "small amber", hit));
    label("metrics", V(4.8, 2.1, 0), "tag teal", S(a[0], a[0] + 0.5, u));
    label("logs", V(8.0, 3.1, 0), "tag violet", S(a[1], a[1] + 0.5, u));
    label("traces", V(11.2, 3.5, 0), "tag amber", S(a[2], a[2] + 0.5, u));
    label("trace_id = 7f3a9c", V(8.0, 3.8, 0), "code amber", hit);
    const red = S(lt(3) + 0.6, lt(3) + 1.2, u), use = S(lt(3) + 4.4, lt(3) + 5.0, u);
    ["rate", "errors", "duration"].forEach((t, i) => label(t, V(4.0 + i * 0.8, -0.35, 0.8 + (i % 2) * 0.45), "small", red));
    label("RED · services", V(4.8, 2.8, 0), "tag teal", red);
    pop(res, use); label("USE · CPU, disks, queues", V(11.4, -0.45, 3.0), "tag", use);
    const js = '{"ts": "2026-03-02T10:15:04Z",\n "level": "error",\n "service": "payments",\n "trace_id": "7f3a9c",\n "request_id": "r-81",\n "msg": "card declined"}';
    panel(js, S(lt(0) + 2.0, lt(0) + 2.6, u));
    keyTag("trace_id in every log line", S(lt(2) + 3.4, lt(2) + 4.2, u), "amber");
  } };
})();

// 3 · Alerts that don't cry wolf: window 5 s, errors > 25 %, at least 3 requests
const B3 = (() => {
  const g = new THREE.Group(); const X = (t) => -5.6 + t * 0.95;
  const LOG = [[0, 200], [1, 500], [2, 503], [3, 200], [10, 200], [11, 200]];
  const cubes = LOG.map(([, s]) => { const c = cell(s >= 500 ? C.red : C.teal, 0.5, 0.5, 0.5, 0.5); g.add(c); return c; });
  const axis = rod(C.grey, 0.025, 0.4); axis.userData.set(V(X(-0.6), 0.02, 0), V(X(11.8), 0.02, 0)); g.add(axis);
  const win5 = glassBox(5 * 0.95, 1.4, 1.4, C.amber, 0.12); g.add(win5);
  const lamp = sph(0.4, glow(C.grey, 0.6)); at(lamp, X(5.5), 3.3, 0); g.add(lamp);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.2, 5.4, 13.0), V(0.2, 1.4, 0)]], 0.4);
    LOG.forEach(([t], i) => { at(cubes[i], X(t), 0.3, 0); pop(cubes[i], S(lt(0) + 2.0 + i * 0.3, lt(0) + 2.4 + i * 0.3, u)); });
    // the window's right edge sits at the evaluation time
    const ev = u < lt(2) ? 1 : u < lt(3) ? 2 : 10;
    const slide = u < lt(2) ? S(lt(1) - 0.4, lt(1) + 0.4, u) : 1;
    const edge = u < lt(2) ? 1 : u < lt(3) ? lerp(1, 2, S(lt(2) - 0.3, lt(2) + 0.4, u)) : lerp(2, 10, S(lt(3) - 0.3, lt(3) + 1.0, u));
    at(win5, X(edge) + 0.25 - 5 * 0.95 / 2, 0.7, 0); setOpacity(win5, slide * (1 - S(lt(4) - 0.2, lt(4) + 0.3, u)));
    const firing = u > lt(2) + 1.2 && u < lt(3) + 1.6;
    tint(lamp, firing ? C.red : u > lt(3) + 1.6 ? C.teal : C.grey, firing ? 1.4 : 0.6); pop(lamp, S(lt(0) + 1.0, lt(0) + 1.5, u));
    const cnt = (t) => { const w = LOG.filter(([x]) => x > t - 5 && x <= t); return [w.length, w.filter(([, s]) => s >= 500).length]; };
    const [n, e] = cnt(ev);
    label(`t=${ev}: ${n} req, ${e} err` + (n < 3 ? " → below minimum" : e * 100 > 25 * n ? " → over 25%" : ""), V(X(edge) - 2.0, 2.1, 0), "code " + (n >= 3 && e * 100 > 25 * n ? "red" : "amber"), S(lt(1) + 0.4, lt(1) + 1.0, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.3, u)));
    label(firing ? "[\"firing\", 2]" : u > lt(3) + 1.6 ? "[\"resolved\", 10]" : "ok", V(X(5.5), 4.25, 0), "tag " + (firing ? "red" : u > lt(3) + 1.6 ? "teal" : ""), S(lt(0) + 1.2, lt(0) + 1.8, u));
    LOG.forEach(([t, s], i) => label(String(s), V(X(t), -0.45, 0.8), "small " + (s >= 500 ? "red" : ""), S(lt(0) + 2.2 + i * 0.3, lt(0) + 2.6 + i * 0.3, u)));
    label("window 5 s", V(X(edge) - 2.2, 1.6, 0.8), "small amber", slide * (1 - S(lt(4) - 0.2, lt(4) + 0.3, u)));
    fx("zap", V(X(2), 0.9, 0), u, lt(2) + 1.0, { to: V(X(5.5), 3.2, 0), pal: "elec" });
    // what pages a human vs what goes on a dashboard
    const p = S(lt(4) + 0.6, lt(4) + 1.2, u), d = S(lt(4) + 4.2, lt(4) + 4.8, u);
    label("PAGE: checkout errors over SLO burn for 5 min", V(-1.0, 2.6, 1.4), "tag red", p);
    label("dashboard / ticket: high CPU (a cause)", V(-1.0, 1.7, 1.4), "tag", d);
    keyTag("Minimum volume + duration", S(lt(3) + 2.4, lt(3) + 3.2, u), "amber");
  } };
})();

// 4 · Labels and SLOs
const B4 = (() => {
  const g = new THREE.Group();
  const mem = glassBox(3.2, 2.6, 1.6, C.glass, 0.08); at(mem, -4.4, 1.3, 0); g.add(mem);
  setSeed(11); const ser = Array.from({ length: 60 }, (_, i) => { const c = cell(C.violet, 0.22, 0.22, 0.22, 0.6); at(c, -5.8 + (i % 12) * 0.26, 0.2 + Math.floor(i / 12) * 0.28, -0.4 + rnd() * 0.8); g.add(c); return c; });
  const ok3 = [0, 1, 2].map((i) => { const c = cell(C.teal, 0.3, 0.3, 0.3, 0.6); at(c, -5.2 + i * 0.5, 0.2, 0); g.add(c); return c; });
  const bud = glassBox(0.7, 3.0, 0.7, C.glass, 0.08); at(bud, 4.6, 1.5, 0); g.add(bud);
  const fill = box(0.6, 1, 0.6, glow(C.teal, 0.9), 0.02); g.add(fill);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-3.2, 5.6, 12.5), V(-3.2, 1.3, 0)], [lt(2), V(2.4, 5.8, 12.5), V(2.6, 1.5, 0), 2.0]], 0.5);
    setOpacity(mem, S(lt(0) + 1.0, lt(0) + 1.6, u));
    ok3.forEach((c, i) => pop(c, S(lt(0) + 1.8 + i * 0.3, lt(0) + 2.2 + i * 0.3, u) * (1 - S(lt(1) + 0.2, lt(1) + 0.5, u))));
    const ex = lt(1) + 0.6;
    ser.forEach((c, i) => pop(c, S(ex + i * 0.06, ex + 0.25 + i * 0.06, u)));
    tint(mem, colLerp(C.glass, C.red, S(ex + 3.2, ex + 3.8, u)), 0.4);
    fx("fire", V(-4.4, 2.6, 0), u, ex + 3.6, { until: lt(2) + 0.4, w: 2.4, size: 0.9 });
    label("method=GET|POST|PUT → 3 series", V(-4.4, 3.2, 0), "code teal", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - S(lt(1) + 0.2, lt(1) + 0.5, u)));
    label("user_id=… → 1 series per user", V(-4.4, 3.2, 0), "code red", S(ex, ex + 0.5, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.4, u)));
    label("Prometheus memory", V(-4.4, -0.4, 1.2), "small", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.4, u)));
    label("user IDs → logs and traces", V(-4.4, 3.9, 0), "tag teal", S(lt(1) + 6.0, lt(1) + 6.6, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.4, u)));
    // SLO 99.9 % over 30 days; the 0.1 % error budget drains, a fast burn alerts
    setOpacity(bud, S(lt(2) - 0.2, lt(2) + 0.4, u));
    const drain = S(lt(2) + 3.0, lt(2) + 6.0, u) * 0.25 + S(lt(3) + 0.2, lt(3) + 1.4, u) * 0.5, h = Math.max(0.02, 2.9 * (1 - drain));
    fill.scale.set(1, h, 1); at(fill, 4.6, 0.05 + h / 2, 0); fill.visible = u > lt(2);
    tint(fill, colLerp(C.teal, C.red, S(lt(3), lt(3) + 1.2, u)), 0.9);
    label("SLO: 99.9% of checkouts OK / 30 days", V(4.6, 3.6, 0), "tag teal", S(lt(2) + 0.4, lt(2) + 1.0, u));
    label("error budget 0.1%", V(6.4, 1.5, 0), "code amber", S(lt(2) + 2.6, lt(2) + 3.2, u));
    label("burning fast → page", V(6.4, 0.6, 0), "tag red", S(lt(3) + 1.0, lt(3) + 1.5, u));
    keyTag("No unbounded labels", S(lt(1) + 5.2, lt(1) + 6.0, u), "red");
  } };
})();

lessonRun({
  course: "Microservices", n: 19, title: "Centralised logging and monitoring", color: C.violet,
  takeaway: "Join logs, metrics and traces by ID; page on symptoms, with volume and duration guards.",
  beats: [
    { t: "Logs, metrics, health", scene: FILM[19] },
    { t: "Three signals, joined", scene: B2 },
    { t: "Alerts that mean it", scene: B3 },
    { t: "Labels and SLOs", scene: B4 },
  ],
});
