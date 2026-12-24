// Course kit for micro: the helpers, dataset and the 20 concept scenes of the original film (SC[1..20], SC[0] intro,
// SC[21] recap), exported so each lesson video can reuse them. Generated from films/micro/scenes.js; edit freely.
// Film 5 · Microservices: 20 concepts. One scene per concept; every scene is a pure function of (u = seconds into scene, lt = line starts).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, box, sph, cyl, at, glassBox, setOpacity, pop, tint, colLerp,
  rod, arrow, tube, cell, dbCyl, server, packet, pad, label, screenLabel, keyTag, camKeys, pathAt, lineAt, run, setSeed, rnd, fx } from "../../common/lib.js";

const SC = [];
const NAMES = ["Monolith vs microservices", "Service boundaries (DDD)", "Database per service", "Synchronous communication",
  "Asynchronous communication", "API gateway", "Service discovery", "Load balancing", "Circuit breaker", "Retries, timeouts, backoff",
  "Saga pattern", "Event sourcing", "CQRS", "Outbox pattern", "Containers (Docker)", "Orchestration (Kubernetes)",
  "Configuration and secrets", "Distributed tracing", "Centralised logging and monitoring", "CI/CD and deployment strategies"];
const SHORT = ["Monolith vs micro", "Service boundaries", "Database per service", "Sync calls", "Async events", "API gateway",
  "Service discovery", "Load balancing", "Circuit breaker", "Retries + backoff", "Saga", "Event sourcing", "CQRS", "Outbox",
  "Containers", "Kubernetes", "Config + secrets", "Tracing", "Logs + metrics", "CI/CD + deploys"];

// ---------- microservice helpers ----------
// a service: a glowing glass building with a core and window bands, and (optionally) its own small database beside it
function service(color = C.teal, o = {}) {
  const w = o.w ?? 1.5, h = o.h ?? 2.0; const g = new THREE.Group(); const withDb = o.db !== false;
  const shell = glassBox(w, h, w, color, 0.13); at(shell, 0, h / 2, 0); g.add(shell);
  const core = cell(color, w * 0.55, h * 0.62, w * 0.55, 0.55); at(core, 0, h * 0.42, 0); g.add(core);
  for (let i = 0; i < 3; i++) g.add(at(box(w * 1.01, 0.04, w * 1.01, glow(color, 0.9, 0.5), 0), 0, h * (0.3 + i * 0.24), 0));
  const p = pad(w + (withDb ? 1.5 : 0.5), w + 0.6); p.position.x = withDb ? 0.5 : 0; g.add(p);
  let db = null;
  if (withDb) { db = dbCyl(color, 0.34, 0.72); at(db, w / 2 + 0.62, 0, 0.3); g.add(db); }
  g.userData = { core, db, h, w, color, shell };
  return g;
}
const topOf = (s, dy = 0.5) => s.position.clone().add(V(0, s.userData.h * s.scale.y + dy, 0));
const mid = (s, dy = 0) => s.position.clone().add(V(0, s.userData.h * 0.45 + dy, 0));
const paint = (s, col, ei = 0.55) => tint(s.userData.core, col, ei);
// a shipping-crate container
function crate(color = C.blue, w = 1.8, h = 0.9, d = 0.9) {
  const g = new THREE.Group();
  const body = box(w, h, d, mat(color, { e: color, ei: 0.22, r: 0.6, m: 0.3 }), 0.03); at(body, 0, h / 2, 0); g.add(body);
  const n = Math.round(w / 0.2);
  for (let i = 1; i < n; i++) for (const z of [d / 2 + 0.012, -d / 2 - 0.012]) g.add(at(box(0.045, h * 0.84, 0.025, mat(0x0b1016, { op: 0.45 }), 0), -w / 2 + i * w / n, h / 2, z));
  g.userData = { body, h, w };
  return g;
}
const paintCrate = (c, col, ei = 0.22) => tint(c.userData.body, col, ei);
// linear travel along a polyline (k in 0..1, by length)
function polyAt(pts, k) {
  k = clamp(k); const seg = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) { const d = pts[i].distanceTo(pts[i + 1]); seg.push(d); L += d; }
  let x = k * L;
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i] || i === seg.length - 1) return pts[i].clone().lerp(pts[i + 1], seg[i] ? clamp(x / seg[i]) : 1); x -= seg[i]; }
  return pts.at(-1).clone();
}
const arc = (a, b, h = 1.2) => [a, a.clone().lerp(b, 0.5).add(V(0, h, 0)), b];
// show a packet at a point along a route, or hide it outside (0, 1)
function fly(p, pts, k, smooth = false) {
  if (!(k > 0 && k < 1)) { p.visible = false; return; }
  p.visible = true; p.scale.setScalar(1); p.position.copy(smooth ? pathAt(pts, k) : polyAt(pts, k));
}
// a stream of packets: launch m happens at t0 + m*dt (until t1); route(m, ts) -> { pts, color, smooth, travel } or null
function stream(pl, u, t0, t1, dt, travel, route) {
  const N = pl.length;
  pl.forEach((p, j) => {
    const c = Math.floor((u - t0 - j * dt) / (N * dt)); const m = j + N * c; const ts = t0 + m * dt;
    const r = c >= 0 && ts <= t1 ? route(m, ts) : null;
    const k = r ? (u - ts) / (r.travel ?? travel) : -1;
    if (!r || k <= 0 || k >= 1) { p.visible = false; return; }
    fly(p, r.pts, k, r.smooth); if (r.color !== undefined) tint(p, r.color, 1.1);
  });
}
const pool = (g, n, color = C.amber, s = 0.3) => Array.from({ length: n }, () => { const p = packet(color, s); g.add(p); return p; });
const orb = (color = C.amber, r = 0.24) => sph(r, glow(color, 1.3));
const link = (g, pts, color = C.dim, r = 0.05, op = 0.75) => { const t = tube(pts, r, color, { ei: 0.35, op }); g.add(t); return t; };
// a moving conveyor belt along x (the event bus)
function conveyor(x0, x1, z, color = C.violet) {
  const g = new THREE.Group(); const L = x1 - x0;
  g.add(at(box(L, 0.18, 1.3, mat(0x1a2530, { r: 0.7 }), 0.05), (x0 + x1) / 2, 0.2, z));
  g.add(at(box(L, 0.04, 0.08, glow(color, 0.9), 0), (x0 + x1) / 2, 0.31, z - 0.62), at(box(L, 0.04, 0.08, glow(color, 0.9), 0), (x0 + x1) / 2, 0.31, z + 0.62));
  const slats = Array.from({ length: Math.ceil(L / 0.7) }, () => { const s = box(0.12, 0.03, 1.1, mat(color, { e: color, ei: 0.35, op: 0.6 }), 0); g.add(s); return s; });
  return { g, set(u) { slats.forEach((s, i) => at(s, x0 + ((i * 0.7 + u * 1.2) % L), 0.31, z)); } };
}
// a gate: two pillars and a lintel
function gate(color, w = 1.6, h = 2.2, d = 0.3) {
  const g = new THREE.Group();
  g.add(at(box(0.3, h, d, mat(0x1c2a35, { r: 0.6 }), 0.04), -w / 2, h / 2, 0), at(box(0.3, h, d, mat(0x1c2a35, { r: 0.6 }), 0.04), w / 2, h / 2, 0));
  const top = box(w + 0.4, 0.3, d + 0.05, glow(color, 0.8), 0.04); at(top, 0, h, 0); g.add(top);
  g.userData = { top };
  return g;
}

// 0 · Intro: a monolith breaks into a city of small services
SC[0] = (() => {
  const g = new THREE.Group();
  const mono = glassBox(4.4, 3.4, 3.4, C.glass, 0.16); at(mono, 0, 1.7, 0); g.add(mono);
  const mcore = cell(C.blue, 3.2, 2.4, 2.4, 0.4); at(mcore, 0, 1.3, 0); g.add(mcore);
  const COLS = [C.teal, C.violet, C.amber, C.blue, C.pink, C.green, C.amber, C.teal];
  const P = [V(-6, 0, -2.2), V(-2, 0, -2.6), V(2, 0, -2.6), V(6, 0, -2.2), V(-6, 0, 2.2), V(-2, 0, 2.6), V(2, 0, 2.6), V(6, 0, 2.2)];
  const sv = P.map((p, i) => { const s = service(COLS[i], { w: 1.2, h: 1.7 }); g.add(s); return s; });
  const E = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [0, 4], [1, 5], [2, 6], [3, 7], [1, 6]];
  const lift = (p) => p.clone().add(V(0, 0.8, 0));
  const tubes = E.map(([a, b]) => link(g, [lift(P[a]), lift(P[b])], C.glass, 0.035, 0.5));
  const pk = pool(g, 14, C.amber, 0.26);
  const NM = ["users", "orders", "payments", "search", "catalog", "inventory", "shipping", "email"];
  return { group: g, update(u, lt) {
    const ts = lt(0) + 2.6; const sp = S(ts, ts + 1.6, u);
    pop(mono, 1 - S(ts - 0.2, ts + 0.6, u)); pop(mcore, 1 - S(ts - 0.2, ts + 0.6, u));
    mono.position.y = 1.7; mcore.rotation.y = u * 0.2;
    sv.forEach((s, i) => { s.position.copy(V(0, 0, 0).lerp(P[i], sp)); pop(s, S(ts, ts + 0.9, u)); s.position.y = Math.sin(u * 1.2 + i) * 0.04; });
    tubes.forEach((t) => setOpacity(t, S(ts + 1.4, ts + 2.4, u)));
    stream(pk, u, ts + 2, 999, 0.33, 1.4, (m) => { setSeed(m * 7 + 3); rnd(); const e = E[Math.floor(rnd() * E.length)]; const f = rnd() < 0.5; return { pts: f ? [lift(P[e[0]]), lift(P[e[1]])] : [lift(P[e[1]]), lift(P[e[0]])], color: [C.amber, C.teal, C.violet][m % 3] }; });
    camKeys(u, [[0, V(0, 7, 15), V(0, 1.5, 0)], [lt(1), V(7, 9, 14), V(0, 0.8, 0), 5], [lt(2), V(-5, 11, 13), V(0, 0.5, 0), 5]]);
    label("one big application", V(0, 4.1, 0), "tag blue", S(0.8, 1.6, u) * (1 - S(ts - 0.4, ts, u)));
    sv.forEach((s, i) => label(NM[i], topOf(s, 0.35), "small", S(ts + 1.2, ts + 2, u)));
    label("20 concepts", V(0, 2.2, -5.5), "big", S(lt(2) + 0.5, lt(2) + 1.8, u));
  } };
})();

// 1 · Monolith vs microservices
SC[1] = (() => {
  const g = new THREE.Group();
  const mono = new THREE.Group(); mono.position.set(-4.6, 0, 0); g.add(mono);
  const shell = glassBox(3.2, 3.3, 2.6, C.glass, 0.13); at(shell, 0, 1.65, 0); mono.add(shell);
  const MC = [C.teal, C.violet, C.amber]; const mods = MC.map((c, i) => { const m = cell(c, 2.6, 0.82, 2.0, 0.45); at(m, 0, 0.6 + i * 1.0, 0); mono.add(m); return m; });
  const mdb = dbCyl(C.blue, 0.6, 1.1); at(mdb, 2.4, 0, 0.3); mono.add(mdb); mono.add(at(pad(5, 3.4), 0.7, 0, 0));
  const ghosts = [1, 2].map((i) => { const gh = glassBox(3.2, 3.3, 2.6, C.amber, 0.06); at(gh, -4.6 - i * 0.7, 1.65, -i * 1.9); g.add(gh); return gh; });
  const SX = [0.4, 2.9, 5.4, 7.9]; const COL = [C.teal, C.violet, C.amber, C.blue]; const NM = ["orders", "payments", "catalog", "users"];
  const sv = SX.map((x, i) => { const s = service(COL[i], { w: 1.2, h: 1.9 }); at(s, x, 0, 0.6); g.add(s); return s; });
  const copies = [1, 2].map((i) => { const s = service(C.teal, { w: 1.2, h: 1.9 }); at(s, 0.4, 0, 0.6 - i * 2.1); g.add(s); return s; });
  const L = [[0, 1], [1, 2], [2, 3]].map(([a, b]) => link(g, arc(mid(sv[a], 0.3), mid(sv[b], 0.3), 0.8), C.red, 0.035, 0.7));
  const pk = pool(g, 6, C.amber, 0.24);
  return { group: g, update(u, lt) {
    const ch = win(lt(1) + 0.2, lt(1) + 2.2, u, 0.3); const all = win(lt(1) + 1.4, lt(2) + 0.5, u, 0.4);
    mods.forEach((m, i) => tint(m, colLerp(MC[i], C.amber, i === 1 ? Math.max(ch, all) : all), 0.45 + all * 0.4));
    shell.scale.setScalar(1 + Math.sin(clamp((u - lt(1) - 1.4) / 0.8) * Math.PI) * 0.05);
    ghosts.forEach((gh, i) => setOpacity(gh, S(lt(1) + 2.6 + i * 0.5, lt(1) + 3.2 + i * 0.5, u) * (1 - S(lt(3) - 0.5, lt(3), u) * 0.6)));
    const dep = win(lt(2) + 0.2, lt(2) + 2, u, 0.3); paint(sv[0], colLerp(C.teal, C.amber, dep), 0.55 + dep * 0.5);
    copies.forEach((c, i) => pop(c, S(lt(2) + 2 + i * 0.6, lt(2) + 2.6 + i * 0.6, u)));
    const net = S(lt(3), lt(3) + 0.8, u); L.forEach((t) => setOpacity(t, net));
    sv.forEach((s) => s.userData.db.scale.setScalar(1 + net * 0.15 * Math.sin(u * 4)));
    stream(pk, u, lt(3) + 0.4, 999, 0.35, 1.3, (m) => { const a = m % 3; return { pts: arc(mid(sv[a], 0.3), mid(sv[a + 1], 0.3), 0.8), smooth: true }; });
    camKeys(u, [[0, V(1, 7.5, 16.5), V(1.2, 1.3, -0.5)], [lt(1), V(-1, 7.5, 16.5), V(-0.3, 1.3, -1), 3], [lt(2), V(2, 8, 17), V(1.8, 1.3, -0.8), 3], [lt(3), V(1.5, 8, 16), V(1.6, 1.2, -0.5), 3]]);
    label("monolith · one deployable", V(-4.6, 4.2, 0), "tag blue", S(0.5, 1.4, u));
    label("microservices", V(4.2, 3.4, 0.6), "tag teal", S(0.9, 1.8, u));
    sv.forEach((s, i) => label(NM[i], s.position.clone().add(V(0, -0.45, 1.2)), "small", S(1, 1.8, u)));
    label("1 line changed → redeploy all", V(-4.6, -0.6, 1.8), "code amber", win(lt(1) + 1.2, lt(2) + 0.4, u));
    label("scale = copy everything", V(-6.2, 4.4, -3.6), "small amber", win(lt(1) + 3, lt(2) + 0.6, u));
    label("deploy orders only", topOf(sv[0], 0.4), "code amber", win(lt(2) + 0.3, lt(2) + 2.2, u));
    label("busy → 3 copies", topOf(copies[1], 0.4), "small teal", S(lt(2) + 3, lt(2) + 3.6, u));
    label("network calls + scattered data", V(4.2, 4.3, 0.6), "tag red", S(lt(3) + 0.6, lt(3) + 1.4, u));
    keyTag("Independent deploys · network + data cost", S(lt(3) + 2.2, lt(3) + 3.2, u), "amber");
  } };
})();

// 2 · Service boundaries: the same pieces, re-cut from layers into business capabilities
SC[2] = (() => {
  const g = new THREE.Group(); const LAY = ["UI", "logic", "data"], LC = [C.blue, C.violet, C.grey];
  const CAP = ["orders", "payments", "inventory", "shipping"], CC = [C.teal, C.violet, C.amber, C.blue];
  const segs = []; for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) { const b = box(1, 0.9, 2, mat(LC[r], { e: LC[r], ei: 0.35, r: 0.5 }), 0.06); g.add(b); segs.push({ b, r, j }); }
  const ctx = CAP.map((_, j) => { const gb = glassBox(2.7, 3.9, 2.7, CC[j], 0.07); at(gb, -5.25 + j * 3.5, 1.95, 0); g.add(gb); return gb; });
  const feat = rod(C.red, 0.07, 1.2); feat.userData.set(V(1.5, -0.1, 1.15), V(1.5, 4.0, 1.15)); g.add(feat);
  const hit = rod(C.amber, 0.07, 1.4); hit.userData.set(V(-1.75, -0.1, 1.5), V(-1.75, 4.0, 1.5)); g.add(hit);
  return { group: g, update(u, lt) {
    const k = S(lt(2) + 0.2, lt(2) + 2.2, u);
    segs.forEach(({ b, r, j }) => {
      const x = lerp(-4.5 + j * 3, -5.25 + j * 3.5, k), w = lerp(2.98, 2.1, k); const y = 0.55 + (2 - r) * 1.05 + k * 0.1;
      b.scale.set(w, 1, 1); b.position.set(x, y, 0);
      const ch = j === 1 ? S(lt(3) + 0.2, lt(3) + 0.8, u) : 0;
      tint(b, colLerp(colLerp(LC[r], CC[j], k), C.amber, ch), 0.35 + ch * 0.4);
    });
    ctx.forEach((c) => setOpacity(c, S(lt(2) + 2, lt(2) + 3, u)));
    setOpacity(feat, win(lt(1) + 2.2, lt(2) + 0.3, u)); setOpacity(hit, S(lt(3) + 0.3, lt(3) + 1, u));
    camKeys(u, [[0, V(0, 6.5, 15.5), V(0, 1.7, 0)], [lt(1), V(-1, 6.3, 15.5), V(0, 1.8, 0), 3], [lt(2), V(2, 7.5, 15.5), V(0, 1.8, 0), 4]]);
    LAY.forEach((n, r) => label(n + " service", V(-6.4, 0.55 + (2 - r) * 1.05, 1.9), "tag " + ["blue", "violet", "dim"][r], S(lt(1), lt(1) + 1, u) * (1 - S(lt(2), lt(2) + 0.8, u))));
    label("one feature → all 3 services change", V(1.5, 4.6, 1.1), "code red", win(lt(1) + 2.6, lt(2) + 0.3, u));
    CAP.forEach((n, j) => label(n, V(-5.25 + j * 3.5, 4.4, 0), "tag " + ["teal", "violet", "amber", "blue"][j], S(lt(2) + 2.2 + j * 0.2, lt(2) + 3 + j * 0.2, u)));
    label("bounded context", V(5.25, -0.55, 1.7), "small", S(lt(2) + 3.5, lt(2) + 4.5, u));
    label("change lands in one service", V(-1.75, -0.6, 1.8), "code amber", S(lt(3) + 0.6, lt(3) + 1.4, u));
    keyTag("Split by capability, not by layer", S(lt(3) + 1.8, lt(3) + 2.8, u), "teal");
  } };
})();

// 3 · Database per service
SC[3] = (() => {
  const g = new THREE.Group(); const X = [-4.6, 0, 4.6], COL = [C.teal, C.violet, C.amber], NM = ["orders", "payments", "shipping"];
  const sv = X.map((x, i) => { const s = service(COL[i], { w: 1.4, h: 2 }); at(s, x - 0.5, 0, 1.2); g.add(s); return s; });
  const own = sv.map((s, i) => link(g, [mid(s, -0.2), s.position.clone().add(V(1.32, 0.4, 0.3))], COL[i], 0.04, 0.8));
  const shared = dbCyl(C.blue, 1.1, 1.7); at(shared, 2.3, 0, -5); g.add(shared);
  const sh = sv.map((s) => link(g, [mid(s), V(2.3, 0.9, -5)], C.red, 0.05, 0.8));
  const api = packet(C.amber, 0.34), ev = orb(C.pink, 0.22); g.add(api, ev);
  const R1 = arc(mid(sv[0], 0.6), mid(sv[1], 0.6), 1.4), R2 = arc(mid(sv[1], 0.6), mid(sv[2], 0.6), 1.4);
  return { group: g, update(u, lt) {
    const shw = win(lt(1) + 0.2, lt(2) + 0.6, u); const brk = win(lt(1) + 2.2, lt(2) + 0.6, u, 0.3);
    pop(shared, shw); shared.position.x = 2.3 + Math.sin(u * 40) * 0.05 * brk;
    tint(shared, colLerp(C.blue, C.red, brk), 0.35 + brk * 0.4);
    sh.forEach((t) => setOpacity(t, shw));
    sv.forEach((s, i) => { pop(s.userData.db, 1 - shw); paint(s, colLerp(COL[i], C.red, S(lt(1) + 2.4 + i * 0.3, lt(1) + 2.8 + i * 0.3, u) * (1 - S(lt(2), lt(2) + 0.6, u)))); });
    own.forEach((t) => setOpacity(t, 1 - shw));
    fly(api, R1, (u - lt(2) - 0.8) / 1.3, true); fly(ev, R2, (u - lt(2) - 2.6) / 1.3, true);
    camKeys(u, [[0, V(0, 7, 15), V(0, 1.2, 0)], [lt(1), V(-1, 6, 15), V(0, 1.6, -1.5), 3], [lt(2), V(0, 7, 14), V(0, 1.4, 0.5), 3]]);
    sv.forEach((s, i) => label(NM[i], topOf(s, 0.45), "tag " + ["teal", "violet", "amber"][i], S(0.4, 1.2, u)));
    sv.forEach((s) => label("own DB", s.position.clone().add(V(1.32, 1.15, 0.3)), "small", S(0.8, 1.6, u) * (1 - shw)));
    label("shared database", V(2.3, 2.4, -5), "tag blue", shw * (1 - brk));
    label("ALTER TABLE orders …  → 3 services break", V(2.3, 2.4, -5), "code red", brk);
    label("GET /orders/42", R1[1].clone().add(V(0, 0.55, 0)), "code amber", win(lt(2) + 0.7, lt(3) + 0.3, u));
    label("OrderShipped event", R2[1].clone().add(V(0, 0.55, 0)), "code", win(lt(2) + 2.5, lt(3) + 0.3, u));
    label("no cross-service JOIN · no single transaction", V(0, -0.7, 2.6), "code red", S(lt(3) + 0.5, lt(3) + 1.3, u));
    keyTag("Each service owns its data", S(lt(3) + 2, lt(3) + 3, u), "teal");
  } };
})();

// 4 · Synchronous communication: a call chain fails together
SC[4] = (() => {
  const g = new THREE.Group(); const X = [-5, 0, 5], COL = [C.teal, C.violet, C.pink], NM = ["orders", "payments", "fraud check"];
  const sv = X.map((x, i) => { const s = service(COL[i], { w: 1.5, h: 2.1 }); at(s, x - 0.4, 0, 0); g.add(s); return s; });
  const A = sv.map((s) => mid(s, 0.3));
  link(g, [A[0], A[1]], C.glass, 0.04, 0.5); link(g, [A[1], A[2]], C.glass, 0.04, 0.5);
  const req = packet(C.amber, 0.36), rsp = packet(C.teal, 0.36); g.add(req, rsp);
  const req2 = packet(C.amber, 0.36), err = packet(C.red, 0.36); g.add(req2, err);
  return { group: g, update(u, lt) {
    const t1 = lt(1) + 0.3; fly(req, [A[0], A[1], A[2]], (u - t1) / 2.2); fly(rsp, [A[2], A[1], A[0]], (u - t1 - 2.3) / 2.0);
    const t2 = lt(2) + 0.2; fly(req2, [A[0], A[1], A[2]], (u - t2) / 1.8); fly(err, [A[2], A[1], A[0]], (u - t2 - 2.0) / 2.2);
    const down = S(lt(2), lt(2) + 0.5, u);
    paint(sv[2], colLerp(C.pink, C.red, down), 0.55 + down * 0.4);
    paint(sv[1], colLerp(C.violet, C.red, S(t2 + 2.9, t2 + 3.2, u)));
    paint(sv[0], colLerp(C.teal, C.red, S(t2 + 4.1, t2 + 4.4, u)));
    camKeys(u, [[0, V(0, 6.5, 14.5), V(0, 1.4, 0)], [lt(2), V(2, 7, 13.5), V(0.5, 1.3, 0), 3], [lt(3), V(0, 7.5, 15), V(0, 1.6, 0), 3]]);
    fx("boom", mid(sv[2], 0.3), u, lt(2) + 0.1, { size: 1.2 });                       // fraud check crashes
    sv.forEach((s, i) => label(NM[i], topOf(s, 0.45), "tag " + ["teal", "violet", "red"][i], S(0.4, 1.2, u)));
    label("REST / gRPC · call and wait", V(2.2, 4.6, 0), "code", S(lt(0) + 2, lt(0) + 3, u) * (1 - S(lt(3), lt(3) + 0.6, u)));
    const wait1 = win(t1 + 0.6, t1 + 4.1, u, 0.3), wait0 = win(t1, t1 + 4.3, u, 0.3);
    label("waiting…", sv[0].position.clone().add(V(0, -0.5, 1.3)), "small amber", wait0);
    label("waiting…", sv[1].position.clone().add(V(0, -0.5, 1.3)), "small amber", wait1);
    label("200 OK", A[1].clone().lerp(A[2], 0.5).add(V(0, 0.8, 0)), "code teal", win(t1 + 2.2, t1 + 3.6, u, 0.3));
    label("down", sv[2].position.clone().add(V(0, -0.5, 1.3)), "small red", down);
    label("503", sv[1].position.clone().add(V(0, -0.5, 1.3)), "small red", S(t2 + 2.9, t2 + 3.2, u));
    label("503", sv[0].position.clone().add(V(0, -0.5, 1.3)), "small red", S(t2 + 4.1, t2 + 4.4, u));
    label("99.9% × 99.9% × 99.9% ≈ 99.7% up", V(0, 4.6, 0), "code amber", S(lt(3) + 1.5, lt(3) + 2.3, u));
    keyTag("Sync calls couple availability", S(lt(3) + 3, lt(3) + 4, u), "amber");
  } };
})();

// 5 · Asynchronous communication: events on a conveyor
SC[5] = (() => {
  const g = new THREE.Group(); const BZ = 1.4;
  const ord = service(C.teal, { w: 1.5, h: 2.1 }); at(ord, -7, 0, BZ - 0.3); g.add(ord);
  const belt = conveyor(-5, 7.5, BZ); g.add(belt.g);
  const CX = [-1.5, 2.2, 5.9], COL = [C.green, C.violet, C.blue], NM = ["email", "billing", "analytics"];
  const cs = CX.map((x, i) => { const s = service(COL[i], { w: 1.3, h: 1.8 }); at(s, x - 0.4, 0, -2.4); g.add(s); return s; });
  const EV = 3; const orbs = Array.from({ length: EV }, () => { const o = orb(C.amber, 0.3); g.add(o); return o; });
  const copies = []; for (let e = 0; e < EV; e++) for (let c = 0; c < 3; c++) { const o = orb(C.amber, 0.2); g.add(o); copies.push({ o, e, c }); }
  return { group: g, update(u, lt) {
    belt.set(u);
    const T = [lt(1) + 1.2, lt(2) - 0.4, lt(2) + 1.4]; const SPD = 2.4; const online = lt(2) + 3.6;
    const xOf = (e, t) => Math.min(-4.6 + (t - T[e]) * SPD, 7.1 - e * 0.65);
    orbs.forEach((o, e) => { const k = S(T[e] - 0.6, T[e], u); o.visible = u > T[e] - 0.6; const from = mid(ord, 0.2); const on = V(xOf(e, Math.max(u, T[e])), 0.65, BZ); o.position.copy(u < T[e] ? from.lerp(on, k) : on); o.scale.setScalar(1); });
    const off = 1 - S(online, online + 0.5, u); paint(cs[2], colLerp(C.blue, 0x26323c, off), 0.55 - off * 0.4);
    copies.forEach(({ o, e, c }) => {
      const tPass = T[e] + (CX[c] + 4.6) / SPD; let tc = tPass + c * 0.35; if (c === 2) tc = Math.max(tc, online + 0.4 + e * 0.6);
      const xp = xOf(e, tc); fly(o, arc(V(xp, 0.65, BZ), mid(cs[c], 0.2), 1.2), (u - tc) / 0.9, true);
    });
    camKeys(u, [[0, V(-1, 8, 16), V(0, 1, -0.4)], [lt(2), V(1, 8.5, 15), V(0.5, 1, -0.6), 3]]);
    fx("ring", V(-4.6, 0.65, BZ), u, T[0], { flat: 0.4, pal: "holy", size: 0.9 });   // OrderPlaced broadcast on the bus
    label("orders", topOf(ord, 0.4), "tag teal", S(0.4, 1.2, u));
    cs.forEach((s, i) => label(NM[i], topOf(s, 0.4), "tag " + ["", "violet", "blue"][i], S(0.6, 1.4, u)));
    label("broker · Kafka / RabbitMQ", V(1.2, -0.2, BZ + 1.3), "code violet", S(0.8, 1.8, u));
    label("OrderPlaced", orbs[0].position.clone().add(V(0, 1.0, 0)), "code amber", win(T[0], lt(2) + 0.8, u));
    label("published · not waiting", topOf(ord, 1.1), "small teal", win(T[0] + 0.3, lt(3), u));
    label(u < online ? "offline" : "catching up ✓", topOf(cs[2], 1.1), "small " + (u < online ? "dim" : "teal"), S(lt(2), lt(2) + 0.6, u) * (1 - S(lt(3) + 2, lt(3) + 2.6, u)));
    keyTag("Decoupled · eventually consistent", S(lt(3) + 1.2, lt(3) + 2.2, u), "teal");
  } };
})();

// 6 · API gateway
SC[6] = (() => {
  const g = new THREE.Group();
  const CZ = [-2.4, 0, 2.4], CN = ["mobile", "web", "partner"];
  const clients = CZ.map((z, i) => { const c = i === 2 ? server(C.glass, 0.8, 1.1, 0.8) : at(box(i ? 1.2 : 0.6, i ? 0.8 : 1.1, 0.1, mat(0x22323e, { e: C.blue, ei: 0.25 }), 0.05), 0, 0.9, 0); const gg = new THREE.Group(); gg.add(c); at(gg, -7.5, 0, z); g.add(gg); return gg; });
  const gw = new THREE.Group(); [-3.3, 3.3].forEach((z) => gw.add(at(box(0.45, 2.8, 0.45, mat(0x2a3844, { r: 0.5, m: 0.4 }), 0.05), 0, 1.4, z)));
  const lintel = box(0.5, 0.35, 7.1, glow(C.violet, 0.8), 0.05); at(lintel, 0, 2.9, 0); gw.add(lintel); gw.userData.top = lintel; at(gw, -2.4, 0, 0); g.add(gw);
  const field = glassBox(0.12, 2.6, 6.2, C.violet, 0.24); at(field, -2.4, 1.3, 0); g.add(field);
  const SZ = [-3.6, -1.2, 1.2, 3.6], COL = [C.teal, C.amber, C.blue, C.pink], NM = ["users", "orders", "catalog", "payments"];
  const sv = SZ.map((z, i) => { const s = service(COL[i], { w: 1.05, h: 1.5 }); at(s, 4.2, 0, z); g.add(s); return s; });
  const CP = (i) => V(-7.1, 0.9, CZ[i]), GP = (z) => V(-2.4, 0.9, z), SP = (i) => V(3.6, 0.8, SZ[i]);
  const pk = pool(g, 10, C.amber, 0.28);
  const bad = [packet(C.red, 0.3), packet(C.red, 0.3), packet(C.red, 0.3)]; bad.forEach((b) => g.add(b));
  const ag = [0, 1, 2].map(() => { const p = packet(C.teal, 0.26); g.add(p); return p; }); const aIn = packet(C.amber, 0.32), aOut = packet(C.teal, 0.38); g.add(aIn, aOut);
  return { group: g, update(u, lt) {
    stream(pk, u, lt(1) + 0.2, 999, 0.45, 2.2, (m, ts) => { if (ts > lt(2) - 0.5 && ts < lt(3)) return null; const c = m % 3, s = (m * 3 + 1) % 4; const z = lerp(CZ[c], SZ[s], 0.5); return { pts: [CP(c), GP(z), SP(s)], color: COL[s] }; });
    const tb = lt(2) + 0.1; fly(bad[0], [CP(1), GP(0.1), CP(1).add(V(0.4, 0, 0.5))], (u - tb) / 1.8);
    fly(bad[1], [CP(2), GP(2.2), CP(2).add(V(0.4, 0, -0.4))], (u - tb - 1.2) / 1.8); fly(bad[2], [CP(2).add(V(0, 0.5, 0)), GP(2.4).add(V(0, 0.5, 0)), CP(2).add(V(0.4, 0.5, -0.4))], (u - tb - 1.5) / 1.8);
    const ta = lt(2) + 3.0; fly(aIn, [CP(0), GP(-1.2)], (u - ta) / 0.9);
    ag.forEach((p, i) => fly(p, [GP(-1.2), SP(i).add(V(-0.3, 0, 0)), GP(-1.2)], (u - ta - 0.9) / 1.8));
    fly(aOut, [GP(-1.2), CP(0)], (u - ta - 2.8) / 0.9);
    const flash = Math.max(win(tb + 0.7, tb + 1.3, u, 0.2), win(tb + 1.9, tb + 2.6, u, 0.2));
    tint(field.userData.m, colLerp(C.violet, C.red, flash)); tint(gw.userData.top, colLerp(C.violet, C.red, flash), 0.8);
    camKeys(u, [[0, V(-1, 12.5, 12.5), V(-1, 0.4, 0.4)], [lt(2), V(-2.5, 12.5, 12), V(-1.5, 0.4, 0.4), 3], [lt(3), V(-0.5, 13, 13), V(-0.8, 0.4, 0.6), 3]]);
    clients.forEach((c, i) => label(CN[i], V(-8.9, 0.6, CZ[i]), "small", S(0.4, 1.2, u)));
    sv.forEach((s, i) => label(NM[i], s.position.clone().add(V(2.0, 0.6, 0)), "small " + ["teal", "amber", "blue", "violet"][i], S(0.6, 1.4, u)));
    label("API gateway", V(-2.4, 3.5, -3.3), "tag violet", S(0.8, 1.6, u));
    label("route by path: /orders → orders", V(-2.4, 4.2, 0), "code", win(lt(1) + 0.5, lt(2) - 0.2, u));
    label("401 no token", GP(0.1).add(V(0, 1.5, 0.6)), "code red", win(tb + 0.6, tb + 2.2, u, 0.3));
    label("429 rate limit", GP(2.4).add(V(0, 1.5, 0.6)), "code red", win(tb + 2.0, tb + 3.4, u, 0.3));
    label("3 calls → 1 response", GP(-1.2).add(V(0, 2.2, -1)), "code teal", win(ta + 0.8, lt(3) + 0.8, u, 0.3));
    label("thin: routing & policy, no business logic", V(-0.8, 0, 4.6), "tag amber", S(lt(3) + 0.4, lt(3) + 1.2, u));
    keyTag("One front door", S(lt(3) + 2.4, lt(3) + 3.4, u), "violet");
  } };
})();

// 7 · Service discovery: a registry with heartbeats
SC[7] = (() => {
  const g = new THREE.Group();
  const reg = glassBox(2.2, 2.8, 1.6, C.violet, 0.14); at(reg, -0.6, 1.4, -1.6); g.add(reg);
  const rc = cell(C.violet, 1.4, 2.0, 0.9, 0.5); at(rc, -0.6, 1.2, -1.6); g.add(rc);
  const caller = service(C.teal, { w: 1.4, h: 2 }); at(caller, -7, 0, 0.8); g.add(caller);
  const IP = [V(4.3, 0, 1.4), V(6.4, 0, -1), V(4.3, 0, -3.4)];
  const inst = IP.map((p) => { const s = service(C.amber, { w: 1.1, h: 1.6, db: false }); s.position.copy(p); g.add(s); return s; });
  const RP = V(-0.6, 1.4, -1.6);
  const beats = []; inst.forEach((_, i) => { for (let b = 0; b < 2; b++) { const o = orb(C.pink, 0.13); g.add(o); beats.push({ o, i, b }); } });
  const q = packet(C.teal, 0.3), r = packet(C.violet, 0.3), call = packet(C.amber, 0.34); g.add(q, r, call);
  const ADDR = ["10.0.1.7", "10.0.2.4", "10.0.3.9"];
  return { group: g, update(u, lt) {
    const reg_t = IP.map((_, i) => lt(1) + 0.4 + i * 0.8); const die = lt(2) + 3.6;
    inst.forEach((s, i) => { pop(s, S(reg_t[i] - 0.5, reg_t[i], u)); const d = i === 2 ? S(die, die + 0.6, u) : 0; paint(s, colLerp(C.amber, C.red, d)); s.position.y = -d * 0.4; });
    beats.forEach(({ o, i, b }) => {
      const per = 1.6, t0 = reg_t[i] + b * per / 2; const c = Math.floor((u - t0) / per); const ts = t0 + c * per;
      const alive = i !== 2 || ts < die; fly(o, [mid(inst[i], 0.4), RP], c >= 0 && alive ? (u - ts) / 0.9 : -1);
    });
    const tq = lt(2) + 0.2; const CP = mid(caller, 0.3);
    fly(q, [CP, RP], (u - tq) / 1.1); fly(r, [RP, CP], (u - tq - 1.2) / 1.1); fly(call, arc(CP, mid(inst[0], 0.2), 1.8), (u - tq - 2.4) / 1.3, true);
    camKeys(u, [[0, V(0, 8, 15.5), V(0, 1, -0.8)], [lt(2), V(-1.5, 8.5, 15), V(-0.5, 1, -0.8), 3], [lt(3), V(1, 9, 16), V(0, 1.2, -1), 3]]);
    fx("poof", mid(inst[2], 0.2), u, die + 0.5, { pal: "smoke", size: 1.4 });                    // dead instance drops out
    const rows = ADDR.map((a, i) => (u < reg_t[i] ? null : i === 2 && u > die + 1.4 ? null : `payments  ${a}  ${i === 2 && u > die ? "✗" : "♥"}`)).filter(Boolean);
    label(["registry", ...rows].join("\n"), V(-0.6, 4.6, -1.6), "panel", S(lt(0) + 1.5, lt(0) + 2.5, u));
    label("orders", topOf(caller, 0.4), "tag teal", S(0.4, 1.2, u));
    inst.forEach((s, i) => label("payments #" + (i + 1), s.position.clone().add(V(1.7, 0.4, 0)), "small amber", S(reg_t[i], reg_t[i] + 0.5, u) * (i === 2 ? 1 - S(die + 1, die + 1.6, u) : 1)));
    label("heartbeat", V(2.0, 2.7, 0), "small", win(reg_t[0] + 0.6, lt(2) + 0.2, u));
    label("where is payments?", CP.clone().lerp(RP, 0.5).add(V(0, 0.9, 0)), "code", win(tq, tq + 2.4, u, 0.3));
    label("missed heartbeats → removed", inst[2].position.clone().add(V(0, 2.6, 0)), "small red", S(die + 0.4, die + 1, u));
    ["Consul", "Eureka", "Kubernetes DNS"].forEach((n, i) => label(n, V(-4.5 + i * 4, 0, 3.0), "tag violet", S(lt(3) + 0.3 + i * 0.5, lt(3) + 1 + i * 0.5, u)));
    keyTag("Look up by name, not address", S(lt(3) + 3, lt(3) + 4, u), "violet");
  } };
})();

// 8 · Load balancing
SC[8] = (() => {
  const g = new THREE.Group();
  const caller = service(C.teal, { w: 1.4, h: 2 }); at(caller, -7, 0, 0); g.add(caller);
  const hub = new THREE.Group(); hub.add(at(cyl(0.95, 0.4, mat(C.violet, { e: C.violet, ei: 0.5 })), 0, 0.9, 0)); hub.add(at(cyl(0.5, 0.7, mat(0x1c2a35)), 0, 0.35, 0)); at(hub, -2.2, 0, 0); g.add(hub);
  const IZ = [-3.3, -1.1, 1.1, 3.3];
  const inst = IZ.map((z) => { const s = service(C.amber, { w: 1.05, h: 1.5, db: false }); at(s, 4.2, 0, z); g.add(s); return s; });
  const pk = pool(g, 12, C.amber, 0.26);
  return { group: g, update(u, lt) {
    const t0 = lt(1) + 0.2, dt = 0.42, tr = 2.0; const tC = lt(2) + 3.2, tBad = lt(3) + 0.4;
    const CP = mid(caller, 0.2), HP = V(-2.2, 1.1, 0), IPt = (i) => V(3.6, 0.8, IZ[i]);
    const target = (m, ts) => (ts >= tBad ? [0, 1, 3][m % 3] : m % 4);
    const route = (m, ts) => { const i = target(m, ts); return ts < tC ? { pts: [CP, HP, IPt(i)] } : { pts: [CP, V(-1, 1.6, IZ[i] * 0.6), IPt(i)], smooth: true }; };
    stream(pk, u, t0, 999, dt, tr, route);
    const cnt = [0, 0, 0, 0]; for (let m = 0; t0 + m * dt + tr <= u; m++) cnt[target(m, t0 + m * dt)]++;
    const bad = S(tBad - 0.3, tBad, u); paint(inst[2], colLerp(C.amber, C.red, bad));
    setOpacity(hub, 1 - S(tC - 0.4, tC + 0.3, u) * 0.75);
    camKeys(u, [[0, V(-0.5, 12, 13), V(-0.5, 0.4, 0.3)], [lt(2), V(-2, 12, 13), V(-0.8, 0.4, 0.3), 3], [lt(3), V(0.5, 12.5, 13), V(0, 0.4, 0.3), 3]]);
    label("orders", topOf(caller, 0.4), "tag teal", S(0.4, 1.2, u));
    inst.forEach((s, i) => label(i === 2 && bad > 0.5 ? "payments #3 · unhealthy → skipped" : `payments #${i + 1}  · ${cnt[i]} req`, s.position.clone().add(V(i === 2 && bad > 0.5 ? 3.0 : 2.4, 0.6, 0)), "small " + (i === 2 && bad > 0.5 ? "red" : "amber"), S(0.6, 1.4, u)));
    label("round robin", V(-2.2, 2.4, 0), "code violet", win(lt(1) + 0.6, tC - 0.6, u));
    label("server-side: balancer in front", V(-2.2, -0.6, 2.6), "tag violet", win(lt(2) + 0.2, tC, u));
    label("client-side: caller picks from the registry", V(-2.8, -0.6, 2.6), "tag teal", S(tC, tC + 0.6, u));
    keyTag("Spread load · skip the unhealthy", S(lt(3) + 2, lt(3) + 3, u), "teal");
  } };
})();

// 9 · Circuit breaker: a physical switch
SC[9] = (() => {
  const g = new THREE.Group();
  const caller = service(C.teal, { w: 1.4, h: 2 }); at(caller, -7, 0, 0); g.add(caller);
  const dep = service(C.amber, { w: 1.5, h: 2.1 }); at(dep, 4.8, 0, 0); g.add(dep);
  g.add(at(box(3.4, 0.35, 1.6, mat(0x1c2a35, { r: 0.6 }), 0.05), -1, 0.18, 0));
  g.add(at(cyl(0.18, 0.9, mat(C.grey, { m: 0.6, r: 0.3 })), -2.3, 0.8, 0), at(cyl(0.18, 0.9, mat(C.grey, { m: 0.6, r: 0.3 })), 0.3, 0.8, 0));
  const piv = new THREE.Group(); at(piv, -2.3, 1.3, 0); g.add(piv);
  const arm = box(2.8, 0.2, 0.32, mat(C.teal, { e: C.teal, ei: 0.7 }), 0.08); at(arm, 1.4, 0, 0); piv.add(arm);
  const knob = sph(0.26, mat(C.white, { e: C.white, ei: 0.2 })); at(knob, 2.8, 0.1, 0); piv.add(knob);
  const W1 = mid(caller, 0.2), W2 = V(-2.3, 1.3, 0), W3 = V(0.3, 1.3, 0), W4 = mid(dep, 0.2);
  link(g, [W1, W2.clone().add(V(-0.2, 0, 0))], C.glass, 0.04, 0.5); link(g, [W3.clone().add(V(0.2, 0, 0)), W4], C.glass, 0.04, 0.5);
  const pk = pool(g, 8, C.amber, 0.28);
  return { group: g, update(u, lt) {
    const t0 = lt(0) + 0.8, dt = 0.75; const tTrip = lt(1) + 2.4, tHalf = lt(3) + 1.6, tTrial = tHalf + 0.3, tClose = tHalf + 3.0;
    const st = u < tTrip ? 0 : u < tHalf ? 1 : u < tClose ? 2 : 0; // 0 closed, 1 open, 2 half-open
    piv.rotation.z = u < tTrip ? 0 : u < tHalf ? lerp(0, 1.05, S(tTrip, tTrip + 0.4, u)) : u < tClose ? lerp(1.05, 0.42, S(tHalf, tHalf + 0.5, u)) : lerp(0.42, 0, S(tClose, tClose + 0.4, u));
    tint(arm, [C.teal, C.red, C.amber][st], 0.8);
    const heal = S(tHalf - 0.5, tHalf, u); paint(dep, colLerp(C.red, C.teal, heal), 0.5 + (1 - heal) * 0.4);
    const route = (m, ts) => {
      if (ts < tTrip - 1.4) return { pts: [W1, W2, W3, W4, W3, W2, W1], travel: 3.0, color: C.red };
      if (ts >= tTrip && ts < tHalf - 0.6) return { pts: [W1, W2.clone().add(V(-0.3, 0, 0)), W1], travel: 1.6, color: C.amber };
      if (ts >= tClose + 0.2) return { pts: [W1, W2, W3, W4, W3, W2, W1], travel: 3.0, color: C.teal };
      return null;
    };
    stream(pk.slice(0, 7), u, t0, 999, dt, 3.0, route);
    fly(pk[7], [W1, W2, W3, W4, W3, W2, W1], (u - tTrial) / 2.4); tint(pk[7], C.teal, 1.1);
    let fails = 0; for (let m = 0; t0 + m * dt < tTrip - 1.4; m++) if (t0 + m * dt + 1.6 <= u) fails++;
    camKeys(u, [[0, V(-1, 7, 14), V(-1, 1.2, 0)], [lt(1), V(-1.5, 6.5, 13), V(-1.1, 1.3, 0), 3], [lt(3), V(-0.5, 7, 13.5), V(-1, 1.2, 0), 3]]);
    fx("zap", V(0.3, 1.4, 0), u, tTrip, { to: V(-1.0, 3.75, 0), pal: "elec" });       // breaker trips open: an arc off the contact
    fx("sparkle", W4.clone().add(V(0, 0.6, 0)), u, tTrial + 1.2, { pal: "teal" });       // the trial call succeeds (ends before the key tag lands)
    label("caller", topOf(caller, 0.4), "tag teal", S(0.4, 1.2, u));
    label("inventory", topOf(dep, 0.4), "tag " + (heal > 0.5 ? "teal" : "red"), S(0.4, 1.2, u));
    label(["CLOSED", "OPEN", "HALF-OPEN"][st], V(-1, 4.0, 0), "tag " + ["teal", "red", "amber"][st], S(0.6, 1.4, u));
    label(`failures ${Math.min(fails, 5)} / 5`, V(-1, -0.6, 1.5), "code " + (fails >= 5 ? "red" : "amber"), S(t0, t0 + 0.5, u) * (1 - S(lt(2), lt(2) + 0.5, u)));
    label("fail fast → fallback", W1.clone().add(V(2.4, 1.6, 0)), "code amber", win(lt(2) + 0.2, tHalf - 0.3, u));
    label("cool-down…", V(-1, -0.6, 1.5), "code", win(lt(3) - 0.3, tHalf, u, 0.3));
    label("trial call ✓ → close", V(-1, -0.6, 1.5), "code teal", S(tTrial + 1.4, tTrial + 1.9, u));
    keyTag("Fail fast, recover safely", S(lt(3) + 4.6, lt(3) + 5.4, u), "amber");
  } };
})();

// 10 · Retries, timeouts and backoff with jitter
SC[10] = (() => {
  const g = new THREE.Group(); const X = (t) => -6 + t * 0.82;
  const client = service(C.teal, { w: 1.2, h: 1.7, db: false }); at(client, -8.3, 0, 0); g.add(client);
  const axis = rod(C.grey, 0.025, 0.4); axis.userData.set(V(X(0) - 0.5, 0.03, 0), V(X(16), 0.03, 0)); g.add(axis);
  const AT = [0, 1, 3, 7, 15];
  const tries = AT.map((t, i) => { const c = cell(i === 4 ? C.teal : C.red, 0.5, 0.5, 0.5, 0.5); at(c, X(t), 0.3, 0); g.add(c); return c; });
  const tbar = box(1, 0.12, 0.12, glow(C.amber, 0.9), 0.03); g.add(tbar);
  const req = packet(C.amber, 0.3); g.add(req);
  setSeed(5); const herd = [], spread = [];
  for (let c = 0; c < 5; c++) for (let i = 1; i < 4; i++) {
    const h = cell(C.red, 0.4, 0.4, 0.4, 0.5); at(h, X(AT[i]), 0.22 + c * 0.42, -2.4); g.add(h); herd.push({ h, c, i });
    const s = cell(C.teal, 0.4, 0.4, 0.4, 0.5); const jt = AT[i] + (rnd() - 0.3) * (AT[i] - AT[i - 1]) * 0.9; at(s, X(jt), 0.22, 2.4); g.add(s); spread.push({ s, c, i });
  }
  const coin1 = cyl(0.4, 0.1, glow(C.amber, 0.8)), coin2 = cyl(0.4, 0.1, glow(C.red, 0.8)); g.add(coin1, coin2);
  return { group: g, update(u, lt) {
    const t1 = lt(1) + 0.3; const rk = clamp((u - t1) / 1.2);
    req.visible = u > t1 && u < lt(2) + 0.2; req.position.copy(V(X(0) - 1.4, 1, 0).lerp(V(X(0) + 1.0, 1, 0), rk)); req.scale.setScalar(1);
    const tk = S(t1 + 0.6, t1 + 2.8, u); tbar.scale.set(Math.max(0.01, tk * 2.2), 1, 1); tbar.position.set(X(0) - 0.5 + tk * 1.1, 1.7, 0); tbar.visible = u > t1 + 0.6 && u < lt(2) + 0.2;
    tint(tbar, colLerp(C.amber, C.red, S(t1 + 2.6, t1 + 2.9, u)), 0.9);
    const T2 = lt(2) + 0.2; tries.forEach((c, i) => { const k = S(T2 + i * 0.7, T2 + i * 0.7 + 0.4, u); pop(c, k); c.position.y = 0.3 + (1 - k) * 1.5; });
    const J = lt(2) + 4.2; const fade = 1 - S(lt(3) + 0.3, lt(3) + 1, u);
    herd.forEach(({ h, c }) => pop(h, S(J + c * 0.12, J + c * 0.12 + 0.3, u) * fade));
    spread.forEach(({ s, c }) => pop(s, S(J + 1.2 + c * 0.12, J + 1.5 + c * 0.12, u) * fade));
    const tc = lt(3) + 1.6; [coin1, coin2].forEach((cn, i) => { at(cn, X(9) + i * 1.0, 0.1 + i * 0.12, 2.0); pop(cn, S(tc + i * 0.7, tc + i * 0.7 + 0.4, u)); });
    camKeys(u, [[0, V(-1, 7, 14), V(-0.5, 0.9, 0)], [lt(2), V(0, 9, 15.5), V(0, 0.5, 0), 3], [lt(3), V(1, 8.5, 14.5), V(0.5, 0.6, 0.6), 3]]);
    label("client", topOf(client, 0.4), "tag teal", S(0.4, 1.2, u));
    label("timeout 2 s → give up", V(X(0) + 0.6, 2.4, 0), "code red", win(t1 + 2.6, lt(2) + 0.2, u, 0.3));
    [[0, 1, "1 s"], [1, 3, "2 s"], [3, 7, "4 s"], [7, 15, "8 s"]].forEach(([a, b, s], i) => label("wait " + s, V(X((a + b) / 2), 1.05, 0), "small amber", S(T2 + (i + 1) * 0.7, T2 + (i + 1) * 0.7 + 0.4, u) * fade));
    label("✓", V(X(15), 1.0, 0), "num teal", S(T2 + 3, T2 + 3.4, u));
    label("no jitter: everyone retries together", V(X(3), 2.6, -2.4), "small red", S(J, J + 0.5, u) * fade);
    label("with jitter: spread out", V(X(3), 0.9, 2.4), "small teal", S(J + 1.2, J + 1.7, u) * fade);
    label("GET /orders/42  → safe to retry", V(-2, 3.0, 0), "code teal", S(lt(3) + 0.4, lt(3) + 1.2, u));
    label("POST /charge  → retry = charged twice", V(-2, 2.2, 0), "code red", S(tc - 0.4, tc + 0.4, u));
    keyTag("Backoff + jitter · idempotent only", S(lt(3) + 3.2, lt(3) + 4.2, u), "amber");
  } };
})();

// 11 · Saga: dominoes forward, then an undo wave backwards
SC[11] = (() => {
  const g = new THREE.Group(); const DX = [-3.6, -1.2, 1.2], DH = 3.2, NM = ["create order", "take payment", "reserve stock"], UNDO = ["cancel order", "refund payment"];
  const COL = [C.teal, C.violet, C.amber];
  const doms = DX.map((x) => { const p = new THREE.Group(); const d = box(0.45, DH, 1.7, mat(C.blue, { e: C.blue, ei: 0.3 }), 0.06); at(d, -0.225, DH / 2, 0); p.add(d); at(p, x + 0.225, 0, 0); g.add(p); return { p, d }; });
  const SVX = [-5.4, -1.2, 3.0];
  const sv = COL.map((c, i) => { const s = service(c, { w: 1.1, h: 1.5 }); at(s, SVX[i] + 0.6, 0, -3.6); g.add(s); return s; });
  const orch = sph(0.45, glow(C.pink, 0.9)); at(orch, -1.2, 5.6, -1.8); g.add(orch);
  return { group: g, update(u, lt) {
    const F = [lt(1) + 0.4, lt(1) + 1.8, lt(1) + 3.2]; const fail = F[2] + 0.4;
    const LEAN = -0.72; const U1 = lt(2) + 1.6, U0 = lt(2) + 3.6;
    doms.forEach(({ p, d }, i) => {
      let a = 0;
      if (i < 2) { a = LEAN * S(F[i], F[i] + 0.8, u); const back = i === 1 ? S(U1, U1 + 0.9, u) : S(U0, U0 + 0.9, u); a *= 1 - back; }
      else a = -0.12 * Math.sin(clamp((u - F[2]) / 1.0) * Math.PI * 3) * (1 - S(F[2] + 0.6, F[2] + 1.2, u));
      p.rotation.z = a;
      const done = i < 2 ? S(F[i] + 0.4, F[i] + 0.9, u) : 0; const undone = i === 1 ? S(U1, U1 + 0.6, u) : i === 0 ? S(U0, U0 + 0.6, u) : 0;
      const failed = i === 2 ? S(fail, fail + 0.4, u) : 0;
      tint(d, colLerp(colLerp(C.blue, C.teal, done), i === 2 ? C.red : C.amber, i === 2 ? failed : undone), 0.3 + done * 0.3);
      paint(sv[i], colLerp(COL[i], i === 2 ? C.red : C.amber, i === 2 ? failed : undone));
    });
    pop(orch, S(lt(3) + 1.6, lt(3) + 2.2, u)); orch.position.y = 5.6 + Math.sin(u * 2) * 0.1;
    camKeys(u, [[0, V(-0.5, 6, 14.5), V(-0.5, 1.8, -0.8)], [lt(2), V(1.5, 6.5, 13.5), V(-0.5, 1.8, -0.8), 3], [lt(3), V(-0.5, 7, 15), V(-0.5, 2.2, -1), 3]]);
    fx("boom", V(DX[2], DH * 0.62, 0), u, fail, { size: 1.1 });                       // reserve stock fails
    NM.forEach((n, i) => label(n, V(DX[i], -0.5, 1.4), "code " + (i === 2 && u > fail ? "red" : u > F[i] + 0.6 && i < 2 ? "teal" : ""), S(0.4 + i * 0.3, 1.2 + i * 0.3, u)));
    ["orders", "payments", "inventory"].forEach((n, i) => label(n, topOf(sv[i], 0.35), "small", S(0.6, 1.4, u)));
    label("no global transaction", V(-1.2, 4.9, 0), "tag", win(lt(0) + 2.5, lt(1) + 0.3, u));
    label("out of stock ✗", V(DX[2], DH + 0.7, 0), "tag red", S(fail, fail + 0.5, u));
    label("↩ " + UNDO[1], V(DX[1] - 0.8, DH + 1.5, 0.3), "code amber", S(U1, U1 + 0.5, u));
    label("↩ " + UNDO[0], V(DX[0] - 1.2, DH + 0.7, 0.3), "code amber", S(U0, U0 + 0.5, u));
    label("choreography: each service reacts to events", V(5.8, 1.0, 0.8), "small", S(lt(3) + 0.3, lt(3) + 1, u));
    label("orchestrator: one coordinator", V(-1.2, 6.4, -1.8), "small violet", S(lt(3) + 1.8, lt(3) + 2.4, u));
    keyTag("A compensating step for each", S(lt(3) + 3.2, lt(3) + 4.2, u), "amber");
  } };
})();

// 12 · Event sourcing: a stack of event slips, replayed into state
SC[12] = (() => {
  const g = new THREE.Group(); const EV = ["AccountOpened", "Deposited 100", "Withdrew 30", "Deposited 50"], D = [0, 100, -30, 50], EC = [C.blue, C.teal, C.red, C.teal];
  const SXp = -3.8; const slips = EV.map((_, i) => { const s = box(3.4, 0.16, 1.5, mat(EC[i], { e: EC[i], ei: 0.35, r: 0.5 }), 0.05); g.add(s); return s; });
  const shelf = glassBox(3.8, 3.8, 1.9, C.glass, 0.05); at(shelf, SXp, 1.9, 0); g.add(shelf);
  const ghosts = EV.map((_, i) => { const s = box(1.2, 0.12, 0.7, glow(EC[i], 1, 0.9), 0.04); g.add(s); return s; });
  const state = cell(C.violet, 1.8, 1, 1.8, 0.5); g.add(state); const SP = V(4, 0, 0);
  return { group: g, update(u, lt) {
    const sy = (i) => 0.35 + i * 0.95;
    slips.forEach((s, i) => { const t = lt(1) + 0.1 + i * 1.1; const k = S(t, t + 0.6, u); s.position.set(SXp, lerp(6, sy(i), k), 0); pop(s, S(t - 0.2, t, u)); });
    const R = (i) => lt(2) + 0.3 + i * 1.0; let bal = 0;
    ghosts.forEach((gh, i) => { fly(gh, arc(V(SXp, sy(i), 0), SP.clone().add(V(0, 2.6, 0)), 1.5), (u - R(i)) / 0.8, true); if (u >= R(i) + 0.8) bal += D[i]; });
    const tt = lt(3) + 1.8; const back = win(tt, tt + 3.5, u, 0.3);
    const shown = lerp(bal, 70, back);
    const h = Math.max(0.2, 0.25 + shown * 0.02); state.position.set(SP.x, h / 2, SP.z); state.visible = u > lt(2); state.scale.set(1, h, 1);
    slips.forEach((s, i) => tint(s, colLerp(EC[i], 0x26323c, i === 3 ? back : 0), 0.35));
    camKeys(u, [[0, V(0, 6, 14), V(0, 2, 0)], [lt(2), V(2, 6.5, 13.5), V(0.5, 2, 0), 3], [lt(3), V(0, 7, 14.5), V(0, 2, 0), 3]]);
    slips.forEach((s, i) => label(EV[i], s.position.clone().add(V(0, 0.3, 0.8)), "code", s.visible ? S(lt(1) + 0.4 + i * 1.1, lt(1) + 0.8 + i * 1.1, u) : 0));
    label("event log · append only", V(SXp, 4.4, 0), "tag blue", S(lt(0) + 1.5, lt(0) + 2.5, u));
    label("current state", V(SP.x, -0.6, 1.6), "small violet", S(lt(2), lt(2) + 0.6, u));
    label(`balance = ${bal}`, V(SP.x, h + 0.8, 0), "code violet", S(lt(2), lt(2) + 0.6, u) * (1 - S(tt, tt + 0.3, u)));
    label("replay", V(0.2, 4.6, 0), "tag amber", win(lt(2) + 0.2, lt(3), u));
    label("time travel: balance after event 3 = 70", V(SP.x - 0.5, h + 1.6, 0), "code amber", back);
    label("snapshots · schema versions", V(0.2, -0.6, 2.2), "small", S(lt(3) + 3.5, lt(3) + 4.2, u));
    keyTag("Store events · replay to rebuild", S(lt(3) + 4.5, lt(3) + 5.4, u), "violet");
  } };
})();

// 13 · CQRS: one building splits into a write tower and a read tower
SC[13] = (() => {
  const g = new THREE.Group();
  const wr = service(C.amber, { w: 1.6, h: 2.8 }), rd = service(C.teal, { w: 1.6, h: 2.8 }); g.add(wr, rd);
  const reps = [1, 2].map(() => { const s = service(C.teal, { w: 1.3, h: 2.2 }); g.add(s); return s; });
  const wc = pool(g, 3, C.amber, 0.3), qp = pool(g, 8, C.teal, 0.26), ch = Array.from({ length: 4 }, () => { const o = orb(C.violet, 0.2); g.add(o); return o; });
  const pipe = link(g, [V(-2.4, 1.6, 0), V(2.6, 1.6, 0)], C.violet, 0.05, 0.6);
  return { group: g, update(u, lt) {
    const k = S(lt(1) + 0.1, lt(1) + 1.6, u);
    wr.position.set(lerp(-0.85, -3.6, k), 0, 0); rd.position.set(lerp(0.85, 3.2, k), 0, 0);
    pop(wr.userData.db, k); pop(rd.userData.db, k);
    const rp = [V(4.2, 0, -2.6), V(5.8, 0, 2.0)]; reps.forEach((s, i) => { s.position.copy(rp[i]); pop(s, S(lt(2) + 2.2 + i * 0.5, lt(2) + 2.8 + i * 0.5, u)); });
    setOpacity(pipe, S(lt(2), lt(2) + 0.6, u));
    stream(wc, u, lt(1) + 1.8, 999, 0.9, 1.6, () => ({ pts: [V(-8, 1.2, 1.6), mid(wr, 0.1)] }));
    stream(ch, u, lt(2) + 0.4, 999, 0.6, 2.0, () => ({ pts: [V(-2.2, 1.6, 0), V(2.4, 1.6, 0)] }));
    stream(qp, u, lt(2) + 2.8, 999, 0.25, 1.6, (m) => { const t = [rd, ...reps][m % 3]; return { pts: [V(9, 1.1, -1 + (m % 4) * 0.8), mid(t, 0)] }; });
    const lag = S(lt(3) + 0.4, lt(3) + 1.2, u);
    camKeys(u, [[0, V(0, 6.5, 13.5), V(0, 1.6, 0)], [lt(1), V(-1, 7, 15), V(0, 1.4, 0), 3], [lt(2), V(1.5, 8, 16), V(0.8, 1.3, -0.2), 3]]);
    label("one model for everything", V(0, 4, 0), "tag", S(0.5, 1.3, u) * (1 - S(lt(1), lt(1) + 0.6, u)));
    label("write model · commands", topOf(wr, 0.45), "tag amber", S(lt(1) + 1, lt(1) + 1.8, u));
    label("PlaceOrder · rules · validation", V(-3.6, -0.6, 2.0), "code amber", win(lt(1) + 2, lt(3), u));
    label("read model · queries", topOf(rd, 0.45), "tag teal", S(lt(1) + 1.2, lt(1) + 2, u));
    label("changes", V(0, 2.3, 0), "small violet", S(lt(2) + 0.4, lt(2) + 1, u));
    label("scaled on its own", V(5.8, 3.2, 2.0), "small teal", S(lt(2) + 3, lt(2) + 3.6, u));
    label("read side ≈ 200 ms behind", V(0, -0.7, 1.8), "code amber", lag);
    keyTag("Separate write and read models", S(lt(3) + 2.2, lt(3) + 3.2, u), "teal");
  } };
})();

// 14 · Outbox pattern
SC[14] = (() => {
  const g = new THREE.Group();
  const svc = service(C.teal, { w: 1.5, h: 2.1, db: false }); at(svc, -7, 0, 0); g.add(svc);
  const tOrders = dbCyl(C.blue, 0.65, 1.3), tOut = dbCyl(C.amber, 0.65, 1.3); at(tOrders, -3.4, 0, -0.9); at(tOut, -3.4, 0, 1.2); g.add(tOrders, tOut);
  const txb = glassBox(2.4, 2.1, 4.0, C.teal, 0.07); at(txb, -3.4, 1.05, 0.15); g.add(txb);
  const relay = server(C.violet, 0.9, 1.4, 0.9); at(relay, 0.4, 0, 1.2); g.add(relay);
  const belt = conveyor(2.4, 8.4, 0.6); g.add(belt.g);
  const w1 = packet(C.blue, 0.32), e1 = orb(C.amber, 0.26), w2a = packet(C.blue, 0.32), w2b = packet(C.amber, 0.32), r1 = orb(C.amber, 0.26), r2 = orb(C.amber, 0.26); g.add(w1, e1, w2a, w2b, r1, r2);
  const SP = mid(svc, 0.2), OP = V(-3.4, 1.6, -0.9), XP = V(-3.4, 1.6, 1.2), BP = V(3.2, 0.7, 0.6), RLY = V(0.4, 1.0, 1.2);
  return { group: g, update(u, lt) {
    belt.set(u);
    const ta = lt(0) + 2.4; fly(w1, [SP, OP], (u - ta) / 1.0);
    const tb = ta + 1.4; const brk = S(tb + 1.0, tb + 1.3, u);
    fly(e1, arc(SP, BP, 2.6), u < tb + 1.06 ? (u - tb) / 2.2 : u < lt(2) ? 0.48 : -1, true); tint(e1, colLerp(C.amber, C.red, brk), 1.2);
    setOpacity(txb, S(lt(2) + 0.2, lt(2) + 0.8, u));
    const tc = lt(2) + 1.2; fly(w2a, [SP, OP], (u - tc) / 1.0); fly(w2b, [SP, XP], (u - tc) / 1.0);
    const tr = lt(3) + 0.2;
    const onBelt = (t0, i) => V(Math.min(3.4 + (u - t0) * 1.2, 7.8 - i * 0.7), 0.65, 0.6);
    fly(r1, [XP, RLY, BP], (u - tr) / 1.8); if (u > tr + 1.8) { r1.visible = true; r1.position.copy(onBelt(tr + 1.8, 0)); }
    fly(r2, [XP, RLY, BP], (u - tr - 2.0) / 1.8); if (u > tr + 3.8) { r2.visible = true; r2.position.copy(onBelt(tr + 3.8, 1)); }
    tint(r2, colLerp(C.amber, C.pink, S(tr + 3.8, tr + 4.2, u)), 1.2);
    camKeys(u, [[0, V(-1, 7, 14.5), V(-0.5, 1.2, 0)], [lt(2), V(-3, 7.5, 13.5), V(-2.2, 1.1, 0), 3], [lt(3), V(0.5, 7.5, 14.5), V(0, 1.1, 0.3), 3]]);
    fx("boom", pathAt(arc(SP, BP, 2.6), 0.48), u, tb + 1.06, { size: 0.9 });          // publish fails: the event is lost
    label("orders service", topOf(svc, 0.4), "tag teal", S(0.4, 1.2, u));
    label("orders", V(-3.4, 1.7, -1.6), "small blue", S(0.6, 1.4, u)); label("outbox", V(-3.4, -0.3, 2.3), "small amber", S(0.6, 1.4, u));
    label("broker", V(5.4, -0.2, 1.8), "small violet", S(0.6, 1.4, u));
    label("1. save order ✓", V(-5.2, 3.0, 0), "code teal", win(ta + 0.8, lt(2), u, 0.3));
    label("2. publish ✗ broker down → event lost", polyAt([SP, BP], 0.5).add(V(0.5, 3.0, 0)), "code red", win(tb + 1.1, lt(2), u, 0.3));
    label("BEGIN · insert order · insert event · COMMIT", V(-3.4, 3.4, 0.15), "code teal", S(lt(2) + 1.4, lt(2) + 2.2, u));
    label("relay", V(0.4, 2.0, 1.2), "small violet", S(lt(3), lt(3) + 0.5, u));
    label("at least once → dedupe by event ID", V(5.2, 2.0, 0.6), "code amber", S(tr + 3.8, tr + 4.4, u));
    keyTag("Same transaction, then publish", S(lt(3) + 4.8, lt(3) + 5.6, u), "teal");
  } };
})();

// 15 · Containers: the same crate from dev to prod
SC[15] = (() => {
  const g = new THREE.Group();
  const lap = new THREE.Group(); lap.add(at(box(2.2, 0.1, 1.5, mat(0x2a3844), 0.03), 0, 0.05, 0)); const scr = box(2.2, 1.4, 0.08, mat(0x18242e, { e: C.teal, ei: 0.25 }), 0.03); scr.rotation.x = -0.25; at(scr, 0, 0.8, -0.8); lap.add(scr); at(lap, -5, 0, 0); g.add(lap);
  const srv = server(C.glass, 1.2, 2, 1.2); at(srv, 5, 0, 0); g.add(srv);
  const parts = [["code", C.teal], ["runtime", C.violet], ["libraries", C.amber]].map(([n, c]) => { const b = cell(c, 0.55, 0.55, 0.55, 0.5); g.add(b); return { b, n }; });
  const PX = [-5, 0, 5]; const crates = PX.map(() => { const c = crate(C.blue, 2.2, 1.1, 1.1); g.add(c); return c; });
  const pads = PX.map((x) => { const p = at(box(3, 0.16, 2, mat(0x1c2a35, { r: 0.8 }), 0.05), x, 0.08, 0); g.add(p); return p; });
  const kernel = at(box(15.5, 0.35, 2.8, mat(C.violet, { e: C.violet, ei: 0.25 }), 0.06), 0, -0.2, 0); g.add(kernel);
  return { group: g, update(u, lt) {
    const out = S(lt(2) - 0.6, lt(2), u); pop(lap, 1 - out); pop(srv, 1 - out);
    tint(srv.children[0], colLerp(0x1c2a35, C.red, win(lt(0) + 2.6, lt(1), u) * 0.6));
    parts.forEach(({ b }, i) => { const k = S(lt(1) + 1.2, lt(1) + 2.4, u); b.position.copy(V(-1.1 + i * 1.1, 3.6 + Math.sin(u * 2 + i) * 0.1, 0).lerp(V(-0.5 + i * 0.5, 0.55, 0), k)); pop(b, S(lt(1), lt(1) + 0.5, u) * (1 - S(lt(1) + 2.6, lt(1) + 2.9, u))); });
    const close = S(lt(1) + 2.3, lt(1) + 2.9, u);
    crates.forEach((c, i) => {
      if (i === 1) { c.position.set(0, 0.16, 0); pop(c, close); return; }
      const k = S(lt(2) + 0.6 + (i === 2 ? 0.5 : 0), lt(2) + 1.6 + (i === 2 ? 0.5 : 0), u);
      c.position.set(lerp(0, PX[i], k), 0.16 + Math.sin(k * Math.PI) * 1.4, 0); pop(c, k > 0.001 ? 1 : 0);
    });
    pads.forEach((p, i) => setOpacity(p, i === 1 ? S(lt(2) - 0.3, lt(2) + 0.3, u) : S(lt(2), lt(2) + 0.6, u)));
    setOpacity(kernel, S(lt(3) + 0.3, lt(3) + 1, u));
    camKeys(u, [[0, V(0, 5.5, 13.5), V(0, 1.2, 0)], [lt(1), V(0, 6, 11), V(0, 1.5, 0), 3], [lt(2), V(0, 7, 15), V(0, 0.9, 0), 3], [lt(3), V(-1.5, 6, 15), V(0, 0.6, 0), 3]]);
    label("my laptop ✓", V(-5, 2.2, 0), "tag teal", S(0.6, 1.4, u) * (1 - out));
    label("server ✗ wrong version", V(5, 2.7, 0), "tag red", S(lt(0) + 2.6, lt(0) + 3.4, u) * (1 - out));
    parts.forEach(({ b, n }) => label(n, b.position.clone().add(V(0, 0.65, 0)), "small", b.visible ? 1 : 0));
    label("image  shop:1.4", V(0, 1.9, 0), "code blue", S(lt(1) + 2.6, lt(1) + 3.2, u));
    ["dev ✓", "test ✓", "prod ✓"].forEach((n, i) => label(n, V(PX[i], -0.5, 1.5), "tag teal", S(lt(2) + 1.6 + i * 0.3, lt(2) + 2.2 + i * 0.3, u)));
    label("one host · containers share its kernel", V(0, 3.0, -1), "tag violet", S(lt(3) + 0.8, lt(3) + 1.6, u));
    keyTag("Same image from dev to prod", S(lt(3) + 3, lt(3) + 4, u), "teal");
  } };
})();

// 16 · Orchestration: Kubernetes as a gantry crane placing crates on nodes
SC[16] = (() => {
  const g = new THREE.Group(); const NX = [-4.6, 0, 4.6]; const NY = 0.7;
  const nodes = NX.map((x) => { const n = new THREE.Group(); n.add(at(box(3.6, NY, 2.2, mat(0x1c2a35, { r: 0.6 }), 0.06), 0, NY / 2, 0)); for (let i = 0; i < 3; i++) n.add(at(sph(0.07, glow(C.teal, 1.4)), -1.4 + i * 0.25, NY / 2, 1.11)); at(n, x, 0, 0); g.add(n); return n; });
  const BY = 5.6; [-7.6, 7.6].forEach((x) => [-1.4, 1.4].forEach((z) => g.add(at(box(0.25, BY, 0.25, mat(C.amber, { e: C.amber, ei: 0.2, m: 0.4 }), 0.03), x, BY / 2, z))));
  [-1.4, 1.4].forEach((z) => g.add(at(box(15.5, 0.3, 0.3, mat(C.amber, { e: C.amber, ei: 0.25, m: 0.4 }), 0.03), 0, BY, z)));
  const trolley = box(1, 0.35, 3.1, mat(0x2a3844, { m: 0.5 }), 0.05); g.add(trolley); const cable = rod(C.grey, 0.03, 0.2); g.add(cable);
  const SLOT = (n, s) => V(NX[n] + (s - 0.5) * 1.7, NY, 0); const HOME = V(-6.4, 3.2, 0);
  const crates = Array.from({ length: 5 }, () => { const c = crate(C.blue, 1.4, 0.8, 1.0); g.add(c); return c; });
  return { group: g, update(u, lt) {
    const A = lt(1) + 1.2, R = lt(2) + 0.2, ND = lt(2) + 2.6, SC_ = lt(3) + 0.2;
    const M = [[[A, HOME, SLOT(0, 0)]], [[A + 1.5, HOME, SLOT(1, 0)]], [[A + 3.0, HOME, SLOT(2, 0)], [ND + 0.8, SLOT(2, 0), SLOT(0, 1)]], [[R + 1.0, HOME, SLOT(1, 0)]], [[SC_, HOME, SLOT(1, 1)]]];
    const born = [A, A + 1.5, A + 3.0, R + 1.0, SC_]; const dead = [999, R + 0.6, 999, 999, 999]; const RO = [0, -1, 2, 1, 3];
    let hook = null;
    crates.forEach((c, i) => {
      let p = M[i][0][1].clone();
      for (const [t, a, b] of M[i]) {
        if (u < t) break; const k = clamp((u - t) / 1.4);
        const up = S(0, 0.25, k), mv = S(0.25, 0.75, k), dn = S(0.75, 1, k); const top = 3.2;
        p = V(lerp(a.x, b.x, mv), lerp(lerp(a.y, top, up), b.y, dn), 0);
        if (k < 1) hook = p;
      }
      c.position.copy(p); pop(c, S(born[i] - 0.4, born[i], u) * (1 - S(dead[i], dead[i] + 0.4, u)));
      const roll = RO[i] < 0 ? 0 : S(SC_ + 2.0 + RO[i] * 0.6, SC_ + 2.4 + RO[i] * 0.6, u);
      paintCrate(c, colLerp(colLerp(C.blue, C.red, i === 1 ? S(R, R + 0.3, u) : 0), C.violet, roll));
    });
    const hx = hook ? hook.x : HOME.x, hy = hook ? hook.y : HOME.y; trolley.position.set(hx, BY + 0.05, 0); cable.userData.set(V(hx, BY - 0.1, 0), V(hx, hy + 0.85, 0));
    const nd = S(ND, ND + 0.4, u); tint(nodes[2].children[0], colLerp(0x1c2a35, C.red, nd * 0.7)); nodes[2].position.y = -nd * 0.25;
    camKeys(u, [[0, V(0, 8, 20), V(0, 2.4, 0)], [lt(2), V(1.5, 7.5, 19), V(0.3, 2.2, 0), 3], [lt(3), V(-1, 8.5, 20), V(0, 2.4, 0), 3]]);
    fx("poof", SLOT(1, 0).add(V(0, 0.45, 0)), u, R + 0.55, { pal: "smoke", size: 1.5 });         // crashed container removed
    fx("spawn", SLOT(1, 0).add(V(0, 0.45, 0)), u, R + 2.4, { pal: "teal" });           // ...and a fresh one lands in its slot
    nodes.forEach((n, i) => label("node " + (i + 1), V(NX[i], -0.5, 1.6), "small " + (i === 2 && nd > 0.5 ? "red" : ""), S(0.4, 1.2, u)));
    label("Kubernetes", V(0, BY + 0.9, 0), "tag amber", S(0.6, 1.4, u));
    label(`desired: payments × ${u < SC_ ? 3 : 4}`, V(-4, BY + 0.9, 0), "code", S(lt(1), lt(1) + 0.8, u));
    label("crashed → restarted", SLOT(1, 0).add(V(0, 2.0, 0)), "code amber", win(R + 0.3, R + 3, u, 0.3));
    label("node down → rescheduled", SLOT(2, 0).add(V(0, 2.0, 0)), "code red", win(ND + 0.2, lt(3), u, 0.3));
    label("rolling out v2", V(0, -0.6, 2.4), "tag violet", S(SC_ + 1.8, SC_ + 2.5, u));
    keyTag("Declare it · Kubernetes keeps it true", S(lt(3) + 4.5, lt(3) + 5.3, u), "amber");
  } };
})();

// 17 · Configuration and secrets
SC[17] = (() => {
  const g = new THREE.Group(); const PX = [-5, 0, 5], ENV = ["dev", "staging", "prod"], CC = [C.green, C.amber, C.red];
  PX.forEach((x) => { const c = crate(C.blue, 2.0, 1.0, 1.0); at(c, x, 0, 0.6); g.add(c); });
  const cards = PX.map((x, i) => { const c = box(1.8, 0.9, 0.06, mat(CC[i], { e: CC[i], ei: 0.35 }), 0.03); g.add(c); return c; });
  const vault = new THREE.Group(); vault.add(at(box(2.4, 2.4, 2, mat(0x34424e, { m: 0.7, r: 0.35 }), 0.1), 0, 1.2, 0));
  const door = cyl(0.8, 0.12, mat(0x5a6a76, { m: 0.8, r: 0.3 })); door.rotation.x = Math.PI / 2; at(door, 0, 1.2, 1.05); vault.add(door);
  const spokes = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = box(1.3, 0.08, 0.08, glow(C.amber, 0.6), 0); s.rotation.z = i * Math.PI / 3; spokes.add(s); } at(spokes, 0, 1.2, 1.15); vault.add(spokes);
  at(vault, 0, 0, -6); g.add(vault); const vaultG = vault;
  const keys = PX.map(() => { const k = new THREE.Group(); k.add(sph(0.18, glow(C.amber, 1.2))); k.add(at(box(0.45, 0.07, 0.07, glow(C.amber, 1.2), 0), 0.3, 0, 0)); g.add(k); return k; });
  const repo = at(box(1.4, 1.4, 1.4, mat(0x2a3844, { e: C.warm, ei: 0.2 }), 0.12), 7.4, 0.7, -3.4); g.add(repo);
  return { group: g, update(u, lt) {
    cards.forEach((c, i) => { const t = lt(1) + 1.0 + i * 0.7; const k = S(t, t + 0.8, u); c.position.copy(V(PX[i] - 3, 4.5, 0.6).lerp(V(PX[i], 1.9, 0.6), k)); pop(c, S(t - 0.3, t, u)); });
    spokes.rotation.z = S(lt(2) + 0.2, lt(2) + 1, u) * 2; pop(vaultG, S(lt(2) - 0.8, lt(2), u));
    keys.forEach((k, i) => { const t = lt(2) + 1 + i * 0.4; fly(k, arc(V(0, 1.5, -4.9), V(PX[i] + 0.5, 1.15, 0.6), 2), (u - t) / 1.1, true); if (u >= t + 1.1) { k.visible = true; k.position.set(PX[i] + 0.5, 1.15, 1.15); } k.rotation.y = u; });
    pop(repo, S(lt(2) + 3, lt(2) + 3.5, u));
    camKeys(u, [[0, V(0, 7, 14.5), V(0, 1.2, -0.6)], [lt(2), V(1.5, 10.5, 15), V(0.5, 1.2, -2.4), 3], [lt(3), V(0, 9.5, 16), V(0, 1.2, -1.8), 3]]);
    PX.forEach((x) => label("same image", V(x, -0.4, 1.8), "small blue", S(0.4, 1.2, u) * (1 - S(lt(1) + 0.5, lt(1) + 1, u))));
    ENV.forEach((n, i) => label(n, V(PX[i], -0.4, 1.8), "tag", S(lt(1) + 0.5, lt(1) + 1.2, u)));
    const CFG = ["LOG_LEVEL=debug", "DB_HOST=staging-db", "DB_HOST=prod-db"];
    cards.forEach((c, i) => label(CFG[i], c.position.clone().add(V(0, 0.85, 0)), "code", c.visible ? S(lt(1) + 1.6 + i * 0.7, lt(1) + 2 + i * 0.7, u) : 0));
    label("env vars / ConfigMaps", V(-5, 4.6, 0.6), "small", S(lt(1) + 3.5, lt(1) + 4.2, u) * (1 - S(lt(2), lt(2) + 0.5, u)));
    label("vault", V(0, 3.2, -6), "tag amber", S(lt(2), lt(2) + 0.6, u));
    label("secrets injected at runtime · rotated", V(0, 4.1, -6), "small amber", S(lt(2) + 1.4, lt(2) + 2.2, u));
    label("git ✗ never commit secrets", V(7.4, 2.0, -3.4), "code red", S(lt(2) + 3.2, lt(2) + 3.8, u));
    keyTag("Build once, configure everywhere", S(lt(3) + 0.4, lt(3) + 1.2, u), "teal");
  } };
})();

// 18 · Distributed tracing: one coloured thread through the services
SC[18] = (() => {
  const g = new THREE.Group();
  const SV = [["gateway", V(-6.5, 0, 1.2), C.violet], ["orders", V(-2.6, 0, -0.6), C.teal], ["inventory", V(-2.6, 0, 3.0), C.amber], ["payments", V(1.6, 0, -0.6), C.blue], ["fraud", V(5.6, 0, 0.6), C.pink]];
  const sv = SV.map(([n, p, c]) => { const s = service(c, { w: 1.2, h: 1.6, db: false }); s.position.copy(p); g.add(s); return s; });
  const Y = 0.85; const P = (i, dx = 0, dz = 0) => SV[i][1].clone().add(V(dx, Y, dz));
  const path = [P(0), P(1, -0.2, 0.2), P(2, -0.2, -0.3), P(2, 0.3, -0.3), P(1, 0.25, 0.25), P(3), P(4)];
  const th = tube(path, 0.07, C.amber, { ei: 1.2 }); g.add(th); const IDX = th.geometry.index.count;
  const head = sph(0.18, glow(C.white, 1.5)); g.add(head);
  const WF = [["gateway", 0, 10, C.violet], ["orders", 0.4, 9.6, C.teal], ["inventory", 0.9, 2.2, C.amber], ["payments", 2.5, 9.2, C.blue], ["fraud check", 2.9, 8.9, C.pink]];
  const BX = (t) => -1.8 + t * 0.78;
  const bars = WF.map(([n, a, b, c], i) => { const m = box((b - a) * 0.78, 0.36, 0.3, mat(c, { e: c, ei: 0.55 }), 0.05); at(m, BX((a + b) / 2), 5.6 - i * 0.55, -4.5); g.add(m); return m; });
  return { group: g, update(u, lt) {
    const t0 = lt(1) + 0.4, t1 = lt(2) - 0.2; const k = S(t0, t1, u);
    th.geometry.setDrawRange(0, Math.floor(k * IDX / 6) * 6); th.visible = k > 0.01;
    head.position.copy(pathAt(path, Math.max(0.001, k))); pop(head, k > 0.001 && k < 0.999 ? 1 : 0);
    bars.forEach((b, i) => { const kk = S(lt(2) + 0.2 + i * 0.35, lt(2) + 0.7 + i * 0.35, u); b.scale.x = Math.max(0.001, kk); b.visible = kk > 0.01; });
    const slow = S(lt(2) + 2.6, lt(2) + 3.2, u); tint(bars[4], colLerp(C.pink, C.red, slow), 0.55 + slow * 0.5);
    camKeys(u, [[0, V(-0.5, 8, 15.5), V(-0.5, 1.2, 0.6)], [lt(2), V(1, 8, 18), V(1, 2.6, -1.5), 3], [lt(3), V(-0.5, 9, 18), V(0, 2.2, -1), 3]]);
    sv.forEach((s, i) => label(SV[i][0], i === 2 ? s.position.clone().add(V(-1.7, 0.9, 0)) : topOf(s, 0.35), "small", S(0.4 + i * 0.1, 1.2 + i * 0.1, u)));
    label("trace 7f3a9c", head.position.clone().add(V(0, 0.75, 0)), "code amber", head.visible ? S(t0, t0 + 0.5, u) : 0);
    label("each hop: a span · same trace ID", V(-0.5, 3.4, -0.6), "small amber", S(lt(1) + 3, lt(1) + 3.8, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    WF.forEach(([n], i) => label(n, V(BX(0) - 1.4, 5.6 - i * 0.55, -4.5), "small", S(lt(2) + 0.2 + i * 0.35, lt(2) + 0.6 + i * 0.35, u)));
    label("Jaeger · trace 7f3a9c · 310 ms", V(BX(5), 6.4, -4.5), "code", S(lt(2), lt(2) + 0.6, u));
    label("fraud check: 190 ms", V(BX(5.9), 5.6 - 5 * 0.55, -4.5), "code red", slow);
    label("OpenTelemetry → instrument once", V(-0.5, 0, 3.4), "tag violet", S(lt(3) + 0.5, lt(3) + 1.2, u));
    keyTag("One trace ID across services", S(lt(3) + 2.4, lt(3) + 3.2, u), "amber");
  } };
})();

// 19 · Centralised logging and monitoring
SC[19] = (() => {
  const g = new THREE.Group(); const CR = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const k = crate(C.blue, 1.1, 0.6, 0.7); at(k, -7.4 + c * 1.5, 0, -1.8 + r * 1.5); g.add(k); const led = sph(0.12, glow(C.teal, 1.3)); at(led, -7.4 + c * 1.5, 0.82, -1.8 + r * 1.5); g.add(led); CR.push({ k, led }); }
  const elk = dbCyl(C.violet, 1.0, 2.0); at(elk, -1.6, 0, -0.3); g.add(elk);
  const logs = pool(g, 14, C.white, 0.2);
  const frame = new THREE.Group(); frame.add(at(box(5.6, 3.4, 0.12, mat(0x111b23, { r: 0.8 }), 0.06), 0, 0, 0)); frame.add(at(box(5.8, 3.6, 0.06, glow(C.blue, 0.3), 0.06), 0, 0, -0.05)); at(frame, 4.4, 2.3, -1.4); g.add(frame);
  setSeed(9); const NP = 20; const ys = Array.from({ length: NP }, (_, i) => (i >= 13 && i <= 15 ? 1.05 + (i === 14 ? 0.25 : 0) : -0.9 + rnd() * 0.5));
  const pts = ys.map((y, i) => V(4.4 - 2.5 + i * (5 / (NP - 1)), 2.3 + y, -1.3));
  const segs = pts.slice(1).map(() => { const r = rod(C.teal, 0.04, 1); g.add(r); return r; });
  const thr = rod(C.red, 0.02, 0.8); thr.userData.set(V(1.9, 2.9, -1.32), V(6.9, 2.9, -1.32)); g.add(thr);
  return { group: g, update(u, lt) {
    stream(logs, u, lt(1) + 0.2, 999, 0.22, 1.5, (m) => { const c = CR[(m * 5) % 9].k.position; return { pts: arc(c.clone().add(V(0, 0.7, 0)), V(-1.6, 2.2, -0.3), 1.0), smooth: true }; });
    const t2 = lt(2) + 0.4; const n = Math.floor(clamp((u - t2) / 3.2) * (NP - 1));
    segs.forEach((r, i) => { r.visible = i < n; if (i < n) { r.userData.set(pts[i], pts[i + 1]); tint(r, i >= 12 && i <= 15 ? C.red : C.teal, 1); } });
    setOpacity(frame, S(lt(2) - 0.3, lt(2) + 0.4, u)); setOpacity(thr, S(t2, t2 + 0.5, u));
    const alert = n >= 14 ? S(t2 + 2.6, t2 + 3, u) : 0;
    const h3 = S(lt(3) + 0.6, lt(3) + 1, u);
    CR.forEach(({ led }, i) => { pop(led, S(lt(3), lt(3) + 0.4, u)); tint(led, i === 4 ? colLerp(C.teal, C.amber, h3) : i === 7 ? colLerp(C.teal, C.red, h3) : new THREE.Color(C.teal), 1.3); });
    camKeys(u, [[0, V(-2, 7.5, 14), V(-2, 1.4, -0.3)], [lt(1), V(-3.5, 7.5, 13), V(-3, 1.2, -0.3), 3], [lt(2), V(0.5, 7, 15.5), V(1.4, 1.9, -1), 3], [lt(3), V(-4.5, 6.5, 10.5), V(-5, 0.6, -0.3), 3]]);
    label("50 containers", V(-5.9, 0.2, 2.2), "small", S(0.4, 1.2, u));
    label("ELK · Elasticsearch + Kibana", V(-1.6, 2.9, -0.3), "tag violet", S(lt(1) + 0.3, lt(1) + 1, u));
    label("search: trace_id = 7f3a9c → 14 lines", V(-1.6, -0.6, 1.6), "code", S(lt(1) + 2.4, lt(1) + 3.2, u) * (1 - S(lt(2), lt(2) + 0.5, u)));
    label("Grafana · p99 latency", V(4.4, 4.5, -1.4), "code blue", S(lt(2), lt(2) + 0.6, u));
    label("Prometheus scrapes /metrics", V(4.4, 0.2, -1.0), "small", S(lt(2) + 0.4, lt(2) + 1, u));
    label("ALERT  error rate > 1%", V(4.4, 2.5, -1.2), "tag red", alert * (1 - S(lt(3), lt(3) + 0.5, u)));
    label("/health 200", CR[0].led.position.clone().add(V(0, 0.45, 0)), "tag teal", h3 * (1 - S(lt(3) + 4, lt(3) + 4.5, u)));
    label("/ready 503", CR[4].led.position.clone().add(V(0, 0.45, 0)), "tag amber", h3);
    label("dead", CR[7].led.position.clone().add(V(0, 0.45, 0)), "tag red", h3);
    keyTag("Logs · metrics · alerts · health", S(lt(3) + 2, lt(3) + 3, u), "violet");
  } };
})();

// 20 · CI/CD and deployment strategies
SC[20] = (() => {
  const g = new THREE.Group();
  const belt = conveyor(-11, -3.6, 0, C.teal); g.add(belt.g);
  const GX = [-9.4, -7.4, -5.4], GN = ["build", "test", "ship"]; const gates = GX.map((x) => { const gg = gate(C.dim, 1.9, 2.0, 0.3); gg.rotation.y = Math.PI / 2; at(gg, x, 0, 0); g.add(gg); return gg; });
  const art = crate(C.blue, 1.0, 0.6, 0.8); g.add(art);
  const hub = at(cyl(0.7, 0.35, mat(C.violet, { e: C.violet, ei: 0.5 })), -1, 0.9, 0); g.add(hub);
  const IX = [3, 5, 7]; const blue = IX.map((x) => { const s = service(C.blue, { w: 1.0, h: 1.4, db: false }); at(s, x, 0, -1.7); g.add(s); return s; });
  const green = IX.map((x) => { const s = service(C.green, { w: 1.0, h: 1.4, db: false }); at(s, x, 0, 1.7); g.add(s); return s; });
  const pk = pool(g, 12, C.amber, 0.24);
  return { group: g, update(u, lt) {
    belt.set(u);
    const off = 1 - S(lt(1) - 1.2, lt(1) + 0.2, u);   // the pipeline steps aside once the deploy strategies start
    [belt.g, art, ...gates].forEach((o) => setOpacity(o, off));
    const tp = lt(0) + 1.6; const xk = clamp((u - tp) / 4.2); art.position.set(lerp(-10.8, -4.2, xk), 0.31, 0); pop(art, S(tp - 0.4, tp, u));
    gates.forEach((gg, i) => tint(gg.userData.top, colLerp(C.dim, C.teal, S(tp + 0.9 + i * 1.3, tp + 1.2 + i * 1.3, u)), 0.9));
    const BG = lt(1) + 0.2, SW = lt(1) + 3.4, CA = lt(2) + 0.2, WD = lt(2) + 4.0, RO = lt(3) + 0.2;
    green.forEach((s, i) => {
      const inBG = S(BG + i * 0.2, BG + 0.5 + i * 0.2, u) * (1 - S(CA, CA + 0.5, u));
      const can = i === 0 ? win(CA, RO, u, 0.4) : 0; pop(s, Math.max(inBG, can)); paint(s, u > CA && i === 0 ? C.amber : C.green);
    });
    const drain = (i) => win(RO + 0.6 + i * 1.1, RO + 1.4 + i * 1.1, u, 0.25), rolled = (i) => S(RO + 1.0 + i * 1.1, RO + 1.4 + i * 1.1, u);
    blue.forEach((s, i) => { paint(s, colLerp(C.blue, C.violet, rolled(i))); s.scale.setScalar(1 - drain(i) * 0.25); });
    const HP = V(-1, 1.1, 0), TP = (s) => s.position.clone().add(V(-0.6, 0.7, 0));
    stream(pk, u, BG, 999, 0.3, 1.6, (m, ts) => {
      let t, col;
      if (ts < SW) { t = blue[m % 3]; col = C.blue; } else if (ts < CA - 0.6) { t = green[m % 3]; col = C.green; }
      else if (ts < CA) return null;
      else if (ts < RO - 0.4) { const c = ts < WD ? m % 10 === 0 : m % 3 === 0; t = c ? green[0] : blue[m % 3]; col = c ? C.amber : C.blue; }
      else if (ts < RO) return null;
      else { const i = m % 3; if (drain(i) > 0.3) return null; t = blue[i]; col = rolled(i) > 0.5 ? C.violet : C.blue; }
      return { pts: [V(-4.5, 1.1, 0), HP, TP(t)], color: col };
    });
    camKeys(u, [[0, V(-6.5, 6.5, 12.5), V(-6.8, 1, 0)], [lt(1) - 0.5, V(3, 8.5, 13.5), V(3.2, 0.8, 0), 3]]);
    fx("sparkle", green[0].position.clone().add(V(0, 1.0, 0)), u, WD - 0.1, { pal: "holy" });  // canary metrics OK
    GN.forEach((n, i) => label(n + (u > tp + 1.2 + i * 1.3 ? " ✓" : ""), V(GX[i], 2.6, 0), "tag " + (u > tp + 1.2 + i * 1.3 ? "teal" : ""), S(0.4, 1.2, u) * off));
    label("one pipeline per service · every merge", V(-7.4, -0.5, 1.8), "small", S(lt(0) + 2, lt(0) + 3, u) * off);
    label("router", V(-1, 1.9, 0), "small violet", S(lt(1), lt(1) + 0.6, u));
    label(u < CA ? "blue · v1" : "stable · v1", V(8.8, 0.8, -1.7), "small blue", S(BG, BG + 0.5, u) * (1 - S(RO, RO + 0.4, u)));
    label("green · v2", V(8.8, 0.8, 1.7), "small", win(BG + 0.3, CA, u, 0.3));
    label("switch all traffic at once", V(1, 3.4, 0), "code", win(SW - 0.3, CA, u, 0.3));
    label(u < WD ? "canary v2 · 5%" : "metrics OK → widen", V(3, 2.4, 1.7), "code amber", win(CA + 0.4, RO, u, 0.3));
    label("rolling: one instance at a time", V(5, 3.0, -1.7), "code violet", S(RO + 0.3, RO + 0.9, u));
    keyTag("Always a fast rollback", S(lt(3) + 3.6, lt(3) + 4.4, u), "teal");
  } };
})();

// 21 · Recap: twenty small buildings, named
SC[21] = (() => {
  const g = new THREE.Group(); const COL = [C.teal, C.violet, C.amber, C.blue];
  const bs = SHORT.map((_, i) => { const c = i % 5, r = Math.floor(i / 5); const s = service(COL[r], { w: 0.9, h: 1.0, db: false }); at(s, (c - 2) * 3.4, 0, (r - 1.5) * 2.5); g.add(s); return s; });
  return { group: g, update(u, lt) {
    bs.forEach((b, i) => pop(b, S(0.2 + i * 0.12, 0.8 + i * 0.12, u)));
    camKeys(u, [[0, V(0, 12, 15.5), V(0, 0, 0.6)], [lt(1), V(0, 13, 16.5), V(0, 0, 0.8), 5]], 0.5);
    bs.forEach((b, i) => label(SHORT[i], b.position.clone().add(V(0, 1.4, 0.3)), "tag " + ["teal", "violet", "amber", "blue"][Math.floor(i / 5)], S(0.3 + i * 0.12, 0.9 + i * 0.12, u)));
  } };
})();

export { SC, NAMES, SHORT, service, topOf, mid, paint, crate, paintCrate, polyAt, arc, fly, stream, pool, orb, link, conveyor, gate };
// original film titles:
// const TITLES = [{ k: "Film 5 of 7 · Microservices", t: "20 concepts" }, ...NAMES.map((t, i) => ({ k: `Microservices · Concept ${i + 1}`, t, i: i + 1 })), { k: "Microservices", t: "Recap" }];
// run({ SC, TITLES, total: 20, endTitle: "20 microservices concepts", endSub: "Start with a modular monolith. Split when you must.", endFoot: "Study guide · Film 5 of 7 · Microservices" });
