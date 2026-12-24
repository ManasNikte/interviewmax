// Lesson video micro-08 · Load balancing. Beat 1 reuses the film's scene 8; beats 2-4 cover smooth weighted round robin
// step by step (the code problem), adaptive algorithms + health/outlier ejection, and L4 vs L7 with gRPC (quiz, assignment).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, glassBox, cell, box, mat, glow, at, pop, tint, colLerp, setOpacity, arrow, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx, tube } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, stream, pool, orb, link, gate, arc } from "../../kits/micro/kit.js";

// smooth weighted round robin trace for weights 5, 1, 1: [scores after adding, winner]
const W = [5, 1, 1], TOT = 7;
const TRACE = (() => { const cur = [0, 0, 0], out = []; for (let k = 0; k < 7; k++) { W.forEach((w, i) => { cur[i] += w; }); let b = 0; cur.forEach((c, i) => { if (c > cur[b]) b = i; }); out.push([[...cur], b]); cur[b] -= TOT; } return out; })();

// 2 · Smooth weighted round robin, step by step
const B2 = (() => {
  const g = new THREE.Group();
  const SX = [2.6, 5.4, 8.2], COL = [C.teal, C.violet, C.amber];
  const sv = SX.map((x, i) => { const s = service(COL[i], { w: 1.2, h: 1.6, db: false }); at(s, x, 0, -2.2); g.add(s); return s; });
  const bars = SX.map((x, i) => { const b = box(0.9, 1, 0.9, mat(COL[i], { e: COL[i], ei: 0.5 }), 0.04); at(b, x, 0, 0.4); g.add(b); return b; });
  const chips = TRACE.map(([, w], k) => { const c = cell(COL[w], 0.8, 0.3, 0.7, 0.6); at(c, 2.0 + k * 1.05, 0.15, 3.2); g.add(c); return c; });
  const drained = service(C.dim, { w: 1.0, h: 1.3, db: false }); at(drained, 10.6, 0, -2.2); g.add(drained);
  return { group: g, update(u, lt) {
    sv.forEach((s, i) => pop(s, S(0.3 + i * 0.15, 0.8 + i * 0.15, u)));
    // timing: step 0 slowly with the explanation, steps 1..6 during the result line
    const T0 = lt(2) + 2.6, T1 = lt(2) + 10.0, dt = Math.max(0.9, (lt(3) + 4.2 - T1) / 6);
    const st = (k) => (k === 0 ? [T0, T0 + 2.4, T0 + 4.8] : [T1 + (k - 1) * dt, T1 + (k - 1) * dt + dt * 0.35, T1 + (k - 1) * dt + dt * 0.7]);
    // the score of each server at time u
    let score = [0, 0, 0], win_ = -1, phase = -1, kk = -1;
    TRACE.forEach(([add, w], k) => { const [a, p, s] = st(k); if (u >= a) { score = [...add]; win_ = w; phase = 0; kk = k; } if (u >= p) phase = 1; if (u >= s) { score = [...add]; score[w] -= TOT; phase = 2; } });
    bars.forEach((b, i) => { const v = Math.max(0.02, score[i]) * 0.32; b.scale.set(1, v, 1); b.position.y = v / 2; b.visible = u > T0 - 0.2;
      tint(b, phase === 1 && i === win_ ? C.amber : score[i] < 0 ? C.red : COL[i], phase === 1 && i === win_ ? 0.9 : 0.5); });
    chips.forEach((c, k) => pop(c, S(st(k)[1], st(k)[1] + 0.3, u)));
    pop(drained, S(lt(4) + 0.2, lt(4) + 0.7, u));
    camKeys(u, [[0, V(5.6, 8.5, 13), V(5.6, 0.6, 0.4)]], 0.5);
    ["A · weight 5", "B · weight 1", "C · weight 1"].forEach((n, i) => label(n, topOf(sv[i], 0.35), "tag " + ["teal", "violet", "amber"][i], S(0.5 + i * 0.15, 1.0 + i * 0.15, u)));
    label("plain WRR: A A A A A B C  → bursts", V(5.4, 3.6, 0), "code red", win(lt(1) + 0.3, lt(2) + 0.4, u, 0.4));
    SX.forEach((x, i) => label(`score ${score[i]}`, V(x, -0.3, 1.2), "num s " + (score[i] < 0 ? "red" : ""), S(T0 - 0.2, T0 + 0.3, u)));
    const [a0, p0, s0] = st(0);
    label("+5   +1   +1  (add weights)", V(5.4, 3.6, 0), "code", win(a0, p0, u, 0.3));
    label("pick the highest: A", V(5.4, 3.6, 0), "code amber", win(p0, s0, u, 0.3));
    label("A − 7 (the total)", V(5.4, 3.6, 0), "code amber", win(s0, s0 + 2.2, u, 0.3));
    label(TRACE.map(([, w]) => "ABC"[w]).join(" ") + "  · 5 : 1 : 1, no bursts", V(5.4, -0.6, 4.2), "code teal", S(lt(3) + 4.4, lt(3) + 5.0, u));
    label("D · weight 0 → drained: no new requests", topOf(drained, 1.0), "tag dim", S(lt(4) + 0.6, lt(4) + 1.2, u));
    fx("sparkle", V(5.4, 0.4, 3.2), u, lt(3) + 4.4, { pal: "teal", size: 1.1 });
    keyTag("Add weights · pick max · subtract total", S(lt(3) + 5.4, lt(3) + 6.2, u), "teal");
  } };
})();

// 3 · Uneven requests: round robin piles up; least connections / power of two choices adapt; health + outlier ejection
const B3 = (() => {
  const g = new THREE.Group();
  const IZ = [-2.6, 0, 2.6];
  const lb = new THREE.Group(); lb.add(at(cyl2(0.8, 0.4, C.violet), 0, 0.9, 0)); at(lb, 2.4, 0, 0); g.add(lb);
  const inst = IZ.map((z) => { const s = service(C.amber, { w: 1.1, h: 1.5, db: false }); at(s, 7.2, 0, z); g.add(s); return s; });
  const stacks = IZ.map((z) => Array.from({ length: 6 }, (_, k) => { const c = cell(C.amber, 0.5, 0.26, 0.5, 0.6); at(c, 8.6, 0.13 + k * 0.3, z); g.add(c); return c; }));
  const rings = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 8, 40), glow(C.teal, 1.0)); r.rotation.x = Math.PI / 2; g.add(r); return r; });
  const pk = pool(g, 6, C.amber, 0.24);
  return { group: g, update(u, lt) {
    pop(lb, S(0.3, 0.8, u)); inst.forEach((s, i) => pop(s, S(0.4 + i * 0.15, 0.9 + i * 0.15, u)));
    // in-flight counts per phase: round robin piles slow requests on #1; adaptive evens them out
    const rr = S(lt(1) + 0.6, lt(1) + 4.0, u), ad = S(lt(2) + 0.6, lt(2) + 2.0, u);
    const n = [lerp(lerp(1, 6, rr), 2, ad), lerp(lerp(1, 1, rr), 2, ad), lerp(lerp(1, 1, rr), 2, ad)].map(Math.round);
    const ej = S(lt(4) + 2.4, lt(4) + 3.0, u);
    stacks.forEach((st, i) => st.forEach((c, k) => { pop(c, k < n[i] && u > lt(0) + 2.0 ? 1 : 0); tint(c, k >= 3 ? C.red : C.amber, 0.6); }));
    inst[2].position.x = 7.2 + ej * 1.6; paint(inst[2], colLerp(C.amber, C.red, S(lt(4) + 0.6, lt(4) + 1.2, u)));
    stacks[2].forEach((c) => { c.position.x = 8.6 + ej * 1.6; });
    stream(pk, u, lt(0) + 1.2, lt(4) + 2.4, 0.55, 1.4, (m, ts) => { const to = ts < lt(2) + 0.6 ? m % 3 : m % 2; const big = m % 3 === 0;
      return { pts: [V(-0.4, 1.0, 0), V(2.4, 1.0, 0), mid(inst[to], 0.1)], color: big ? C.red : C.amber }; });
    // power of two choices: two rings sample #1 and #3 → pick the less busy
    const p2 = win(lt(3) + 0.2, lt(4) + 0.2, u, 0.3);
    [0, 2].forEach((i, j) => { rings[j].visible = p2 > 0.01; rings[j].position.copy(inst[i].position).add(V(0, 0.05, 0)); rings[j].scale.setScalar(0.8 + 0.2 * p2); });
    camKeys(u, [[0, V(4.6, 9, 12.5), V(4.6, 0.4, 0)]], 0.5);
    label("10 ms ▪   2 s ▪ (red)", V(0.2, 2.6, 0), "code", S(lt(0) + 1.4, lt(0) + 2.0, u));
    label("balancer", V(2.4, 2.0, 0), "tag violet", S(0.4, 1.0, u));
    IZ.forEach((z, i) => label(`#${i + 1} · ${n[i]} in flight`, V(9.2 + (i === 2 ? ej * 0.3 : 0), 2.1, z), "small " + (n[i] >= 4 ? "red" : "amber"), S(lt(0) + 2.2, lt(0) + 2.8, u)));
    label("round robin: slow ones pile up on #1", V(4.6, -0.6, 4.0), "code red", win(lt(1) + 2.6, lt(2) + 0.4, u, 0.4));
    label("least connections: fewest in flight wins", V(4.6, -0.6, 4.0), "code teal", win(lt(2) + 0.6, lt(3) + 0.2, u, 0.4));
    label("power of two choices: sample 2, take the less busy", V(4.6, -0.6, 4.0), "code teal", win(lt(3) + 0.2, lt(4) + 0.2, u, 0.4));
    label("errors → outlier ejected", V(8.6, 3.4, IZ[2]), "tag red", S(lt(4) + 2.2, lt(4) + 2.8, u));
    fx("poof", mid(inst[2], 0.2), u, lt(4) + 2.4, { pal: "smoke", size: 1.0 });
    keyTag("Uneven cost? Balance on load", S(lt(2) + 2.4, lt(2) + 3.2, u), "teal");
  } };
})();
function cyl2(r, h, c) { return new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), mat(c, { e: c, ei: 0.5 })); }

// 4 · L4 balances connections (gRPC pins one pod) vs L7 balances requests; stateless + shared session store
const B4 = (() => {
  const g = new THREE.Group();
  const cl = server(C.glass, 0.9, 1.4, 0.9); at(cl, -0.2, 0, 0); g.add(cl);
  const bal = box(1.0, 1.4, 1.6, mat(C.violet, { e: C.violet, ei: 0.4 }), 0.08); at(bal, 3.0, 0.7, 0); g.add(bal);
  const PZ = [-2.6, 0, 2.6];
  const pods = PZ.map((z) => { const s = service(C.teal, { w: 1.0, h: 1.4, db: false }); at(s, 7.6, 0, z); g.add(s); return s; });
  const conn = tube([V(0.3, 0.9, 0), V(3.0, 0.9, 0), V(7.0, 0.9, PZ[0])], 0.12, C.amber, { op: 0.5, ei: 0.4 }); g.add(conn);
  const store = dbCyl(C.red, 0.5, 0.9); at(store, 10.2, 0, 0); g.add(store);
  const sl = PZ.map((z) => link(g, [V(8.2, 0.8, z), V(9.8, 0.5, 0)], C.red, 0.03, 0.7));
  const pk = pool(g, 9, C.amber, 0.2);
  return { group: g, update(u, lt) {
    pop(cl, S(0.3, 0.8, u)); pop(bal, S(0.4, 0.9, u)); pods.forEach((p, i) => pop(p, S(0.5 + i * 0.15, 1.0 + i * 0.15, u)));
    const l7 = S(lt(2) - 0.2, lt(2) + 0.4, u);
    tint(bal, colLerp(C.violet, C.teal, l7), 0.45);
    setOpacity(conn, S(lt(1) + 0.2, lt(1) + 0.8, u) * (1 - l7));
    stream(pk, u, lt(1) + 0.8, lt(4), 0.3, 1.6, (m, ts) => { const to = ts < lt(2) + 0.2 ? 0 : m % 3;
      return { pts: ts < lt(2) + 0.2 ? [V(0.3, 0.9, 0), V(3.0, 0.9, 0), mid(pods[0], 0.0)] : [V(0.3, 0.9, 0), V(3.0, 0.9, 0), mid(pods[to], 0.0)], smooth: true, color: C.amber }; });
    paint(pods[0], colLerp(C.teal, C.red, win(lt(1) + 2.0, lt(2) + 1.2, u, 0.4)));
    pop(store, S(lt(3) + 1.6, lt(3) + 2.2, u)); sl.forEach((t) => setOpacity(t, S(lt(3) + 2.0, lt(3) + 2.6, u)));
    camKeys(u, [[0, V(4.8, 9, 13), V(4.8, 0.4, 0)]], 0.5);
    label("gRPC client", topOf(cl, 0.3), "tag", S(0.4, 1.0, u));
    label(l7 > 0.5 ? "L7 proxy" : "L4 balancer", V(3.0, 2.1, 0), "tag " + (l7 > 0.5 ? "teal" : "violet"), S(0.5, 1.0, u));
    label("spreads connections, never looks inside", V(4.8, 3.4, 0), "code", win(lt(0) + 2.6, lt(1) + 0.4, u, 0.4));
    label("1 HTTP/2 connection · many requests", V(3.6, -0.5, 1.6), "code amber", win(lt(1) + 1.0, lt(2) + 0.2, u, 0.4));
    label("all load on pod 1", topOf(pods[0], 0.35), "tag red", win(lt(1) + 2.4, lt(2) + 1.2, u, 0.3));
    label("per request · route by path or header", V(4.8, 3.4, 0), "code teal", win(lt(2) + 0.8, lt(3) + 0.3, u, 0.4));
    label("no sticky sessions → shared session store", V(10.2, 1.6, 0), "tag red", S(lt(3) + 2.4, lt(3) + 3.0, u));
    fx("fire", mid(pods[0], 0.4), u, lt(1) + 2.6, { until: lt(2) + 0.8, w: 1.2 });
    fx("sparkle", V(7.6, 1.6, 0), u, lt(2) + 2.6, { pal: "teal", size: 1.2 });
    keyTag("gRPC needs L7 or client-side LB", S(lt(2) + 3.0, lt(2) + 3.8, u), "amber");
  } };
})();

lessonRun({
  course: "Microservices", n: 8, title: "Load balancing", color: C.teal,
  takeaway: "Weights set the share, load-aware picks beat round robin, and HTTP/2 needs L7 balancing.",
  beats: [
    { t: "Spread the load", scene: FILM[8] },
    { t: "Smooth weighted RR", scene: B2 },
    { t: "Adapting to load", scene: B3 },
    { t: "Layer 4 vs layer 7", scene: B4 },
  ],
});
