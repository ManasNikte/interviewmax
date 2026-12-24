// Lesson video micro-20 · CI/CD and deployment strategies. Beat 1 reuses the film's CI/CD scene; beats 2-4 cover one
// signed artefact promoted through environments (rolling vs blue-green trade-offs), automated canary analysis (the
// code problem's rules), and expand-and-contract migrations plus feature flags. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, mat, box, sph, at, setOpacity, pop, tint, colLerp, cell, dbCyl, rod, glassBox,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, crate, paintCrate, fly, pool, stream } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · Build once, promote; rolling vs blue-green
const B2 = (() => {
  const g = new THREE.Group(); const EX = [-1.6, 2.4, 6.4], EN = ["dev", "staging", "prod"];
  const pads = EX.map((x) => { const p = at(box(3.0, 0.14, 2.0, mat(0x1c2a35, { r: 0.8 }), 0.04), x, 0.07, -2.0); g.add(p); return p; });
  const img = crate(C.blue, 1.4, 0.8, 1.0); g.add(img);
  const copies = EX.map(() => { const c = crate(C.blue, 1.4, 0.8, 1.0); g.add(c); return c; });
  const RX = [-4.8, -3.4, -2.0, -0.6], roll = RX.map((x) => { const s = service(C.blue, { w: 0.9, h: 1.2, db: false }); at(s, x, 0, 2.4); g.add(s); return s; });
  const bg = [0, 1].map((r) => [0, 1, 2].map((i) => { const s = service(r ? C.green : C.blue, { w: 0.9, h: 1.2, db: false }); at(s, 3.6 + i * 1.3, 0, 1.6 + r * 1.8); g.add(s); return s; }));
  const sw = rod(C.amber, 0.06, 1.0); g.add(sw);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(1.6, 6.4, 12.5), V(1.6, 0.6, -1.6)], [lt(2), V(0.6, 7.0, 15.0), V(0.6, 0.6, 1.6), 2.5]], 0.5);
    const t0 = lt(0) + 1.4; pop(img, S(t0, t0 + 0.5, u) * (1 - S(lt(2) - 0.4, lt(2) + 0.2, u))); at(img, -5.4, 0, -2.0);
    const sign = lt(0) + 3.4; paintCrate(img, colLerp(C.blue, C.teal, S(sign, sign + 0.4, u)));
    fx("sparkle", V(-5.4, 0.9, -2.0), u, sign, { pal: "teal", size: 0.9 });
    const gone = 1 - S(lt(2) - 0.4, lt(2) + 0.2, u);
    pads.forEach((p, i) => pop(p, S(lt(1) - 0.2 + i * 0.2, lt(1) + 0.2 + i * 0.2, u) * gone));
    copies.forEach((c, i) => {
      const t = lt(1) + 1.6 + i * 1.4, k = S(t, t + 0.9, u);
      const from = i === 0 ? V(-5.4, 0.14, -2.0) : V(EX[i - 1], 0.14, -2.0);
      c.position.copy(from.clone().lerp(V(EX[i], 0.14, -2.0), k)); c.position.y += Math.sin(Math.PI * k) * 1.2; pop(c, S(t - 0.2, t, u) * gone); paintCrate(c, C.teal);
    });
    label("orders@sha256:9f2c… · signed", V(-5.4, 1.4, -2.0), "code teal", S(sign + 0.3, sign + 0.8, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    EN.forEach((n, i) => label(n + " ✓", V(EX[i], -0.45, -0.8), "tag teal", S(lt(1) + 2.4 + i * 1.4, lt(1) + 2.9 + i * 1.4, u) * gone));
    label("same digest everywhere", V(2.4, 1.6, -2.0), "small teal", S(lt(1) + 6.0, lt(1) + 6.6, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    // rolling: instances flip one by one; for a while v1 and v2 both serve
    roll.forEach((s, i) => { pop(s, S(lt(2) - 0.4, lt(2), u)); paint(s, colLerp(C.blue, C.violet, S(lt(2) + 1.0 + i * 0.9, lt(2) + 1.3 + i * 0.9, u))); });
    label("rolling: v1 + v2 side by side", V(-2.7, 2.3, 2.4), "tag violet", S(lt(2) + 1.6, lt(2) + 2.2, u));
    // blue-green: the switch flips to green, then back for an instant rollback
    bg.flat().forEach((s) => pop(s, S(lt(3) - 0.4, lt(3), u)));
    const flip = S(lt(3) + 1.2, lt(3) + 1.6, u) - S(lt(3) + 3.6, lt(3) + 4.0, u);
    const R = V(2.2, 1.0, 2.5); sw.userData.set(R, R.clone().add(V(1.1, 0, lerp(-0.85, 0.85, flip)))); setOpacity(sw, S(lt(3) - 0.2, lt(3) + 0.2, u));
    label(flip > 0.5 ? "green live" : "blue live", V(1.6, 1.8, 2.5), "tag " + (flip > 0.5 ? "teal" : "blue"), S(lt(3), lt(3) + 0.4, u));
    label("rollback = flip back", V(5.0, 2.0, 1.2), "small amber", S(lt(3) + 3.8, lt(3) + 4.3, u));
    label("2× servers", V(5.0, -0.5, 4.4), "tag red", S(lt(3) + 6.6, lt(3) + 7.1, u));
    keyTag("Build once, promote everywhere", S(lt(1) + 6.6, lt(1) + 7.4, u), "teal");
  } };
})();

// 3 · Canary analysis
const B3 = (() => {
  const g = new THREE.Group();
  const base = service(C.blue, { w: 1.2, h: 1.6, db: false }); at(base, 5.4, 0, -0.6); g.add(base);
  const can = service(C.amber, { w: 1.2, h: 1.6, db: false }); at(can, 7.8, 0, 0.6); g.add(can);
  const segs = Array.from({ length: 20 }, (_, i) => { const s = box(0.24, 0.3, 0.5, glow(C.blue, 0.6), 0.02); at(s, 4.2 + i * 0.27, 3.6, 0); g.add(s); return s; });
  const gB = glassBox(0.5, 2.2, 0.5, C.glass, 0.08), gC = glassBox(0.5, 2.2, 0.5, C.glass, 0.08); at(gB, 10.2, 1.1, -0.6); at(gC, 11.0, 1.1, 0.6); g.add(gB, gC);
  const fB = box(0.42, 1, 0.42, glow(C.blue, 0.9), 0.02), fC = box(0.42, 1, 0.42, glow(C.amber, 0.9), 0.02); g.add(fB, fC);
  const lim = box(0.9, 0.05, 0.7, glow(C.red, 1.0), 0); g.add(lim);
  const pk = pool(g, 10, C.teal, 0.22);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(6.4, 6.0, 13.5), V(6.4, 1.6, 0.2)]], 0.5);
    // the traffic weight: 5 % first; it stays there (too few requests), then the error check fails → 0 %
    const steps = [5, 25, 50, 100], walk = u < lt(1) ? Math.min(3, Math.floor(clamp((u - lt(0) - 3.0) / 1.0, 0, 4))) : 0;
    const back = S(lt(3) + 2.6, lt(3) + 3.2, u);
    const w = u < lt(1) ? steps[walk] : lerp(5, 0, back);
    segs.forEach((s, i) => { pop(s, S(lt(0) + 1.0, lt(0) + 1.6, u)); tint(s, i < Math.round(w / 5) ? C.amber : C.blue, 0.7); });
    const sc = S(lt(1) - 0.6, lt(1) + 0.4, u);
    [base, can].forEach((s) => pop(s, S(0.5, 1.0, u)));
    stream(pk, u, lt(1), 999, 0.3, 1.2, (m) => { const toC = (m % 20) < Math.round(w / 5) || (m % 10 === 3 && w > 0); return { pts: [V(3.0, 1.0, 0.1), mid(toC ? can : base, 0.1)], color: toC ? C.amber : C.blue }; });
    // error-rate gauges (scale: 1 unit = 1 %), limit = max(0.5 %, 1 %) × 2 = 2 %
    [gB, gC].forEach((x) => setOpacity(x, S(lt(2) - 0.2, lt(2) + 0.4, u)));
    const hb = 0.5 * S(lt(2) + 0.2, lt(2) + 1.0, u), hc = 3.0 * S(lt(3) + 0.2, lt(3) + 1.2, u) * 0.7;
    fB.scale.set(1, Math.max(0.01, hb * 0.7), 1); at(fB, 10.2, hb * 0.35, -0.6); fB.visible = hb > 0.01;
    fC.scale.set(1, Math.max(0.01, hc), 1); at(fC, 11.0, hc / 2, 0.6); fC.visible = hc > 0.01;
    tint(fC, hc > 1.4 ? C.red : C.amber, 0.9);
    at(lim, 11.0, 2 * 0.7, 0.6); pop(lim, S(lt(2) + 5.0, lt(2) + 5.6, u));
    fx("boom", V(7.8, 1.2, 0.6), u, lt(3) + 2.4, { size: 1.0 });
    label(`canary ${Math.round(w)}%`, V(6.8, 4.3, 0), "tag amber", S(lt(0) + 1.2, lt(0) + 1.8, u));
    label("baseline", topOf(base, 0.4), "small blue", S(0.8, 1.4, u));
    label("canary v2", topOf(can, 0.4), "small amber", S(0.8, 1.4, u));
    label("40 requests < 100 → wait", V(6.6, -0.5, 2.6), "tag amber", win(lt(1) + 0.8, lt(2), u, 0.3));
    label("0.5%", V(10.9, 0.5, -0.6), "small blue", S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("floor 1% × 2 = 2% limit", V(11.0, 1.9, 1.6), "code red", S(lt(2) + 5.2, lt(2) + 5.8, u));
    label("3% → rollback: \"error-rate\"", V(11.0, 2.9, 0.6), "tag red", S(lt(3) + 1.4, lt(3) + 2.0, u));
    label("p99 > baseline × 1.2 → \"latency\"", V(6.4, -0.6, 3.0), "code", S(lt(3) + 5.5, lt(3) + 6.1, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.2, u)));
    label("controller decides, not a human", V(6.4, -0.6, 3.0), "tag teal", S(lt(4) + 0.6, lt(4) + 1.2, u));
    const tbl = "weights      [5, 25, 50, 100]\nminRequests  100\nmaxErrorRatio 2 · maxLatencyRatio 1.2\n\nerror check first, then latency\npass → next weight\npass at 100 → promote";
    panel(tbl, S(lt(0) + 2.0, lt(0) + 2.6, u));
    keyTag("Automate promote and rollback", S(lt(4) + 1.6, lt(4) + 2.4, u), "teal");
  } };
})();

// 4 · Expand and contract; feature flags
const B4 = (() => {
  const g = new THREE.Group();
  const tb = at(box(4.2, 0.16, 1.8, mat(0x1c2a35, { r: 0.8 }), 0.04), 0, 0.08, 0); g.add(tb);
  const oldC = cell(C.blue, 1.4, 1.6, 1.4, 0.35), newC = cell(C.teal, 1.4, 1.6, 1.4, 0.35); at(oldC, -0.9, 0.95, 0); at(newC, 0.9, 0.95, 0); g.add(oldC, newC);
  const v1 = service(C.blue, { w: 1.0, h: 1.3, db: false }); at(v1, -5.2, 0, -1.4); g.add(v1);
  const v2 = service(C.violet, { w: 1.0, h: 1.3, db: false }); at(v2, -5.2, 0, 1.6); g.add(v2);
  const w1 = pool(g, 6, C.amber, 0.22);
  const base = at(box(1.6, 0.3, 0.8, mat(0x2a3844, { r: 0.6 }), 0.1), 6.0, 0.15, 1.0); g.add(base);
  const knob = sph(0.3, glow(C.teal, 1.0)); g.add(knob);
  const feat = cell(C.teal, 1.2, 1.2, 1.2, 0.5); at(feat, 6.0, 1.6, -1.2); g.add(feat);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.0, 6.4, 12.5), V(-1.0, 0.9, 0)], [lt(2), V(3.0, 6.4, 12.5), V(3.4, 0.9, 0), 2.0]], 0.5);
    pop(tb, S(0.5, 1.0, u)); pop(oldC, S(0.6, 1.1, u)); [v1, v2].forEach((s, i) => pop(s, S(lt(0) + 2.6 + i * 0.4, lt(0) + 3.0 + i * 0.4, u)));
    const add = lt(1) + 1.4, both = lt(1) + 2.6, reads = lt(1) + 4.4, drop = lt(1) + 6.4;
    pop(newC, S(add, add + 0.5, u)); pop(oldC, S(0.6, 1.1, u) * (1 - S(drop, drop + 0.4, u)));
    fx("spawn", V(0.9, 1.0, 0), u, add - 0.1, { pal: "teal", size: 0.9 });
    fx("poof", V(-0.9, 1.0, 0), u, drop, { size: 1.0 });
    stream(w1, u, both, 999, 0.45, 1.0, (m, ts) => {
      const src = m % 2 ? v2 : v1, toOld = ts < reads ? (m % 3 !== 2) : false;
      if (ts > drop - 0.8 && !src) return null;
      const dst = ts < both ? V(-0.9, 1.4, 0) : (m % 3 === 0 && ts < drop - 0.6) ? V(-0.9, 1.4, 0) : V(0.9, 1.4, 0);
      return { pts: [mid(src, 0.1), dst], color: m % 2 ? C.violet : C.blue };
    });
    label("name", V(-0.9, 2.15, 0), "code", S(0.8, 1.3, u) * (1 - S(drop, drop + 0.4, u)));
    label("full_name", V(0.9, 2.15, 0), "code teal", S(add, add + 0.5, u));
    label("v1", topOf(v1, 0.35), "small blue", S(lt(0) + 2.8, lt(0) + 3.3, u));
    label("v2", topOf(v2, 0.35), "small violet", S(lt(0) + 3.2, lt(0) + 3.7, u));
    const PH = [["1 expand: add full_name", add], ["2 write both", both], ["3 move reads", reads], ["4 contract: drop name (later release)", drop]];
    PH.forEach(([t, at0], i) => label(t, V(0, -0.5 - i * 0.0, 1.4 + i * 0.0), "tag " + (i === 3 ? "amber" : "teal"), win(at0, i < 3 ? PH[i + 1][1] : lt(2) - 0.1, u, 0.25)));
    // a feature flag: deployed but dark, on, then killed without a redeploy
    pop(base, S(lt(2) - 0.2, lt(2) + 0.3, u));
    const on = S(lt(2) + 1.6, lt(2) + 2.0, u) - S(lt(2) + 5.6, lt(2) + 6.0, u);
    at(knob, 6.0 + lerp(-0.45, 0.45, on), 0.55, 1.0); pop(knob, S(lt(2) - 0.2, lt(2) + 0.3, u)); tint(knob, on > 0.5 ? C.teal : C.grey, 1.0);
    pop(feat, S(lt(2) + 0.2, lt(2) + 0.6, u)); tint(feat, colLerp(C.grey, C.teal, on), 0.3 + 0.5 * on);
    label("new checkout (deployed)", V(6.0, 2.7, -1.2), "small", S(lt(2) + 0.3, lt(2) + 0.8, u));
    label(on > 0.5 ? "flag ON: released" : u > lt(2) + 5.8 ? "flag OFF: kill switch, no redeploy" : "flag OFF: dark", V(6.0, -0.45, 2.0), "tag " + (on > 0.5 ? "teal" : u > lt(2) + 5.8 ? "amber" : ""), S(lt(2) + 0.4, lt(2) + 0.9, u));
    keyTag("Deploy ≠ release", S(lt(2) + 2.4, lt(2) + 3.2, u), "teal");
  } };
})();

lessonRun({
  course: "Microservices", n: 20, title: "CI/CD and deployment strategies", color: C.teal,
  takeaway: "One signed artefact, automated canaries, compatible schemas, and a flag to kill it.",
  beats: [
    { t: "Pipelines, strategies", scene: FILM[20] },
    { t: "Build once, promote", scene: B2 },
    { t: "Canary analysis", scene: B3 },
    { t: "Schemas and flags", scene: B4 },
  ],
});
