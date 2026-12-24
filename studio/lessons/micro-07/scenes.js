// Lesson video micro-07 · Service discovery. Beat 1 reuses the film's scene 7; beats 2-4 cover leases on a time axis
// (the code problem's exact rule), the TTL trade-off + graceful shutdown + readiness, and client- vs server-side discovery.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, glassBox, cell, box, mat, glow, at, pop, tint, colLerp, setOpacity, arrow, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, stream, pool, orb, link, gate, arc } from "../../kits/micro/kit.js";

// 2 · Leases on a time axis (TTL 30): alive while now − lastSeen < ttl
const B2 = (() => {
  const g = new THREE.Group();
  const X0 = 0.4, K = 0.15, xs = (s) => X0 + s * K, RZ = [-1.0, 1.0];   // rows: orders-2, orders-1
  const axis = box(60 * K + 0.4, 0.04, 0.04, glow(C.glass, 0.5), 0); at(axis, X0 + 30 * K, 0.02, 2.6); g.add(axis);
  const leases = [0, 1, 2].map((i) => { const b = box(30 * K, 0.36, 0.8, mat([C.violet, C.teal, C.teal][i], { e: [C.violet, C.teal, C.teal][i], ei: 0.4 }), 0.04); g.add(b); return b; });
  const now = box(0.09, 0.09, 4.2, glow(C.amber, 1.0), 0); g.add(now);
  const hb = orb(C.pink, 0.16); g.add(hb);
  // [row, start] for each lease: orders-2 @0, orders-1 @5, orders-1 renewed @25
  const LS = [[0, 0], [1, 5], [1, 25]];
  return { group: g, update(u, lt) {
    // the simulated clock
    const T = u < lt(2) ? 0 : u < lt(3) ? lerp(0, 25, S(lt(2) + 0.6, lt(2) + 6.0, u)) : u < lt(4) ? lerp(25, 31, S(lt(3) + 0.2, lt(3) + 1.6, u)) + lerp(0, 24, S(lt(3) + 3.0, lt(3) + 5.4, u)) : lerp(55, 56, S(lt(4), lt(4) + 0.6, u));
    pop(axis, S(0.4, 1.0, u));
    LS.forEach(([r, s0], i) => {
      const b = leases[i]; const shown = T >= s0 && u > lt(2);
      const dead = i === 0 ? T >= 30 : i === 2 ? T >= 55 : T >= 25;  // the @5 lease is replaced by the renewal at 25
      b.visible = shown; b.position.set(xs(s0) + 15 * K, 0.18, RZ[r]); b.scale.set(1, 1, 1);
      tint(b, dead ? (i === 1 ? C.dim : C.red) : [C.violet, C.teal, C.teal][i], 0.45); setOpacity(b, shown ? (i === 1 && T >= 25 ? 0.35 : 1) : 0);
    });
    now.visible = u > lt(2); now.position.set(xs(T), 0.45, 0);
    fly(hb, [V(xs(25), 1.6, RZ[1]), V(xs(25), 0.4, RZ[1])], (u - lt(2) - 6.0) / 0.5);
    camKeys(u, [[0, V(4.9, 9.5, 14), V(4.9, 0, 0.6)]], 0.5);
    [0, 10, 20, 30, 40, 50, 60].forEach((s) => label(String(s), V(xs(s), 0, 3.1), "small", S(0.6, 1.2, u)));
    label("seconds", V(xs(60) + 0.9, 0, 2.6), "small", S(0.6, 1.2, u));
    label("TTL = 30 s", V(xs(30), 2.4, -2.4), "tag violet", S(lt(0) + 2.2, lt(0) + 2.8, u));
    label("alive ⇔ now − lastSeen < ttl", V(xs(30), 3.2, -2.4), "code amber", S(lt(1) + 0.4, lt(1) + 1.0, u));
    ["orders-2", "orders-1"].forEach((n, r) => label(n, V(X0 - 1.0, 0.3, RZ[r]), "tag " + ["violet", "teal"][r], S(lt(2) + 0.4 + r * 1.2, lt(2) + 1.0 + r * 1.2, u)));
    label(`now = ${Math.round(T)}`, V(xs(T), 0.5, -2.4), "code amber", u > lt(2) ? 1 : 0);
    label("heartbeat @25", V(xs(25), 1.2, RZ[1] + 0.9), "small", win(lt(2) + 6.0, lt(3) + 1.0, u, 0.3));
    label("lookup(31) → [orders-1]", V(xs(31) + 1.6, -0.6, 3.6), "code teal", win(lt(3) + 1.6, lt(3) + 3.2, u, 0.3));
    label("lookup(55) → []   (55 − 25 = 30, not < 30)", V(xs(31), -0.6, 3.6), "code red", win(lt(3) + 5.4, lt(4) + 0.2, u, 0.3));
    label("heartbeat(56) → false · register again", V(xs(40), -0.6, 3.6), "code red", S(lt(4) + 0.8, lt(4) + 1.4, u));
    fx("poof", V(xs(30), 0.4, RZ[0]), u, lt(3) + 1.4, { pal: "smoke", size: 1.0 });
    fx("poof", V(xs(55), 0.4, RZ[1]), u, lt(3) + 5.3, { pal: "smoke", size: 1.0 });
    keyTag("Strictly less than the TTL", S(lt(3) + 5.8, lt(3) + 6.6, u), "amber");
  } };
})();

// 3 · Choosing the TTL (30 vs 15, GC pause), graceful shutdown, readiness
const B3 = (() => {
  const g = new THREE.Group();
  const X0 = 0.6, K = 0.17, xs = (s) => X0 + s * K, RZ = [-1.2, 1.2];
  const rows = RZ.map((z) => { const b = box(45 * K, 0.06, 0.06, glow(C.glass, 0.5), 0); at(b, X0 + 22.5 * K, 0.02, z); g.add(b); return b; });
  const ticks = []; [[10, 0], [5, 1]].forEach(([p, r]) => { for (let s = 0; s <= 10; s += p) { const t = orb(C.pink, 0.12); at(t, xs(s), 0.3, RZ[r]); g.add(t); ticks.push({ t, r, s }); } });
  const gaps = [box(30 * K, 0.3, 0.6, mat(C.red, { e: C.red, ei: 0.5 }), 0.04), box(15 * K, 0.3, 0.6, mat(C.red, { e: C.red, ei: 0.5 }), 0.04)];
  gaps.forEach((b, r) => { at(b, xs(10) + [15, 7.5][r] * K, 0.15, RZ[r]); g.add(b); });
  // shutdown phase
  const inst = [0, 1].map((i) => { const s = service(i ? C.teal : C.amber, { w: 1.1, h: 1.5, db: false }); at(s, 6.6, 0, -1.6 + i * 3.2); g.add(s); return s; });
  const fresh = service(C.blue, { w: 1.1, h: 1.5, db: false }); at(fresh, 9.2, 0, 0); g.add(fresh);
  const caller = service(C.violet, { w: 1.1, h: 1.5, db: false }); at(caller, 1.6, 0, 0); g.add(caller);
  const pk = pool(g, 8, C.amber, 0.22);
  return { group: g, update(u, lt) {
    const A = 1 - S(lt(2) - 0.4, lt(2), u), B = S(lt(2) - 0.1, lt(2) + 0.4, u);
    rows.forEach((r, i) => pop(r, A * S(0.3 + i * 0.2, 0.8 + i * 0.2, u) * (i === 1 ? S(lt(1) - 0.4, lt(1), u) : 1)));
    ticks.forEach(({ t, r }) => pop(t, A * (r === 0 ? S(0.8, 1.3, u) : S(lt(1), lt(1) + 0.5, u))));
    gaps.forEach((b, r) => { const k = S(r ? lt(1) + 0.8 : 1.6, r ? lt(1) + 2.0 : 3.0, u); b.visible = k > 0.01 && A > 0.01; b.scale.set(Math.max(0.01, k), 1, 1); b.position.x = xs(10) + [30, 15][r] * K * k / 2; });
    const gc = win(lt(1) + 5.6, lt(2) - 0.2, u, 0.3);
    // shutdown: deregister → drain → exit; then a fresh instance becomes ready
    const tD = lt(2) + 0.4, tE = lt(2) + 4.2, tR = lt(3) + 3.0;
    [...inst, caller].forEach((s, i) => pop(s, B * S(lt(2) + i * 0.15, lt(2) + 0.5 + i * 0.15, u)));
    pop(inst[0], B * (1 - S(tE, tE + 0.4, u)));
    pop(fresh, S(lt(3) + 0.3, lt(3) + 0.8, u)); paint(fresh, colLerp(C.dim, C.blue, S(tR, tR + 0.4, u)));
    stream(pk, u, lt(2) - 0.6, lt(4), 0.45, 1.2, (m, ts) => {
      const to = ts < tD ? m % 2 : ts > tR + 0.4 ? [1, 2][m % 2] : 1;
      const dst = to === 2 ? mid(fresh, 0.1) : mid(inst[to], 0.1);
      return B > 0.5 ? { pts: [mid(caller, 0.1), dst], color: to === 0 ? C.amber : C.teal } : null;
    });
    camKeys(u, [[0, V(4.6, 8, 11.5), V(4.6, 0.2, 0)], [lt(2), V(5.4, 8, 12.5), V(5.4, 0.6, 0), 1.5]], 0.5);
    label("TTL 30 · heartbeat every 10 s", V(X0 - 0.2, 0.5, RZ[0] - 0.8), "small", A * S(0.6, 1.2, u));
    label("TTL 15 · heartbeat every 5 s", V(X0 - 0.2, 0.5, RZ[1] + 0.8), "small", A * S(lt(1), lt(1) + 0.6, u));
    label("crash at 10 → calls fail for up to 30 s", V(xs(25), 1.0, RZ[0]), "code red", A * S(2.4, 3.0, u));
    label("15 s, but 2× heartbeats", V(xs(18), 1.0, RZ[1]), "code amber", A * win(lt(1) + 1.8, lt(1) + 5.4, u, 0.3));
    label("GC pause 16 s → healthy instance expired ✗", V(xs(18), 1.0, RZ[1]), "code red", A * gc);
    label("caller", topOf(caller, 0.3), "tag violet", B);
    label(u < tD ? "instance A" : u < tE ? "A: deregistered · draining" : "A: exit", topOf(inst[0], 0.3), "tag " + (u < tD ? "amber" : "red"), B * (1 - S(tE + 0.6, tE + 1.0, u)));
    label("instance B", topOf(inst[1], 0.3), "tag teal", B);
    label(u < tR ? "process up · warming up · not ready" : "ready ✓ → gets traffic", topOf(fresh, 0.3), "tag " + (u < tR ? "dim" : "teal"), S(lt(3) + 0.5, lt(3) + 1.0, u));
    label("1 deregister → 2 drain in-flight → 3 exit", V(5.4, -0.6, 2.8), "code amber", S(lt(2) + 0.6, lt(2) + 1.2, u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    fx("poof", mid(inst[0], 0.2), u, tE, { pal: "smoke", size: 1.0 });
    keyTag("Deregister first, then exit", S(lt(2) + 4.6, lt(2) + 5.4, u) * (1 - S(lt(3) + 2.4, lt(3) + 2.8, u)), "amber");
    keyTag("Ready = able to serve", S(tR + 0.4, tR + 1.2, u), "teal");
  } };
})();

// 4 · Client-side (caller asks the registry and picks) vs server-side (a stable name; a proxy/DNS picks)
const B4 = (() => {
  const g = new THREE.Group();
  const caller = service(C.violet, { w: 1.2, h: 1.6, db: false }); at(caller, 0.6, 0, 0); g.add(caller);
  const reg = glassBox(1.6, 1.8, 1.2, C.violet, 0.14); at(reg, 3.6, 0.9, -3.0); g.add(reg);
  const IZ = [-2.0, 0, 2.0];
  const inst = IZ.map((z) => { const s = service(C.amber, { w: 0.9, h: 1.2, db: false }); at(s, 8.6, 0, z); g.add(s); return s; });
  const vip = gate(C.teal, 1.8, 2.2); at(vip, 4.6, 0, 0); vip.rotation.y = Math.PI / 2; g.add(vip);
  const q = orb(C.violet, 0.18), r = orb(C.violet, 0.18), c1 = orb(C.amber, 0.22), c2 = orb(C.teal, 0.22), c3 = orb(C.teal, 0.22); g.add(q, r, c1, c2, c3);
  return { group: g, update(u, lt) {
    const A = 1 - S(lt(1) - 0.4, lt(1), u), B = S(lt(1) - 0.1, lt(1) + 0.4, u);
    pop(caller, S(0.3, 0.8, u)); inst.forEach((s, i) => pop(s, S(0.5 + i * 0.15, 1.0 + i * 0.15, u)));
    pop(reg, A); pop(vip, B);
    const CP = mid(caller, 0.2), RP = V(3.6, 1.0, -3.0), t0 = lt(0) + 3.0;
    fly(q, [CP, RP], (u - t0) / 1.0); fly(r, [RP, CP], (u - t0 - 1.2) / 1.0); fly(c1, arc(CP, mid(inst[1], 0.1), 1.0), (u - t0 - 2.4) / 1.2, true);
    const t1 = lt(1) + 1.8, VP = V(4.6, 1.0, 0);
    fly(c2, [CP, VP, mid(inst[0], 0.1)], (u - t1) / 1.6); fly(c3, [CP, VP, mid(inst[2], 0.1)], (u - t1 - 1.2) / 1.6);
    paint(inst[1], colLerp(C.amber, C.dim, S(lt(2) + 2.0, lt(2) + 2.5, u)));
    camKeys(u, [[0, V(4.6, 8, 13), V(4.6, 0.6, -0.4)]], 0.5);
    label("caller", topOf(caller, 0.3), "tag violet", S(0.4, 1.0, u));
    label("registry", V(3.6, 2.2, -3.0), "tag violet", A);
    ["10.0.1.7", "10.0.2.4", "10.0.3.9"].forEach((a, i) => label(a, inst[i].position.clone().add(V(1.4, 0.4, 0)), "small", S(0.6, 1.2, u)));
    label("list: 3 instances → I pick 10.0.2.4", V(6.4, 2.8, -1.0), "code amber", A * S(t0 + 1.8, t0 + 2.4, u));
    label("client-side (Eureka): smart caller, library in every service", V(4.6, -0.6, 3.2), "code", A * S(t0 + 3.0, t0 + 3.6, u));
    label("one stable name", V(4.6, 2.9, 0), "tag teal", B * S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("server-side: proxy / DNS picks", V(4.6, -0.6, 3.2), "code teal", B * win(lt(1) + 1.2, lt(2) + 0.2, u, 0.4));
    label("payments.shop.svc.cluster.local → virtual IP", V(4.6, -0.6, 3.2), "code teal", S(lt(2) + 0.4, lt(2) + 1.0, u));
    label("not ready → no traffic", inst[1].position.clone().add(V(2.6, -0.3, 0)), "small dim", S(lt(2) + 2.4, lt(2) + 3.0, u));
    keyTag("Server-side hides the picking", S(lt(2) + 3.6, lt(2) + 4.4, u), "teal");
  } };
})();

lessonRun({
  course: "Microservices", n: 7, title: "Service discovery", color: C.violet,
  takeaway: "Leases expire at now − lastSeen ≥ TTL; deregister before you stop; serve only when ready.",
  beats: [
    { t: "Registry and heartbeats", scene: FILM[7] },
    { t: "Leases and expiry", scene: B2 },
    { t: "TTL and safe shutdown", scene: B3 },
    { t: "Client vs server side", scene: B4 },
  ],
});
