// Lesson video micro-09 · Circuit breaker. Beat 1 reuses the film's scene 9; beats 2-4 cover why failing fast stops
// cascades (+ bulkheads), the exact state machine from the code problem's example, and tuning + fallbacks (quiz, assignment).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, glassBox, cell, box, mat, glow, at, pop, tint, colLerp, setOpacity, arrow, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, stream, pool, orb, link, gate, arc } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · Why fail fast: a hung dependency eats every thread (cascade); an open breaker answers at once; bulkheads cap the damage
const B2 = (() => {
  const g = new THREE.Group();
  const co = service(C.teal, { w: 1.4, h: 1.9, db: false }); at(co, 1.2, 0, -0.6); g.add(co);
  const th = Array.from({ length: 8 }, (_, i) => { const c = cell(C.teal, 0.38, 0.38, 0.38, 0.5); g.add(c); return c; });
  const fraud = service(C.red, { w: 1.3, h: 1.7, db: false }); at(fraud, 8.2, 0, -0.6); g.add(fraud);
  const inv = service(C.blue, { w: 1.1, h: 1.5, db: false }); at(inv, 8.2, 0, 2.8); g.add(inv);
  const brk = box(0.3, 1.4, 1.4, glow(C.red, 0.8), 0.05); at(brk, 4.8, 0.7, -0.6); g.add(brk);
  const wall = box(0.08, 0.5, 1.4, glow(C.amber, 0.8), 0); g.add(wall);
  const pk = pool(g, 10, C.amber, 0.22);
  return { group: g, update(u, lt) {
    pop(co, S(0.3, 0.8, u)); pop(fraud, S(0.5, 1.0, u));
    const t0 = lt(1) + 0.2, dt = 0.45, open = lt(2) + 0.2, bh = lt(3) + 0.2;
    const bulk = S(bh, bh + 0.6, u);
    // thread layout: one pool of 8 → two bulkheads of 4 (fraud row, inventory row)
    th.forEach((c, i) => { const r = Math.floor(i / 4), k = i % 4;
      at(c, 0.5 + k * 0.5, 0.19, lerp(1.0 + r * 0.5, r ? 2.0 : 1.0, bulk) + (r ? 0.3 * bulk : 0)); pop(c, S(0.5, 1.0, u));
      let col = C.teal;
      if (u < open && u > t0 + i * dt + 0.8) col = u > t0 + 8 * dt + 0.8 ? C.red : C.amber;
      if (u > bh + 0.8 && r === 0 && u > bh + 0.8 + k * 0.4) col = C.red;
      tint(c, col, 0.6); });
    pop(wall, bulk); at(wall, 1.25, 0.25, 1.65);
    pop(brk, S(open - 0.2, open + 0.3, u) * (1 - S(bh - 0.3, bh, u) * 0));
    pop(inv, S(bh, bh + 0.5, u));
    stream(pk, u, t0, lt(4), 0.45, 1.0, (m, ts) => {
      if (ts < open) return { pts: [mid(co, 0.1), mid(fraud, 0.1)], travel: 0.9, color: C.amber };
      if (ts < bh) return { pts: [mid(co, 0.1), V(4.5, 1.0, -0.6), mid(co, 0.3)], travel: 0.8, color: C.amber };
      return m % 2 ? { pts: [mid(co, 0.1), mid(inv, 0.1)], travel: 0.9, color: C.teal } : null;
    });
    paint(co, colLerp(C.teal, C.red, win(t0 + 8 * dt + 0.8, open + 0.4, u, 0.3)));
    camKeys(u, [[0, V(4.6, 8, 13), V(4.6, 0.6, 0.6)]], 0.5);
    label("checkout", topOf(co, 0.3), "tag teal", S(0.4, 1.0, u));
    label("fraud check · hangs 30 s", topOf(fraud, 0.3), "tag red", S(0.6, 1.2, u));
    label("threads", V(1.25, -0.3, 2.6), "small", S(0.6, 1.2, u) * (1 - bulk));
    label("8 / 8 threads waiting → checkout down", V(4.6, 3.6, 0), "code red", win(t0 + 8 * dt + 0.8, open + 0.2, u, 0.3));
    label("breaker OPEN → instant fallback · threads free", V(4.6, 3.6, 0), "code teal", win(open + 0.4, bh, u, 0.3));
    label("bulkheads: fraud pool 4 · inventory pool 4", V(4.6, 3.6, 0), "code amber", S(bh + 0.4, bh + 1.0, u));
    label("inventory", topOf(inv, 0.3), "tag blue", S(bh + 0.3, bh + 0.8, u));
    fx("boom", mid(co, 0.4), u, t0 + 8 * dt + 0.8, { size: 1.0 });
    keyTag("Fail fast → no cascade", S(open + 1.6, open + 2.4, u) * (1 - S(bh + 2.0, bh + 2.4, u)), "amber");
    keyTag("Bulkheads cap each dependency", S(bh + 2.4, bh + 3.2, u), "teal");
  } };
})();

// 3 · The state machine, step by step: CircuitBreaker(threshold 3, cooldown 10)
const B3 = (() => {
  const g = new THREE.Group();
  const NP = [V(5.6, 0, 1.6), V(10.4, 0, 1.6), V(8.0, 0, -2.4)], NC = [C.teal, C.red, C.amber];
  const nodes = NP.map((p, i) => { const c = cell(NC[i], 2.2, 0.6, 1.2, 0.35); c.position.copy(p).add(V(0, 0.3, 0)); g.add(c); return c; });
  const E = [[0, 1], [1, 2], [2, 0], [2, 1]];
  const ar = E.map(([a, b], j) => { const x = arrow(C.glass, 0.04); const pa = NP[a].clone().add(V(0, 0.3, 0)), pb = NP[b].clone().add(V(0, 0.3, 0));
    const d = pb.clone().sub(pa).normalize(); const off = j === 3 ? V(0.35, 0, 0.35) : V(0, 0, 0);
    x.userData.set(pa.clone().add(d.clone().multiplyScalar(1.3)).add(off), pb.clone().sub(d.clone().multiplyScalar(1.3)).add(off)); g.add(x); return x; });
  const tok = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.06, 8, 48), glow(C.amber, 1.0)); tok.rotation.x = Math.PI / 2; g.add(tok);
  return { group: g, update(u, lt) {
    nodes.forEach((n, i) => pop(n, S(0.3 + i * 0.2, 0.8 + i * 0.2, u))); ar.forEach((a, j) => setOpacity(a, S(1.0 + j * 0.2, 1.5 + j * 0.2, u)));
    // events: [scene time, call, result, state after]
    const EV = [[lt(1) + 0.4, "record(false, 1)", "closed", 0], [lt(1) + 1.6, "record(false, 2)", "closed", 0], [lt(1) + 4.8, "record(false, 3)", "open", 1],
      [lt(2) + 0.4, "allow(5)", "false", 1], [lt(3) + 0.4, "state(12)", "open", 1], [lt(3) + 3.8, "allow(13)", "true", 2],
      [lt(4) + 0.3, "allow(13)", "false", 2], [lt(4) + 2.4, "record(true, 14)", "closed", 0]];
    let st = 0, n = 0, clock = 0; const CL = [1, 2, 3, 5, 12, 13, 13, 14];
    EV.forEach(([t, , , s], i) => { if (u >= t) { st = s; n = i + 1; clock = CL[i]; } });
    const fails = u < EV[2][0] ? (u >= EV[1][0] ? 2 : u >= EV[0][0] ? 1 : 0) : u < EV[7][0] ? 3 : 0;
    nodes.forEach((c, i) => tint(c, i === st ? NC[i] : C.dim, i === st ? 0.7 : 0.25));
    tok.visible = u > lt(1); tok.position.copy(NP[st]).add(V(0, 0.3, 0));
    camKeys(u, [[0, V(7.4, 9, 11.5), V(7.4, 0, -0.2)]], 0.4);
    ["CLOSED", "OPEN", "HALF-OPEN"].forEach((s, i) => label(s, NP[i].clone().add(V(0, 1.2, 0)), "tag " + ["teal", "red", "amber"][i], S(0.4 + i * 0.2, 0.9 + i * 0.2, u)));
    label("3 failures in a row", NP[0].clone().lerp(NP[1], 0.5).add(V(0, 0.5, 0.7)), "small", S(1.4, 2.0, u));
    label("cooldown passed", NP[1].clone().lerp(NP[2], 0.5).add(V(1.1, 0.5, 0)), "small", S(1.6, 2.2, u));
    label("trial ok", NP[2].clone().lerp(NP[0], 0.5).add(V(-0.9, 0.5, 0)), "small", S(1.8, 2.4, u));
    label("trial fails", NP[2].clone().lerp(NP[1], 0.5).add(V(0.9, 0.5, 0.9)), "small", S(2.0, 2.6, u));
    const log = ["CircuitBreaker(3, 10)", ...EV.slice(0, n).map(([, c, r]) => (c + "        ").slice(0, 17) + " → " + r)].join("\n");
    panel(log, S(lt(0) + 2.6, lt(0) + 3.2, u), "");
    label(`t = ${clock}  ·  failures ${fails}`, V(8.0, -0.4, 2.6), "code amber", S(lt(1), lt(1) + 0.5, u));
    label(clock === 12 ? "12 − 3 = 9 < 10 → still open" : "13 − 3 = 10 ≥ 10 → half-open", NP[1].clone().add(V(0, 2.0, 0)), "code " + (clock === 12 ? "red" : "amber"), win(lt(3) + 0.6, lt(4) - 0.2, u, 0.3));
    label("one trial only", NP[2].clone().add(V(0, 1.9, 0)), "small amber", win(lt(4) + 0.3, lt(4) + 2.4, u, 0.3));
    fx("zap", NP[1].clone().add(V(0, 0.6, 0)), u, EV[2][0], { to: NP[0].clone().add(V(0, 0.6, 0)), pal: "elec" });
    fx("sparkle", NP[0].clone().add(V(0, 0.8, 0)), u, EV[7][0], { pal: "teal", size: 1.1 });
    keyTag("Open → half-open lazily, at ≥ cooldown", S(lt(3) + 4.4, lt(3) + 5.2, u), "amber");
  } };
})();

// 4 · Tuning (minimum volume), fallbacks (cache, business rule), alerts and libraries
const B4 = (() => {
  const g = new THREE.Group();
  const calls = Array.from({ length: 20 }, (_, i) => { const c = cell(C.teal, 0.32, 0.32, 0.32, 0.5); at(c, 1.6 + (i % 10) * 0.48, 0.16, -1.0 + Math.floor(i / 10) * 0.5); g.add(c); return c; });
  const BAD = new Set([1, 7, 15]);
  const page = box(1.6, 1.1, 0.1, mat(0x22323e, { e: C.blue, ei: 0.3 }), 0.05); at(page, 2.0, 1.0, 2.4); g.add(page);
  const recs = service(C.red, { w: 1.0, h: 1.3, db: false }); at(recs, 8.4, 0, 2.4); g.add(recs);
  const cache = dbCyl(C.teal, 0.36, 0.7); at(cache, 5.4, 0, 3.6); g.add(cache);
  const cached = orb(C.teal, 0.2); g.add(cached);
  const ordersS = orb(C.teal, 0.22), ordersL = orb(C.amber, 0.3); g.add(ordersS, ordersL);
  const review = glassBox(1.3, 0.9, 1.1, C.amber, 0.16); at(review, 8.4, 0.45, -1.4); g.add(review);
  return { group: g, update(u, lt) {
    const A = 1 - S(lt(2) - 0.4, lt(2), u);
    const t0 = lt(0) + 1.6, t1 = lt(1) + 1.6;
    calls.forEach((c, i) => { const ti = i < 2 ? t0 + i * 0.6 : t1 + (i - 2) * 0.22; pop(c, S(ti, ti + 0.25, u) * A); tint(c, BAD.has(i) ? C.red : C.teal, 0.6); });
    const B = S(lt(2) - 0.1, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.4, lt(3), u));
    pop(page, B); pop(recs, B); pop(cache, B);
    fly(cached, arc(V(5.4, 0.8, 3.6), V(2.0, 1.0, 2.4), 0.8), (u - lt(2) - 2.6) / 1.0, true);
    const Cc = S(lt(3) - 0.1, lt(3) + 0.4, u);
    pop(review, Cc);
    fly(ordersS, [V(1.4, 0.6, -1.4), V(5.0, 0.6, -1.4), V(10.4, 0.6, -1.4)], Cc > 0.5 ? (u - lt(3) - 1.6) / 2.0 : -1);
    fly(ordersL, [V(1.4, 0.6, -0.6), V(5.0, 0.6, -0.6), V(8.4, 0.6, -1.4)], Cc > 0.5 ? (u - lt(3) - 3.2) / 2.0 : -1);
    camKeys(u, [[0, V(5.0, 8.5, 12.5), V(5.0, 0.4, 0.6)]], 0.5);
    label("2 calls · 1 failed = 50% → just noise", V(4.4, 1.6, -1.0), "code red", A * win(t0 + 1.4, lt(1) + 0.6, u, 0.3));
    label("min volume 20 · 3 failed = 15% → stay closed", V(4.4, 1.6, -1.0), "code teal", A * S(t1 + 4.4, t1 + 5.0, u));
    label("product page", V(2.0, 2.0, 2.4), "tag", B);
    label("recommendations · breaker open", topOf(recs, 0.3), "tag red", B);
    label("popular items from cache", V(5.4, 1.4, 3.6), "small teal", B * S(lt(2) + 2.4, lt(2) + 3.0, u));
    label("fraud check down:", V(1.0, 1.8, -1.0), "tag amber", Cc * (1 - S(lt(4) - 0.3, lt(4), u)));
    label("$40 → allow", V(5.0, 1.3, -1.4), "small teal", Cc * win(lt(3) + 2.0, lt(3) + 3.6, u, 0.3));
    label("$2,000 → hold for manual review", topOf(review, 0.1), "small amber", Cc * S(lt(3) + 4.4, lt(3) + 5.0, u));
    label("alert: breaker fraud-check → OPEN", V(5.0, 3.4, 0), "code red", S(lt(4) + 0.3, lt(4) + 0.9, u));
    ["Resilience4j", "Polly", "Envoy"].forEach((n, i) => label(n, V(2.8 + i * 2.6, 0.2, 2.2), "tag violet", S(lt(4) + 2.6 + i * 0.3, lt(4) + 3.1 + i * 0.3, u)));
    fx("sparkle", V(2.0, 1.4, 2.4), u, lt(2) + 3.5, { pal: "teal", size: 0.9 });
    keyTag("Minimum volume before the rate", S(t1 + 5.0, t1 + 5.8, u) * (1 - S(lt(2) + 0.6, lt(2) + 1.0, u)), "teal");
    keyTag("Fallback = a business decision", S(lt(3) + 5.4, lt(3) + 6.2, u), "amber");
  } };
})();

lessonRun({
  course: "Microservices", n: 9, title: "Circuit breaker", color: C.amber,
  takeaway: "Fail fast to stop cascades, probe with one trial, trip on real volume, always have a fallback.",
  beats: [
    { t: "Three states", scene: FILM[9] },
    { t: "Why fail fast", scene: B2 },
    { t: "The state machine", scene: B3 },
    { t: "Tuning and fallbacks", scene: B4 },
  ],
});
