// Course kit for sysdesign: the helpers, dataset and the 20 concept scenes of the original film (SC[1..20], SC[0] intro,
// SC[21] recap), exported so each lesson video can reuse them. Generated from films/sysdesign/scenes.js; edit freely.
// Film 2 · System design: 20 concepts. One scene per concept; every scene is a pure function of (u = seconds into scene, lt = line starts).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, box, sph, cyl, at, glassBox, setOpacity, pop, tint, colLerp,
  rod, arrow, tube, cell, dbCyl, server, packet, label, screenLabel, keyTag, camKeys, run, setSeed, rnd, fx } from "../../common/lib.js";

const SC = [];
const NAMES = ["Vertical vs horizontal scaling", "Load balancing", "Caching", "Cache strategies", "CDN", "SQL vs NoSQL", "Database indexing",
  "Replication", "Sharding", "Consistent hashing", "CAP theorem", "Consistency models", "Message queues", "Pub/sub and event-driven",
  "Rate limiting", "Proxies and API gateway", "Availability and redundancy", "Latency vs throughput", "Back-of-the-envelope estimation", "Observability"];
const SHORT = ["Scaling up vs out", "Load balancing", "Caching", "Cache strategies", "CDN", "SQL vs NoSQL", "Indexing", "Replication", "Sharding",
  "Consistent hashing", "CAP theorem", "Consistency models", "Message queues", "Pub/sub", "Rate limiting", "Proxies & gateways", "Redundancy",
  "Latency vs throughput", "Estimation", "Observability"];

// ---------- system design helpers ----------
// a point along a polyline (uniform by length), k in 0..1
function poly(pts, k) {
  if (pts.length === 1) return pts[0].clone();
  k = clamp(k); const seg = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) { const d = pts[i].distanceTo(pts[i + 1]); seg.push(d); L += d; }
  let x = k * L;
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i] || i === seg.length - 1) return pts[i].clone().lerp(pts[i + 1], seg[i] ? clamp(x / seg[i]) : 0); x -= seg[i]; }
}
// a recycling stream of packets: emission e leaves at t0 + e*gap (while < t1), travels for dur; path(e, k) gives the position
function flow(pool, u, o) {
  const N = pool.length; const m = (u - o.t0) / o.gap;
  pool.forEach((p, j) => {
    const e = j + N * Math.floor((m - j) / N); const te = o.t0 + e * o.gap;
    const d = typeof o.dur === "function" ? o.dur(e) : o.dur; const k = (u - te) / d;
    if (e < 0 || te >= (o.t1 ?? 1e9) || k < 0 || k > 1 || (o.n !== undefined && e >= o.n)) { p.visible = false; return; }
    p.visible = true; p.scale.setScalar(1); p.position.copy(o.path(e, k));
    if (o.color) tint(p, o.color(e, k));
    if (o.each) o.each(p, e, k);
  });
}
// a scripted trip through legs: [[dur, ...points], ...] starting at t0; returns { p, i, k } or null when not travelling
function legs(u, t0, L) {
  let t = t0; if (u < t0) return null;
  for (let i = 0; i < L.length; i++) { const [d, ...pts] = L[i]; if (u < t + d) { const k = ease((u - t) / d); return { p: poly(pts, k), i, k }; } t += d; }
  return null;
}
const place = (o, r) => { if (!r) { o.visible = false; return; } o.visible = true; o.scale.setScalar(1); o.position.copy(r.p); };
const hop = (a, b, k, h = 1) => a.clone().lerp(b, clamp(k)).add(V(0, Math.sin(Math.PI * clamp(k)) * h, 0));
function user(color = C.blue) {
  const g = new THREE.Group();
  g.add(at(cyl(0.34, 0.75, mat(color, { e: color, ei: 0.3 })), 0, 0.38, 0)); g.add(at(sph(0.3, mat(color, { e: color, ei: 0.35 })), 0, 1.05, 0));
  return g;
}
const lbBox = (color = C.violet, s = 1) => box(1.5 * s, 0.9 * s, 1.5 * s, mat(color, { e: color, ei: 0.45, r: 0.4 }), 0.12);
const hurt = (s, k) => tint(s.children[0], colLerp(0x1c2a35, C.red, k), 0.7 * k);
const top = (o, h = 2.3) => o.position.clone().add(V(0, h, 0));
const mkPool = (g, n, color = C.amber, s = 0.28) => Array.from({ length: n }, () => { const p = packet(color, s); p.visible = false; g.add(p); return p; });
const ring = (r, color, tube = 0.06) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 96), glow(color, 0.8)); m.rotation.x = Math.PI / 2; return m; };

// 0 · Intro: twenty servers rise; traffic, data, failure
SC[0] = (() => {
  const g = new THREE.Group(); const sv = []; const COLS = [C.teal, C.violet, C.amber, C.blue];
  for (let i = 0; i < 20; i++) { const c = i % 5, r = Math.floor(i / 5); const s = server(COLS[r], 1, 1.5, 1); at(s, (c - 2) * 2.6, 0, (r - 1.5) * 2.4); g.add(s); sv.push(s); }
  const pk = mkPool(g, 14, C.amber, 0.26);
  const tp = (i) => V((i % 5 - 2) * 2.6, 1.75, (Math.floor(i / 5) - 1.5) * 2.4);
  return { group: g, update(u, lt) {
    sv.forEach((s, i) => { const k = S(0.3 + i * 0.12, 1 + i * 0.12, u); pop(s, k); s.position.y = lerp(-1.6, 0, k); });
    const tDie = lt(2) - 1.6; const dead = S(tDie, tDie + 0.5, u); hurt(sv[12], dead);
    flow(pk, u, { t0: lt(1), gap: 0.2, dur: 1.3, path: (e, k) => { setSeed(e * 31 + 7); rnd(); let a = Math.floor(rnd() * 20), b = (a + 1 + Math.floor(rnd() * 19)) % 20; if (a === 12 && u > tDie) a = 7; if (b === 12 && u > tDie) b = 13; return hop(tp(a), tp(b), ease(k), 1.6); } });
    camKeys(u, [[0, V(0, 9, 16), V(0, 0.5, 0)], [lt(1), V(8, 8, 13), V(0, 1.4, -1), 5], [lt(2), V(-6, 10, 12.5), V(0, 0.3, 0), 5]]);
    sv.forEach((s, i) => label(String(i + 1), s.position.clone().add(V(0, 0.75, 0.56)), "num s", S(0.8 + i * 0.12, 1.4 + i * 0.12, u)));
    label("20 concepts", V(0, 3.9, -5.5), "big", S(lt(0) + 1.5, lt(0) + 3, u) * (1 - S(lt(1), lt(1) + 0.6, u)));
    const tg = win(lt(1) + 0.5, lt(2) + 0.2, u);
    label("too much traffic", V(-5, 2.7, -5.5), "tag amber", tg); label("too much data", V(0, 2.7, -5.5), "tag blue", tg); label("a machine dies", V(5, 2.7, -5.5), "tag red", tg * S(tDie, tDie + 0.5, u));
    label("every fix: buys one thing · costs another", V(0, 2.7, -5.5), "tag teal", S(lt(2) + 0.8, lt(2) + 1.8, u));
  } };
})();

// 1 · Vertical vs horizontal scaling
SC[1] = (() => {
  const g = new THREE.Group();
  const big = server(C.amber, 1.1, 1.8, 1.1); at(big, -5.6, 0, 0); g.add(big);
  const ceil = box(3.4, 0.1, 2.4, glow(C.red, 0.9), 0.03); at(ceil, -5.6, 4.7, 0); g.add(ceil);
  const uL = user(C.blue); at(uL, -8.4, 0, 1.6); g.add(uL);
  const lb = lbBox(); at(lb, 2.4, 0.45, 0); g.add(lb);
  const ZS = [-3.3, -1.1, 1.1, 3.3]; const sv = ZS.map((z) => { const s = server(C.teal, 1, 1.6, 1); at(s, 6.6, 0, z); g.add(s); return s; });
  const uR = user(C.blue); at(uR, -0.9, 0, 0); g.add(uR);
  const pkL = mkPool(g, 6), pkR = mkPool(g, 8);
  const dv = rod(C.dim, 0.025, 0.3); dv.userData.set(V(-2.4, 0.02, -5), V(-2.4, 0.02, 5)); g.add(dv);
  return { group: g, update(u, lt) {
    const gk = S(lt(1) + 0.6, lt(1) + 2.6, u); big.scale.set(1 + 0.5 * gk, 1 + 1.25 * gk, 1 + 0.5 * gk);
    hurt(big, win(lt(0) + 1.5, lt(1) + 0.8, u) * 0.8);
    setOpacity(ceil, S(lt(1) + 2.4, lt(1) + 3.2, u));
    flow(pkL, u, { t0: 0.6, gap: 0.45, dur: 1.4, t1: lt(2) + 1, path: (e, k) => hop(V(-8.4, 1.2, 1.6), V(-5.6, 1.0, 0.7), k, 0.6) });
    const vis = S(lt(2), lt(2) + 0.6, u); pop(lb, vis); pop(uR, vis);
    sv.forEach((s, i) => pop(s, S(lt(2) + 0.3 + i * 0.2, lt(2) + 0.8 + i * 0.2, u)));
    flow(pkR, u, { t0: lt(2) + 1.2, gap: 0.4, dur: 1.5, path: (e, k) => poly([V(-0.9, 1.0, 0), V(2.4, 1.0, 0), V(6.0, 1.0, ZS[e % 4])], k),
      color: (e) => (e % 3 === 0 ? C.violet : C.amber) });
    camKeys(u, [[0, V(-3.5, 6.5, 12.5), V(-4.5, 1.8, 0)], [lt(2), V(1, 11, 15.5), V(0.8, 0.8, 0), 3]]);
    label("scale up", V(-5.6, 6.3, 0), "tag amber", S(lt(1), lt(1) + 0.8, u) * (1 - S(lt(2), lt(2) + 0.8, u)));
    label("ceiling: one box, max size", V(-5.6, 5.4, 0), "tag red", S(lt(1) + 2.6, lt(1) + 3.4, u));
    label("scale out", V(4.5, 4.6, 0), "tag teal", S(lt(2), lt(2) + 0.8, u));
    label("load balancer", V(2.4, 2.0, 0), "small violet", vis);
    sv.forEach((s, i) => label(`S${i + 1}`, V(6.6, 2.05, ZS[i]), "small", S(lt(2) + 0.6 + i * 0.2, lt(2) + 1 + i * 0.2, u)));
    label("stateless: any server, any request", V(4.5, 3.7, 0), "tag violet", S(lt(3) + 0.8, lt(3) + 1.8, u));
    keyTag("Scale out = stateless servers + a load balancer", S(lt(3) + 2.5, lt(3) + 3.5, u), "amber");
  } };
})();

// 2 · Load balancing
SC[2] = (() => {
  const g = new THREE.Group(); const UC = [C.teal, C.pink, C.amber]; const UZ = [-2.6, 0, 2.6];
  UC.forEach((c, i) => { const m = user(c); at(m, -8, 0, UZ[i]); g.add(m); });
  const lb1 = lbBox(), lb2 = lbBox(); at(lb1, -3, 0.45, 0.9); at(lb2, -3, 0.45, -1.1); g.add(lb1, lb2);
  const SZ = [-4.2, -1.4, 1.4, 4.2]; SZ.forEach((z) => { const s = server(C.blue, 1, 1.6, 1); at(s, 4.5, 0, z); g.add(s); });
  const bars = SZ.map(() => { const b = box(0.55, 1, 0.55, glow(C.amber, 0.6), 0.04); g.add(b); return b; });
  const pk = mkPool(g, 8); const BASE = [3, 1, 4, 2]; const HASH = [3, 0, 2];
  return { group: g, update(u, lt) {
    const t0 = lt(1) + 0.4, gap = 0.5, dur = 1.5, tLC = lt(1) + (lt(2) - lt(1)) * 0.45, tH = lt(2), tFail = lt(3) + 2.4;
    // decide every emission's server once per frame (pure function of the times)
    const E = Math.max(0, Math.floor((u - t0) / gap) + 1); const tgt = []; const lcLoad = BASE.slice(); const arrived = [0, 0, 0, 0];
    for (let e = 0; e < E; e++) {
      const te = t0 + e * gap; let s;
      if (te < tLC) s = e % 4; else if (te < tH) { s = lcLoad.indexOf(Math.min(...lcLoad)); lcLoad[s]++; if (te + dur <= u) arrived[s]++; } else s = HASH[e % 3];
      tgt.push(s);
    }
    flow(pk, u, { t0, gap, dur, path: (e, k) => { const lb = t0 + e * gap + 0.5 < tFail ? V(-3, 1.0, 0.9) : V(-3, 1.0, -1.1); return poly([V(-8, 1.1, UZ[e % 3]), lb, V(3.9, 1.0, SZ[tgt[e] ?? 0])], k); },
      color: (e) => UC[e % 3] });
    const bv = win(tLC - 0.3, tH + 0.3, u);
    bars.forEach((b, i) => { const h = (BASE[i] + arrived[i]) * 0.3; b.scale.set(1, h, 1); b.position.set(4.5, 1.75 + h / 2, SZ[i]); pop(b, bv); b.scale.y = h * bv + 0.001; });
    pop(lb2, S(lt(3), lt(3) + 0.6, u)); const fail = S(tFail, tFail + 0.4, u);
    tint(lb1, colLerp(C.violet, C.red, fail), 0.45 + fail * 0.3); tint(lb2, colLerp(C.violet, C.teal, fail), 0.5);
    camKeys(u, [[0, V(-1.5, 10, 14), V(-1, 0.5, 0)], [lt(2), V(2, 9.5, 15), V(-0.5, 0.5, 0), 3]
    ]);
    const mode = u < tLC ? "round robin: 1, 2, 3, 4, 1, …" : u < tH ? "least connections: pick the emptiest" : "hash(user) → same server";
    label(mode, V(-3, 3.0, 0), "code " + (u < tLC ? "" : u < tH ? "amber" : "teal"), S(t0, t0 + 0.6, u) * (1 - S(tFail, tFail + 0.4, u)));
    SZ.forEach((z, i) => label(`S${i + 1}`, V(5.3, 1.0, z + 0.4), "small", S(0.4, 1.2, u)));
    SZ.forEach((z, i) => label(String(BASE[i] + arrived[i]), V(4.5, 2.2 + (BASE[i] + arrived[i]) * 0.3, z + 0.3), "num s amber", bv));
    label(fail > 0.5 ? "LB 1 down" : "LB 1", V(-3, 0.3, 2.3), "small " + (fail > 0.5 ? "red" : "violet"), S(0.4, 1.2, u));
    label(fail > 0.5 ? "LB 2 takes over" : "LB 2 standby", V(-3, 1.6, -2.3), "small " + (fail > 0.5 ? "teal" : "dim"), S(lt(3), lt(3) + 0.6, u));
    keyTag("The balancer itself must be redundant", S(tFail + 0.6, tFail + 1.4, u), "amber");
  } };
})();

// 3 · Caching
SC[3] = (() => {
  const g = new THREE.Group();
  const U = V(-7.5, 0, 0), A = V(-3, 0, 0), CC = V(1.8, 0.8, -2.4), D = V(6.2, 0, 1.2);
  const us = user(C.blue); us.position.copy(U); g.add(us);
  const app = server(C.glass); app.position.copy(A); g.add(app);
  const cache = glassBox(3.2, 1.6, 1.6, C.amber, 0.1); cache.position.copy(CC); g.add(cache);
  const cells = [-1, 0, 1].map((dx) => { const c = cell(C.amber, 0.75, 0.75, 0.75, 0.5); at(c, CC.x + dx * 0.95, CC.y, CC.z); g.add(c); return c; });
  const db = dbCyl(C.blue, 0.95, 1.7); db.position.copy(D); g.add(db);
  const pk0 = mkPool(g, 5), pk1 = mkPool(g, 5, C.teal), hit = packet(C.teal), miss = packet(C.amber); g.add(hit, miss);
  const pU = V(-7.5, 1.1, 0), pA = V(-3, 1.1, 0), pC = V(CC.x - 1.2, 1.0, CC.z + 0.9), pD = V(6.2, 1.9, 1.2);
  return { group: g, update(u, lt) {
    flow(pk0, u, { t0: lt(0) + 0.8, gap: 0.6, dur: 2.4, t1: lt(1) + 0.3, path: (e, k) => poly([pU, pA, pD, pA, pU], k) });
    const cv = S(lt(1) + 0.4, lt(1) + 1.2, u); setOpacity(cache, cv); cells.forEach((c, i) => pop(c, S(lt(1) + 0.8 + i * 0.25, lt(1) + 1.3 + i * 0.25, u)));
    flow(pk1, u, { t0: lt(1) + 1.8, gap: 0.55, dur: 1.5, t1: lt(2) - 0.3, path: (e, k) => poly([pU, pA, pC, pA, pU], k) });
    const th = lt(2) + 0.2, tm = lt(2) + 2.4;
    const rh = legs(u, th, [[1.6, pU, pA, pC, pA, pU]]); place(hit, rh);
    const rm = legs(u, tm, [[3.2, pU, pA, pC, pA, pD, pA, pU]]); place(miss, rm);
    tint(db, colLerp(C.blue, C.amber, win(lt(0) + 1.5, lt(1) + 0.8, u) * 0.8), 0.4);
    const stale = S(lt(3) + 0.6, lt(3) + 1.2, u); tint(cells[2], colLerp(C.amber, C.red, stale), 0.5);
    camKeys(u, [[0, V(-0.5, 8.5, 15.5), V(-0.3, 0.6, -0.2)], [lt(2), V(0.5, 7.5, 14.5), V(0, 0.8, -0.4), 3]]);
    fx("zap", pC, u, th + 0.75, { to: pA, pal: "elec" });                 // cache hit: the fast path back to the app
    label("app", V(-3, 2.3, 0), "small", S(0.4, 1.2, u)); label("database", V(6.2, 2.4, 1.2), "small blue", S(0.4, 1.2, u));
    label("busy: every read hits disk", V(6.2, 3.0, 1.2), "small amber", win(lt(0) + 2, lt(1) + 0.8, u));
    label("cache · in memory", V(CC.x, 2.7, CC.z), "tag amber", cv);
    ["user:42", "feed:7", stale > 0.5 ? "price $12" : "price $12"].forEach((s, i) => label(s, V(CC.x + (i - 1) * 1.05, CC.y + 0.85, CC.z), "small " + (i === 2 && stale > 0.5 ? "red" : ""), cv));
    label("hit · 1 ms", V(CC.x, 3.5, CC.z), "code teal", win(th + 0.5, tm, u));
    label("miss · 50 ms", V(6.2, 3.0, 1.2), "code amber", win(tm + 1.2, lt(3) + 0.3, u));
    label("database now: price $15", V(6.2, 3.0, 1.2), "code teal", S(lt(3) + 0.4, lt(3) + 1, u));
    label("cache still says $12 · stale", V(CC.x, 3.5, CC.z), "tag red", S(lt(3) + 1, lt(3) + 1.6, u));
    keyTag("Stale data · invalidation is hard", S(lt(3) + 2.4, lt(3) + 3.2, u), "amber");
  } };
})();

// 4 · Cache strategies
SC[4] = (() => {
  const g = new THREE.Group();
  const app = server(C.glass); at(app, -6, 0, 0); g.add(app);
  const cache = glassBox(3.8, 1.3, 1.6, C.amber, 0.1); at(cache, 0, 0.65, 0); g.add(cache);
  const db = dbCyl(C.blue, 0.95, 1.7); at(db, 6, 0, 0); g.add(db);
  const SX = [-1.35, -0.45, 0.45, 1.35]; const slots = SX.map((x) => { const c = cell(C.teal, 0.68, 0.68, 0.68, 0.5); at(c, x, 0.65, 0); g.add(c); return c; });
  const p1 = packet(C.amber), p2 = packet(C.amber), p3 = packet(C.teal), pE = packet(C.violet); g.add(p1, p2, p3, pE);
  const pA = V(-6, 1.2, 0), cL = V(-2.1, 0.9, 0), over = V(0, 3.0, 0), pD = V(6, 2.0, 0), sl = (i) => V(SX[i], 1.4, 0);
  return { group: g, update(u, lt) {
    const tA = lt(0) + 2.2, tB = lt(1) + 0.3, tC = lt(2) + 0.3, tD = lt(3) + 0.3;
    const ph = u < tB - 0.3 ? 0 : u < tC - 0.3 ? 1 : u < tD - 0.3 ? 2 : 3;
    let r1 = null, r2 = null, r3 = null;
    if (ph === 0) r1 = legs(u, tA, [[0.9, pA, cL], [0.6, cL, pA], [1.4, pA, V(-3, 2.6, 0), over, pD], [1.4, pD, over, V(-3, 2.6, 0), pA], [0.9, pA, cL, sl(0)]]);
    if (ph === 1) { r1 = legs(u, tB, [[1.2, pA, cL, sl(3)]]); r2 = legs(u, tB, [[1.4, pA, V(-3, 2.6, 0), over, pD]]); r3 = legs(u, tB + 1.6, [[1.2, pD, over, V(-3, 2.6, 0), pA]]); }
    if (ph === 2) { r1 = legs(u, tC, [[0.9, pA, cL, sl(1)]]); r3 = legs(u, tC + 0.9, [[0.6, sl(1), cL, pA]]); r2 = legs(u, tC + 1.6, [[0.9, pA, cL, sl(2)]]); }
    place(p1, r1); place(p2, r2); place(p3, r3);
    const crash = S(tC + 3.4, tC + 3.8, u) * (ph === 2 ? 1 : 0);
    tint(cache, colLerp(C.amber, C.red, crash));
    // slot contents per phase: [key, colour, visible, y-drop]
    let ST;
    if (ph === 0) ST = [["user:42", C.teal, S(tA + 5.0, tA + 5.3, u), 0], ["feed:7", C.teal, 1, 0], ["top10", C.teal, 1, 0], ["", C.teal, 0, 0]];
    else if (ph === 1) ST = [["user:42", C.teal, 1, 0], ["feed:7", C.teal, 1, 0], ["top10", C.teal, 1, 0], ["cart:9", C.teal, S(tB + 1.1, tB + 1.3, u), 0]];
    else if (ph === 2) { const d1 = S(tC + 0.9, tC + 1.1, u), d2 = S(tC + 2.5, tC + 2.7, u), fall = S(tC + 3.6, tC + 4.6, u);
      ST = [["user:42", C.teal, 1, 0], ["feed:7*", colLerp(C.teal, crash > 0.5 ? C.red : C.amber, d1), 1 - fall * 0.999, fall], ["top10*", colLerp(C.teal, crash > 0.5 ? C.red : C.amber, d2), 1 - fall * 0.999, fall], ["cart:9", C.teal, 1, 0]]; }
    else { const out = S(tD + 1.0, tD + 2.0, u), inn = S(tD + 1.9, tD + 2.3, u);
      ST = [["A", C.violet, 1, 0], [inn > 0.5 ? "E" : "B", inn > 0.5 ? C.violet : colLerp(C.violet, C.red, out), inn > 0.5 ? inn : 1 - out * 0.999, inn > 0.5 ? 0 : out], ["C", C.violet, 1, 0], ["D", C.violet, 1, 0]]; }
    slots.forEach((c, i) => { pop(c, ST[i][2] > 0.01 ? Math.max(0.01, ST[i][2]) : 0); c.position.y = 0.65 - ST[i][3] * 1.6; c.position.z = ST[i][3] * 1.8; tint(c, ST[i][1] instanceof THREE.Color ? ST[i][1] : new THREE.Color(ST[i][1]), 0.5); });
    const re = legs(u, tD + 0.8, [[1.2, pA, cL, sl(1)]]); place(pE, re && re.k < 0.98 ? re : null);
    camKeys(u, [[0, V(0, 7.5, 15), V(0, 1, 0)], [lt(2), V(1.5, 7, 13.5), V(0.3, 1, 0), 3]], 0.7);
    fx("boom", V(0, 0.9, 0.3), u, tC + 3.4, { size: 1.2 });               // write-back: the cache crashes with unsaved writes
    fx("poof", V(SX[1], 0.4, 0.5), u, tD + 1.15, { size: 1.2 });          // LRU evicts the least recently used key
    label("app", V(-6, 2.3, 0), "small", S(0.4, 1.2, u)); label("cache", V(0, 1.75, -0.9), "small amber", S(0.4, 1.2, u)); label("database", V(6, 2.4, 0), "small blue", S(0.4, 1.2, u));
    const MODE = [["cache-aside: app checks cache, loads on miss", "teal"], ["write-through: cache + database together", "teal"], ["write-back: cache now, database later", "amber"], ["evict when full: LRU · LFU", "violet"]];
    label(MODE[ph][0], V(0, 4.2, 0), "code " + MODE[ph][1], S(lt(0) + 1.2, lt(0) + 2, u));
    slots.forEach((c, i) => label(ST[i][0], V(SX[i], -0.15, 1.1), "small", ST[i][2] > 0.5 && ST[i][0] ? ST[i][2] : 0));
    label("miss", V(-1.9, 2.0, 0), "small red", ph === 0 ? win(tA + 0.8, tA + 1.8, u) : 0);
    label("both written · safe, slower writes", V(3, 3.2, 0), "small teal", ph === 1 ? S(tB + 1.4, tB + 2, u) : 0);
    label("ack at once · * = not yet in the database", V(0, -1.0, 1.4), "small amber", ph === 2 ? win(tC + 1.3, tC + 3.5, u) : 0);
    label("crash: unsaved writes lost", V(0, 2.6, 1.2), "tag red", ph === 2 ? crash : 0);
    if (ph === 3) { const ages = ["2 s ago", "40 s ago", "5 s ago", "9 s ago"]; ages.forEach((a, i) => label(i === 1 && u > tD + 1.9 ? "now" : a, V(SX[i], -0.7, 1.3), "small " + (i === 1 && u < tD + 1.9 ? "red" : "dim"), S(tD, tD + 0.6, u)));
      label("least recently used → out", V(-0.45, 2.4, 1.6), "small red", win(tD + 0.9, tD + 3.2, u)); }
    keyTag("Write-back is fast · a crash loses data", S(lt(2) + 4.2, lt(2) + 5, u), "amber");
  } };
})();

// 5 · CDN: a globe with an origin and edge servers
SC[5] = (() => {
  const g = new THREE.Group(); const R = 2.7, GC = V(0, 3.0, 0);
  const dir = (lat, lon) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return V(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)); };
  const onG = (d, h = 0) => d.clone().multiplyScalar(R + h).add(GC);
  const garc = (a, b, k, h) => { const ang = a.angleTo(b), s = Math.sin(ang); const d = s < 1e-4 ? a.clone() : a.clone().multiplyScalar(Math.sin((1 - k) * ang) / s).add(b.clone().multiplyScalar(Math.sin(k * ang) / s)); return onG(d.normalize(), 0.18 + h * Math.sin(Math.PI * k)); };
  const globe = sph(R, mat(0x16344a, { e: 0x0c2233, ei: 0.5, r: 0.7 })); globe.position.copy(GC); g.add(globe);
  const lm = new THREE.LineBasicMaterial({ color: C.glass, transparent: true, opacity: 0.22 });
  for (let la = -60; la <= 60; la += 30) { const pts = []; for (let lo = 0; lo <= 360; lo += 6) pts.push(onG(dir(la, lo), 0.01)); g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lm)); }
  for (let lo = 0; lo < 180; lo += 30) { const pts = []; for (let la = 0; la <= 360; la += 6) pts.push(onG(dir(la, lo), 0.01)); g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lm)); }
  const O = dir(35, -55); const origin = cell(C.violet, 0.55, 0.55, 0.55, 0.7); origin.position.copy(onG(O, 0.25)); g.add(origin);
  const ED = [[-22, 36], [42, 8], [-5, -25], [22, 52], [-45, -12], [55, -32]].map(([a, b]) => dir(a, b));
  const edges = ED.map((d) => { const c = cell(C.amber, 0.38, 0.38, 0.38, 0.7); c.position.copy(onG(d, 0.2)); g.add(c); return c; });
  const UD = [[-30, 52], [48, 22], [-12, -38], [12, 64], [-48, 5]].map(([a, b]) => dir(a, b));
  UD.forEach((d) => { const s = sph(0.15, glow(C.blue, 1.2)); s.position.copy(onG(d, 0.12)); g.add(s); });
  const near = UD.map((d) => ED.reduce((bi, e, i) => (d.angleTo(e) < d.angleTo(ED[bi]) ? i : bi), 0));
  const pk0 = mkPool(g, 6, C.amber, 0.2), cp = mkPool(g, 6, C.teal, 0.2), far = packet(C.red, 0.24), nearP = packet(C.teal, 0.24), pk2 = mkPool(g, 6, C.teal, 0.2), pg = mkPool(g, 6, C.violet, 0.2);
  g.add(far, nearP);
  return { group: g, update(u, lt) {
    globe.rotation.y = u * 0.02;
    flow(pk0, u, { t0: 0.8, gap: 0.5, dur: 2.2, t1: lt(1) + 0.5, path: (e, k) => garc(UD[e % 5], O, k, 1.4) });
    edges.forEach((c, i) => pop(c, S(lt(1) + 0.4 + i * 0.2, lt(1) + 0.8 + i * 0.2, u)));
    cp.forEach((p, i) => place(p, legs(u, lt(1) + 0.8 + i * 0.2, [[1.4, O]]) && { p: garc(O, ED[i], clamp((u - lt(1) - 0.8 - i * 0.2) / 1.4), 1.0) }));
    const tF = lt(2) + 0.3, tN = lt(2) + (lt(3) - lt(2)) * 0.55;
    place(far, u >= tF && u < tF + 2.2 ? { p: garc(UD[0], O, ease((u - tF) / 2.2), 1.6) } : null);
    place(nearP, u >= tN && u < tN + 0.6 ? { p: garc(UD[0], ED[near[0]], ease((u - tN) / 0.6), 0.25) } : null);
    flow(pk2, u, { t0: tN + 1, gap: 0.45, dur: 0.7, path: (e, k) => garc(UD[e % 5], ED[near[e % 5]], k, 0.25) });
    const tP = lt(3) + 1.2; const purged = (i) => S(tP + 0.8 + i * 0.7, tP + 1.0 + i * 0.7, u);
    pg.forEach((p, i) => place(p, u >= tP + i * 0.7 - 0.0 && u < tP + 0.8 + i * 0.7 ? { p: garc(O, ED[i], (u - tP - i * 0.7) / 0.8, 0.8) } : null));
    edges.forEach((c, i) => tint(c, colLerp(C.amber, C.teal, u > tP ? purged(i) : 0), 0.7));
    camKeys(u, [[0, V(0, 4.6, 15.5), V(0, 2.6, 0)], [lt(2), V(3, 5, 14.5), V(0.4, 2.6, 0), 3], [lt(3), V(-3, 5.5, 15), V(-0.3, 2.7, 0), 3]], 0.6);
    label("origin", onG(O, 0.95), "tag violet", S(0.5, 1.3, u));
    label("you", onG(UD[0], 0.6), "small blue", S(0.5, 1.3, u));
    label("edge servers", onG(ED[1], 0.85), "small amber", S(lt(1) + 1.2, lt(1) + 2, u));
    label("across the world · 200 ms", V(-4.2, 6.4, 0), "code red", win(tF + 1.6, lt(3) + 0.2, u));
    label("nearest edge · 20 ms", onG(UD[0], 1.3).add(V(1.2, -0.6, 0)), "code teal", win(tN + 0.5, lt(3) + 0.2, u));
    label("new version: purge every edge…", onG(O, 0.95).add(V(0, 0.7, 0)), "code amber", S(lt(3) + 1, lt(3) + 1.6, u));
    keyTag("Cost · purge delay", S(lt(3) + 3, lt(3) + 3.8, u), "amber");
  } };
})();

// 6 · SQL vs NoSQL
SC[6] = (() => {
  const g = new THREE.Group();
  const mkTable = (x, rows, cols, color) => { const t = new THREE.Group(); const cs = [];
    for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) { const col = r === 0 ? C.violet : color; const b = box(0.78, 0.34, 0.14, mat(col, { e: col, ei: r === 0 ? 0.55 : 0.3 }), 0.04); at(b, x + (c - (cols - 1) / 2) * 0.84, 0.5 + (rows - r) * 0.42, 0); t.add(b); cs.push(b); }
    g.add(t); return t; };
  const tU = mkTable(-6.4, 4, 3, C.blue), tO = mkTable(-2.6, 4, 3, C.blue);
  const joins = [[0, 1], [1, 0], [2, 3], [3, 2]].map(([a, b]) => { const r = rod(C.teal, 0.03, 1); r.userData.set(V(-5.1, 0.5 + (3 - a) * 0.42, 0.1), V(-3.9, 0.5 + (3 - b) * 0.42, 0.1)); g.add(r); return r; });
  // NoSQL shapes on the right
  const kv = new THREE.Group(); for (let i = 0; i < 3; i++) { kv.add(at(cell(C.amber, 0.42, 0.42, 0.42), -0.5, 0.25, (i - 1) * 0.6)); kv.add(at(cell(C.blue, 0.9, 0.42, 0.42), 0.35, 0.25, (i - 1) * 0.6)); } at(kv, 3.0, 0, -1.6);
  const doc = new THREE.Group(); for (let i = 0; i < 3; i++) { doc.add(at(box(1.4, 0.1, 1.0, mat(C.teal, { e: C.teal, ei: 0.4 }), 0.03), i * 0.12, 0.1 + i * 0.3, -i * 0.12)); doc.add(at(cell(C.violet, 0.35, 0.2, 0.3), 0.3 + i * 0.12, 0.25 + i * 0.3, -i * 0.12)); } at(doc, 6.4, 0, -1.6);
  const wide = new THREE.Group(); [2, 5, 3].forEach((n, r) => { for (let c = 0; c < n; c++) wide.add(at(cell(C.pink, 0.32, 0.32, 0.32), -0.9 + c * 0.42, 0.2, (r - 1) * 0.55)); }); at(wide, 3.2, 0, 1.9);
  const graph = new THREE.Group(); const GP = [V(-0.8, 0.4, -0.5), V(0.5, 0.4, -0.7), V(0, 0.4, 0.4), V(1.0, 0.4, 0.6), V(-0.9, 0.4, 0.7)];
  GP.forEach((p) => graph.add(at(sph(0.2, mat(C.green, { e: C.green, ei: 0.5 })), p.x, p.y, p.z))); [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4]].forEach(([a, b]) => { const r = rod(C.grey, 0.03, 0.4); r.userData.set(GP[a], GP[b]); graph.add(r); }); at(graph, 6.5, 0, 1.9);
  const shapes = [kv, doc, wide, graph];
  const nodes = [2.5, 4.9, 7.3].map((x) => { const s = server(C.teal, 0.8, 1.2, 0.8); at(s, x, 0, -4.4); g.add(s); return s; });
  g.add(...shapes);
  return { group: g, update(u, lt) {
    [tU, tO].forEach((t, i) => pop(t, S(0.4 + i * 0.3, 1.2 + i * 0.3, u)));
    joins.forEach((r, i) => setOpacity(r, S(lt(1) + 0.6 + i * 0.2, lt(1) + 1 + i * 0.2, u)));
    shapes.forEach((s, i) => pop(s, S(lt(2) + 1 + i * 0.7, lt(2) + 1.5 + i * 0.7, u)));
    nodes.forEach((s, i) => pop(s, S(lt(3) + 0.3 + i * 0.25, lt(3) + 0.8 + i * 0.25, u)));
    camKeys(u, [[0, V(-2.5, 6.2, 13.5), V(-3.6, 1.5, 0)], [lt(2), V(2, 8.5, 15.5), V(1.2, 0.9, 0), 3]]);
    label("SQL", V(-4.5, 3.4, 0), "tag violet", S(0.4, 1.2, u)); label("NoSQL", V(4.8, 3.4, -1), "tag blue", S(lt(2), lt(2) + 0.8, u) * (1 - S(lt(3) + 0.2, lt(3) + 0.7, u)));
    label("users", V(-6.4, 2.85, 0), "small", S(0.6, 1.4, u)); label("orders", V(-2.6, 2.85, 0), "small", S(0.9, 1.7, u));
    label("JOIN", V(-4.5, 0.3, 0.4), "small teal", S(lt(1) + 1, lt(1) + 1.6, u));
    label("ACID: all or nothing", V(-4.5, -0.4, 0.6), "tag teal", S(lt(1) + 2, lt(1) + 2.8, u));
    ["key-value", "document", "wide-column", "graph"].forEach((s, i) => label(s, shapes[i].position.clone().add(V(0, 1.3, 0)), "small", S(lt(2) + 1.3 + i * 0.7, lt(2) + 1.8 + i * 0.7, u) * (1 - S(lt(3) + 0.2, lt(3) + 0.7, u))));
    label("scale out: add machines", V(4.9, 2.9, -4.4), "small teal", S(lt(3) + 1, lt(3) + 1.6, u));
    keyTag("NoSQL scales out · weaker joins and consistency", S(lt(3) + 2.4, lt(3) + 3.2, u), "amber");
  } };
})();

// 7 · Database indexing: full scan vs B-tree
SC[7] = (() => {
  const g = new THREE.Group(); const KEYS = [3, 8, 12, 19, 24, 31, 37, 42, 50, 58, 63, 71];
  const rx = (i) => -7.15 + i * 1.3;
  const rows = KEYS.map((k, i) => { const b = box(1.1, 0.3, 1.4, mat(C.blue, { e: C.blue, ei: 0.35 }), 0.05); at(b, rx(i), 0.15, 2.6); g.add(b); return b; });
  const scan = glassBox(1.3, 0.9, 1.7, C.white, 0.08); g.add(scan);
  const RT = V(0, 6.0, -1.5), CH = [V(-5.2, 3.8, -0.6), V(0, 3.8, -0.6), V(5.2, 3.8, -0.6)];
  const root = box(2.6, 0.6, 0.8, mat(C.violet, { e: C.violet, ei: 0.45 }), 0.1); root.position.copy(RT); g.add(root);
  const kids = CH.map((p) => { const b = box(2.6, 0.55, 0.8, mat(C.violet, { e: C.violet, ei: 0.4 }), 0.1); b.position.copy(p); g.add(b); return b; });
  const tree = new THREE.Group(); g.add(tree);
  CH.forEach((p) => { const r = rod(C.grey, 0.03, 0.4); r.userData.set(RT.clone().add(V(0, -0.3, 0)), p.clone().add(V(0, 0.28, 0))); tree.add(r); });
  KEYS.forEach((k, i) => { const r = rod(C.dim, 0.02, 0.3); r.userData.set(CH[Math.floor(i / 4)].clone().add(V(0, -0.28, 0)), V(rx(i), 0.32, 2.6)); tree.add(r); });
  const tok = sph(0.25, glow(C.amber, 1.4)); g.add(tok); const wr = packet(C.amber); g.add(wr);
  return { group: g, update(u, lt) {
    const s0 = lt(0) + 1.4, s1 = lt(1) - 0.3; const xs = clamp((u - s0) / (s1 - s0)) * 11.999;
    scan.position.set(rx(Math.floor(xs)), 0.45, 2.6); setOpacity(scan, win(s0 - 0.3, s1 + 0.4, u));
    const read = u < s0 ? 0 : Math.floor(xs) + 1;
    const tv = S(lt(1) + 0.2, lt(1) + 1, u); pop(root, tv); kids.forEach((k) => pop(k, tv)); setOpacity(tree, tv);
    const tL = lt(1) + 1.4; const r = legs(u, tL, [[0.6, RT.clone().add(V(0, 0.7, 0))], [0.9, RT.clone().add(V(0, 0.7, 0)), CH[2].clone().add(V(0, 0.65, 0))], [1.0, CH[2].clone().add(V(0, 0.65, 0)), V(rx(9), 0.75, 2.6)], [9, V(rx(9), 0.75, 2.6)]]);
    place(tok, r && u < lt(3) ? r : null); const hops = r ? Math.min(3, r.i + (r.k > 0.9 ? 1 : 0)) : 0;
    const found = S(tL + 2.4, tL + 2.8, u) * (1 - S(lt(3), lt(3) + 0.5, u));
    const tw = lt(3) + 0.8; const w = legs(u, tw, [[1.0, V(-9.5, 1.5, 2.6), V(rx(7), 0.7, 2.6)], [0.8, V(rx(7), 0.7, 2.6), CH[1].clone().add(V(0, 0.6, 0))]]); place(wr, w);
    const wf = win(tw + 0.9, tw + 3.6, u), wk = win(tw + 1.8, tw + 3.8, u);
    rows.forEach((b, i) => tint(b, i === 9 ? colLerp(C.blue, C.teal, found) : i === 7 ? colLerp(C.blue, C.amber, wf) : colLerp(C.blue, C.amber, u >= s0 && u < s1 + 0.3 && i === Math.floor(xs) ? 1 : 0), 0.35));
    tint(kids[1], colLerp(C.violet, C.amber, wk), 0.45);
    camKeys(u, [[0, V(0, 5.5, 15), V(0, 1.2, 1.5)], [lt(1), V(1.5, 8, 16.5), V(0.5, 2.8, 0), 3]]);
    KEYS.forEach((k, i) => label(String(k), V(rx(i), 0.15, 3.35), "num s", S(0.3, 1.2, u)));
    label("find id = 58", V(-4.5, 2.2, 2.6), "tag", S(lt(0) + 0.8, lt(0) + 1.6, u) * (1 - S(lt(1), lt(1) + 0.5, u)));
    label(`full scan · rows read: ${read}`, V(-4.5, 1.55, 2.6), "code red", win(s0, lt(1) + 0.6, u));
    label("24 · 50", RT.clone().add(V(0, 0, 0.45)), "num s", tv); ["3 · 8 · 12 · 19", "24 · 31 · 37 · 42", "50 · 58 · 63 · 71"].forEach((s, i) => label(s, CH[i].clone().add(V(0, 0, 0.45)), "num s", tv));
    label("B-tree index", RT.clone().add(V(0, 0.9, 0)), "tag violet", tv);
    label(`hops: ${hops}`, V(8.2, 5.2, -0.6), "code teal", r && u < lt(3) ? 1 : 0);
    label("1,000,000 rows ≈ 3 levels (fan-out ~100)", V(0, 7.6, -1.5), "code teal", win(lt(2), lt(3) + 0.3, u));
    label("write → row + index", V(rx(7), 1.6, 3.2), "tag amber", win(tw + 1, tw + 4.5, u));
    keyTag("Faster reads · slower writes · more storage", S(lt(3) + 2.8, lt(3) + 3.6, u), "amber");
  } };
})();

// 8 · Replication: leader and followers
SC[8] = (() => {
  const g = new THREE.Group(); const L0 = V(-3, 0, 0); const FZ = [-3.2, 0, 3.2];
  const lead = dbCyl(C.teal, 0.9, 1.6); lead.position.copy(L0); g.add(lead);
  const fol = FZ.map((z) => { const d = dbCyl(C.blue, 0.8, 1.4); at(d, 3.5, 0, z); g.add(d); return d; });
  const wu = user(C.amber); at(wu, -8, 0, 0); g.add(wu);
  FZ.forEach((z) => { const m = user(C.blue); at(m, 7.2, 0, z); g.add(m); });
  const wP = mkPool(g, 4), rp = FZ.map(() => mkPool(g, 4, C.violet, 0.22)), rd = FZ.map(() => mkPool(g, 4, C.blue, 0.22));
  const w3 = packet(C.amber), r30 = packet(C.violet, 0.22), r32 = packet(C.violet, 0.22), q3 = packet(C.blue); g.add(w3, r30, r32, q3);
  return { group: g, update(u, lt) {
    const tf = lt(2) + 0.5, T3 = lt(3) + 0.3; const dead = S(tf, tf + 0.5, u), mv = S(tf + 0.9, tf + 2.1, u);
    const Fp = FZ.map((z, i) => (i === 1 ? V(3.5, 0, 0).lerp(L0, mv) : V(3.5, 0, z)));
    fol[1].position.copy(Fp[1]); tint(fol[1], colLerp(C.blue, C.teal, mv), 0.4);
    tint(lead, colLerp(C.teal, C.red, dead), 0.4); lead.position.set(L0.x, -1.4 * S(tf + 0.6, tf + 1.6, u), L0.z - 4.5 * S(tf + 0.6, tf + 1.6, u)); setOpacity(lead, 1 - 0.85 * S(tf + 0.6, tf + 1.6, u));
    const LT = V(-3, 1.8, 0);
    flow(wP, u, { t0: lt(1) + 0.2, gap: 1.3, dur: 1.0, t1: tf - 0.8, path: (e, k) => lineV(V(-8, 1.1, 0), LT, k) });
    rp.forEach((pool, i) => flow(pool, u, { t0: lt(1) + 1.2 + i * 0.15, gap: 1.3, dur: 0.9 + i * 0.15, t1: tf - 0.4, path: (e, k) => lineV(LT, V(3.5, 1.6, FZ[i]), k) }));
    rd.forEach((pool, i) => flow(pool, u, { t0: lt(1) + 0.8 + i * 0.4, gap: 1.6, dur: 1.6, t1: tf, path: (e, k) => poly([V(7.2, 1.1, FZ[i]), V(3.5, 1.6, FZ[i]), V(7.2, 1.1, FZ[i])], k) }));
    // the lag example on the new leader
    place(w3, legs(u, T3, [[1.0, V(-8, 1.1, 0), LT]]));
    place(r30, legs(u, T3 + 1.0, [[0.8, LT, V(3.5, 1.6, -3.2)]]));
    place(r32, legs(u, T3 + 1.0, [[3.4, LT, V(3.5, 1.6, 3.2)]]));
    place(q3, legs(u, T3 + 1.6, [[1.4, V(7.2, 1.1, 3.2), V(3.5, 1.6, 3.2), V(7.2, 1.1, 3.2)]]));
    camKeys(u, [[0, V(0.3, 10.5, 16.5), V(0.3, 0.4, 0)]]);
    fx("boom", V(-3, 1.0, 0), u, tf, { size: 1.1 });                     // the leader dies
    label(mv > 0.5 ? "old leader · down" : "leader · writes", V(-3, 2.8, 0).add(V(0, 0, -4.5 * S(tf + 0.6, tf + 1.6, u))), "tag " + (dead > 0.5 ? "red" : "teal"), S(0.4, 1.2, u) * (1 - S(tf + 2.5, tf + 3.2, u)));
    label("new leader", Fp[1].clone().add(V(0, 2.6, 0)), "tag teal", S(tf + 1.8, tf + 2.4, u));
    label("followers · reads", V(3.5, 2.6, -3.2), "small blue", S(0.6, 1.4, u));
    const v = (has) => (u > T3 && has ? "x = 2" : "x = 1");
    const show3 = S(lt(3), lt(3) + 0.5, u);
    label(v(u > T3 + 1.0), Fp[1].clone().add(V(0, 2.0, 0.9)), "code teal", show3);
    label(v(u > T3 + 1.8), V(3.5, 1.9, -2.2), "code", show3);
    label(v(u > T3 + 4.4), V(3.5, 1.9, 4.2), "code " + (u > T3 + 4.4 ? "" : "amber"), show3);
    label("read → x = 1 · stale", V(6.2, 2.9, 3.2), "tag red", win(T3 + 2.3, T3 + 5.5, u));
    keyTag("Replication lag → stale reads", S(T3 + 3, T3 + 3.8, u), "amber");
  } };
})();
function lineV(a, b, k) { return a.clone().lerp(b, clamp(k)); }

// 9 · Sharding
SC[9] = (() => {
  const g = new THREE.Group();
  const big = dbCyl(C.blue, 1.7, 3.2); g.add(big);
  const SX = [-4.6, 0, 4.6]; const sh = SX.map(() => { const d = dbCyl(C.blue, 1.1, 2.0); g.add(d); return d; });
  const router = lbBox(); at(router, 0, 0.45, 4.6); g.add(router);
  const NM = ["Ana", "Kim", "Zoe", "Ben", "Omar", "Raj", "Eve", "Lia", "Tom", "Dev", "Mia", "Sam"];
  const shardOf = (n) => { const c = n[0]; return c <= "H" ? 0 : c <= "P" ? 1 : 2; };
  const pk = mkPool(g, 6), fan = [0, 1, 2].map(() => packet(C.violet)), hot = mkPool(g, 10, C.red, 0.24); g.add(...fan);
  return { group: g, update(u, lt) {
    const sp = S(lt(1) + 0.3, lt(1) + 1.8, u); pop(big, 1 - sp); tint(big, colLerp(C.blue, C.red, win(lt(0) + 1.5, lt(1) + 1, u)), 0.45);
    sh.forEach((d, i) => { d.position.set(SX[i] * sp, 0, 0); pop(d, sp); });
    const hotK = S(lt(3) + 3.0, lt(3) + 3.6, u); tint(sh[2], colLerp(C.blue, C.red, hotK), 0.4);
    pop(router, S(lt(1) + 1.4, lt(1) + 2, u));
    flow(pk, u, { t0: lt(1) + 2, gap: 0.6, dur: 1.3, t1: lt(3), path: (e, k) => lineV(V(0, 1.0, 4.6), V(SX[shardOf(NM[e % 12])], 2.3, 0.6), k),
      each: (p, e) => label(NM[e % 12], p.position.clone().add(V(0, 0.45, 0)), "small", 1) });
    fan.forEach((p, i) => place(p, legs(u, lt(3) + 0.8, [[1.2, V(0, 1.0, 4.6), V(SX[i], 2.3, 0.6)]])));
    flow(hot, u, { t0: lt(3) + 2.6, gap: 0.16, dur: 1.2, path: (e, k) => lineV(V(0, 1.0, 4.6), V(SX[2] + ((e % 3) - 1) * 0.3, 2.3, 0.6), k) });
    camKeys(u, [[0, V(0, 6.5, 13), V(0, 1.6, 0)], [lt(1), V(0, 9.5, 15), V(0, 0.8, 1.2), 3]]);
    fx("fire", V(SX[2], 0.3, 1.2), u, lt(3) + 3.0, { until: lt(4) - 0.6, w: 30 });   // one hot key melts one shard
    label("one machine · full", V(0, 4.0, 0), "tag red", win(lt(0) + 1.5, lt(1) + 0.8, u));
    ["A–H", "I–P", "Q–Z"].forEach((s, i) => label(`shard ${i + 1} · ${s}`, V(SX[i], 2.8, 0), "tag " + (i === 2 && hotK > 0.5 ? "red" : "blue"), S(lt(1) + 1.6, lt(1) + 2.2, u)));
    ["1/3 of data", "1/3 of load", "1/3 of data"].forEach((s, i) => label(i === 1 ? "each: 1/3 of data · 1/3 of load" : "", V(SX[i], -0.5, 1.4), "small teal", i === 1 ? win(lt(2), lt(3) + 0.5, u) : 0));
    label("router: by first letter", V(2.9, 0.5, 4.6), "small violet", S(lt(1) + 1.6, lt(1) + 2.2, u));
    label("cross-shard query: ask everyone", V(-3.4, 1.5, 4.0), "code amber", win(lt(3) + 0.8, lt(3) + 3.2, u));
    label("hot key: one celebrity, one shard", V(4.6, -0.4, 1.8), "tag red", S(lt(3) + 3.2, lt(3) + 3.8, u));
    keyTag("Cross-shard queries · resharding · hot keys", S(lt(3) + 4, lt(3) + 4.8, u), "amber");
  } };
})();

// 10 · Consistent hashing: the ring
SC[10] = (() => {
  const g = new THREE.Group(); const R = 4.3;
  const rp = (a, y = 0.3, r = R) => { const t = a * Math.PI / 180; return V(Math.sin(t) * r, y, -Math.cos(t) * r); };
  const rg = ring(R, C.glass, 0.05); rg.position.y = 0.3; g.add(rg);
  const SCOL = [C.teal, C.violet, C.amber, C.pink]; const SN = ["A", "B", "C", "D"];
  const MAIN = [20, 140, 260, 200]; const VN = [[110, 230], [290, 60], [340, 170], [80, 315]];
  const srv = MAIN.map((a, i) => { const b = cell(SCOL[i], 0.9, 0.9, 0.9, 0.55); b.position.copy(rp(a, 0.5)); g.add(b); return b; });
  const vn = VN.map((as, i) => as.map((a) => { const b = cell(SCOL[i], 0.5, 0.5, 0.5, 0.55); b.position.copy(rp(a, 0.35)); g.add(b); return b; }));
  const KA = [5, 35, 62, 95, 118, 160, 185, 215, 240, 280, 310, 340];
  const keys = KA.map((a) => { const s = sph(0.22, mat(C.grey, { e: C.grey, ei: 0.5 })); s.position.copy(rp(a, 0.3)); g.add(s); return s; });
  const owner = (a, nodes) => { let best = null; nodes.forEach((n) => { if (n.a >= a && (!best || n.a < best.a)) best = n; }); if (!best) nodes.forEach((n) => { if (!best || n.a < best.a) best = n; }); return best.s; };
  const N3 = [0, 1, 2].map((s) => ({ a: MAIN[s], s })), N4 = [...N3, { a: 200, s: 3 }], NV = [...N4, ...VN.flatMap((as, s) => as.map((a) => ({ a, s })))];
  const row = KA.map((_, i) => { const c = cell(C.grey, 0.8, 0.8, 0.8, 0.5); at(c, -6.6 + i * 1.2, 0.4, 1.2); g.add(c); return c; });
  const walker = sph(0.18, glow(C.white, 1.3)); g.add(walker);
  return { group: g, update(u, lt) {
    const tm = lt(0) + (lt(1) - lt(0)) * 0.55; const sw = S(tm, tm + 0.5, u); const rowA = 1 - S(lt(1), lt(1) + 0.6, u);
    row.forEach((c, i) => { pop(c, S(0.3 + i * 0.06, 0.8 + i * 0.06, u) * rowA); const moved = i % 3 !== i % 4; tint(c, colLerp(SCOL[i % 3], SCOL[i % 4], sw), 0.5); c.position.y = 0.4 + (moved ? Math.sin(Math.PI * sw) * 0.9 : 0); });
    const rv = S(lt(1), lt(1) + 0.8, u); setOpacity(rg, rv);
    srv.forEach((b, i) => pop(b, i < 3 ? rv : S(lt(2) + 0.5, lt(2) + 1, u)));
    vn.forEach((list, i) => list.forEach((b, j) => pop(b, S(lt(3) + 0.6 + (i * 2 + j) * 0.15, lt(3) + 1 + (i * 2 + j) * 0.15, u) * (i < 3 || u > lt(2) ? 1 : 0))));
    const kD = S(lt(2) + 1.1, lt(2) + 1.6, u), kV = S(lt(3) + 2.2, lt(3) + 2.8, u);
    keys.forEach((s, i) => { pop(s, rv); const a = owner(KA[i], N3), b = owner(KA[i], N4), c = owner(KA[i], NV);
      tint(s, colLerp(colLerp(SCOL[a], SCOL[b], kD), SCOL[c], kV), 0.6); s.scale.setScalar(rv * (1 + (a !== b ? Math.sin(Math.PI * kD) * 0.9 : 0))); });
    const tw = lt(1) + 1.6, wk = clamp((u - tw) / 1.8); walker.position.copy(rp(lerp(35, 140, ease(wk)), 0.85)); pop(walker, win(tw - 0.2, tw + 2.4, u, 0.3));
    camKeys(u, [[0, V(0, 5.5, 13.5), V(0, 0.6, 1.2)], [lt(1), V(0.8, 13.2, 10.6), V(0.8, 0, 0.4), 2.5]], 0.6);
    fx("spawn", rp(MAIN[3], 0.5), u, lt(2) - 0.05, { pal: "arcane" });    // a new server D joins the ring
    row.forEach((c, i) => label(`k${i}`, c.position.clone().add(V(0, 0, 0.45)), "num s", rowA * S(0.5, 1.2, u)));
    label(sw > 0.5 ? "hash mod 4: 9 of 12 keys moved" : "hash mod 3", V(0, 2.4, 1.2), "code " + (sw > 0.5 ? "red" : ""), rowA * S(0.6, 1.4, u));
    srv.forEach((b, i) => label(SN[i], b.position.clone().add(V(0, 0.9, 0)), "num s", i < 3 ? rv : S(lt(2) + 0.6, lt(2) + 1.1, u)));
    label("→ next server clockwise", rp(88, 0.9, R + 1.4), "small", win(tw, tw + 3.2, u));
    label("add D: only 2 of 12 keys moved", V(0, 1.2, 0), "code teal", win(lt(2) + 1.4, lt(3) + 0.6, u));
    label("virtual nodes: 3 points per server", V(0, 1.2, 0), "code violet", S(lt(3) + 1, lt(3) + 1.8, u));
    keyTag("Adding a node moves ~1/n of keys · use virtual nodes", S(lt(3) + 3.2, lt(3) + 4, u), "teal");
  } };
})();

// 11 · CAP theorem: a partition splits the cluster
SC[11] = (() => {
  const g = new THREE.Group(); const NP = [V(-4, 0, -1.6), V(-4, 0, 1.6), V(4, 0, -1.6), V(4, 0, 1.6)];
  const ns = NP.map((p) => { const s = server(C.blue, 1, 1.6, 1); s.position.copy(p); g.add(s); return s; });
  const LK = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]];
  const links = LK.map(([a, b]) => { const r = rod(C.teal, 0.035, 0.7); r.userData.set(NP[a].clone().add(V(0, 1.0, 0)), NP[b].clone().add(V(0, 1.0, 0))); g.add(r); return r; });
  const wall = box(0.14, 2.8, 5.2, mat(C.red, { e: C.red, ei: 0.6, op: 0.35 }), 0.02); g.add(wall);
  const TV = { C: V(-3, 5.4, -6), A: V(3, 5.4, -6), P: V(0, 3.3, -6) };
  const tri = new THREE.Group(); g.add(tri); const TE = {};
  [["C", "A"], ["C", "P"], ["A", "P"]].forEach(([a, b]) => { const r = rod(C.grey, 0.05, 0.5); r.userData.set(TV[a], TV[b]); tri.add(r); TE[a + b] = r; });
  Object.values(TV).forEach((p) => tri.add(at(sph(0.32, glow(C.violet, 0.8)), p.x, p.y, p.z)));
  const lu = user(C.teal), ru = user(C.pink); at(lu, -8, 0, 0); at(ru, 8, 0, 0); g.add(lu, ru);
  const w = packet(C.teal), qc = packet(C.amber), qa = packet(C.amber); g.add(w, qc, qa);
  return { group: g, update(u, lt) {
    const tw = lt(1) + 0.4; wall.position.set(0, lerp(9, 1.4, S(tw, tw + 1, u)), 0); setOpacity(wall, S(tw, tw + 0.4, u));
    const cut = S(tw + 1, tw + 1.4, u); links.forEach((r, i) => { if (i >= 2) { tint(r, colLerp(C.teal, C.red, cut), 0.7); setOpacity(r, 1 - S(tw + 1.6, tw + 2.4, u)); } });
    const tC = lt(2) + 1.0, tA = lt(2) + (lt(3) - lt(2)) * 0.5;
    place(w, legs(u, tC - 0.9, [[0.8, V(-8, 1.2, 0), V(-4, 1.2, 1.6)]]));
    const rc = legs(u, tC, [[0.8, V(8, 1.2, 0), V(4, 1.2, 1.6)], [0.8, V(4, 1.2, 1.6), V(8, 1.2, 0)]]); place(qc, rc); if (rc) tint(qc, rc.i ? C.red : C.amber);
    const ra = legs(u, tA, [[0.8, V(8, 1.2, 0), V(4, 1.2, -1.6)], [0.8, V(4, 1.2, -1.6), V(8, 1.2, 0)]]); place(qa, ra);
    const cp = win(tC + 0.8, tA, u), ap = S(tA + 0.8, tA + 1.2, u);
    tint(TE.CP, colLerp(C.grey, C.teal, Math.max(cp, S(lt(3), lt(3) + 0.5, u))), 0.7); tint(TE.AP, colLerp(C.grey, C.amber, Math.max(ap, S(lt(3), lt(3) + 0.5, u))), 0.7);
    camKeys(u, [[0, V(0, 8.5, 18.5), V(0, 2.0, -1.5)], [lt(1), V(1.5, 8.5, 18), V(0, 2.6, -1.2), 3]]);
    label("C · consistency", TV.C.clone().add(V(-0.3, 0.75, 0)), "small violet", S(0.5, 1.3, u));
    label("A · availability", TV.A.clone().add(V(-1.3, 0.75, 0)), "small violet", S(0.9, 1.7, u));
    label("P · partition tolerance", TV.P.clone().add(V(0, -0.7, 0)), "small violet", S(1.3, 2.1, u));
    label("network partition", V(0, 3.2, 0), "tag red", S(tw + 0.8, tw + 1.5, u));
    label("x = 2 written here", V(-4, 3.4, 1.6), "small teal", S(tC - 0.2, tC + 0.3, u));
    label("refuse: \"can't confirm\" → stays consistent", V(4.5, 2.7, 2.6), "code red", win(tC + 0.8, tA, u));
    label("answer x = 1 → available, maybe stale", V(4.5, 2.7, -0.6), "code amber", S(tA + 0.8, tA + 1.3, u));
    label("bank: CP", TV.C.clone().lerp(TV.P, 0.5).add(V(-1.6, -0.3, 0)), "tag teal", S(lt(3) + 0.3, lt(3) + 1, u));
    label("social feed: AP", TV.A.clone().lerp(TV.P, 0.5).add(V(2.0, -0.3, 0)), "tag amber", S(lt(3) + 1.5, lt(3) + 2.2, u));
    keyTag("During a partition: consistency or availability", S(lt(3) + 2.6, lt(3) + 3.4, u), "amber");
  } };
})();

// 12 · Consistency models: strong, eventual, read-your-writes
SC[12] = (() => {
  const g = new THREE.Group(); const RX = [-2.5, 1.0, 4.5];
  const reps = RX.map((x) => { const d = dbCyl(C.blue, 0.8, 1.4); at(d, x, 0, 0); g.add(d); return d; });
  const wu = user(C.teal), rdu = user(C.pink); at(wu, -7.2, 0, 0); at(rdu, 8.2, 0, 1.4); g.add(wu, rdu);
  const wait = ring(0.75, C.amber, 0.06); g.add(wait);
  const P = Array.from({ length: 6 }, () => packet(C.amber)); g.add(...P);
  const W = V(-7.2, 1.2, 0), RT = RX.map((x) => V(x, 1.6, 0)), RD = V(8.2, 1.2, 1.4);
  return { group: g, update(u, lt) {
    const ts = lt(1) + 0.5, te = lt(2) + 0.3, tr = lt(3) + 0.4;
    const ph = u < te - 0.2 ? 1 : u < tr - 0.2 ? 2 : 3; const R = [];
    if (ph === 1) { R.push(legs(u, ts, [[0.8, W, RT[0]], [0.7, RT[0], RT[1]], [0.7, RT[1], RT[2]]]), legs(u, ts + 2.2, [[1.0, RT[2], V(1, 3.0, 0), W]]), legs(u, ts + 3.3, [[1.2, RD, RT[2], RD]])); }
    if (ph === 2) { R.push(legs(u, te, [[0.8, W, RT[0]]]), legs(u, te + 0.8, [[0.6, RT[0], W]]), legs(u, te + 1.0, [[1.6, RT[0], RT[1]], [2.0, RT[1], RT[2]]]), legs(u, te + 1.6, [[1.2, RD, RT[2], RD]])); }
    if (ph === 3) R.push(legs(u, tr, [[1.4, W, RT[0], W]]));
    P.forEach((p, i) => { place(p, R[i] || null); });
    if (ph === 1 && R[1]) tint(P[1], C.teal); if (ph === 2) { tint(P[1], C.teal); tint(P[3], C.pink); } if (ph === 1) tint(P[2], C.pink); if (ph === 3) tint(P[0], C.teal);
    if (ph === 1) tint(P[0], C.amber); if (ph === 2) { tint(P[0], C.amber); tint(P[2], C.violet); }
    wait.position.set(-7.2, 2.0, 0); pop(wait, ph === 1 ? win(ts, ts + 3.2, u, 0.3) : 0); wait.rotation.z = u * 3;
    const val = (i) => { let v = 4; if (u > ts + 0.8 + i * 0.7) v = 5; if (u > te + 0.8 + (i === 0 ? 0 : i === 1 ? 1.8 : 3.8)) v = 6; return v; };
    reps.forEach((d, i) => tint(d, colLerp(C.blue, C.teal, (val(i) === 6 || (ph === 1 && val(i) === 5)) ? 1 : 0), 0.4));
    camKeys(u, [[0, V(0.3, 7.5, 16), V(0.3, 1.2, 0)]], 0.7);
    reps.forEach((d, i) => label(`x = ${val(i)}`, V(RX[i], 2.4, 0), "code", S(0.5, 1.2, u)));
    label("writer", V(-7.2, -0.4, 0.8), "small teal", S(0.5, 1.2, u)); label("reader", V(8.2, -0.4, 2.2), "small", S(0.5, 1.2, u));
    const MODE = [["strong: wait until every copy agrees", "teal"], ["eventual: ack now, copies catch up", "amber"], ["read-your-writes: you always see your own", "violet"]];
    label(MODE[ph - 1][0], V(1, 4.4, 0), "code " + MODE[ph - 1][1], S(lt(1), lt(1) + 0.6, u));
    label("waiting…", V(-7.2, 3.0, 0), "small amber", ph === 1 ? win(ts, ts + 3.2, u) : 0);
    label("reads 5 ✓", V(7.4, 2.8, 1.4), "small teal", ph === 1 ? S(ts + 3.9, ts + 4.2, u) : 0);
    label("reads 5 · old", V(7.4, 2.8, 1.4), "tag amber", ph === 2 ? S(te + 2.2, te + 2.5, u) : 0);
    label("ok, instantly", V(-5, 2.6, 0), "small teal", ph === 2 ? win(te + 1.2, te + 3.5, u) : 0);
    label("reads 6 ✓ your write", V(-5.5, 3.0, 0), "tag teal", ph === 3 ? S(tr + 0.7, tr + 1.1, u) : 0);
    keyTag("Strong = always fresh, but slower", S(lt(3) + 3, lt(3) + 3.8, u), "amber");
  } };
})();

// 13 · Message queues: a spike becomes a backlog
SC[13] = (() => {
  const g = new THREE.Group(); const PZ = [-2.4, 0, 2.4], WZ = [-1.6, 1.6];
  const prod = PZ.map((z) => { const s = server(C.amber, 1, 1.6, 1); at(s, -8, 0, z); g.add(s); return s; });
  const work = WZ.map((z) => { const s = server(C.teal, 1, 1.6, 1); at(s, 7, 0, z); g.add(s); return s; });
  const q = glassBox(8.4, 1.0, 1.1, C.violet, 0.1); at(q, -0.3, 0.6, 0); g.add(q);
  const pre = mkPool(g, 12), M = 20; const qp = Array.from({ length: M }, () => { const p = packet(C.amber); g.add(p); return p; });
  const d1 = packet(C.amber), d2 = packet(C.red); g.add(d1, d2);
  return { group: g, update(u, lt) {
    const t0 = lt(0) + 1.8; flow(pre, u, { t0, gap: 0.14, dur: 1.0, n: 12, path: (e, k) => lineV(V(-7.4, 1.0, PZ[e % 3]), V(6.4, 1.0, WZ[e % 2]), k) });
    work.forEach((w) => hurt(w, win(t0 + 0.9, lt(1) + 0.6, u) * 0.9));
    setOpacity(q, S(lt(1), lt(1) + 0.8, u));
    const T0 = lt(1) + 1.4, svc = Math.max(0.3, (lt(3) - T0 - 1.6) / M);
    const ta = (e) => T0 + e * 0.17 + 0.7, td = (e) => Math.max(ta(e) + 0.4, T0 + 1.8 + e * svc);
    let backlog = 0;
    qp.forEach((p, e) => {
      let idx = 0; for (let f = 0; f < e; f++) idx += 1 - S(td(f), td(f) + 0.3, u);
      const slot = V(3.5 - idx * 0.4, 0.6, 0);
      if (u < ta(e) - 0.7 || u > td(e) + 0.6) { p.visible = false; return; }
      p.visible = true; p.scale.setScalar(1);
      if (u < ta(e)) p.position.copy(hop(V(-7.4, 1.0, PZ[e % 3]), slot, ease((u - ta(e) + 0.7) / 0.7), 0.6));
      else if (u < td(e)) { p.position.copy(slot); backlog++; }
      else p.position.copy(lineV(V(3.9, 0.6, 0), V(6.4, 1.0, WZ[e % 2]), ease((u - td(e)) / 0.6)));
    });
    const tD = lt(3) + 0.8; place(d1, legs(u, tD, [[0.8, V(3.9, 0.6, 0), V(6.4, 1.0, -1.6)]])); place(d2, legs(u, tD + 0.9, [[0.8, V(3.9, 0.6, 0), V(6.4, 1.0, -1.6)]]));
    camKeys(u, [[0, V(0, 8.5, 17.5), V(-0.3, 0.8, 0)]]);
    label("producers", V(-8, 2.4, -2.4), "small amber", S(0.4, 1.2, u)); label("workers", V(7, 2.4, -1.6), "small teal", S(0.4, 1.2, u));
    label("spike → overloaded", V(7, 3.0, 0), "tag red", win(t0 + 0.9, lt(1) + 0.6, u));
    label("queue", V(-0.3, 1.5, -0.8), "small violet", S(lt(1), lt(1) + 0.8, u));
    label(`backlog: ${backlog}`, V(-0.3, 2.3, 0), "code amber", win(T0 + 0.6, lt(3) + 0.4, u));
    label("each worker at its own pace", V(6.4, -0.5, 2.2), "small teal", win(T0 + 2, lt(3), u));
    label("Kafka · RabbitMQ · SQS", V(-0.3, 3.2, 0), "tag violet", win(lt(2), lt(3) + 0.3, u));
    label("#21", d1.position.clone().add(V(0, 0.45, 0)), "small", d1.visible ? 1 : 0); label("#21 again", d2.position.clone().add(V(0, 0.45, 0)), "small red", d2.visible ? 1 : 0);
    label("retry → delivered twice: make handlers idempotent", V(1.5, 2.6, 0), "code red", S(tD + 1.4, tD + 2, u));
    keyTag("Ordering · retries · duplicates", S(lt(3) + 3, lt(3) + 3.8, u), "amber");
  } };
})();

// 14 · Pub/sub: publish once, many subscribers
SC[14] = (() => {
  const g = new THREE.Group();
  const pub = server(C.amber); at(pub, -7, 0, 0); g.add(pub);
  const hub = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 12, 48), glow(C.violet, 0.8)); at(hub, -1.5, 1.3, 0); g.add(hub);
  const SZ = [-3.6, -1.2, 1.2, 3.6]; const SN = ["email", "billing", "analytics", "shipping"]; const ACT = ["send receipt", "charge card", "count sale", "pack box"];
  const subs = SZ.map((z) => { const s = server(C.teal, 1, 1.5, 1); at(s, 5, 0, z); g.add(s); return s; });
  const ev = Array.from({ length: 8 }, () => packet(C.amber, 0.32)); const cp = Array.from({ length: 8 }, () => SZ.map(() => packet(C.violet, 0.24)));
  g.add(...ev, ...cp.flat());
  const H = V(-1.5, 1.3, 0);
  return { group: g, update(u, lt) {
    const tApp = lt(3) + 0.4; pop(subs[3], S(tApp, tApp + 0.6, u));
    const t0 = lt(1) + 0.2, per = 2.6; let react = [0, 0, 0, 0];
    ev.forEach((p, n) => {
      const tE = t0 + n * per; place(p, legs(u, tE, [[0.8, V(-7, 1.4, 0), H]]));
      cp[n].forEach((c, i) => { const ok = i < 3 || tE + 0.9 > tApp; place(c, ok ? legs(u, tE + 0.9, [[1.0, H, V(5, 1.2, SZ[i])]]) : null);
        if (ok) react[i] = Math.max(react[i], win(tE + 1.9, tE + 2.6, u, 0.2)); });
    });
    subs.forEach((s, i) => s.children.forEach((c, j) => { if (j > 0) c.scale.setScalar(1 + react[i] * 0.4); }));
    hub.rotation.y = u * 0.8;
    camKeys(u, [[0, V(-0.5, 11, 13.5), V(-0.3, 0.4, 0.3)]]);
    fx("ring", H, u, t0 + 0.8, { flat: 0.45, pal: "arcane", size: 1.3 }); // one event fans out to every subscriber
    label("orders service · publisher", V(-7, 2.5, 0), "small amber", S(0.4, 1.2, u));
    label("topic: order.placed", V(-1.5, 2.8, 0), "tag violet", S(0.6, 1.4, u));
    ev.forEach((p) => { if (p.visible) label("order placed", p.position.clone().add(V(0, 0.5, 0)), "small amber", S(-6.6, -5.8, p.position.x)); });
    subs.forEach((s, i) => label(SN[i], V(6.7, 0.3, SZ[i]), "small " + (i === 3 ? "violet" : "teal"), i < 3 ? S(0.6, 1.4, u) : S(tApp, tApp + 0.6, u)));
    subs.forEach((s, i) => label(ACT[i], V(8.3, 0.3, SZ[i]), "code", react[i]));
    label("publisher: unchanged", V(-7, 3.2, 0), "tag teal", S(tApp + 0.8, tApp + 1.4, u));
    label("who reacted, in what order?", V(1.8, 3.6, 0), "code amber", S(lt(3) + 3.0, lt(3) + 3.6, u));
    keyTag("Decoupled · but harder to trace", S(lt(3) + 3.4, lt(3) + 4.2, u), "amber");
  } };
})();

// 15 · Rate limiting: token bucket
SC[15] = (() => {
  const g = new THREE.Group(); const BX = V(0, 0, -2.4); const CAP = 5, RF = 1.0;
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.05, 2.0, 40, 1, true), mat(C.glass, { op: 0.16, r: 0.2 })); bucket.material.side = THREE.DoubleSide; at(bucket, BX.x, 1.0, BX.z); g.add(bucket);
  const rim = ring(1.25, C.glass, 0.04); at(rim, BX.x, 2.0, BX.z); g.add(rim);
  const tap = box(0.5, 0.4, 0.5, mat(C.grey), 0.05); at(tap, BX.x, 4.3, BX.z); g.add(tap);
  const coins = Array.from({ length: CAP }, (_, i) => { const c = cyl(0.55, 0.16, glow(C.amber, 0.6)); at(c, BX.x, 0.12 + i * 0.2, BX.z); g.add(c); return c; });
  const drop = cyl(0.55, 0.16, glow(C.amber, 0.8)); g.add(drop);
  const cu = user(C.blue); at(cu, -7.5, 0, 0.8); g.add(cu);
  const SV = [0.8, -2.2, -5.2].map((z) => { const s = server(C.teal, 1, 1.6, 1); at(s, 6.2, 0, z); g.add(s); return s; });
  const share = [0.8, -2.2, -5.2].map(() => { const r = rod(C.violet, 0.03, 0.8); g.add(r); return r; });
  const P = Array.from({ length: 30 }, () => packet(C.blue)); g.add(...P);
  return { group: g, update(u, lt) {
    const req = []; for (let t = lt(1) + 1.2; t < lt(2); t += 1.5) req.push(t); for (let i = 0; i < 16; i++) req.push(lt(2) + 0.3 + i * 0.22); for (let t = lt(2) + 4.5; t < lt(3) + 8; t += 1.5) req.push(t);
    // simulate the bucket (pure function: replayed from scene start every frame)
    const evs = []; for (let n = 1; 0.5 + n * RF < lt(3) + 12; n++) evs.push([0.5 + n * RF, -1]); req.forEach((t, i) => evs.push([t, i])); evs.sort((a, b) => a[0] - b[0]);
    let tk = CAP, tok = null; const ok = [];
    for (const [t, i] of evs) { if (tok === null && t > u) tok = tk; if (i < 0) { if (tk < CAP) tk++; } else { ok[i] = tk >= 1; if (ok[i]) tk--; } }
    if (tok === null) tok = tk;
    const nr = 0.5 + Math.ceil((u - 0.5) / RF + 1e-6) * RF; // next refill: animate its fall if it will add a token
    coins.forEach((c, i) => pop(c, i < tok ? 1 : 0));
    const fk = clamp((u - (nr - 0.6)) / 0.6); place(drop, tok < CAP && fk > 0 ? { p: V(BX.x, lerp(4.0, 0.12 + tok * 0.2, fk * fk), BX.z) } : null);
    P.forEach((p, i) => { const t = req[i]; if (t === undefined) { p.visible = false; return; }
      let r;
      if (u < t - 1.1 || u > t + 1.0) r = null;
      else if (u < t) r = { p: lineV(V(-7.5, 1.0, 0.8), V(-1.9, 1.0, 0.8), ease((u - t + 1.1) / 1.1)) };
      else if (ok[i]) r = { p: lineV(V(-1.9, 1.0, 0.8), V(5.6, 1.0, 0.8), ease((u - t) / 1.0)) };
      else r = { p: hop(V(-1.9, 1.0, 0.8), V(-5, 1.0, 1.6), ease((u - t) / 1.0), 0.8) };
      place(p, r); tint(p, u < t ? C.blue : ok[i] ? C.teal : C.red);
      if (r && u >= t && !ok[i]) label("429", p.position.clone().add(V(0, 0.45, 0)), "small red", 1 - S(t + 0.6, t + 1, u));
    });
    SV.forEach((s, i) => pop(s, i === 0 ? 1 : S(lt(3) + 0.4 + i * 0.2, lt(3) + 0.9 + i * 0.2, u)));
    share.forEach((r, i) => { r.userData.set(V(6.2, 1.9, [0.8, -2.2, -5.2][i]), V(BX.x + 1.2, 2.1, BX.z)); setOpacity(r, S(lt(3) + 1.2, lt(3) + 1.8, u)); });
    camKeys(u, [[0, V(-0.5, 7, 15), V(-0.3, 1.3, 0)], [lt(3), V(0, 8.5, 16), V(0, 1.0, -1), 3]], 0.7);
    label(`tokens: ${tok} / ${CAP}`, V(BX.x, 2.7, BX.z), "code amber", S(0.5, 1.2, u));
    label("+1 token per second", V(BX.x, 4.9, BX.z), "small", S(lt(1), lt(1) + 0.8, u));
    label("each request spends one", V(-3.2, 2.0, 0.8), "small teal", win(lt(1) + 1.5, lt(2), u));
    label("empty → 429 Too Many Requests", V(-3.4, 2.4, 0.8), "tag red", win(lt(2) + 1.2, lt(3) + 0.5, u));
    label("one shared bucket (Redis)", V(3.2, 3.2, -1.2), "tag violet", S(lt(3) + 1.5, lt(3) + 2.2, u));
    keyTag("Distributed limits need shared state", S(lt(3) + 3, lt(3) + 3.8, u), "amber");
  } };
})();

// 16 · Proxies and API gateway
SC[16] = (() => {
  const g = new THREE.Group(); const CZ = [-2.2, 0, 2.2], SZ = [-3, 0, 3]; const ROUTE = ["/users", "/orders", "/pay"];
  CZ.forEach((z) => { const m = user(C.blue); at(m, -8.5, 0, z); g.add(m); });
  const fwd = lbBox(C.amber, 0.8); at(fwd, -5.4, 0.36, 0); g.add(fwd);
  for (let i = 0; i < 5; i++) { const s = sph(0.55 + (i % 2) * 0.2, mat(C.glass, { op: 0.12 })); at(s, -2.5 + (i - 2) * 0.55, 1.5 + (i % 2) * 0.3, (i % 3 - 1) * 0.4); g.add(s); }
  const gw = lbBox(C.violet, 1.25); at(gw, 1.6, 0.56, 0); g.add(gw);
  SZ.forEach((z) => { const s = server(C.teal, 1, 1.6, 1); at(s, 6.6, 0, z); g.add(s); });
  const pA = mkPool(g, 6, C.amber), pB = mkPool(g, 40, C.amber);
  const GP = V(1.6, 1.4, 0);
  return { group: g, update(u, lt) {
    const tchk = lt(2); let cur = null;
    const bad = (e, t0) => t0 + e * 0.7 > tchk && e % 4 === 2;
    flow(pA, u, { t0: lt(0) + 0.5, gap: 0.7, dur: 3.2, t1: lt(3), path: (e, k) => {
      const c = V(-8.5, 1.1, CZ[e % 3]); const F = V(-5.4, 1.0, 0); const s = V(6.0, 1.0, SZ[e % 3]);
      if (k < 0.25) return lineV(c, F, ease(k / 0.25)); if (k < 0.5) return hop(F, GP, ease((k - 0.25) / 0.25), 0.8);
      if (k < 0.68) { cur = e; return GP.clone(); }
      if (bad(e, lt(0) + 0.5)) return hop(GP, V(-1.5, 1.0, 0), (k - 0.68) / 0.32, 0.6);
      return lineV(GP, s, ease((k - 0.68) / 0.32)); },
      color: (e, k) => (bad(e, lt(0) + 0.5) && k > 0.62 ? C.red : C.amber) });
    flow(pB, u, { t0: lt(3) + 0.2, gap: 0.15, dur: 6, path: (e, k) => { const c = V(-8.5, 1.1, CZ[e % 3]); const q = V(0.2 - (e % 10) * 0.3, 0.9 + Math.floor(e / 10) * 0.32, ((e * 7) % 5 - 2) * 0.3); return k < 0.2 ? hop(c, q, ease(k / 0.2), 0.8) : q; } });
    const jam = S(lt(3) + 1.5, lt(3) + 2.5, u); tint(gw, colLerp(C.violet, C.red, jam), 0.45 + jam * 0.4);
    camKeys(u, [[0, V(-0.6, 9, 17.5), V(-0.6, 0.8, 0)]]);
    label("clients", V(-8.5, 2.5, -2.2), "small", S(0.4, 1.2, u)); label("internet", V(-2.5, 2.8, 0), "small dim", S(0.4, 1.2, u));
    label("forward proxy: speaks for clients", V(-5.4, 2.6, 0), "tag amber", S(lt(1), lt(1) + 0.8, u));
    label(u < lt(2) ? "reverse proxy: speaks for servers" : "API gateway", V(1.6, 2.4, 0), "tag violet", S(lt(1) + 1.6, lt(1) + 2.4, u));
    SZ.forEach((z, i) => label(ROUTE[i], V(6.6, 2.2, z), "small teal", S(0.5, 1.3, u)));
    const chk = cur === null ? "" : bad(cur, lt(0) + 0.5) ? "✗ no token → 401" : `✓ auth · ✓ rate · → ${ROUTE[cur % 3]}`;
    label(chk, V(1.6, 3.3, 0), "code " + (chk.startsWith("✗") ? "red" : "teal"), cur !== null && u > tchk && u < lt(3) + 0.5 ? 1 : 0);
    label("bottleneck", V(1.6, 3.3, 0), "tag red", jam);
    keyTag("Everything passes through it · bottleneck risk", S(lt(3) + 2.4, lt(3) + 3.2, u), "amber");
  } };
})();

// 17 · Availability and redundancy
SC[17] = (() => {
  const g = new THREE.Group();
  const us = user(C.blue); at(us, -8.4, 0, 0); g.add(us);
  const lb = lbBox(); at(lb, -5.6, 0.45, 0); const lb2 = lbBox(); at(lb2, -5.6, 0.45, -2.8);
  const ap = server(C.glass), ap2 = server(C.glass); at(ap, -2.6, 0, 0); at(ap2, -2.6, 0, -2.8);
  const db = dbCyl(C.blue, 0.85, 1.5), db2 = dbCyl(C.blue, 0.85, 1.5); at(db, 0.6, 0, 0); at(db2, 0.6, 0, -2.8);
  g.add(lb, lb2, ap, ap2, db, db2);
  const rings = [-5.6, -2.6, 0.6].map((x) => { const r = ring(1.1, C.red, 0.05); at(r, x, 0.05, 0); g.add(r); return r; });
  const pk = mkPool(g, 6);
  const NX = [3.6, 5.4, 7.2], NH = [0.8, 2.0, 3.8];
  const tw = NX.map((x) => { const b = box(1.3, 1, 1.3, mat(C.amber, { e: C.amber, ei: 0.4 }), 0.06); g.add(b); return b; });
  return { group: g, update(u, lt) {
    const tv = S(lt(1) + 0.3, lt(1) + 1, u); [lb2, ap2, db2].forEach((o) => pop(o, tv));
    const tDie = lt(1) + 2.4; hurt(ap, S(tDie, tDie + 0.4, u));
    rings.forEach((r, i) => { r.visible = u < lt(1) + 1.2; r.scale.setScalar(1 + 0.08 * Math.sin(u * 6 + i)); setOpacity(r, win(lt(0) + 1, lt(1) + 1.2, u)); });
    flow(pk, u, { t0: 0.8, gap: 0.55, dur: 2.2, path: (e, k) => { const via = 0.8 + e * 0.55 + 0.6 > tDie; const z = via ? -2.8 : 0; return poly([V(-8.4, 1.1, 0), V(-5.6, 1.0, 0), V(-2.6, 1.1, z), V(0.6, 1.7, 0)], k); } });
    tw.forEach((b, i) => { const st = i === 0 ? lt(2) + 0.5 : lt(3) + 0.2 + (i - 1) * 1.0; const k = S(st, st + 1.0, u); const h = Math.max(0.01, NH[i] * k); b.scale.set(1, h, 1); b.position.set(NX[i], h / 2, 0); pop(b, k > 0.01 ? 1 : 0); b.scale.y = h; });
    camKeys(u, [[0, V(-2.5, 7.5, 14.5), V(-2.6, 0.9, -0.8)], [lt(2), V(-0.3, 8, 17.5), V(-0.3, 1.4, -0.5), 3]]);
    fx("boom", V(-2.6, 1.0, 0), u, tDie, { size: 1.0 });                  // one app server dies; its twin takes over
    ["load balancer", "app", "database"].forEach((s, i) => label(s, V([-5.6, -2.6, 0.6][i], 2.4, 0.4), "small", S(0.4, 1.2, u)));
    label("single points of failure", V(-2.6, 3.4, 0), "tag red", win(lt(0) + 1.2, lt(1) + 1.2, u));
    label("app down → traffic shifts to its twin", V(-2.6, 3.4, -1.4), "tag teal", S(tDie + 0.5, tDie + 1.2, u));
    const NL = [["99.9%", "8.8 h / year"], ["99.99%", "53 min / year"], ["99.999%", "5 min / year"]];
    tw.forEach((b, i) => { const st = i === 0 ? lt(2) + 0.5 : lt(3) + 0.2 + (i - 1) * 1.0; const a = S(st + 0.6, st + 1.2, u);
      label(NL[i][0], V(NX[i], NH[i] + 0.55, 0), "tag amber", a); label(NL[i][1], V(NX[i], -0.5, 1.2), "small", a); });
    label("cost ↑", V(8.6, 3.2, 0), "small amber", S(lt(3) + 1.5, lt(3) + 2.2, u));
    keyTag("Each extra nine costs far more", S(lt(3) + 2.4, lt(3) + 3.2, u), "amber");
  } };
})();

// 18 · Latency vs throughput
SC[18] = (() => {
  const g = new THREE.Group(); const X0 = -7.0, X1 = 1.2, PY = 1.1;
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, X1 - X0, 32, 1, true), mat(C.glass, { op: 0.14 })); pipe.material.side = THREE.DoubleSide; pipe.rotation.z = Math.PI / 2; at(pipe, (X0 + X1) / 2, PY, 0); g.add(pipe);
  const one = packet(C.amber, 0.34); g.add(one); const st = mkPool(g, 10, C.blue, 0.3), bt = Array.from({ length: 24 }, () => packet(C.violet, 0.3)); g.add(...bt);
  const HV = [0.4, 1.6, 2.8, 3.4, 3.0, 2.3, 1.7, 1.2, 0.85, 0.6, 0.42, 0.3, 0.22, 0.16, 0.12, 0.25];
  const hb = HV.map((h, i) => { const b = box(0.32, 1, 0.6, mat(C.blue, { e: C.blue, ei: 0.4 }), 0.03); g.add(b); return b; });
  const hx = (i) => 3.0 + i * 0.36; const m50 = rod(C.teal, 0.03, 1.2), m99 = rod(C.red, 0.03, 1.2); g.add(m50, m99);
  const LAT = 2.2;
  return { group: g, update(u, lt) {
    const t1 = lt(0) + 1.6; const r = legs(u, t1, [[LAT, V(X0, PY, 0), V(X1, PY, 0)]]); place(one, r);
    flow(st, u, { t0: lt(1), gap: 0.3, dur: LAT, t1: lt(3), path: (e, k) => lineV(V(X0, PY, 0), V(X1, PY, 0), k) });
    const done = u < lt(1) + LAT ? 0 : Math.min(Math.floor((u - lt(1) - LAT) / 0.3) + 1, Math.floor((lt(3) - lt(1)) / 0.3) + 1);
    hb.forEach((b, i) => { const k = S(lt(2) + 0.2 + i * 0.06, lt(2) + 0.6 + i * 0.06, u); const h = Math.max(0.01, HV[i] * k); b.scale.y = h; b.position.set(hx(i), h / 2, 0); b.visible = k > 0.01;
      tint(b, i === 15 ? C.red : i >= 12 ? colLerp(C.blue, C.red, 0.4) : new THREE.Color(C.blue), 0.4); });
    m50.userData.set(V(hx(4), 0, 0.4), V(hx(4), 4.0, 0.4)); m99.userData.set(V(hx(15), 0, 0.4), V(hx(15), 4.0, 0.4));
    setOpacity(m50, S(lt(2) + 1.6, lt(2) + 2.2, u)); setOpacity(m99, S(lt(2) + 2.8, lt(2) + 3.4, u));
    const tb = lt(3) + 0.3;
    bt.forEach((p, q) => { const ta = tb + q * 0.25, grp = Math.floor(q / 4), go = tb + (grp * 4 + 3) * 0.25 + 0.15, slot = q % 4;
      const wait = V(X0 - 0.5 - (3 - slot) * 0.4, PY, 0);
      let pos = null;
      if (u >= ta - 0.5 && u < ta) pos = lineV(V(X0 - 3.5, PY, 1.5), wait, ease((u - ta + 0.5) / 0.5));
      else if (u >= ta && u < go) pos = wait;
      else if (u >= go && u < go + LAT) pos = lineV(wait, V(X1 + (slot - 3) * 0.4, PY, 0), ease((u - go) / LAT));
      place(p, pos ? { p: pos } : null); });
    camKeys(u, [[0, V(-3.5, 5.5, 12), V(-3.6, 1.2, 0)], [lt(1), V(-3, 6, 12.5), V(-3.4, 1.2, 0), 3], [lt(2), V(0.6, 7, 17.5), V(0.6, 1.6, 0), 3]
    ]);
    const ms = r ? Math.round(r.k * 120) : u > t1 ? 120 : 0;
    label(`latency: ${ms} ms`, r ? one.position.clone().add(V(0, 1.0, 0)) : V(X1, PY + 1.0, 0), "code amber", S(t1, t1 + 0.4, u) * (1 - S(lt(1) + 1.5, lt(1) + 2.2, u)));
    label(`throughput: ${done} done · ≈ 3 per second`, V(X1 - 1.2, 2.9, 0), "code blue", win(lt(1) + 0.5, lt(3) + 0.3, u));
    label("latency →", V(5.7, -0.5, 0.8), "small dim", S(lt(2), lt(2) + 0.8, u));
    label("p50 · 80 ms", V(hx(4), 4.4, 0.4), "tag teal", S(lt(2) + 1.6, lt(2) + 2.2, u));
    label("p99 · 900 ms", V(hx(15) - 0.4, 4.4, 0.4), "tag red", S(lt(2) + 2.8, lt(2) + 3.4, u));
    label("wait for a batch of 4", V(X0 + 0.4, 2.4, 0), "small amber", S(tb + 0.3, tb + 0.9, u));
    keyTag("Batching: more per second · each one waits", S(lt(3) + 2.4, lt(3) + 3.2, u), "amber");
  } };
})();

// 19 · Back-of-the-envelope estimation
SC[19] = (() => {
  const g = new THREE.Group(); const cx = (c) => -7 + c * 0.62, rz = (r) => -1.4 + r * 0.7;
  const cubes = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 12; c++) { const b = box(0.5, 1, 0.5, mat(C.blue, { e: C.blue, ei: 0.4 }), 0.04); g.add(b); cubes.push({ b, r, c }); }
  return { group: g, update(u, lt) {
    const t1 = lt(1) + 0.6, t2 = lt(2) + 0.3, t3 = lt(2) + 1.6, t4 = lt(2) + 3.0, t5 = lt(3);
    const grow = S(t4, t4 + 1.2, u);
    cubes.forEach(({ b, r, c }) => { const st = r === 0 && c === 0 ? t1 : r === 0 ? t2 + c * 0.07 : t3 + (r - 1) * 0.15 + c * 0.02; const k = S(st, st + 0.35, u);
      const h = 0.5 + 1.7 * grow; b.scale.set(1, h, 1); b.position.set(cx(c), h / 2, rz(r)); pop(b, k); b.scale.y = h * k + 0.001;
      tint(b, colLerp(C.blue, C.teal, S(t5, t5 + 0.8, u)), 0.4); });
    camKeys(u, [[0, V(-2.8, 7, 11), V(-1.6, 0.6, 0)], [lt(2), V(-2.5, 8, 12), V(-1.3, 0.9, 0), 3]], 0.5);
    label("1 month = 100M links", V(cx(0), 1.6, rz(0)), "small", win(t1 + 0.2, t2 + 0.6, u));
    label("12 months", V(cx(5.5), 1.4, rz(0) - 0.6), "small dim", win(t2 + 0.6, t4, u));
    label("5 years", V(cx(-1.4), 0.6, rz(2)), "small dim", win(t3 + 0.4, t4, u));
    const L = [["assume: 100M new links / month", lt(0) + 1.5], ["× 12 months   = 1.2B / year", t2], ["× 5 years     = 6B links", t3], ["× 500 bytes   = 3 TB", t4],
      ["", t5], ["writes: 100M ÷ 2.6M s ≈ 40 / s", t5 + 1.6]];
    const txt = L.filter(([, t]) => u >= t).map(([s]) => s).join("\n");
    screenLabel(txt || " ", 1230, 300, "panel", S(lt(0) + 1.5, lt(0) + 2.2, u));
    label("≈ 3 TB", V(cx(5.5), 3.6, 0), "big", S(t5 + 0.3, t5 + 1.1, u));
    keyTag("State assumptions · round boldly", S(lt(3) + 3, lt(3) + 3.8, u), "teal");
  } };
})();

// 20 · Observability: logs, metrics, traces, alerts
SC[20] = (() => {
  const g = new THREE.Group(); const SXs = [-6, -2, 2, 6]; const SN = ["gateway", "users", "orders", "database"];
  const svs = SXs.map((x, i) => { const s = i === 3 ? dbCyl(C.blue, 0.8, 1.5) : server(C.glass); at(s, x, 0, 1.4); g.add(s); return s; });
  const pk = mkPool(g, 2, C.amber, 0.3);
  const wall = box(16, 3.6, 0.1, mat(0xf6f3ec, { r: 0.9 }), 0.05); at(wall, 0, 4.1, -3.6); g.add(wall);
  const SP = [[0, 1, C.violet], [0.06, 0.24, C.teal], [0.28, 0.96, C.teal], [0.34, 0.92, C.red]]; const tx = (f) => lerp(-7.2, -1.2, f);
  const spans = SP.map(([a, b, c], i) => { const m = box((b - a) * 6, 0.32, 0.2, mat(c, { e: c, ei: 0.5 }), 0.04); at(m, tx((a + b) / 2), 5.3 - i * 0.6, -3.45); g.add(m); return m; });
  const MV = [3.1, 3.2, 3.0, 3.3, 3.1, 3.2, 3.4, 3.1, 3.2, 3.0, 3.3, 3.2, 3.4, 3.3, 3.5, 3.6, 3.9, 4.3, 4.8, 5.3, 5.5, 5.4];
  const mp = MV.map((y, i) => V(lerp(0.8, 7.2, i / (MV.length - 1)), y, -3.45));
  const mline = tube(mp, 0.05, C.blue); g.add(mline); const NI = mline.geometry.index.count;
  const thr = rod(C.red, 0.025, 0.9); thr.userData.set(V(0.6, 4.75, -3.45), V(7.4, 4.75, -3.45)); g.add(thr);
  const bell = sph(0.35, glow(C.red, 1.2)); at(bell, 7.6, 5.5, -3.3); g.add(bell);
  return { group: g, update(u, lt) {
    const per = 3.6; flow(pk, u, { t0: lt(0) + 1.2, gap: per, dur: 3.0, path: (e, k) => poly([V(-8.5, 1.1, 1.4), V(-6, 1.9, 1.4), V(-2, 1.9, 1.4), V(2, 1.9, 1.4), V(6, 1.8, 1.4)], k) });
    const tTr = lt(1) + 2.6, tM = lt(1) + 1.4, tAl = lt(2) + 0.6;
    setOpacity(wall, S(6.8, 7.6, u));   // the dashboard arrives after the title block has gone
    spans.forEach((m, i) => { const k = S(tTr + i * 0.3, tTr + 0.5 + i * 0.3, u); m.scale.x = Math.max(0.001, k); m.visible = k > 0.01; });
    const rev = lerp(0, 0.72, S(tM, tM + 1.4, u)) + 0.28 * S(tAl - 0.4, tAl + 0.8, u);
    mline.geometry.setDrawRange(0, Math.floor(NI * rev / 6) * 6); mline.visible = rev > 0.01; setOpacity(thr, S(tM + 0.6, tM + 1.2, u));
    const al = S(tAl + 0.6, tAl + 1.0, u);
    pop(bell, al * (1 + 0.15 * Math.sin(u * 10)));
    camKeys(u, [[0, V(0, 6, 15.5), V(0, 2.0, 0)], [lt(1), V(0, 7.5, 18.5), V(0, 2.5, -1.2), 3]], 0.6);
    fx("zap", V(6.3, 4.75, -3.45), u, tAl + 0.45, { to: V(7.6, 5.5, -3.3), pal: "fire" });   // the metric crosses the line: the alert fires
    SN.forEach((s, i) => label(s, V(SXs[i] + 1.25, 0.4, 1.4), "small", S(0.4, 1.2, u)));
    const LOGS = ["GET /order/7 200", "user 42 ok", "order 7 saved", "query took 480 ms"];
    pk.forEach((p) => { if (!p.visible) return; const x = p.position.x; SXs.forEach((sx, i) => label(LOGS[i], V(sx, 2.75, 1.4), "code " + (i === 3 ? "amber" : ""), win(-0.1, 2.0, x - sx + 0.1, 0.3) * S(lt(0) + 2, lt(0) + 2.5, u))); });
    label("logs: what happened", V(-6, 3.4, 1.4), "tag", win(lt(1), lt(1) + 1.4, u));
    label("trace: one request, every hop", V(-4.2, 6.35, -3.45), "small teal", S(tTr, tTr + 0.6, u));
    ["gateway", "users", "orders", "db  420 ms"].forEach((s, i) => label(s, V(tx(SP[i][0]) - 0.75, 5.3 - i * 0.6, -3.3), "small " + (i === 3 ? "red" : "dim"), S(tTr + i * 0.3, tTr + 0.5 + i * 0.3, u)));
    label("metric: p99 latency", V(4, 6.35, -3.45), "small blue", S(tM, tM + 0.6, u));
    label("alert: p99 > 500 ms", V(3.9, 5.6, -3.3), "tag red", al);
    for (let i = 0; i < 7; i++) { setSeed(i * 13 + 5); rnd(); const p = V(-7 + rnd() * 14, 2.3 + rnd() * 1.3, -3.3); const tt = lt(3) + 0.8 + i * 0.3;
      label(["disk 81%", "cpu 72%", "retry ×3", "gc pause", "queue 40", "cert 29 d", "mem 77%"][i], p, "small red", win(tt, tt + 1.6 + (i % 3) * 0.5, u, 0.2)); }
    keyTag("Cost and noise: alert on what users feel", S(lt(3) + 3.2, lt(3) + 4, u), "amber");
  } };
})();

// 21 · Close: all twenty, named
SC[21] = (() => {
  const g = new THREE.Group(); const blocks = [];
  for (let i = 0; i < 20; i++) { const c = i % 5, r = Math.floor(i / 5); const b = cell(C.teal, 1.5, 0.6, 1.5, 0.5); at(b, (c - 2) * 3.6, 0.3, (r - 1.5) * 2.5); g.add(b); blocks.push(b); }
  return { group: g, update(u, lt) {
    blocks.forEach((b, i) => { const k = S(0.2 + i * 0.12, 0.8 + i * 0.12, u); pop(b, k); b.position.y = 0.3 + Math.sin(u * 1.3 + i) * 0.05; });
    camKeys(u, [[0, V(0, 11.5, 14), V(0, 0, 0.6)], [lt(1), V(0, 13, 15.5), V(0, 0, 0.8), 5]], 0.5);
    blocks.forEach((b, i) => label(SHORT[i], b.position.clone().add(V(0, 0.75, 0.3)), "tag teal", S(0.3 + i * 0.12, 0.9 + i * 0.12, u)));
  } };
})();

export { SC, NAMES, SHORT, poly, flow, legs, place, hop, user, lbBox, hurt, top, mkPool, ring, lineV };
// original film titles:
// const TITLES = [{ k: "Film 2 of 7 · System design", t: "20 concepts" }, ...NAMES.map((t, i) => ({ k: `System design · Concept ${i + 1}`, t, i: i + 1 })), { k: "System design", t: "Recap" }];
// run({ SC, TITLES, total: 20, endTitle: "20 system design concepts", endSub: "Every fix buys one thing and costs another. Name both.", endFoot: "Study guide · Film 2 of 7 · System design" });
