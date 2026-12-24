// Lesson video sysdesign-17 · Availability and redundancy. Beat 1 reuses the film's redundancy scene; beats 2-4 cover the
// series and parallel formulas (the code problem), correlated failures, MTBF/MTTR and external dependencies.
import { THREE, C, S, V, lerp, clamp, win, box, mat, glow, rod, setOpacity, tint, colLerp, label, screenLabel, keyTag, fx, camKeys, pop, cell, server, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, legs, place, lbBox, hurt, ring } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const pk = (g, color, s = 0.3) => { const p = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), glow(color, 1.1)); p.visible = false; g.add(p); return p; };
const floorPad = (g, w, d, x, z) => { const p = box(w, 0.08, d, mat(0xe4e0d6, { r: 0.9 }), 0.04); p.position.set(x, -0.03, z); g.add(p); return p; };

// 2 · Series: multiply the availabilities; downtime per year
const B2 = (() => {
  const g = new THREE.Group(); const X = [2.6, 5.4, 8.2, 11.0];
  const lb = lbBox(C.violet, 1.0); lb.position.set(X[0], 0.45, 0); g.add(lb);
  const app = server(C.glass, 1, 1.6, 1); app.position.set(X[1], 0, 0); g.add(app);
  const db = dbCyl(C.blue, 0.8, 1.4); db.position.set(X[2], 0, 0); g.add(db);
  const ex = cell(C.grey, 1.0, 1.0, 1.0, 0.4); ex.position.set(X[3], 0.5, 0); g.add(ex);
  const rr = ring(0.95, C.red, 0.05); rr.position.set(X[3], 0.05, 0); g.add(rr);
  const links = [0, 1, 2].map((i) => { const r = rod(C.grey, 0.03, 0.4); r.userData.set(V(X[i] + 0.7, 0.9, 0), V(X[i + 1] - 0.7, 0.9, 0)); g.add(r); return r; });
  const p = pk(g, C.amber);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(4.2, 8, 16.5), V(4.2, 1.0, 0)]], 0.4);
    const hop = S(lt(3) - 0.2, lt(3) + 0.5, u) * (1 - S(lt(4) - 0.3, lt(4) + 0.2, u));
    pop(ex, hop); pop(rr, hop); setOpacity(links[2], hop);
    const pts = [V(1.0, 1.2, 0), V(X[0], 1.2, 0), V(X[1], 1.9, 0), V(X[2], 1.9, 0)];
    const r = legs(u, lt(0) + 1.6, [[0.7, pts[0], pts[1]], [0.7, pts[1], pts[2]], [0.7, pts[2], pts[3]]]); place(p, r);
    const rk = (i) => r && r.i >= i - 1 ? 1 : u > lt(0) + 3.7 ? 1 : 0;
    // labels
    ["load balancer", "app", "database"].forEach((n, i) => label(n, V(X[i], -0.5, 1.2), "small", S(0.4, 1.0, u)));
    ["99.99%", "99.9%", "99.95%"].forEach((n, i) => label(n, V(X[i], 2.6, 0), "tag " + (i === 1 ? "amber" : "teal"), S(lt(1) + 0.4 + i * 1.3, lt(1) + 1.0 + i * 1.3, u)));
    label("every part must be up", V(5.4, 4.0, 0), "tag violet", win(lt(0) + 1.0, lt(1) + 0.2, u) * rk(3));
    label("+1 hop · +1 way to fail", V(X[3], 2.6, 0), "tag red", hop);
    const L1 = "A = 0.9999 × 0.999 × 0.9995", L2 = "  ≈ 0.9984   (99.84%)", L3 = "downtime = (1 − A) × 525,600 min", L4 = "  ≈ 840 min a year (14 h)";
    const txt = [L1, u > lt(2) + 1.0 ? L2 : null, u > lt(4) + 0.5 ? "" : null, u > lt(4) + 0.5 ? L3 : null, u > lt(4) + 4.2 ? L4 : null].filter((x) => x !== null).join("\n");
    panel(txt, S(lt(2) - 0.4, lt(2) + 0.3, u), u > lt(2) + 1.0 ? "teal" : "");
    label("lower than the weakest part", V(5.4, 4.0, 0), "tag red", S(lt(2) + 3.0, lt(2) + 3.6, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    keyTag("Series: multiply availabilities", S(lt(2) + 1.4, lt(2) + 2.2, u), "violet");
  } };
})();

// 3 · Parallel: multiply the unavailabilities, if failures are independent
const B3 = (() => {
  const g = new THREE.Group(); const SZ = [-2.0, 2.0], NC = 50, sx = (i) => 4.2 + i * 0.13;
  const lb = lbBox(C.violet, 0.9); lb.position.set(-3.4, 0.4, 0); g.add(lb);
  const sv = SZ.map((z) => { const s = server(C.teal, 1, 1.6, 1); s.position.set(0.8, 0, z); g.add(s); return s; });
  const strips = SZ.map((z) => Array.from({ length: NC }, (_, i) => { const c = box(0.1, 0.18, 0.5, mat(C.teal, { e: C.teal, ei: 0.35 }), 0.02); c.position.set(sx(i), 0.1, z); g.add(c); return c; }));
  const rack = floorPad(g, 2.4, 6.4, 0.8, 0);
  const pw = cell(C.amber, 0.7, 0.7, 0.7, 0.5); pw.position.set(-1.0, 0.35, 0); g.add(pw);
  const zA = floorPad(g, 3.0, 3.0, 0.8, -3.6), zB = floorPad(g, 3.0, 3.0, 0.8, 3.6);
  const DOWN = [[13], [37]];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(2.6, 15, 12.5), V(2.6, 0.4, 0.4)]], 0.4);
    const sp = S(lt(4) + 0.2, lt(4) + 1.4, u);
    sv.forEach((s, i) => s.position.set(0.8, 0, lerp(SZ[i], SZ[i] * 1.8, sp)));
    const corr = S(lt(3) + 0.3, lt(3) + 0.9, u) * (1 - sp), tPow = lt(3) + 3.6, out = win(tPow, lt(4) + 0.2, u, 0.2) * (1 - sp);
    pop(rack, corr); pop(pw, corr); pop(zA, sp); pop(zB, sp);
    sv.forEach((s) => hurt(s, out));
    tint(pw, colLerp(C.amber, C.red, out), 0.5);
    strips.forEach((row, r) => row.forEach((c, i) => {
      pop(c, S(lt(1) + 0.3 + i * 0.01, lt(1) + 0.6 + i * 0.01, u) * (1 - sp));
      c.position.z = lerp(SZ[r], SZ[r] * 1.8, sp);
      const own = DOWN[r].includes(i) ? S(lt(1) + 1.4, lt(1) + 1.8, u) : 0, shared = i === 30 ? S(tPow, tPow + 0.3, u) * (1 - sp) : 0;
      tint(c, colLerp(C.teal, C.red, Math.max(own, shared)), 0.4);
    }));
    fx("boom", V(-1.0, 0.8, 0), u, tPow, { size: 1.1 });                                // one power feed fails: both "redundant" servers go down
    // labels
    label("failover", V(-3.4, 1.5, 0), "small violet", S(0.4, 1.0, u));
    sv.forEach((s, i) => label(`99% · down 1%`, V(2.6, 1.0, s.position.z), "small", S(lt(1), lt(1) + 0.6, u) * (1 - sp)));
    label("time →", V(10.8, -0.4, 3.0), "small dim", S(lt(1) + 0.3, lt(1) + 0.8, u) * (1 - sp));
    label("both down: 1% × 1% = 0.01%", V(7.4, 2.0, 0), "code", S(lt(2) + 0.6, lt(2) + 1.2, u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("1 − 0.01 × 0.01 = 99.99%", V(7.4, 1.1, 0), "tag teal", S(lt(2) + 2.4, lt(2) + 3.0, u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("one rack · one power feed", V(-1.0, 0.4, 1.6), "small amber", corr);
    label("correlated: both down at once ✗", V(7.4, 1.6, 0), "tag red", out);
    label("zone A", V(0.8, -0.4, -5.4), "small", sp); label("zone B", V(0.8, -0.4, 5.4), "small", sp);
    label("independent copies · gradual rollouts", V(5.0, 2.4, 0), "tag teal", S(lt(4) + 1.4, lt(4) + 2.0, u));
    keyTag("Parallel: 1 − (1 − A)(1 − B)", S(lt(2) + 3.4, lt(2) + 4.2, u), "teal");
  } };
})();

// 4 · MTBF and MTTR; repair time = detection + recovery; an external dependency caps you
const B4 = (() => {
  const g = new THREE.Group(); const M = 3, MW = 4.2, x0 = -6.6;
  const up = Array.from({ length: M }, () => { const b = box(1, 0.4, 0.8, mat(C.teal, { e: C.teal, ei: 0.35 }), 0.04); g.add(b); return b; });
  const dn = Array.from({ length: M }, () => { const b = box(1, 0.4, 0.8, mat(C.red, { e: C.red, ei: 0.5 }), 0.04); g.add(b); return b; });
  const steps = [0, 1, 2].map((i) => { const c = cell([C.violet, C.amber, C.teal][i], 1.1, 0.7, 1.1, 0.45); c.position.set(-4.0 + i * 3.4, 0.35, 2.8); g.add(c); return c; });
  const ar = [0, 1].map((i) => { const r = rod(C.grey, 0.03, 0.4); r.userData.set(V(-3.3 + i * 3.4, 0.4, 2.8), V(-1.6 + i * 3.4, 0.4, 2.8)); g.add(r); return r; });
  const you = server(C.glass, 1, 1.5, 1); you.position.set(1.4, 0, -3.2); g.add(you);
  const p1 = cell(C.red, 1.0, 1.0, 1.0, 0.45), p2 = cell(C.teal, 1.0, 1.0, 1.0, 0.45); p1.position.set(5.2, 0.5, -3.2); p2.position.set(7.6, 0.5, -3.2); g.add(p1, p2);
  const lnk = rod(C.grey, 0.03, 0.4); lnk.userData.set(V(2.0, 0.6, -3.2), V(4.6, 0.6, -3.2)); g.add(lnk);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.6, 9.5, 17), V(-0.6, 0.6, -0.2)]], 0.4);
    const fast = S(lt(2) + 0.3, lt(2) + 1.3, u), DW = lerp(0.9, 0.12, fast), bk = 1 - S(lt(4) - 0.3, lt(4) + 0.2, u);
    for (let m = 0; m < M; m++) { const k = S(lt(0) + 1.4 + m * 0.6, lt(0) + 2.0 + m * 0.6, u);
      const a = x0 + m * MW, uw = MW - DW; up[m].scale.x = Math.max(0.001, uw * k); up[m].position.set(a + uw * k / 2, 0.2, -0.4);
      dn[m].scale.x = DW; dn[m].position.set(a + uw + DW / 2, 0.2, -0.4); setOpacity(up[m], bk); setOpacity(dn[m], bk); up[m].visible = k > 0.01 && bk > 0.01; dn[m].visible = k > 0.98 && bk > 0.01; }
    steps.forEach((c, i) => pop(c, S(lt(3) + 0.6 + i * 0.9, lt(3) + 1.1 + i * 0.9, u) * (1 - S(lt(4) - 0.3, lt(4) + 0.2, u))));
    ar.forEach((r, i) => setOpacity(r, S(lt(3) + 1.0 + i * 0.9, lt(3) + 1.5 + i * 0.9, u) * (1 - S(lt(4) - 0.3, lt(4) + 0.2, u))));
    const ext = S(lt(4) + 0.2, lt(4) + 0.8, u); pop(you, ext); pop(p1, ext); setOpacity(lnk, ext);
    const t2 = lt(4) + 4.6; pop(p2, S(t2, t2 + 0.5, u));
    fx("spawn", V(7.6, 0.6, -3.2), u, t2, { size: 1.0, pal: "teal" });                // a second provider in parallel
    // labels
    label("MTBF ÷ (MTBF + MTTR)", V(0, 3.4, -0.4), "code violet", S(lt(0) + 1.0, lt(0) + 1.7, u) * bk);
    label("up · 720 h (a month)", V(x0 + 1.9, 1.0, -0.4), "small teal", S(lt(1) + 0.2, lt(1) + 0.8, u) * bk);
    label(fast > 0.5 ? "6 min" : "1 h", V(x0 + MW - DW / 2, 1.0, -0.4), "small red", S(lt(1) + 1.2, lt(1) + 1.8, u) * bk);
    label("720 ÷ 721 ≈ 99.86%", V(0, 2.4, -0.4), "tag amber", S(lt(1) + 3.0, lt(1) + 3.6, u) * (1 - S(lt(2) + 0.3, lt(2) + 0.8, u)));
    label("720 ÷ 720.1 ≈ 99.986%", V(0, 2.4, -0.4), "tag teal", S(lt(2) + 1.3, lt(2) + 1.9, u) * bk);
    ["health check", "auto failover", "1-click rollback"].forEach((n, i) => label(n, V(-4.0 + i * 3.4, 1.4, 2.8), "small", S(lt(3) + 0.8 + i * 0.9, lt(3) + 1.3 + i * 0.9, u) * (1 - S(lt(4) - 0.3, lt(4) + 0.2, u))));
    label("MTTR = detect + recover", V(-0.6, -0.6, 4.2), "tag violet", S(lt(3) + 0.4, lt(3) + 1.0, u) * (1 - S(lt(4) - 0.3, lt(4) + 0.2, u)));
    label("your system", V(1.4, 2.2, -3.2), "small", ext); label("provider · 99.9%", V(5.2, 1.6, -3.2), "tag red", ext);
    label("caps you at ≤ 99.9%", V(3.3, 2.6, -3.2), "small red", S(lt(4) + 2.0, lt(4) + 2.6, u) * (1 - S(t2, t2 + 0.5, u)));
    label("second provider · or retry later and degrade", V(5.0, -0.8, -1.4), "tag teal", S(t2 + 0.6, t2 + 1.2, u));
    keyTag("Faster repair = more nines", S(lt(2) + 2.2, lt(2) + 3.0, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 17, title: "Availability and redundancy", color: C.violet,
  takeaway: "Series multiplies, parallel needs independent failures, and fast repair buys nines.",
  beats: [
    { t: "Redundancy and nines", scene: FILM[17] },
    { t: "Parts in series", scene: B2 },
    { t: "Parts in parallel", scene: B3 },
    { t: "MTBF and MTTR", scene: B4 },
  ],
});
