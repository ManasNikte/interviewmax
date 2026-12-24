// Lesson video micro-04 · Synchronous communication. Beat 1 reuses the film's scene 4; beats 2-4 cover the stage math
// (the code problem), tail latency in fan-out, and deadlines, gRPC and contract evolution (quiz, assignment).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, glassBox, cell, box, mat, glow, at, pop, tint, colLerp, setOpacity, arrow, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx, setSeed, rnd } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, stream, pool, orb, link, gate, arc } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · Stages on a time axis: parallel = max, sequential = sum; availability multiplies over every call
const B2 = (() => {
  const g = new THREE.Group();
  const X0 = 0.2, K = 0.085;                                    // x = X0 + ms * K
  const BARS = [[0, 40, -2.4, C.teal, "pricing"], [0, 70, -0.8, C.violet, "inventory"], [0, 55, 0.8, C.amber, "cart"], [70, 20, 2.6, C.blue, "payments"]];
  const bars = BARS.map(([, , z, c]) => { const b = box(1, 0.5, 0.9, mat(c, { e: c, ei: 0.5 }), 0.06); b.position.set(0, 0.25, z); g.add(b); return b; });
  const axis = box(9.4, 0.04, 0.04, glow(C.glass, 0.5), 0); at(axis, X0 + 4.7, 0.02, 3.8); g.add(axis);
  const ticks = [0, 20, 40, 60, 80, 100].map((ms) => { const t = box(0.04, 0.04, 0.3, glow(C.glass, 0.5), 0); at(t, X0 + ms * K, 0.02, 3.8); g.add(t); return t; });
  const mark70 = box(0.08, 0.08, 7.0, glow(C.violet, 0.9), 0); at(mark70, X0 + 70 * K, 0.04, 0.1); g.add(mark70);
  const mark90 = box(0.1, 0.1, 7.0, glow(C.amber, 1.0), 0); at(mark90, X0 + 90 * K, 0.05, 0.1); g.add(mark90);
  return { group: g, update(u, lt) {
    const tb = [lt(1) + 0.6, lt(1) + 0.6, lt(1) + 0.6, lt(2) + 0.4];
    bars.forEach((b, i) => { const [s0, ms] = BARS[i]; const k = S(tb[i], tb[i] + 1.8, u); const L = Math.max(0.01, ms * K * k);
      b.scale.set(L, 1, 1); b.position.x = X0 + s0 * K + L / 2; b.visible = k > 0.001; });
    pop(axis, S(0.4, 1.0, u)); ticks.forEach((t) => pop(t, S(0.4, 1.0, u)));
    setOpacity(mark70, S(lt(1) + 4.6, lt(1) + 5.2, u)); setOpacity(mark90, S(lt(2) + 3.0, lt(2) + 3.6, u));
    camKeys(u, [[0, V(4.6, 10.5, 14.5), V(4.6, 0, 0.6)]], 0.6);
    [0, 20, 40, 60, 80, 100].forEach((ms) => label(String(ms), V(X0 + ms * K, 0, 4.4), "small", S(0.6, 1.2, u)));
    label("ms →", V(X0 + 9.7, 0, 3.8), "small", S(0.6, 1.2, u));
    label("stage 1 · parallel", V(-1.6, 0.3, -0.8), "tag violet", S(lt(1), lt(1) + 0.6, u));
    label("stage 2", V(-1.6, 0.3, 2.6), "tag blue", S(lt(2), lt(2) + 0.6, u));
    BARS.forEach(([s0, ms, z, , n], i) => label(`${n} ${ms} ms`, V(X0 + (s0 + ms) * K + 1.25, 0.3, z), "small", S(tb[i] + 1.6, tb[i] + 2.1, u)));
    label("max = 70", V(X0 + 70 * K, 0.3, -3.8), "code violet", S(lt(1) + 4.8, lt(1) + 5.4, u));
    label("70 + 20 = 90 ms", V(X0 + 90 * K + 0.6, 0.3, -4.6), "code amber", S(lt(2) + 3.2, lt(2) + 3.8, u));
    BARS.forEach(([s0, ms, z], i) => label("99.9%", V(X0 + (s0 + ms / 2) * K, 0.9, z), "tag teal", S(lt(3) + 0.4 + i * 0.3, lt(3) + 0.9 + i * 0.3, u)));
    label("availability = 0.999⁴ ≈ 99.6%", V(2.6, 0.3, -4.6), "code teal", win(lt(3) + 3.6, lt(4) + 0.2, u, 0.4));
    label("parallel: failure chances add · latency doesn't", V(2.6, 0.3, -4.6), "tag amber", S(lt(4) + 0.3, lt(4) + 0.9, u));
    fx("spark", V(X0 + 90 * K, 0.5, 2.6), u, lt(2) + 2.2, { size: 0.9 });
    keyTag("Stage = max · chain = sum", S(lt(2) + 4.2, lt(2) + 5.0, u), "amber");
  } };
})();

// 3 · Tail latency: 100 backends, each slow 1% of the time; fan-out waits for the slowest
const B3 = (() => {
  const g = new THREE.Group();
  const N = 10, GAP = 0.62, OX = 4.6, OZ = 0.2;
  const cubes = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const k = cell(C.teal, 0.42, 0.42, 0.42, 0.45); at(k, OX + (c - 4.5) * GAP, 0.21, OZ + (r - 4.5) * GAP); g.add(k); cubes.push(k); }
  const caller = service(C.violet, { w: 1.2, h: 1.6, db: false }); at(caller, -1.6, 0, 0.2); g.add(caller);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 32), glow(C.amber, 1.0)); ring.rotation.x = Math.PI / 2; g.add(ring);
  // three fan-out waves: which cubes are slow in each (fixed, seeded)
  setSeed(17); const W = [[37], [12, 81], []].map((a) => a);
  const single = 44;
  return { group: g, update(u, lt) {
    pop(caller, S(0.3, 0.8, u));
    const s1 = (lt(0) + 4.6) + 0.2, fan = lt(1) + 0.2;
    const waves = [fan + 1.6, fan + 4.4, fan + 7.2];
    let wave = -1; waves.forEach((t, i) => { if (u > t) wave = i; });
    cubes.forEach((k, i) => {
      pop(k, S(0.5 + (i % 10) * 0.04 + Math.floor(i / 10) * 0.04, 1.0 + (i % 10) * 0.04 + Math.floor(i / 10) * 0.04, u));
      let col = C.dim;
      if (u > s1 && u < fan) col = i === single ? C.teal : C.dim;
      if (u >= fan) col = wave >= 0 && W[wave].includes(i) ? C.red : C.teal;
      if (u < s1) col = C.teal;
      tint(k, col, col === C.red ? 0.9 : 0.45);
      k.position.y = 0.21 + (u >= fan && wave >= 0 && W[wave].includes(i) ? 0.35 : 0);
    });
    // a ring sweeps the single call
    const kc = clamp((u - s1 - 0.3) / 1.0); ring.visible = kc > 0 && kc < 1 && u < fan; ring.position.copy(cubes[single].position).add(V(0, 0.5, 0)); ring.scale.setScalar(1 + kc);
    camKeys(u, [[0, V(3.2, 10.5, 11), V(3.2, 0, 0.4)]], 0.6);
    label("caller", topOf(caller, 0.35), "tag violet", S(0.4, 1.0, u));
    label("100 backends · each slow 1% (p99)", V(OX, 0.3, -3.4), "tag", S(lt(0) + 1.4, lt(0) + 2.0, u));
    label("1 call → slow 1 in 100", V(OX, 0.3, OZ + 3.6), "code", win(s1 + 0.6, fan, u, 0.3));
    const wlab = ["wave 1: one slow → whole request slow", "wave 2: two slow → slow", "wave 3: all fast"];
    wlab.forEach((s, i) => label(s, V(OX, 0.3, OZ + 3.6), "code " + (i === 2 ? "teal" : "red"), win(waves[i] + 0.1, (waves[i + 1] ?? lt(2) + 0.3) - 0.1, u, 0.3)));
    label("P(all 100 fast) = 0.99¹⁰⁰ ≈ 37%", V(OX, 2.2, -3.4), "code amber", S(lt(1) + 5.4, lt(1) + 6.0, u));
    label("→ 63% of requests hit someone's p99", V(OX, 0.3, OZ + 3.6), "code red", S(lt(2) + 0.3, lt(2) + 0.9, u));
    waves.slice(0, 2).forEach((t, i) => fx("spark", cubes[W[i][0]].position.clone().add(V(0, 0.6, 0)), u, t, { size: 0.7 }));
    keyTag("Fan-out turns the tail normal", S(lt(2) + 2.6, lt(2) + 3.4, u), "red");
  } };
})();

// 4 · Deadlines (thread pool exhaustion, timeouts), gRPC deadline propagation, compatible contracts, sync vs async
const B4 = (() => {
  const g = new THREE.Group();
  const co = service(C.teal, { w: 1.4, h: 1.9, db: false }); at(co, 2.2, 0, 0); g.add(co);
  const th = Array.from({ length: 8 }, (_, i) => { const c = cell(C.teal, 0.36, 0.36, 0.36, 0.5); at(c, 1.3 + (i % 4) * 0.6, 0.18, 1.6 + Math.floor(i / 4) * 0.55); g.add(c); return c; });
  const hung = service(C.red, { w: 1.3, h: 1.7, db: false }); at(hung, 7.4, 0, 0); g.add(hung);
  const reqs = pool(g, 8, C.amber, 0.24);
  // the gRPC chain
  const CH = [V(2.2, 0, 0), V(5.6, 0, 0), V(9.0, 0, 0)];
  const ch2 = [1, 2].map((i) => { const s = service([C.violet, C.amber][i - 1], { w: 1.2, h: 1.6, db: false }); s.position.copy(CH[i]); g.add(s); return s; });
  const dl = orb(C.amber, 0.22); g.add(dl);
  return { group: g, update(u, lt) {
    const A = 1 - S(lt(2) - 0.4, lt(2) + 0.1, u), B = S(lt(2) - 0.1, lt(2) + 0.4, u);
    pop(co, 1); pop(hung, S(0.4, 0.9, u) * A);
    // each request takes a thread and never comes back; at lt(1) end a timeout frees them
    const t0 = lt(1) + 0.2, dt = 0.5, fix = lt(2) - 1.4;
    th.forEach((c, i) => { pop(c, A * S(0.5, 1.0, u)); const busy = u > t0 + i * dt + 0.8 && u < fix; tint(c, busy ? (u > t0 + 8 * dt + 0.8 ? C.red : C.amber) : C.teal, 0.6); });
    reqs.forEach((p, i) => fly(p, [mid(co, 0.2), mid(hung, 0.2)], A > 0.5 ? (u - t0 - i * dt) / 0.8 : -1));
    ch2.forEach((s, i) => pop(s, B * S(lt(2) + i * 0.3, lt(2) + 0.5 + i * 0.3, u)));
    const kd = (u - lt(2) - 1.2) / 3.2; fly(dl, [V(2.2, 1.0, 0), V(5.6, 1.0, 0), V(9.0, 1.0, 0)], kd);
    camKeys(u, [[0, V(5.0, 8, 14), V(5.0, 0.8, 0.4)], [lt(3) - 0.2, V(2.8, 8, 14), V(2.4, 0.8, 0.4), 1.0], [lt(4) - 0.3, V(5.0, 8, 14), V(5.0, 0.8, 0.4), 1.0]]);
    label("checkout · deadline 400 ms", topOf(co, 0.35), "tag teal", S(0.4, 1.0, u));
    label("hung dependency", topOf(hung, 0.35), "tag red", S(0.6, 1.2, u) * A);
    label("timeout 300 ms < 400 ms deadline", V(4.8, 3.6, 0), "code teal", win(lt(0) + 3.0, lt(1) + 0.4, u, 0.4));
    label("thread pool", V(2.2, -0.3, 2.9), "small", S(0.6, 1.2, u) * A);
    label("8 / 8 threads stuck → checkout down", V(4.8, 3.6, 0), "code red", win(t0 + 8 * dt + 0.8, fix, u, 0.3));
    label("with timeouts: threads come back", V(4.8, 3.6, 0), "code teal", win(fix, lt(2) - 0.2, u, 0.3));
    ["inventory", "payments"].forEach((n, i) => label(n, topOf(ch2[i], 0.35), "tag " + ["violet", "amber"][i], B * S(lt(2) + 0.3 + i * 0.3, lt(2) + 0.8 + i * 0.3, u)));
    const left = ["400 ms left", "310 ms left", "190 ms left"];
    left.forEach((s, i) => label(s, CH[i].clone().add(V(0, -0.4, 1.4)), "code amber", B * S(lt(2) + 1.2 + i * 1.6, lt(2) + 1.6 + i * 1.6, u)));
    label("gRPC: HTTP/2 · Protobuf · streaming · deadline propagation", V(5.6, 3.6, 0), "tag violet", B * S(lt(2) + 0.6, lt(2) + 1.2, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    panel('{ "id": 42,\n  "total": 60,\n  "currency": "EUR" }   ✓ added, optional', S(lt(3) + 0.8, lt(3) + 1.3, u) * (1 - S(lt(3) + 5.0, lt(3) + 5.4, u)), "teal");
    panel('{ "id": 42,\n  "amount": 60 }   ✗ "total" renamed\n                → old clients break', S(lt(3) + 5.0, lt(3) + 5.4, u) * (1 - S(lt(4) - 0.4, lt(4), u)), "red");
    label("user waiting → sync", topOf(co, 1.1), "code teal", S(lt(4) + 0.4, lt(4) + 1.0, u));
    label("can wait (emails, analytics) → async", V(7.2, -0.7, 1.8), "code violet", S(lt(4) + 2.2, lt(4) + 2.8, u));
    fx("boom", mid(co, 0.4), u, t0 + 8 * dt + 0.8, { size: 1.0 });
    keyTag("Timeout < caller's deadline", S(lt(1) + 0.8, lt(1) + 1.6, u) * (1 - S(lt(3), lt(3) + 0.4, u)), "amber");
    keyTag("Add fields, never rename", S(lt(3) + 6.0, lt(3) + 6.8, u), "teal");
  } };
})();

lessonRun({
  course: "Microservices", n: 4, title: "Synchronous communication", color: C.teal,
  takeaway: "Stages add, parallel takes the max, availability multiplies: keep chains short, deadlines tight.",
  beats: [
    { t: "Call and wait", scene: FILM[4] },
    { t: "Latency and availability", scene: B2 },
    { t: "Tail latency in fan-out", scene: B3 },
    { t: "Deadlines and contracts", scene: B4 },
  ],
});
