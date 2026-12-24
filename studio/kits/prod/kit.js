// Course kit for prod: the helpers, dataset and the 20 concept scenes of the original film (SC[1..20], SC[0] intro,
// SC[21] recap), exported so each lesson video can reuse them. Generated from films/prod/scenes.js; edit freely.
// Film 6 · Production engineering: 20 concepts. One scene per concept; every scene is a pure function of (u = seconds into scene, lt = line starts).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, box, sph, cyl, at, glassBox, setOpacity, pop, tint, colLerp,
  rod, arrow, tube, cell, dbCyl, server, packet, pad, label, screenLabel, keyTag, camKeys, pathAt, lineAt, run, setSeed, rnd, fx } from "../../common/lib.js";

const SC = [];
const NAMES = ["Authentication", "Authorization", "API integration", "Webhooks", "Rate limiting in practice", "State management on the front end",
  "Redis", "Caching in practice", "Database indexing in practice", "Background jobs and queues", "WebSockets", "Load balancing in practice",
  "The testing pyramid", "Writing good tests", "Docker images", "Docker Compose and config", "Kubernetes basics", "Kubernetes in production",
  "CI/CD pipeline", "Monitoring"];
const SHORT = ["Authentication", "Authorization", "API integration", "Webhooks", "Rate limiting", "Front-end state", "Redis", "Caching",
  "Indexing", "Background jobs", "WebSockets", "Load balancing", "Testing pyramid", "Good tests", "Docker images", "Compose + config",
  "Kubernetes basics", "Kubernetes in prod", "CI/CD", "Monitoring"];

// ---------- helpers (shared shapes, as in the other films) ----------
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
function crate(color = C.blue, w = 1.8, h = 0.9, d = 0.9) {
  const g = new THREE.Group();
  const body = box(w, h, d, mat(color, { e: color, ei: 0.22, r: 0.6, m: 0.3 }), 0.03); at(body, 0, h / 2, 0); g.add(body);
  const n = Math.round(w / 0.2);
  for (let i = 1; i < n; i++) for (const z of [d / 2 + 0.012, -d / 2 - 0.012]) g.add(at(box(0.045, h * 0.84, 0.025, mat(0x0b1016, { op: 0.45 }), 0), -w / 2 + i * w / n, h / 2, z));
  g.userData = { body, h, w };
  return g;
}
const paintCrate = (c, col, ei = 0.22) => tint(c.userData.body, col, ei);
function polyAt(pts, k) {
  k = clamp(k); const seg = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) { const d = pts[i].distanceTo(pts[i + 1]); seg.push(d); L += d; }
  let x = k * L;
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i] || i === seg.length - 1) return pts[i].clone().lerp(pts[i + 1], seg[i] ? clamp(x / seg[i]) : 1); x -= seg[i]; }
  return pts.at(-1).clone();
}
const arc = (a, b, h = 1.2) => [a, a.clone().lerp(b, 0.5).add(V(0, h, 0)), b];
function fly(p, pts, k, smooth = false) {
  if (!(k > 0 && k < 1)) { p.visible = false; return; }
  p.visible = true; p.scale.setScalar(1); p.position.copy(smooth ? pathAt(pts, k) : polyAt(pts, k));
}
// fly, then stay parked at the end (until `until`)
function flyPark(p, pts, k, park = true, smooth = false) {
  if (k >= 1 && park) { p.visible = true; p.scale.setScalar(1); p.position.copy(pts.at(-1)); return; }
  fly(p, pts, k, smooth);
}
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
function conveyor(x0, x1, z, color = C.violet) {
  const g = new THREE.Group(); const L = x1 - x0;
  g.add(at(box(L, 0.18, 1.3, mat(0x1a2530, { r: 0.7 }), 0.05), (x0 + x1) / 2, 0.2, z));
  g.add(at(box(L, 0.04, 0.08, glow(color, 0.9), 0), (x0 + x1) / 2, 0.31, z - 0.62), at(box(L, 0.04, 0.08, glow(color, 0.9), 0), (x0 + x1) / 2, 0.31, z + 0.62));
  const slats = Array.from({ length: Math.ceil(L / 0.7) }, () => { const s = box(0.12, 0.03, 1.1, mat(color, { e: color, ei: 0.35, op: 0.6 }), 0); g.add(s); return s; });
  return { g, set(u) { slats.forEach((s, i) => at(s, x0 + ((i * 0.7 + u * 1.2) % L), 0.31, z)); } };
}
function gate(color, w = 1.6, h = 2.2, d = 0.3) {
  const g = new THREE.Group();
  g.add(at(box(0.3, h, d, mat(0x1c2a35, { r: 0.6 }), 0.04), -w / 2, h / 2, 0), at(box(0.3, h, d, mat(0x1c2a35, { r: 0.6 }), 0.04), w / 2, h / 2, 0));
  const top = box(w + 0.4, 0.3, d + 0.05, glow(color, 0.8), 0.04); at(top, 0, h, 0); g.add(top);
  const field = box(w - 0.3, h - 0.2, 0.06, mat(color, { e: color, ei: 0.5, op: 0.16 }), 0); at(field, 0, h / 2 - 0.05, 0); g.add(field);
  g.userData = { top, field };
  return g;
}
const gateTint = (gg, col, ei = 0.8) => { tint(gg.userData.top, col, ei); tint(gg.userData.field, col, 0.5); };
// a laptop / browser: base + tilted screen
function laptop(color = C.blue) {
  const g = new THREE.Group();
  g.add(at(box(1.8, 0.1, 1.2, mat(0x2a3844), 0.03), 0, 0.05, 0));
  const scr = box(1.8, 1.15, 0.08, mat(0x18242e, { e: color, ei: 0.3 }), 0.03); scr.rotation.x = -0.22; at(scr, 0, 0.68, -0.62); g.add(scr);
  g.userData = { scr, h: 1.3 };
  return g;
}
// a pod: a glass shell around one or two containers
function pod(color = C.blue, n = 1) {
  const g = new THREE.Group();
  const shell = glassBox(1.5, 1.3, 1.3, C.glass, 0.1); at(shell, 0, 0.65, 0); g.add(shell);
  const cs = []; for (let i = 0; i < n; i++) { const c = crate(color, n > 1 ? 0.55 : 1.0, 0.7, 0.8); at(c, n > 1 ? -0.33 + i * 0.66 : 0, 0.15, 0); g.add(c); cs.push(c); }
  g.userData = { cs, shell, h: 1.3 };
  return g;
}
const paintPod = (p, col) => p.userData.cs.forEach((c) => paintCrate(c, col, 0.3));
// a vertical gauge: glass tube with a coloured fill (set(k, colour))
function gauge(h = 3, r = 0.32, color = C.teal) {
  const g = new THREE.Group();
  const tubeM = cyl(r, h, mat(C.glass, { op: 0.15, r: 0.1 })); at(tubeM, 0, h / 2, 0); g.add(tubeM);
  const fill = cyl(r * 0.8, 1, mat(color, { e: color, ei: 0.7 })); g.add(fill);
  g.userData.set = (k, col) => { k = clamp(k, 0.001, 1.05); fill.scale.y = k * h; fill.position.y = k * h / 2; if (col !== undefined) tint(fill, col, 0.7); };
  g.userData.h = h;
  return g;
}
// a flat screen panel (for graphs and dashboards)
function screen(w, h, color = C.blue) {
  const g = new THREE.Group();
  g.add(at(box(w, h, 0.12, mat(0x111b23, { r: 0.8 }), 0.06), 0, 0, 0));
  g.add(at(box(w + 0.2, h + 0.2, 0.06, glow(color, 0.3), 0.06), 0, 0, -0.05));
  return g;
}
// a polyline graph inside a screen: pts in local coords, drawn up to k
function graphLine(g, n, color = C.teal) {
  const segs = Array.from({ length: n - 1 }, () => { const r = rod(color, 0.04, 1); g.add(r); return r; });
  return (pts, k, colOf) => segs.forEach((r, i) => { const on = i < k * (n - 1); r.visible = on; if (on) { r.userData.set(pts[i], pts[i + 1]); if (colOf) tint(r, colOf(i), 1); } });
}

// 0 · Intro: an app leaves the laptop and enters production: a gate, services, a pipeline and a dashboard
SC[0] = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.teal); at(lap, -8, 0, 0.5); g.add(lap);
  const app = crate(C.blue, 1.0, 0.6, 0.7); g.add(app);
  const gt = gate(C.violet, 1.8, 2.3, 0.3); gt.rotation.y = Math.PI / 2; at(gt, -3.2, 0, 0.5); g.add(gt);
  const SV = [V(1, 0, -2.2), V(1, 0, 2.6), V(5, 0, 0.2)], COL = [C.teal, C.amber, C.blue];
  const sv = SV.map((p, i) => { const s = service(COL[i], { w: 1.2, h: 1.7 }); s.position.copy(p); g.add(s); return s; });
  const E = [[0, 1], [0, 2], [1, 2]]; const lift = (i) => SV[i].clone().add(V(0, 0.8, 0));
  const tubes = E.map(([a, b]) => link(g, [lift(a), lift(b)], C.glass, 0.035, 0.5));
  const pk = pool(g, 8, C.amber, 0.24);
  const scr = screen(3.2, 2, C.teal); at(scr, 8.6, 2.6, -2.4); scr.rotation.y = -0.5; g.add(scr);
  const gl = graphLine(g, 12, C.teal); setSeed(4); const GP = Array.from({ length: 12 }, (_, i) => V(-1.4 + i * 0.255, -0.5 + rnd() * 0.9, 0.1));
  return { group: g, update(u, lt) {
    const t1 = lt(1);
    const k = S(t1 + 0.4, t1 + 3.4, u); app.position.copy(polyAt([V(-8, 0.7, 0.3), V(-8, 1.6, 0.5), V(-3.2, 1.2, 0.5), V(1, 0.1, 0.5)], k)); pop(app, 1 - S(t1 + 3.2, t1 + 3.5, u));
    gateTint(gt, colLerp(C.violet, C.teal, win(t1 + 2.0, t1 + 3.0, u, 0.3)));
    sv.forEach((s, i) => { pop(s, S(t1 + 2.6 + i * 0.3, t1 + 3.2 + i * 0.3, u)); s.position.y = Math.sin(u * 1.2 + i) * 0.04; });
    tubes.forEach((t) => setOpacity(t, S(t1 + 3.4, t1 + 4.2, u)));
    stream(pk, u, t1 + 3.8, 999, 0.4, 1.3, (m) => { const e = E[m % 3]; const f = m % 2; return { pts: f ? [lift(e[0]), lift(e[1])] : [lift(e[1]), lift(e[0])], color: [C.amber, C.teal, C.violet][m % 3] }; });
    setOpacity(scr, S(t1 + 5.4, t1 + 6.2, u));
    const lp = GP.map((p) => scr.localToWorld(p.clone())); scr.updateMatrixWorld(); gl(lp, clamp((u - t1 - 5.8) / 2.5));
    camKeys(u, [[0, V(-6.5, 5, 11), V(-7, 1, 0)], [t1, V(0, 8, 16), V(0, 1, 0), 4], [lt(2), V(1, 10, 17), V(0.5, 0.8, 0), 5]]);
    label("works on my laptop ✓", V(-8, 2.4, 0.5), "tag teal", S(4.9, 5.5, u) * (1 - S(t1 + 1, t1 + 2, u)));
    label("who may do what", V(-3.2, 3.2, 0.5), "small violet", S(t1 + 2.4, t1 + 3.2, u));
    label("how systems talk", V(1, 3.1, -2.2), "small amber", S(t1 + 3.6, t1 + 4.4, u));
    label("how you ship", V(1, -0.5, 3.8), "small teal", S(t1 + 4.6, t1 + 5.4, u));
    label("is it healthy?", V(8.6, 4.1, -2.4), "small blue", S(t1 + 5.8, t1 + 6.6, u));
    label("20 concepts", V(0, 4.6, -4), "big", S(lt(2) + 0.5, lt(2) + 1.8, u));
  } };
})();

// 1 · Authentication: a slow salted hash, then sessions vs tokens
SC[1] = (() => {
  const g = new THREE.Group(); const MX = -4.2;
  const mach = glassBox(2.2, 2.2, 2.2, C.violet, 0.12); at(mach, MX, 1.1, 0); g.add(mach);
  const rings = [0, 1].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.62 - i * 0.2, 0.06, 12, 48), glow(i ? C.amber : C.violet, 0.9)); at(r, MX, 1.1, 0); g.add(r); return r; });
  g.add(at(pad(2.8, 2.8), MX, 0, 0));
  const store = dbCyl(C.blue, 0.75, 1.3); at(store, -0.4, 0, 0); g.add(store);
  const pw = [0, 1, 2].map(() => { const p = packet(C.amber, 0.34); g.add(p); return p; });
  const salts = [0, 1, 2].map((i) => { const o = orb([C.pink, C.pink, C.green][i], 0.16); g.add(o); return o; });
  const hs = [0, 1, 2].map(() => { const p = packet(C.violet, 0.3); g.add(p); return p; });
  // sessions vs tokens
  const cl = laptop(C.blue); at(cl, 3.4, 0, 0.6); g.add(cl);
  const sv = server(C.glass, 1.2, 2, 1.2); at(sv, 8.6, 0, 0.6); g.add(sv);
  const sess = dbCyl(C.amber, 0.6, 1.1); at(sess, 11.6, 0, -1.4); g.add(sess);
  const ck = packet(C.amber, 0.32), lk = orb(C.amber, 0.16), tk = packet(C.teal, 0.36), seal = orb(C.violet, 0.12); g.add(ck, lk, tk, seal);
  return { group: g, update(u, lt) {
    const IN = (z) => V(-8.8, 1.1, z), MP = V(MX, 1.1, 0), DP = V(-0.4, 1.5, 0);
    const T = [lt(1) + 0.8, lt(2) + 0.1, lt(2) + 0.7]; const Z = [0, -0.7, 0.7];
    let busy = 0;
    T.forEach((t, i) => {
      fly(pw[i], [IN(Z[i]), MP], (u - t) / 0.9);
      fly(salts[i], [IN(Z[i]).add(V(0.4, 1.1, 0)), MP], (u - t - 0.2) / 0.7, false);
      fly(hs[i], arc(MP, DP.clone().add(V(0, 0, Z[i])), 1.0), (u - t - 1.6) / 0.8, true);
      busy = Math.max(busy, win(t + 0.8, t + 1.7, u, 0.2));
    });
    rings.forEach((r, i) => { r.rotation.x = u * (0.4 + busy * 1.6) * (i ? -1 : 1); r.rotation.y = u * 0.7 * (0.4 + busy); });
    tint(mach.userData.e, colLerp(C.violet, C.amber, busy));
    // session lookup, then token verify
    const CP = V(3.6, 1.0, 0.6), SP = V(8.6, 1.2, 0.6), STP = V(11.6, 1.4, -1.4);
    const ts = lt(3) + 0.6; fly(ck, [CP, SP], (u - ts) / 1.0); fly(lk, [SP, STP, SP], (u - ts - 1.0) / 1.3);
    const tt = lt(3) + 4.6; fly(tk, [CP, SP], (u - tt) / 1.0); fly(seal, [CP.clone().add(V(0, 0.32, 0)), SP.clone().add(V(0, 0.32, 0))], (u - tt) / 1.0);
    const rev = S(lt(4) + 0.4, lt(4) + 0.9, u); tint(sess, colLerp(C.amber, C.red, rev), 0.35 + rev * 0.3);
    camKeys(u, [[0, V(-3, 6.5, 13.5), V(-3.4, 1.2, 0)], [lt(3) - 0.6, V(6.6, 6.5, 13.5), V(6.8, 1.2, -0.6), 3]]);
    label("slow hash · bcrypt / Argon2", V(MX, 3.0, 0), "tag violet", S(lt(1) + 0.4, lt(1) + 1.2, u));
    label("\"hunter2\"", pw[0].position.clone().add(V(0, 0.55, 0)), "code amber", pw[0].visible ? 1 : 0);
    label("+ salt", salts[0].position.clone().add(V(0, 0.45, 0)), "small", salts[0].visible ? 1 : 0);
    label("users", V(-0.4, 2.2, 0), "small blue", S(0.6, 1.4, u));
    label("password_hash = $2b$12$Xa9…", V(-0.4, -0.5, 1.6), "code", S(T[0] + 2.3, T[0] + 2.8, u) * (1 - S(lt(2) + 0.2, lt(2) + 0.6, u)));
    label("alice · hunter2 + salt A → $2b$12$Qm3…", V(-1.4, 3.5, 0), "code", S(T[1] + 2.3, T[1] + 2.8, u) * (1 - S(lt(3) - 0.6, lt(3), u)));
    label("bob · hunter2 + salt B → $2b$12$Lz7…", V(-1.4, 4.2, 0), "code", S(T[2] + 2.3, T[2] + 2.8, u) * (1 - S(lt(3) - 0.6, lt(3), u)));
    label("same password → different hashes", V(-2.4, -0.6, 2.2), "small teal", S(T[2] + 2.6, T[2] + 3.2, u) * (1 - S(lt(3) - 0.6, lt(3), u)));
    label("each guess: slow on purpose", V(MX, -0.5, 1.8), "small amber", win(lt(2) + 3.4, lt(3), u));
    label("client", V(3.4, -0.4, 1.8), "small", S(lt(3) - 0.4, lt(3) + 0.4, u));
    label("server", topOf({ position: V(8.6, 0, 0.6), scale: V(1, 1, 1), userData: { h: 2 } }, 0.4), "tag", S(lt(3) - 0.4, lt(3) + 0.4, u));
    label("session store", V(11.6, 1.9, -1.4), "small amber", S(lt(3), lt(3) + 0.6, u));
    label("cookie: sid=8f2c", V(6.1, 2.2, 0.6), "code amber", win(ts, ts + 2.4, u, 0.3));
    label("look up sid ✓", V(10.2, 3.0, -0.8), "small amber", win(ts + 1.0, ts + 2.6, u, 0.3));
    label("token: header.payload.signature", V(6.1, 2.2, 0.6), "code teal", win(tt, tt + 2.2, u, 0.3));
    label("verify signature · no lookup", topOf({ position: V(8.6, 0, 0.6), scale: V(1, 1, 1), userData: { h: 2 } }, 1.1), "small teal", S(tt + 1.0, tt + 1.5, u));
    label("revoke: delete sid → logged out now", V(10.4, -0.6, 0.6), "code red", S(lt(4) + 0.4, lt(4) + 1, u));
    label("token valid until exp", V(3.6, 2.4, 0.6), "code amber", S(lt(4) + 3.0, lt(4) + 3.6, u));
    keyTag("Sessions revoke · tokens skip the lookup", S(lt(4) + 4.4, lt(4) + 5.2, u), "amber");
  } };
})();

// 2 · Authorization: every request passes a check at the server
SC[2] = (() => {
  const g = new THREE.Group();
  const br = laptop(C.blue); at(br, -8, 0, -1.8); g.add(br);
  const term = new THREE.Group(); term.add(at(box(1.3, 0.9, 0.9, mat(0x1a242d, { e: C.green, ei: 0.15 }), 0.08), 0, 0.45, 0)); at(term, -8, 0, 2.2); g.add(term);
  const gt = gate(C.violet, 2.4, 2.6, 0.35); gt.rotation.y = Math.PI / 2; at(gt, -1.2, 0, 0); g.add(gt);
  const sv = service(C.teal, { w: 1.6, h: 2.2 }); at(sv, 4.4, 0, 0); g.add(sv);
  const btn = box(0.6, 0.22, 0.04, glow(C.red, 0.8), 0.04); at(btn, -8.3, 0.72, -2.3); btn.rotation.x = -0.22; g.add(btn);
  // requests: [line, offset, from, ok, tag, code]
  const EV = [[1, 1.0, 1, false, "curl DELETE /posts/7", "403"],
    [2, 0.6, 0, true, "editor · edit post", ""], [2, 1.8, 0, false, "viewer · edit post", "403"],
    [2, 3.2, 0, true, "alice · edit alice's post", ""], [2, 4.4, 1, false, "bob · edit alice's post", "403"],
    [3, 1.8, 1, false, "no token", "401"], [3, 3.4, 0, false, "valid token · not admin", "403"]];
  const pk = EV.map(() => { const p = packet(C.amber, 0.36); g.add(p); return p; });
  return { group: g, update(u, lt) {
    const SRC = [V(-7.6, 1.0, -1.8), V(-7.4, 1.0, 2.2)], GP = V(-1.4, 1.1, 0), SP = mid(sv, 0.1);
    let flash = 0, fcol = C.violet; const codes = [];
    EV.forEach(([ln, off, from, ok, tag, code], i) => {
      const t = lt(ln) + off; const k1 = (u - t) / 1.1;
      if (k1 < 1) fly(pk[i], [SRC[from], GP], k1); else if (ok) fly(pk[i], [GP, SP], (u - t - 1.1) / 0.8); else fly(pk[i], [GP, SRC[from].clone().lerp(GP, 0.45).add(V(0, 0, from ? 0.6 : -0.6))], (u - t - 1.1) / 0.9);
      tint(pk[i], u < t + 1.1 ? C.amber : ok ? C.teal : C.red, 1.1);
      const f = win(t + 1.0, t + 1.9, u, 0.2); if (f > flash) { flash = f; fcol = ok ? C.teal : C.red; }
      if (code) codes.push([code, win(t + 1.1, t + 2.6, u, 0.3)]);
      if (pk[i].visible) label(tag, pk[i].position.clone().add(V(0, 0.6, 0)), "code " + (u < t + 1.1 ? "" : ok ? "teal" : "red"), 1);
    });
    gateTint(gt, colLerp(C.violet, fcol, flash));
    tint(btn, C.red, 0.8); setOpacity(btn, 1 - 0.85 * S(lt(1) + 0.4, lt(1) + 1, u));
    camKeys(u, [[0, V(-2.4, 7.8, 16), V(-2.4, 1.2, 0)], [lt(2), V(-2.2, 8.2, 16), V(-2.2, 1.3, 0), 3], [lt(3), V(-2.4, 7.8, 16.5), V(-2.4, 1.2, 0), 3]]);
    fx("boom", GP.clone().add(V(0, 0.4, 0)), u, lt(1) + 1.0 + 1.05, { pal: "fire", size: 1.1 });   // DELETE from curl: rejected
    label("authN: who you are · authZ: what you may do", V(-1.2, 4.2, 0), "tag violet", S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - S(lt(1) + 0.4, lt(1) + 0.9, u)));
    label("browser", V(-8, -0.4, -0.6), "small", S(0.6, 1.4, u));
    label("curl", V(-8, -0.4, 3.4), "small", S(0.6, 1.4, u));
    label("Delete button hidden", V(-8, 2.2, -1.8), "small red", S(lt(1) + 0.4, lt(1) + 1, u) * (1 - S(lt(2), lt(2) + 0.5, u)));
    label("check on the server", V(-1.2, 3.4, 0), "tag violet", S(lt(1) + 0.6, lt(1) + 1.2, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.2, u)));
    label("RBAC: role = editor?", V(-1.2, 3.4, 0), "tag violet", win(lt(2) + 0.3, lt(2) + 3.0, u, 0.3));
    label("ABAC: post.author == user?", V(-1.2, 3.4, 0), "tag violet", win(lt(2) + 3.0, lt(3) + 0.4, u, 0.3));
    label("least privilege", V(-1.2, 3.4, 0), "tag teal", S(lt(3) + 0.6, lt(3) + 1.2, u));
    codes.forEach(([c, a]) => label(c, V(-1.2, 1.2, 1.9), "num " + (c === "401" ? "amber" : "red"), a));
    label("posts API", topOf(sv, 0.4), "tag teal", S(0.6, 1.4, u));
    keyTag("401 = who are you? · 403 = not allowed", S(lt(3) + 5.0, lt(3) + 5.8, u), "violet");
  } };
})();

// 3 · API integration: timeout, retries with backoff + jitter, idempotency key
SC[3] = (() => {
  const g = new THREE.Group();
  const me = service(C.teal, { w: 1.4, h: 2, db: false }); at(me, -6.5, 0, 0); g.add(me);
  const pv = server(C.amber, 1.4, 2.2, 1.4); at(pv, 5, 0, 0); g.add(pv); g.add(at(pad(2.4, 2.4), 5, 0, 0));
  const MP = V(-5.8, 1.1, 0), PP = V(4.3, 1.1, 0);
  link(g, [MP, PP], C.glass, 0.03, 0.4);
  const req = packet(C.amber, 0.34); g.add(req);
  const bar = box(1, 0.14, 0.14, glow(C.amber, 0.9), 0.03); g.add(bar);
  const AT = [0, 0.9, 2.1, 3.9]; const att = AT.map(() => { const a = packet(C.amber, 0.32), b = packet(C.red, 0.32); g.add(a, b); return [a, b]; });
  const TX = (t) => -4.6 + t * 2.2; const ax = rod(C.grey, 0.025, 0.4); ax.userData.set(V(TX(-0.3), 0.03, 2.6), V(TX(4.3), 0.03, 2.6)); g.add(ax);
  const ticks = AT.map((t, i) => { const c = cell(i === 3 ? C.teal : C.red, 0.36, 0.36, 0.36, 0.5); at(c, TX(t), 0.2, 2.6); g.add(c); return c; });
  const ip1 = packet(C.amber, 0.36), ir1 = packet(C.teal, 0.32), ip2 = packet(C.amber, 0.36), ir2 = packet(C.teal, 0.32); g.add(ip1, ir1, ip2, ir2);
  return { group: g, update(u, lt) {
    const t1 = lt(1) + 0.3; const k = clamp((u - t1) / 1.2);
    req.visible = u > t1 && u < lt(2); req.scale.setScalar(1); req.position.copy(MP.clone().lerp(PP.clone().add(V(-0.5, 0, 0)), ease(k)));
    const tk = S(t1 + 0.3, t1 + 2.6, u); bar.visible = u > t1 + 0.3 && u < lt(2); bar.scale.set(Math.max(0.01, tk * 2.6), 1, 1); bar.position.set(-6.5 - 1.3 + tk * 1.3, 2.6, 0);
    tint(bar, colLerp(C.amber, C.red, S(t1 + 2.4, t1 + 2.7, u)), 0.9);
    const T2 = lt(2) + 0.4; const hide = 1 - S(lt(3) - 0.4, lt(3), u);
    att.forEach(([a, b], i) => {
      const t = T2 + AT[i]; fly(a, [MP, PP], (u - t) / 0.6); fly(b, [PP, MP], (u - t - 0.65) / 0.6); tint(b, i === 3 ? C.teal : C.red, 1.1);
    });
    ticks.forEach((c, i) => pop(c, S(T2 + AT[i] + 1.2, T2 + AT[i] + 1.5, u) * hide)); setOpacity(ax, S(T2, T2 + 0.5, u) * hide);
    const T3 = lt(3) + 0.6; const lost = T3 + 1.4;
    fly(ip1, [MP, PP], (u - T3) / 0.9); fly(ir1, [PP, PP.clone().lerp(MP, 0.5)], (u - T3 - 1.0) / 0.5); tint(ir1, colLerp(C.teal, C.red, S(lost - 0.1, lost, u)), 1.1);
    const T4 = T3 + 2.6; fly(ip2, [MP, PP], (u - T4) / 0.9); fly(ir2, [PP, MP], (u - T4 - 1.2) / 0.9);
    paint(me, C.teal);
    camKeys(u, [[0, V(-0.5, 7, 14), V(-0.5, 1.2, 0)], [lt(2), V(0, 7.5, 14.5), V(0, 0.9, 0.8), 3], [lt(3), V(-0.5, 7, 14), V(-0.5, 1.3, 0), 3]]);
    fx("sparkle", MP.clone().add(V(0, 0.6, 0)), u, T2 + AT[3] + 1.2, { pal: "teal" });   // 4th attempt: 200
    label("your service", topOf(me, 0.4), "tag teal", S(0.5, 1.3, u));
    label("payments API", V(5, 3.0, 0), "tag amber", S(0.6, 1.4, u));
    label("slow… or down", V(5, 3.8, 0), "small red", win(lt(0) + 2.4, lt(1) + 2.8, u));
    label("timeout 2 s → stop waiting", V(-6.5, 3.4, 0), "code red", win(t1 + 2.5, lt(2) + 0.2, u, 0.3));
    [[0, 1, "wait 1 s"], [1, 2, "2 s"], [2, 3, "4 s"]].forEach(([a, b, s], i) => label(s + " + jitter", V(TX((AT[a] + AT[b]) / 2), 0.9, 2.6), "small amber", S(T2 + AT[b] + 0.2, T2 + AT[b] + 0.6, u) * hide));
    ["503", "503", "503", "200 ✓"].forEach((s, i) => label(s, V(TX(AT[i]), -0.4, 2.9), "small " + (i === 3 ? "teal" : "red"), S(T2 + AT[i] + 1.2, T2 + AT[i] + 1.5, u) * hide));
    label("POST /charge · Idempotency-Key: 7c1e", V(-0.6, 2.4, 0), "code amber", win(T3, T4 + 2.4, u, 0.3));
    label("response lost ✗", PP.clone().lerp(MP, 0.5).add(V(0, -0.8, 0)), "small red", win(lost, T4 + 0.4, u, 0.3));
    label("retry · same key", V(-0.6, 3.2, 0), "small amber", S(T4, T4 + 0.5, u));
    label(u < T4 + 1.0 ? "7c1e → charged $20" : "7c1e seen → same result, charged once", V(4.4, -0.6, 1.6), "code " + (u < T4 + 1.0 ? "" : "teal"), S(T3 + 0.9, T3 + 1.3, u));
    keyTag("Timeout · backoff + jitter · idempotency key", S(lt(3) + 5.6, lt(3) + 6.4, u), "amber");
  } };
})();

// 4 · Webhooks: signed, deduped, acknowledged fast, processed from a queue
SC[4] = (() => {
  const g = new THREE.Group();
  const pv = server(C.violet, 1.3, 2.1, 1.3); at(pv, -8, 0, 0); g.add(pv); g.add(at(pad(2.2, 2.2), -8, 0, 0));
  const ep = service(C.teal, { w: 1.4, h: 2, db: false }); at(ep, -2.4, 0, 0); g.add(ep);
  const seen = dbCyl(C.amber, 0.55, 1.0); at(seen, -5.0, 0, -2.6); g.add(seen);
  const belt = conveyor(-0.6, 5.4, 0, C.violet); g.add(belt.g);
  const wk = service(C.blue, { w: 1.3, h: 1.8, db: false }); at(wk, 7.2, 0, 0); g.add(wk);
  const ev1 = packet(C.amber, 0.38), sig1 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 10, 32), glow(C.violet, 1.2)); g.add(ev1, sig1);
  const forged = packet(C.red, 0.38), dup = packet(C.amber, 0.38), chk1 = orb(C.amber, 0.14), chk2 = orb(C.amber, 0.14), ack = packet(C.teal, 0.34), job = orb(C.amber, 0.26); g.add(forged, dup, chk1, chk2, ack, job);
  return { group: g, update(u, lt) {
    belt.set(u);
    const PP = V(-7.3, 1.1, 0), EP = mid(ep, 0), SP = V(-5.0, 1.2, -2.6);
    const t0 = lt(0) + 2.6; fly(ev1, [PP, EP], (u - t0) / 1.4); sig1.visible = ev1.visible; sig1.position.copy(ev1.position).add(V(0, 0.42, 0)); sig1.rotation.y = u * 2;
    const tf = lt(1) + 3.0; const FP = V(-7.3, 1.1, 2.6); fly(forged, u < tf + 1.2 ? [FP, EP.clone().add(V(-0.9, 0, 0.6))] : [EP.clone().add(V(-0.9, 0, 0.6)), FP.clone().lerp(EP, 0.4)], u < tf + 1.2 ? (u - tf) / 1.2 : (u - tf - 1.2) / 0.8);
    const tsv = lt(2) + 0.2; fly(chk1, [EP, SP], (u - tsv) / 0.7);
    const td = lt(2) + 2.4; fly(dup, [PP, EP], (u - td) / 1.3); fly(chk2, [EP, SP, EP], (u - td - 1.3) / 1.0);
    const ta = lt(3) + 0.4; fly(ack, [EP, PP], (u - ta) / 1.0);
    const tj = lt(3) + 1.0; const BS = V(-0.4, 0.65, 0), BE = V(5.0, 0.65, 0);
    flyPark(job, u < tj + 0.6 ? arc(EP, BS, 0.8) : [BS, BE, mid(wk, -0.2)], u < tj + 0.6 ? (u - tj) / 0.6 : (u - tj - 0.6) / 3.0, false);
    job.visible = u > tj && u < tj + 3.6;
    const work = S(tj + 3.4, tj + 3.8, u); paint(wk, colLerp(C.blue, C.amber, work), 0.55 + work * 0.4); wk.userData.core.rotation.y = work * u * 2;
    const rej = win(tf + 1.1, tf + 2.6, u, 0.2); paint(ep, colLerp(C.teal, C.red, rej));
    camKeys(u, [[0, V(-4, 7, 14), V(-4, 1.2, 0)], [lt(2), V(-3.5, 7.5, 13.5), V(-3.5, 1.1, -1), 3], [lt(3), V(-0.5, 8, 15.5), V(-0.5, 1, 0), 3]]);
    fx("boom", EP.clone().add(V(-0.9, 0, 0.6)), u, tf + 1.15, { pal: "fire", size: 0.9 });   // bad signature: rejected
    label("provider", V(-8, 3.0, 0), "tag violet", S(0.5, 1.3, u));
    label("POST /webhooks", topOf(ep, 0.4), "tag teal", S(0.6, 1.4, u));
    label("evt_123 · payment.succeeded", ev1.position.clone().add(V(0, 0.95, 0)), "code amber", ev1.visible ? 1 : 0);
    label("HMAC-SHA256(secret, body) == signature ✓", V(-3.6, 4.2, 0), "code teal", win(lt(1) + 0.8, lt(2), u, 0.3));
    label("bad signature → reject", V(-3.6, -0.5, 2.6), "code red", win(tf + 1.1, lt(2) + 0.3, u, 0.3));
    label("seen event IDs", V(-5.0, 1.9, -2.6), "small amber", S(lt(2), lt(2) + 0.6, u));
    label("store evt_123", V(-4.2, 2.7, -1.6), "small", win(tsv + 0.3, td, u, 0.3));
    label("evt_123 again → already seen, skip", V(-4.4, 3.4, 0), "code amber", win(td + 1.6, lt(3) + 0.2, u, 0.3));
    label("200 OK at once", PP.clone().lerp(EP, 0.5).add(V(0, 1.0, 0)), "code teal", win(ta, ta + 2.4, u, 0.3));
    label("queue", V(2.4, -0.4, 1.4), "small violet", S(lt(3) + 0.8, lt(3) + 1.4, u));
    label("worker · slow work", topOf(wk, 0.4), "tag blue", S(lt(3) + 1.2, lt(3) + 1.8, u));
    keyTag("Verify · dedupe · ack fast, work later", S(lt(3) + 4.4, lt(3) + 5.2, u), "teal");
  } };
})();

// 5 · Rate limiting: a token bucket that refills, drains in a burst, then 429
SC[5] = (() => {
  const g = new THREE.Group(); const BX = -1.4, CAP = 10, RATE = 5;
  const cl = laptop(C.blue); at(cl, -8, 0, 0); g.add(cl);
  const bk = cyl(1.0, 2.7, mat(C.glass, { op: 0.13, r: 0.1 }), 40); at(bk, BX, 1.35, 0); g.add(bk);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 10, 48), glow(C.glass, 0.6)); rim.rotation.x = Math.PI / 2; at(rim, BX, 2.7, 0); g.add(rim);
  const coins = Array.from({ length: CAP }, (_, i) => { const c = cyl(0.7, 0.18, mat(C.amber, { e: C.amber, ei: 0.45, m: 0.6, r: 0.3 })); at(c, BX, 0.14 + i * 0.24, 0); g.add(c); return c; });
  const drop = cyl(0.7, 0.18, mat(C.amber, { e: C.amber, ei: 0.45, m: 0.6, r: 0.3 })); g.add(drop);
  const tap = at(box(0.5, 0.5, 0.5, mat(0x2a3844, { m: 0.5 }), 0.06), BX, 4.6, 0); g.add(tap);
  const SVZ = [-2.6, 0, 2.6]; const svs = SVZ.map((z) => { const s = server(C.glass, 1.0, 1.7, 1.0); at(s, 5.2, 0, z); g.add(s); return s; });
  const pk = pool(g, 12, C.amber, 0.3);
  const chk = [0, 1, 2].map(() => { const o = orb(C.red, 0.14); g.add(o); return o; });
  const lnk = SVZ.map((z) => link(g, [V(4.6, 1.0, z), V(BX + 0.9, 1.4, 0)], C.red, 0.03, 0.6));
  return { group: g, update(u, lt) {
    // the request schedule: steady, then a burst
    const R = []; for (let t = lt(1) + 2.2; t < lt(2); t += 0.7) R.push(t); for (let i = 0; i < 22; i++) R.push(lt(2) + 0.6 + i * 0.075); for (let t = lt(2) + 5.0; t < lt(3) + 1; t += 0.9) R.push(t);
    let tok = CAP, last = 0; const ok = [];
    R.forEach((t) => { tok = Math.min(CAP, tok + (t - last) * RATE); last = t; if (tok >= 1) { tok -= 1; ok.push(true); } else ok.push(false); });
    // tokens now: replay up to u
    let now = CAP; last = 0; R.forEach((t, i) => { if (t + 0.9 <= u) { now = Math.min(CAP, now + (t + 0.9 - last) * RATE); last = t + 0.9; if (ok[i]) now -= 1; } });
    now = Math.min(CAP, now + Math.max(0, u - last) * RATE); const n = Math.floor(now + 1e-6);
    coins.forEach((c, i) => { c.visible = i < n; });
    const frac = now - n; drop.visible = n < CAP && u > lt(1); drop.position.set(BX, lerp(4.2, 0.14 + n * 0.24, ease(frac)), 0);
    const CP = V(-7.6, 1.0, 0), BP = V(BX, 1.4, 0), AP = V(4.6, 1.0, 0);
    pk.forEach((p) => { p.visible = false; });
    let slot = 0;
    R.forEach((t, i) => {
      if (u < t || u > t + 2.0 || slot >= pk.length) return; const p = pk[slot++];
      if (ok[i]) { fly(p, [CP, BP, AP], (u - t) / 1.8); tint(p, u - t < 0.9 ? C.amber : C.teal, 1.1); }
      else { fly(p, [CP, BP.clone().add(V(-1.2, 0, 0)), CP.clone().lerp(BP, 0.3).add(V(0, -0.3, 1.0))], (u - t) / 1.6); tint(p, u - t < 0.8 ? C.amber : C.red, 1.1); }
    });
    const denied = R.filter((t, i) => !ok[i] && u > t + 0.8 && u < t + 3).length > 0;
    const sh = S(lt(3) + 0.2, lt(3) + 1.0, u); lnk.forEach((t) => setOpacity(t, sh)); svs.forEach((s, i) => { s.position.y = 0; });
    chk.forEach((o, i) => fly(o, [V(4.6, 1.0, SVZ[i]), BP, V(4.6, 1.0, SVZ[i])], ((u - lt(3) - 1.2 - i * 0.5) % 2.2) / 1.4));
    if (u < lt(3) + 1.2) chk.forEach((o) => { o.visible = false; });
    tint(rim, colLerp(C.glass, C.red, sh), 0.6);
    camKeys(u, [[0, V(-2, 7, 14), V(-1.8, 1.4, 0)], [lt(2), V(-2.5, 6.5, 13), V(-2.6, 1.5, 0), 3], [lt(3), V(0, 8, 15), V(0.3, 1.2, 0), 3]]);
    label("client · key abc", V(-8, -0.4, 1.2), "small", S(0.5, 1.3, u));
    label("API servers", V(5.2, 2.8, -2.6), "small", S(0.6, 1.4, u));
    label(`bucket: ${n} / 10`, V(BX, 3.4, 0), "code amber", S(lt(1) + 0.3, lt(1) + 1, u));
    label("+5 tokens / s", V(BX + 1.6, 4.6, 0), "small amber", S(lt(1) + 1.2, lt(1) + 1.8, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    label("each request spends 1", V(BX, -0.5, 1.6), "small", win(lt(1) + 2.4, lt(2) + 0.4, u));
    label("burst!", V(-5, 2.6, 0), "tag amber", win(lt(2) + 0.5, lt(2) + 2.0, u, 0.3));
    label("429 Too Many Requests · Retry-After: 1", V(-5, 2.6, 0), "code red", denied ? 1 : 0);
    label("Redis · one bucket per key, shared", V(BX, 4.6, 0), "tag red", S(lt(3) + 0.8, lt(3) + 1.5, u));
    keyTag("Bursts allowed · steady rate enforced", S(lt(3) + 3.4, lt(3) + 4.2, u), "amber");
  } };
})();

// 6 · Front-end state: one store, derived values, one-way flow
SC[6] = (() => {
  const g = new THREE.Group();
  const scrA = screen(3.0, 1.6, C.blue), scrB = screen(3.0, 1.6, C.blue); at(scrA, -4.6, 3.2, -1.2); at(scrB, 4.6, 3.2, -1.2); g.add(scrA, scrB);
  const store = glassBox(2.8, 1.6, 1.8, C.violet, 0.12); at(store, 0, 0.8, 0.4); g.add(store);
  const PR = [12, 15, 20, 8]; const items = PR.map((_, i) => { const c = cell(C.violet, 0.6, 0.6, 0.6, 0.5); g.add(c); return c; });
  const copyA = [0, 1, 2].map(() => { const c = cell(C.amber, 0.4, 0.4, 0.4, 0.5); g.add(c); return c; }), copyB = [0, 1].map(() => { const c = cell(C.amber, 0.4, 0.4, 0.4, 0.5); g.add(c); return c; });
  const cache = dbCyl(C.blue, 0.6, 1.1); at(cache, -6.6, 0, 2.2); g.add(cache);
  const ui = cell(C.amber, 1.0, 0.6, 1.0, 0.45); at(ui, 6.6, 0.3, 2.2); g.add(ui);
  const loopPts = [V(0, 0.7, 3.4), V(-2.2, 1.0, 1.6), V(0, 1.7, 0.4), V(3.4, 2.4, -0.6), V(4.6, 2.4, -1.0), V(3.2, 1.0, 2.6), V(0, 0.7, 3.4)];
  const ring = tube(loopPts, 0.04, C.violet, { ei: 0.5, op: 0.5 }); g.add(ring);
  const flow = [0, 1, 2].map(() => { const o = orb(C.violet, 0.16); g.add(o); return o; });
  const act = packet(C.pink, 0.34); g.add(act);
  return { group: g, update(u, lt) {
    const k1 = S(lt(1) + 0.3, lt(1) + 1.8, u);
    const added = S(lt(3) + 1.4, lt(3) + 1.8, u) > 0.5;
    items.forEach((c, i) => { at(c, -1.05 + i * 0.7, 0.7, 0.4); pop(c, i < 3 ? S(lt(1) + 1.2 + i * 0.2, lt(1) + 1.6 + i * 0.2, u) : S(lt(3) + 1.3, lt(3) + 1.7, u)); });
    copyA.forEach((c, i) => { c.position.copy(V(-5.4 + i * 0.6, 2.0, -0.9).lerp(V(-1.05 + i * 0.7, 0.7, 0.4), k1)); pop(c, 1 - S(lt(1) + 1.4, lt(1) + 1.8, u)); });
    copyB.forEach((c, i) => { c.position.copy(V(4.2 + i * 0.6, 2.0, -0.9).lerp(V(-1.05 + i * 0.7, 0.7, 0.4), k1)); pop(c, 1 - S(lt(1) + 1.4, lt(1) + 1.8, u)); tint(c, C.red, 0.5); });
    setOpacity(store, S(lt(1) - 0.2, lt(1) + 0.5, u));
    pop(cache, S(lt(2) + 0.4, lt(2) + 0.9, u)); pop(ui, S(lt(2) + 3.0, lt(2) + 3.5, u));
    setOpacity(ring, S(lt(3), lt(3) + 0.6, u));
    flow.forEach((o, i) => { const k = ((u - lt(3) - 0.6 - i * 1.2) / 3.6) % 1; fly(o, loopPts, u > lt(3) + 0.6 + i * 1.2 ? k : -1, true); });
    fly(act, loopPts.slice(0, 3), (u - lt(3) - 0.3) / 1.2, true);
    const re = win(lt(3) + 2.2, lt(3) + 3.0, u, 0.2); [scrA, scrB].forEach((s) => s.scale.setScalar(1 + re * 0.05));
    const n = added ? 4 : 3, tot = added ? 55 : 47;
    camKeys(u, [[0, V(0, 6, 15), V(0, 2.2, 0)], [lt(2), V(0, 7, 16), V(0, 1.6, 0.6), 3], [lt(3), V(0.5, 7.5, 15), V(0, 1.6, 0.8), 3]]);
    const pre = 1 - S(lt(1) + 0.8, lt(1) + 1.4, u);
    label(pre > 0.5 ? "header: cart (3)" : `header: cart (${n})`, V(-4.6, 3.4, -1.1), pre > 0.5 ? "code amber" : "code teal", S(0.5, 1.3, u));
    label(pre > 0.5 ? "cart page: 2 items" : `cart page: ${n} items · $${tot}`, V(4.6, 3.4, -1.1), pre > 0.5 ? "code red" : "code teal", S(0.7, 1.5, u));
    label("3 ≠ 2", V(0, 4.6, -1.2), "tag red", win(lt(0) + 3, lt(1) + 0.8, u));
    label("store · one source of truth", V(0, 2.2, 0.4), "tag violet", S(lt(1) + 0.6, lt(1) + 1.3, u));
    label(`total = Σ price × qty = $${tot}  (derived)`, V(0, -0.5, 1.6), "code violet", S(lt(1) + 2.6, lt(1) + 3.3, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("server cache: GET /cart", V(-6.6, 1.8, 2.2), "small blue", S(lt(2) + 0.5, lt(2) + 1.1, u));
    label("UI state: tab = \"shipping\"", V(6.6, 1.3, 2.2), "small amber", S(lt(2) + 3.0, lt(2) + 3.6, u));
    label("action: addItem", V(0, 0.2, 3.6), "code", S(lt(3) + 0.3, lt(3) + 0.9, u));
    label("view re-renders", V(4.6, 4.5, -1.2), "small teal", win(lt(3) + 2.2, lt(3) + 4.6, u, 0.3));
    keyTag("One source of truth · derive the rest", S(lt(3) + 4.6, lt(3) + 5.4, u), "violet");
  } };
})();

// 7 · Redis: data structures in memory, TTL, one thread, persistence
SC[7] = (() => {
  const g = new THREE.Group();
  g.add(at(box(17, 0.2, 5.4, mat(0x1a2229, { e: C.red, ei: 0.06, r: 0.8 }), 0.08), 0.5, 0.1, -0.6));
  const ctr = cell(C.amber, 1.2, 1.2, 1.2, 0.45); at(ctr, -6.2, 0.8, -0.6); g.add(ctr);
  const incr = [0, 1, 2].map(() => { const p = packet(C.amber, 0.22); g.add(p); return p; });
  const HF = ["name: Ana", "plan: pro", "visits: 7"]; const hcells = HF.map((_, i) => { const c = box(2.0, 0.42, 0.9, mat(C.teal, { e: C.teal, ei: 0.35 }), 0.06); at(c, -2.4, 0.45 + i * 0.5, -0.6); g.add(c); return c; });
  const PL = [["ana", 120], ["kim", 90], ["raj", 150], ["li", 60], ["max", 105]]; const bars = PL.map(() => { const b = cell(C.violet, 0.7, 1, 0.7, 0.45); g.add(b); return b; });
  const ttl = cell(C.pink, 1.0, 0.8, 1.0, 0.5); at(ttl, 7.6, 0.5, -0.6); g.add(ttl);
  const lane = pool(g, 7, C.blue, 0.26);
  const gt = gate(C.red, 1.2, 1.4, 0.2); gt.rotation.y = Math.PI / 2; at(gt, 1.0, 0, 3.4); g.add(gt);
  const disk = dbCyl(C.grey, 0.7, 1.2); at(disk, 8.2, 0, -4.4); g.add(disk);
  const sp = [0, 1].map(() => { const o = orb(C.blue, 0.16); g.add(o); return o; });
  return { group: g, update(u, lt) {
    const t1 = lt(1) + 0.3; let count = 41;
    incr.forEach((p, i) => { const t = t1 + 0.5 + i * 0.6; fly(p, [V(-6.2, 3.0, -0.6), V(-6.2, 1.4, -0.6)], (u - t) / 0.5); if (u > t + 0.5) count++; });
    hcells.forEach((c, i) => pop(c, S(t1 + 1.8 + i * 0.2, t1 + 2.2 + i * 0.2, u)));
    const boost = S(t1 + 4.6, t1 + 5.2, u); const sc = PL.map(([n, s], i) => s + (n === "kim" ? 80 * boost : 0));
    const order = sc.map((s, i) => i).sort((a, b) => sc[b] - sc[a]);
    const rankOf = (i) => order.indexOf(i);
    // smooth the reorder
    const sc0 = PL.map(([, s]) => s); const order0 = sc0.map((s, i) => i).sort((a, b) => sc0[b] - sc0[a]);
    bars.forEach((b, i) => { const r = lerp(order0.indexOf(i), rankOf(i), S(t1 + 5.0, t1 + 5.8, u)); const h = sc[i] / 70; b.scale.set(1, h, 1); b.position.set(1.6 + r * 1.0, h / 2 + 0.2, -0.6); pop(b, S(t1 + 2.6, t1 + 3.2, u) > 0 ? 1 : 0); b.scale.set(1, h * S(t1 + 2.6, t1 + 3.2, u) + 0.001, 1); tint(b, PL[i][0] === "kim" ? colLerp(C.violet, C.amber, boost) : new THREE.Color(C.violet), 0.45); });
    const tl = lt(2) + 0.2; const left = Math.max(0, 3 - Math.floor(u - tl)); pop(ttl, u < tl + 3 ? 1 : 1 - S(tl + 3, tl + 3.4, u));
    const qd = lt(3) + 0.4; lane.forEach((p, i) => { const t = qd + i * 0.55; fly(p, [V(-3.2, 0.7, 3.4), V(1.0, 0.7, 3.4), V(4.0, 0.7, 3.4)], (u - t) / 2.0); });
    sp.forEach((o, i) => fly(o, [V(4.6 - i * 2, 1.0, -2.6), V(8.2, 1.2, -4.4)], ((u - lt(3) - 3.4 - i * 0.6) % 1.6) / 1.2));
    if (u < lt(3) + 3.4) sp.forEach((o) => { o.visible = false; });
    pop(disk, S(lt(3) + 3.0, lt(3) + 3.5, u)); setOpacity(gt, S(qd - 0.4, qd, u));
    camKeys(u, [[0, V(0.5, 7.5, 15.5), V(0.5, 1.2, -0.6)], [lt(1), V(-1.5, 6.5, 12.5), V(-1.5, 1.2, -0.6), 3], [lt(2), V(3.5, 6.5, 12.5), V(4, 1.2, -0.6), 3], [lt(3), V(1.5, 8.5, 16), V(1.5, 1, 0), 3]]);
    label("Redis · all in RAM", V(0.5, 4.8, -3.0), "tag red", S(0.6, 1.4, u) * (1 - S(lt(1), lt(1) + 0.5, u)));
    label("page:views", V(-6.2, -0.3, 0.6), "small amber", S(t1, t1 + 0.5, u));
    label(String(count), V(-6.2, 0.85, 0.1), "num ink", S(t1, t1 + 0.5, u));
    label("INCR", V(-6.2, 3.4, -0.6), "code amber", win(t1 + 0.3, t1 + 2.4, u, 0.3));
    label("user:42  (hash)", V(-2.4, -0.3, 0.6), "small teal", S(t1 + 1.8, t1 + 2.3, u));
    HF.forEach((f, i) => label(f, V(-2.4, 0.45 + i * 0.5, -0.1), "small ink", S(t1 + 2, t1 + 2.5, u)));
    label("leaderboard  (sorted set)", V(3.6, -0.3, 0.6), "small violet", S(t1 + 2.6, t1 + 3.2, u));
    bars.forEach((b, i) => label(`${PL[i][0]} ${Math.round(sc_(i))}`, b.position.clone().add(V(0, b.scale.y / 2 + 0.35, 0)), "small", S(t1 + 3.0, t1 + 3.6, u)));
    function sc_(i) { return PL[i][1] + (PL[i][0] === "kim" ? 80 * boost : 0); }
    label("ZINCRBY kim 80", V(3.6, 4.2, -0.6), "code amber", win(t1 + 4.4, lt(2) + 0.4, u, 0.3));
    label(u < tl + 3 ? `session:9f · TTL ${left} s` : "expired → gone", V(7.6, 2.0, -0.6), "code " + (u < tl + 3 ? "" : "red"), S(lt(2), lt(2) + 0.5, u) * (1 - S(lt(3) + 0.6, lt(3) + 1.0, u)));
    label("one thread: one command at a time", V(1.0, -0.4, 4.0), "small amber", S(qd, qd + 0.6, u));
    label("snapshot (RDB) · append-only file (AOF)", V(8.2, 2.0, -4.4), "small", S(lt(3) + 3.4, lt(3) + 4, u));
    keyTag("Memory-fast · limited by RAM", S(lt(3) + 5.6, lt(3) + 6.4, u), "amber");
  } };
})();

// 8 · Caching in practice: cache-aside with Redis, TTL, invalidation, stampede protection
SC[8] = (() => {
  const g = new THREE.Group();
  const app = server(C.teal, 1.2, 2, 1.2); at(app, -5, 0, 0); g.add(app); g.add(at(pad(2.2, 2.2), -5, 0, 0));
  const rd = dbCyl(C.red, 0.8, 1.3); at(rd, 0.5, 0, -2.6); g.add(rd);
  const db = dbCyl(C.blue, 1.1, 1.9); at(db, 5.8, 0, 1.2); g.add(db);
  const key = cell(C.amber, 1.0, 0.5, 0.7, 0.5); at(key, 0.5, 1.75, -2.6); g.add(key);
  const AP = V(-4.4, 1.1, 0), RP = V(0.5, 1.0, -2.6), DP = V(5.8, 1.3, 1.2);
  const h1 = packet(C.amber, 0.3), m1 = packet(C.amber, 0.3), m2 = packet(C.blue, 0.3), m3 = packet(C.amber, 0.3), w1 = packet(C.blue, 0.3), d1 = packet(C.red, 0.3); g.add(h1, m1, m2, m3, w1, d1);
  const herd = pool(g, 10, C.amber, 0.24), lockp = packet(C.teal, 0.32); g.add(lockp);
  return { group: g, update(u, lt) {
    const th = lt(0) + 2.6; fly(h1, [AP, RP, AP], (u - th) / 1.2);
    const tm = lt(1) + 0.3; fly(m1, [AP, RP, AP], (u - tm) / 1.2); fly(m2, [AP, DP, AP], (u - tm - 1.3) / 2.6); fly(m3, [AP, RP], (u - tm - 4.0) / 0.7);
    const keyIn = S(tm + 4.6, tm + 4.9, u); const tw = lt(2) + 2.4; fly(w1, [AP, DP], (u - tw) / 1.2); fly(d1, [AP, RP], (u - tw - 0.6) / 0.8);
    const del = S(tw + 1.3, tw + 1.6, u);
    const ts = lt(3) + 0.4; const tl = lt(3) + 3.6;
    const exp = S(ts - 0.2, ts + 0.2, u);
    pop(key, u < lt(3) ? (u < tw + 1.3 ? (u < tm + 4.6 ? (u < lt(1) ? 1 : 0) : keyIn) : 1 - del) : 1 - exp);
    if (u > lt(3) - 0.8 && u < lt(3)) pop(key, S(lt(3) - 0.8, lt(3) - 0.4, u));
    // stampede: everyone misses and goes to the DB; then with a lock only one goes
    herd.forEach((p, i) => {
      const z = (i - 4.5) * 0.18; const a = AP.clone().add(V(0, (i % 3) * 0.25 - 0.25, z));
      if (u < tl - 0.6) { fly(p, [a, DP.clone().add(V(0, (i % 3) * 0.2, z))], (u - ts - 0.6 - i * 0.05) / 1.3); tint(p, C.red, 1.1); }
      else { const w = RP.clone().add(V(Math.cos(i * 0.63 + u * 2) * 1.2, 0.8 + (i % 2) * 0.3, Math.sin(i * 0.63 + u * 2) * 1.2)); fly(p, [a, w], u < tl + 3.4 ? clamp((u - tl) / 0.8) * 0.999 : (1 - S(tl + 3.4, tl + 3.8, u)) * 0.999); tint(p, u > tl + 3.0 ? C.teal : C.amber, 1.1); }
    });
    fly(lockp, [AP, DP, RP], (u - tl - 0.2) / 2.6);
    if (u > tl + 2.8) pop(key, S(tl + 2.8, tl + 3.1, u));
    const over = win(ts + 1.4, tl - 0.4, u, 0.3); tint(db, colLerp(C.blue, C.red, over), 0.35 + over * 0.4); db.position.x = 5.8 + Math.sin(u * 40) * 0.04 * over;
    camKeys(u, [[0, V(0, 7.5, 15), V(0.3, 1, -0.4)], [lt(3), V(0.5, 8, 15.5), V(0.5, 1, -0.3), 3]]);
    fx("zap", RP.clone().add(V(0, 0.3, 0)), u, th + 0.6, { to: AP.clone().add(V(0, 0.3, 0)), pal: "elec" });   // cache hit: fast path back
    fx("fire", DP.clone().add(V(0, 0.65, 0)), u, ts + 1.4, { until: tl + 0.2, w: 26, size: 1.2 });   // stampede: the database overloads
    label("app", V(-5, 2.8, 0), "tag teal", S(0.5, 1.3, u));
    label("Redis", V(0.5, -0.4, -1.2), "small red", S(0.6, 1.4, u));
    label("database", V(5.8, -0.4, 2.6), "small blue", S(0.6, 1.4, u));
    label("hit ✓ fast", V(-2.2, 2.4, -1.3), "code teal", win(th + 0.4, th + 2.2, u, 0.3));
    label("miss", V(-2.2, 2.4, -1.3), "code amber", win(tm + 0.4, tm + 1.6, u, 0.3));
    label("read from the database", V(0.4, 2.8, 0.6), "code", win(tm + 1.6, tm + 3.8, u, 0.3));
    label("SET user:42:profile … EX 300", V(0.5, 3.0, -2.6), "code amber", win(tm + 4.2, lt(2) + 0.8, u, 0.3));
    label("user:42:profile · TTL 5 min", V(0.5, 2.6, -2.6), "small amber", win(lt(2) + 0.6, tw + 1.2, u, 0.3));
    label("UPDATE users … → DEL user:42:profile", V(0.4, 3.4, 0), "code red", win(tw + 0.4, lt(3), u, 0.3));
    label("hot key expired → stampede", V(3.2, 3.6, 1.2), "code red", win(ts + 0.6, tl - 0.4, u, 0.3));
    label("lock: one request rebuilds, the rest wait", V(0.5, 3.6, -2.6), "code teal", S(tl + 0.2, tl + 0.8, u));
    keyTag("Fast reads · maybe stale", S(lt(3) + 7.0, lt(3) + 7.8, u), "amber");
  } };
})();

// 9 · Database indexing: full scan vs B-tree seek, EXPLAIN, composite left-prefix, write cost
SC[9] = (() => {
  const g = new THREE.Group(); const RC = 6, RR = 8;
  const rows = []; for (let r = 0; r < RR; r++) for (let c = 0; c < RC; c++) { const b = box(0.8, 0.14, 0.5, mat(C.blue, { e: C.blue, ei: 0.25, r: 0.5 }), 0.04); at(b, -9 + c * 0.95, 0.08, -2.6 + r * 0.7); g.add(b); rows.push(b); }
  const TGT = 41; const NX = (x) => x; 
  const root = cell(C.violet, 2.0, 0.5, 0.9, 0.4); at(root, 4.2, 4.0, -0.8); g.add(root);
  const mids = [1.8, 6.6].map((x) => { const c = cell(C.violet, 1.8, 0.5, 0.9, 0.4); at(c, x, 2.4, -0.8); g.add(c); return c; });
  const LX = [0.4, 2.0, 3.6, 5.2, 6.8, 8.4]; const leaves = LX.map((x) => { const c = cell(C.teal, 1.4, 0.45, 0.9, 0.4); at(c, x, 0.8, -0.8); g.add(c); return c; });
  const ed = []; const E = [[root, mids[0]], [root, mids[1]], ...[0, 1, 2].map((i) => [mids[0], leaves[i]]), ...[3, 4, 5].map((i) => [mids[1], leaves[i]])];
  E.forEach(([a, b]) => { const r = rod(C.grey, 0.03, 0.4); r.userData.set(a.position.clone().add(V(0, -0.25, 0)), b.position.clone().add(V(0, 0.25, 0))); g.add(r); ed.push(r); });
  const ptr = arrow(C.amber, 0.04, 1); g.add(ptr);
  const idx2 = cell(C.grey, 1.4, 0.4, 0.9, 0.3); at(idx2, 8.6, 3.0, -2.8); g.add(idx2);
  const nrow = box(0.8, 0.14, 0.5, mat(C.amber, { e: C.amber, ei: 0.5 }), 0.04); g.add(nrow);
  const EM = ["a – c", "d – f", "g – j", "k – m", "n – r", "s – z"], CMP = ["Diaz, Ana", "Diaz, Raj", "Kim, Bo", "Kim, Lee", "Ng, Ana", "Ng, Raj"];
  return { group: g, update(u, lt) {
    const t0 = lt(0) + 1.0; const sc = Math.floor(clamp((u - t0) / 3.2) * (TGT + 1)); const scanOn = u < lt(1) + 0.4;
    rows.forEach((b, i) => tint(b, i === TGT && sc > TGT ? C.teal : i < sc && scanOn ? C.amber : C.blue, i < sc && scanOn ? 0.5 : 0.25));
    const tb = lt(1) + 0.5; const path = [root, mids[1], leaves[3]];
    const cmp = S(lt(3) - 0.2, lt(3) + 0.3, u);
    [root, ...mids].forEach((n) => pop(n, S(tb - 0.4, tb, u))); leaves.forEach((n, i) => pop(n, S(tb - 0.3 + i * 0.05, tb + 0.1 + i * 0.05, u))); ed.forEach((r) => setOpacity(r, S(tb, tb + 0.4, u)));
    path.forEach((n, i) => { const on = win(tb + 0.8 + i * 0.6, lt(3) - 0.2, u, 0.2); tint(n, colLerp(n === leaves[3] ? C.teal : C.violet, C.amber, on), 0.4 + on * 0.4); });
    const pk = S(tb + 2.6, tb + 3.2, u) * (1 - S(lt(3) - 0.4, lt(3), u)); ptr.visible = pk > 0.01; if (pk > 0.01) ptr.userData.set(V(5.2, 0.6, -0.4), V(5.2, 0.6, -0.4).lerp(rows[TGT].position.clone().add(V(0, 0.2, 0)), pk));
    // composite: (last, first) sorted leaves
    const qa = win(lt(3) + 2.4, lt(3) + 5.0, u, 0.3), qb = S(lt(3) + 5.0, lt(3) + 5.6, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.2, u));
    leaves.forEach((n, i) => { if (u > lt(3) - 0.2) tint(n, (i === 2 || i === 3) && qa > 0.3 ? C.teal : (i === 0 || i === 4) && qb > 0.3 ? C.red : C.teal, 0.4 + ((i === 2 || i === 3) ? qa : (i === 0 || i === 4) ? qb : 0) * 0.4); });
    const ti = lt(4) + 0.4; const nk = S(ti, ti + 0.8, u); nrow.position.set(-9 + 5 * 0.95, lerp(2.5, 0.08, nk), -2.6 + 8 * 0.7); pop(nrow, S(ti - 0.2, ti, u));
    const wf = win(ti + 0.9, ti + 2.6, u, 0.2); tint(leaves[2], colLerp(C.teal, C.amber, wf), 0.4 + wf * 0.5); pop(idx2, S(ti + 0.6, ti + 1.0, u)); tint(idx2, colLerp(C.grey, C.amber, win(ti + 1.4, ti + 3, u, 0.2)), 0.4);
    camKeys(u, [[0, V(-5.5, 7.5, 9.5), V(-6.6, 0, -0.2)], [tb - 0.6, V(1, 8, 15.5), V(0.5, 1.4, -0.6), 3], [lt(3), V(3.5, 6.5, 12.5), V(4.2, 1.6, -0.8), 3], [lt(4), V(0, 8, 15.5), V(0, 1.2, -0.6), 3]]);
    label("users table", V(-6.6, 0.6, -3.6), "tag blue", S(0.5, 1.3, u) * (1 - S(lt(3) - 0.5, lt(3), u)));
    label(`rows read: ${Math.min(sc, TGT + 1)}… every row`, V(-6.6, -0.4, 3.6), "code amber", win(t0, lt(1) + 0.6, u, 0.3));
    label("B-tree on email", V(4.2, 4.8, -0.8), "tag violet", S(tb, tb + 0.6, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("(last, first) index", V(4.2, 4.8, -0.8), "tag violet", S(lt(3), lt(3) + 0.6, u));
    leaves.forEach((n, i) => label(cmp > 0.5 ? CMP[i] : EM[i], n.position.clone().add(V(0, 0, 0.5)), "small ink", S(tb + 0.2, tb + 0.7, u)));
    label("kim@x.io → 3 pages", V(8.2, 4.2, -0.8), "code teal", win(tb + 2.0, lt(2), u, 0.3));
    label("EXPLAIN SELECT … WHERE email = 'kim@x.io'\n  Seq Scan on users", V(-3.0, 5.0, -2.8), "panel", win(lt(2), lt(2) + 1.8, u, 0.3));
    label("EXPLAIN SELECT … WHERE email = 'kim@x.io'\n  Index Scan using users_email_idx", V(-3.0, 5.0, -2.8), "panel", win(lt(2) + 1.8, lt(3), u, 0.3));
    label("WHERE last = 'Kim' ✓ one range", V(2.8, -0.6, 0.8), "code teal", qa);
    label("WHERE first = 'Ana' ✗ scattered", V(2.8, -0.6, 0.8), "code red", qb);
    label("INSERT → table + every index", V(-3.6, 2.6, 3.0), "code amber", S(ti, ti + 0.6, u));
    label("email index", V(8.6, 3.7, -2.8), "small", S(ti + 0.8, ti + 1.2, u));
    keyTag("Faster reads · slower writes", S(lt(4) + 2.6, lt(4) + 3.4, u), "amber");
  } };
})();

// 10 · Background jobs: queue, workers, retries, dead-letter queue, idempotent jobs
SC[10] = (() => {
  const g = new THREE.Group();
  const usr = laptop(C.blue); at(usr, -9, 0, 0); g.add(usr);
  const web = server(C.teal, 1.1, 1.9, 1.1); at(web, -5.8, 0, 0); g.add(web); g.add(at(pad(2, 2), -5.8, 0, 0));
  const belt = conveyor(-4.4, 2.2, 0, C.violet); g.add(belt.g);
  const WZ = [-2.6, 0, 2.6]; const wk = WZ.map((z) => { const s = service(C.blue, { w: 1.1, h: 1.5, db: false }); at(s, 5, 0, z); g.add(s); return s; });
  const dlq = glassBox(1.6, 1.2, 1.6, C.red, 0.18); at(dlq, 0, 0.6, -3.8); g.add(dlq);
  const req = packet(C.amber, 0.32), rsp = packet(C.teal, 0.32); g.add(req, rsp);
  const jobs = Array.from({ length: 7 }, () => { const o = orb(C.amber, 0.24); g.add(o); return o; });
  const bad = orb(C.red, 0.26), d1 = orb(C.amber, 0.24), d2 = orb(C.amber, 0.24); g.add(bad, d1, d2);
  const BS = V(-4.0, 0.65, 0), BE = V(1.8, 0.65, 0); const WP = (i) => mid(wk[i], -0.1);
  return { group: g, update(u, lt) {
    belt.set(u);
    const UP = V(-8.8, 1.0, 0), SP = V(-5.3, 1.1, 0);
    const t0 = lt(0) + 2.4; fly(req, [UP, SP], (u - t0) / 0.9);
    const t1 = lt(1) + 0.3; fly(rsp, [SP, UP], (u - t1) / 0.8);
    stream(jobs, u, t1 + 0.2, lt(3) - 1, 0.8, 3.2, (m) => ({ pts: [SP, BS, BE, WP(m % 3)] }));
    const tb = lt(2) + 0.2; const LOOP = 1.15; const att = clamp(Math.floor((u - tb) / LOOP) + 1, 1, 5);
    if (u < tb) bad.visible = false;
    else if (u < tb + 4 * LOOP) { const k = ((u - tb) % LOOP) / LOOP; bad.visible = true; bad.position.copy(k < 0.5 ? polyAt([BE, WP(1)], k * 2) : pathAt(arc(WP(1), BS, 2.0), (k - 0.5) * 2)); }
    else fly(bad, [BS.clone().lerp(BE, 0.3), BE, WP(1), V(0, 1.3, -3.8)], (u - tb - 4 * LOOP) / 1.6), u > tb + 4 * LOOP + 1.6 && (bad.visible = true, bad.position.set(0, 0.6, -3.8));
    const fl = u > tb && u < tb + 4 * LOOP + 0.6 ? Math.max(0, Math.sin(((u - tb) / LOOP) * Math.PI * 2)) : 0; paint(wk[1], colLerp(C.blue, C.red, fl));
    const ti = lt(3) + 0.6; fly(d1, [BS, BE, WP(0)], (u - ti) / 1.6); fly(d2, [BS, BE, WP(2)], (u - ti - 1.2) / 1.6);
    const sk = S(ti + 2.8, ti + 3.1, u); paint(wk[2], colLerp(C.blue, C.amber, sk * (1 - S(ti + 4.6, ti + 5.1, u))));
    camKeys(u, [[0, V(-4, 7, 14), V(-3.5, 1, 0)], [lt(1), V(-1.5, 8, 15.5), V(-1.2, 0.8, -0.3), 3], [lt(2), V(0.5, 8.5, 14), V(1, 0.8, -1), 3]]);
    label("POST /signup", V(-7.3, 2.2, 0), "code amber", win(t0, t0 + 1.6, u, 0.3));
    label("202 Accepted · at once", V(-7.3, 2.2, 0), "code teal", win(t1, lt(2), u, 0.3));
    label("web", V(-5.8, 2.8, 0), "small teal", S(0.5, 1.3, u));
    label("queue", V(-1.1, -0.4, 1.5), "small violet", S(lt(1) + 0.4, lt(1) + 1, u));
    label("workers", V(5, 2.8, -2.6), "small blue", S(lt(1) + 1.6, lt(1) + 2.2, u));
    label(`attempt ${att} / 5`, WP(1).add(V(0, 1.6, 0)), "code red", win(tb + 0.4, tb + 4 * LOOP + 0.6, u, 0.2));
    label("dead-letter queue", V(0, 2.0, -3.8), "tag red", S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("job: email order #42", V(-1.1, 2.0, 0), "code amber", win(ti, ti + 3.2, u, 0.3));
    label("sent ✓ · marked done", WP(0).add(V(0, 1.6, 0)), "small teal", S(ti + 1.6, ti + 2.0, u));
    label("#42 already done → skip", WP(2).add(V(0, 1.6, 0)), "code amber", S(ti + 2.8, ti + 3.2, u));
    keyTag("Fast replies · work done later, maybe twice", S(lt(3) + 4.2, lt(3) + 5.0, u), "violet");
  } };
})();

// 11 · WebSockets: upgrade handshake, one open pipe, server push fan-out, heartbeats
SC[11] = (() => {
  const g = new THREE.Group();
  const sv = server(C.violet, 1.4, 2.3, 1.4); at(sv, 4.6, 0, 0); g.add(sv); g.add(at(pad(2.4, 2.4), 4.6, 0, 0));
  const CZ = [-3.6, -1.2, 1.2, 3.6]; const cls = CZ.map((z) => { const l = laptop(C.blue); at(l, -5.2, 0, z); l.rotation.y = Math.PI / 2 * 0.0; g.add(l); return l; });
  const CP = (i) => V(-4.8, 0.9, CZ[i]), SP = (i) => V(3.9, 1.2, CZ[i] * 0.2);
  const pipes = CZ.map((_, i) => { const t = tube([CP(i), CP(i).lerp(SP(i), 0.5).add(V(0, 0.4, 0)), SP(i)], 0.09, C.violet, { ei: 0.7, op: 0.45 }); g.add(t); return t; });
  const up = packet(C.amber, 0.36), sw = packet(C.teal, 0.36), msg = packet(C.pink, 0.34); g.add(up, sw, msg);
  const fan = [0, 1, 3].map(() => { const p = packet(C.pink, 0.3); g.add(p); return p; });
  const pings = CZ.map(() => { const o = orb(C.teal, 0.13); g.add(o); return o; });
  const pollG = pool(g, 3, C.grey, 0.22);
  return { group: g, update(u, lt) {
    const t1 = lt(1) + 0.3; fly(up, [CP(1), SP(1)], (u - t1) / 1.4); fly(sw, [SP(1), CP(1)], (u - t1 - 3.4) / 1.2);
    const open1 = S(t1 + 4.4, t1 + 5.0, u), openAll = S(lt(2) + 0.2, lt(2) + 1.0, u); const dead = S(lt(3) + 2.4, lt(3) + 2.8, u);
    pipes.forEach((p, i) => { setOpacity(p, (i === 1 ? Math.max(open1, openAll) : openAll) * (i === 3 ? 1 - dead : 1)); });
    const tm = lt(2) + 1.8; const m2 = [CP(2), CP(2).lerp(SP(2), 0.5).add(V(0, 0.4, 0)), SP(2)]; fly(msg, m2, (u - tm) / 1.0, true);
    fan.forEach((p, j) => { const i = [0, 1, 3][j]; fly(p, [SP(i), SP(i).lerp(CP(i), 0.5).add(V(0, 0.4, 0)), CP(i)], (u - tm - 1.1) / 1.1, true); });
    cls.forEach((c, i) => { const hit = i !== 2 ? win(tm + 2.1, tm + 3.0, u, 0.2) : 0; c.userData.scr.material.emissiveIntensity = 0.3 + hit * 0.6; });
    tint(cls[3].userData.scr, colLerp(C.blue, C.red, dead), 0.3);
    pings.forEach((o, i) => { const k = ((u - lt(3) - 0.3 - i * 0.25) % 1.6) / 1.6; const live = i !== 3 || u < lt(3) + 2.2; fly(o, [SP(i), CP(i), SP(i)], u > lt(3) + 0.3 && live && u < lt(3) + 5.4 ? k : -1); });
    stream(pollG, u, lt(3) + 4.2, 999, 0.5, 1.2, (m) => ({ pts: [V(-6.5, 0.9, 6.0), V(4.0, 0.9, 5.0), V(-6.5, 0.9, 6.0)] }));
    camKeys(u, [[0, V(-0.5, 7.5, 14.5), V(-0.3, 1, 0)], [lt(3) + 3.6, V(-0.5, 8.5, 17), V(-0.3, 0.8, 1.4), 3]]);
    fx("ring", V(4.6, 1.2, 0), u, tm + 1.0, { flat: 0.4, pal: "arcane", size: 1.4 });   // push fans out to every subscriber
    label("server", V(4.6, 3.2, 0), "tag violet", S(0.5, 1.3, u));
    label("chat clients", V(-5.2, 2.0, -4.8), "small", S(0.6, 1.4, u));
    label("GET /chat · Upgrade: websocket", V(-0.4, 2.6, -0.6), "code amber", win(t1 + 0.2, t1 + 3.3, u, 0.3));
    label("101 Switching Protocols", V(-0.4, 2.6, -0.6), "code teal", win(t1 + 3.4, lt(2) + 0.6, u, 0.3));
    label("one open connection · both ways", V(-0.4, 2.6, -0.6), "tag violet", S(lt(2) + 0.6, lt(2) + 1.2, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    label("\"goal!\"", msg.position.clone().add(V(0, 0.55, 0)), "code", msg.visible ? 1 : 0);
    label("server push → every subscriber", V(4.6, 4.0, 0), "small teal", win(tm + 1.1, lt(3) + 0.3, u));
    label("ping / pong", V(-0.4, 2.6, -0.6), "code teal", S(lt(3) + 0.4, lt(3) + 1, u));
    label("no pong → close", CP(3).add(V(-1.9, 1.3, 0)), "small red", S(lt(3) + 2.4, lt(3) + 2.9, u));
    label("polling: ask again and again, mostly empty", V(-0.6, 0.2, 6.3), "small", S(lt(3) + 4.2, lt(3) + 4.8, u));
    label("SSE: server → client only", V(4.6, 4.0, 0), "small violet", S(lt(3) + 6.0, lt(3) + 6.6, u));
    keyTag("Real-time push · long-lived connections", S(lt(3) + 7.0, lt(3) + 7.8, u), "violet");
  } };
})();

// 12 · Load balancing in practice: L4 vs L7, round robin vs least connections, health checks, sticky sessions
SC[12] = (() => {
  const g = new THREE.Group();
  const lb = new THREE.Group(); lb.add(at(cyl(1.0, 0.4, mat(C.violet, { e: C.violet, ei: 0.5 })), 0, 1.0, 0)); lb.add(at(cyl(0.5, 0.8, mat(0x1c2a35)), 0, 0.4, 0)); at(lb, -3.4, 0, 0); g.add(lb);
  const SZ = [-3.6, -1.2, 1.2, 3.6]; const sv = SZ.map((z) => { const s = service(C.amber, { w: 1.05, h: 1.5, db: false }); at(s, 3.6, 0, z); g.add(s); return s; });
  const stacks = SZ.map(() => Array.from({ length: 7 }, () => { const c = cell(C.amber, 0.42, 0.2, 0.42, 0.6); g.add(c); return c; }));
  const pk = pool(g, 12, C.amber, 0.26); const hc = SZ.map(() => { const o = orb(C.teal, 0.12); g.add(o); return o; });
  const sess = cell(C.pink, 0.5, 0.5, 0.5, 0.6); g.add(sess); const rds = dbCyl(C.red, 0.7, 1.2); at(rds, 7.6, 0, 0); g.add(rds);
  const stick = pool(g, 4, C.pink, 0.3);
  return { group: g, update(u, lt) {
    const CPt = V(-8.5, 1.0, 0), HP = V(-3.4, 1.2, 0), IP = (i) => V(3.0, 0.8, SZ[i]);
    const t0 = lt(0) + 0.6, L7 = lt(0) + 5.0, A = lt(1) + 0.2, LC = lt(1) + 2.8, HB = lt(2) + 0.2, ST = lt(3) + 0.2;
    // the request list (pure): [time, server, duration]
    const R = []; let m = 0;
    for (let t = A; t < HB + 4; t += 0.32, m++) {
      const long = m % 4 === 0; const d = long ? 3.0 : 0.6; let s;
      if (t < LC) s = m % 4;
      else { const act = [0, 1, 2, 3].map((i) => R.filter(([ts, si, dd]) => si === i && ts + 1.0 <= t && t < ts + 1.0 + dd).length); if (t > HB + 1.2) act[2] = 99; s = act.indexOf(Math.min(...act)); }
      R.push([t, s, d]);
    }
    const sick = S(HB + 0.9, HB + 1.2, u);
    stacks.forEach((st, i) => { const n = Math.min(7, R.filter(([ts, si, d]) => si === i && ts + 1.0 <= u && u < ts + 1.0 + d).length); st.forEach((c, j) => { at(c, 3.6, 1.75 + j * 0.24, SZ[i]); pop(c, j < n && u < ST ? 1 : 0); }); });
    sv.forEach((s, i) => paint(s, i === 2 ? colLerp(C.amber, C.red, sick) : new THREE.Color(C.amber)));
    stream(pk.slice(0, 6), u, t0, A - 0.5, 0.3, 1.2, (mm, ts) => {
      const api = mm % 2 === 0; const i = ts < L7 ? mm % 4 : api ? mm % 4 < 2 ? 0 : 1 : 2 + (mm % 4 < 2 ? 0 : 1); return { pts: [CPt, HP, IP(i)], color: ts < L7 ? C.amber : api ? C.amber : C.blue };
    });
    let slot = 6; R.forEach(([t, si, d]) => { const k = (u - t) / 1.0; if (k > 0 && k < 1 && slot < pk.length && u < ST) { const p = pk[slot++]; fly(p, [CPt, HP, IP(si)], k); tint(p, d > 1 ? C.red : C.amber, 1.1); } });
    for (; slot < pk.length; slot++) pk[slot].visible = false;
    hc.forEach((o, i) => { const k = ((u - HB - i * 0.15) % 1.2) / 1.2; fly(o, [HP, IP(i), HP], u > HB && u < ST && !(i === 2 && u > HB + 1.4 && k > 0.5) ? k : -1); tint(o, i === 2 && u > HB + 0.9 ? C.red : C.teal, 1.3); });
    // sticky sessions
    const crash = ST + 2.4, fix = lt(3) + 4.6;
    stick.forEach((p, j) => { const t = ST + 0.4 + j * 0.8; const tgt = u > fix ? (j % 2 ? 3 : 0) : 0; fly(p, [CPt, HP, IP(tgt)], ((u - t) % 3.2) / 1.2); });
    if (u > crash && u < fix) stick.forEach((p) => { p.visible = false; });
    sess.visible = u > ST + 0.6 && u < crash; at(sess, 3.6, 1.9, SZ[0]);
    paint(sv[0], u > ST ? colLerp(C.amber, C.red, win(crash, fix, u, 0.3)) : new THREE.Color(C.amber));
    pop(rds, S(fix - 0.4, fix + 0.2, u));
    camKeys(u, [[0, V(-1, 11.5, 13), V(-0.6, 0.6, 0.2)], [lt(1), V(0, 11.5, 12.5), V(0.4, 0.8, 0.2), 3], [lt(3), V(1, 11.5, 13.5), V(1.4, 0.6, 0.2), 3]]);
    label(u < L7 ? "L4 · sees IP + port" : "L7 · sees the HTTP request", V(-3.4, 2.4, 0), "tag violet", S(0.6, 1.4, u) * (1 - S(A - 0.4, A, u)));
    label("/api → api servers", V(6.0, 0.8, -2.4), "small amber", win(L7 + 0.4, A, u, 0.3));
    label("/img → image servers", V(6.0, 0.8, 2.4), "small blue", win(L7 + 0.4, A, u, 0.3));
    label(u < LC ? "round robin" : "least connections", V(-3.4, 2.4, 0), "tag " + (u < LC ? "amber" : "teal"), win(A, HB, u, 0.3));
    label("long requests pile up", V(3.6, 4.2, -3.6), "small red", win(A + 2.8, LC, u, 0.3));
    label("health check ✗ → out of rotation", V(0.8, 0.6, 2.2), "code red", win(HB + 1.2, ST, u, 0.3));
    label("sticky: user → server 1", V(-3.4, 2.4, 0), "tag pink", win(ST, crash + 0.4, u, 0.3));
    label("session in server memory", V(3.6, 2.8, -3.6), "small", win(ST + 0.8, crash, u, 0.3));
    label("server 1 down → session lost", V(3.6, 2.8, -3.6), "small red", win(crash, fix, u, 0.3));
    label("sessions in Redis · any server", V(7.6, 2.0, 0), "small teal", S(fix, fix + 0.6, u));
    keyTag("Least connections · health checks · stateless servers", S(lt(3) + 6.0, lt(3) + 6.8, u), "teal");
  } };
})();

// 13 · The testing pyramid: many fast unit tests, fewer integration tests, a few end-to-end tests
SC[13] = (() => {
  const g = new THREE.Group();
  const T0 = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const b = cell(C.teal, 0.9, 0.7, 0.9, 0.35); at(b, -2.6 + c * 1.04, 0.35, -1 + r * 1.04); g.add(b); T0.push(b); }
  const T1 = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const b = cell(C.violet, 1.5, 0.9, 1.0, 0.35); at(b, -1.65 + c * 1.65, 1.2, -0.48 + r * 1.06); g.add(b); T1.push(b); }
  const T2 = [cell(C.amber, 2.4, 1.1, 1.8, 0.35)]; at(T2[0], 0, 2.2, 0.05); g.add(T2[0]);
  const up = arrow(C.violet, 0.06, 0.9), dn = arrow(C.teal, 0.06, 0.9); g.add(up, dn);
  return { group: g, update(u, lt) {
    const a = lt(0) + 1.4, b = lt(1) + 0.2, c = lt(2) + 0.2;
    T0.forEach((x, i) => { pop(x, S(a + i * 0.04, a + 0.3 + i * 0.04, u)); const f = u > a + 2 ? (Math.floor((u - a) * 12) % 18 === i ? 1 : 0) : 0; tint(x, colLerp(C.teal, C.white, f * 0.3), 0.35 + f * 0.3); });
    T1.forEach((x, i) => { pop(x, S(b + i * 0.1, b + 0.4 + i * 0.1, u)); const f = u > b + 1.2 ? (Math.floor((u - b) * 1.6) % 6 === i ? 1 : 0) : 0; tint(x, colLerp(C.violet, C.white, f * 0.25), 0.35 + f * 0.25); });
    const e = S(c, c + 0.5, u); pop(T2[0], e); const ph = ((u - c - 1) / 3.2) % 1; const red = u > lt(3) + 1.6 && u < lt(3) + 3.2;
    tint(T2[0], red ? C.red : colLerp(C.amber, C.white, u > c + 1 ? Math.max(0, Math.sin(ph * Math.PI)) * 0.2 : 0), 0.35 + (u > c + 1 ? 0.1 : 0));
    const ar = S(lt(3) + 0.2, lt(3) + 0.8, u); up.visible = dn.visible = ar > 0.01;
    if (ar > 0.01) { up.userData.set(V(-5.2, 0.2, 0.2), V(-5.2, lerp(0.2, 3.4, ar), 0.2)); dn.userData.set(V(5.2, 3.4, 0.2), V(5.2, lerp(3.4, 0.2, ar), 0.2)); }
    camKeys(u, [[0, V(0, 5.5, 12.5), V(0, 1.4, 0)], [lt(3), V(0, 6, 14), V(0, 1.6, 0), 3]]);
    label("unit · many · milliseconds", V(4.6, 0.4, 1.4), "tag teal", S(a + 0.6, a + 1.2, u));
    label("integration · fewer · seconds", V(4.0, 1.4, 1.0), "tag violet", S(b + 0.6, b + 1.2, u));
    label("end-to-end · few · minutes", V(3.4, 2.8, 0.4), "tag amber", S(c + 0.6, c + 1.2, u));
    label("real DB / queue", V(-3.6, 1.4, 1.0), "small violet", S(b + 1.4, b + 2, u));
    label("real browser", V(-2.8, 2.8, 0.4), "small amber", S(c + 1.6, c + 2.2, u));
    label("confidence ↑", V(-5.2, 4.0, 0.2), "small violet", ar);
    label("faster · cheaper ↓", V(5.2, -0.5, 0.6), "small teal", ar);
    label("brittle", V(0, 3.4, 0.05), "small red", red ? 1 : 0);
    keyTag("Speed ↔ confidence · mostly unit tests", S(lt(3) + 3.6, lt(3) + 4.4, u), "teal");
  } };
})();

// 14 · Writing good tests: arrange-act-assert, test doubles, determinism, coverage ≠ correctness
SC[14] = (() => {
  const g = new THREE.Group(); const A = -11, B = 0, Cx = 11;
  // stage A: arrange / act / assert
  const st = [-3, 0, 3].map((dx, i) => { const p = at(pad(2.4, 2.4, 0x182430), A + dx, 0, 0); g.add(p); return p; });
  const items = [0, 1].map(() => { const c = cell(C.blue, 0.55, 0.55, 0.55, 0.45); g.add(c); return c; });
  const fn = glassBox(1.4, 1.4, 1.4, C.violet, 0.14); at(fn, A, 0.7, 0); g.add(fn);
  const outp = packet(C.teal, 0.34); g.add(outp); const chk = cell(C.teal, 0.9, 0.9, 0.9, 0.5); at(chk, A + 3, 0.45, 0); g.add(chk);
  // stage B: code under test + its dependency, replaced by doubles
  const cut = service(C.violet, { w: 1.4, h: 2, db: false }); at(cut, B - 3.4, 0, 0); g.add(cut);
  const real = server(C.red, 1.1, 1.8, 1.1); at(real, B + 2.8, 0, 0); g.add(real);
  const DZ = [-2.4, 0, 2.4]; const stub = cell(C.teal, 0.9, 0.9, 0.9, 0.5), mock = cell(C.amber, 0.9, 0.9, 0.9, 0.5), fake = dbCyl(C.blue, 0.5, 0.9);
  [stub, mock, fake].forEach((d, i) => { at(d, B + 2.8, i === 2 ? 0 : 0.45, DZ[i]); g.add(d); });
  const calls = [0, 1, 2].map(() => { const p = packet(C.amber, 0.24); g.add(p); return p; });
  // stage C: run history (flaky → deterministic) and coverage
  const runs = Array.from({ length: 12 }, (_, i) => { const c = sph(0.24, glow(C.teal, 0.9)); at(c, Cx - 4.4 + i * 0.8, 0.3, -1.4); g.add(c); return c; });
  const LN = Array.from({ length: 6 }, (_, i) => { const b = box(3.6 - (i % 3) * 0.6, 0.22, 0.4, mat(C.grey, { e: C.grey, ei: 0.2 }), 0.05); at(b, Cx - 2.6 + (3.6 - (i % 3) * 0.6) / 2, 0.12, 0.6 + i * 0.5); g.add(b); return b; });
  return { group: g, update(u, lt) {
    const t0 = lt(0) + 1.4;
    items.forEach((c, i) => { const k = S(t0 + i * 0.3, t0 + 0.6 + i * 0.3, u); c.position.set(A - 3.3 + i * 0.65, lerp(2.5, 0.3, k), 0); pop(c, S(t0 - 0.2 + i * 0.3, t0 + i * 0.3, u)); });
    const ta = t0 + 1.2; fly(outp, [V(A, 0.7, 0), V(A + 3, 1.4, 0)], (u - ta - 0.4) / 0.8); fn.rotation.y = win(ta, ta + 0.8, u, 0.2) * u * 3;
    tint(chk, colLerp(C.grey, C.teal, S(ta + 1.2, ta + 1.6, u)), 0.5);
    const swap = S(lt(1) + 2.4, lt(1) + 3.2, u); pop(real, 1 - swap);
    [stub, mock, fake].forEach((d, i) => pop(d, S(lt(1) + 2.8 + i * 1.3, lt(1) + 3.3 + i * 1.3, u) * (1 - S(lt(2), lt(2) + 0.6, u))));
    calls.forEach((p, i) => fly(p, [mid(cut, 0), V(B + 2.2, 0.6, DZ[i])], ((u - lt(1) - 3.4 - i * 1.3) % 2.4) / 1.0));
    if (u < lt(1) + 3.4 || u > lt(2) + 0.5) calls.forEach((p) => { p.visible = false; });
    const fixd = S(lt(2) + 3.2, lt(2) + 3.6, u);
    runs.forEach((c, i) => { const shown = S(lt(2) + 0.2 + i * 0.12, lt(2) + 0.4 + i * 0.12, u); pop(c, shown * (1 - S(lt(3), lt(3) + 0.6, u))); const flaky = (i === 3 || i === 8) && fixd < 0.5; tint(c, flaky ? C.red : C.teal, 0.9); });
    LN.forEach((b, i) => tint(b, colLerp(C.grey, C.teal, S(lt(3) + 0.4 + i * 0.15, lt(3) + 0.7 + i * 0.15, u)), 0.4));
    camKeys(u, [[0, V(A, 6.5, 11), V(A, 0.8, 0)], [lt(1), V(B, 7, 12), V(B, 0.9, 0), 3], [lt(2), V(Cx, 7, 11), V(Cx, 0.4, -0.2), 3], [lt(3), V(Cx, 6.5, 10), V(Cx, 0.3, 1.2), 2.5]]);
    label("arrange", V(A - 3, -0.5, 1.6), "tag blue", S(t0, t0 + 0.5, u) * (1 - S(lt(1) + 0.4, lt(1) + 1.0, u)));
    label("act", V(A, -0.5, 1.6), "tag violet", S(ta, ta + 0.5, u) * (1 - S(lt(1) + 0.4, lt(1) + 1.0, u)));
    label("assert", V(A + 3, -0.5, 1.6), "tag teal", S(ta + 1.0, ta + 1.5, u) * (1 - S(lt(1) + 0.4, lt(1) + 1.0, u)));
    label("cart(12, 35)", V(A - 3, 2.0, 0), "code", S(t0 + 0.6, t0 + 1.1, u) * (1 - S(lt(1) + 0.4, lt(1) + 1.0, u)));
    label("total()", V(A, 2.0, 0), "code violet", S(ta, ta + 0.5, u) * (1 - S(lt(1) + 0.4, lt(1) + 1.0, u)));
    label("expect 47 ✓", V(A + 3, 2.2, 0), "code teal", S(ta + 1.2, ta + 1.7, u) * (1 - S(lt(1) + 0.4, lt(1) + 1.0, u)));
    label("code under test", topOf(cut, 0.4), "tag violet", S(lt(1), lt(1) + 0.6, u) * (1 - S(lt(2), lt(2) + 0.6, u)));
    label("real payment API · slow, costs money", V(B + 2.8, 2.6, 0), "small red", S(lt(1) + 0.4, lt(1) + 1, u) * (1 - swap));
    label("stub → returns 200", V(B + 4.9, 0.6, DZ[0]), "small teal", S(lt(1) + 2.8, lt(1) + 3.3, u) * (1 - S(lt(2), lt(2) + 0.6, u)));
    label("mock → called once ✓", V(B + 4.9, 0.6, DZ[1]), "small amber", S(lt(1) + 4.1, lt(1) + 4.6, u) * (1 - S(lt(2), lt(2) + 0.6, u)));
    label("fake → in-memory DB", V(B + 4.9, 0.6, DZ[2]), "small blue", S(lt(1) + 5.4, lt(1) + 5.9, u) * (1 - S(lt(2), lt(2) + 0.6, u)));
    label(fixd < 0.5 ? "same code · random failures" : "clock + seed passed in → always green", V(Cx, 1.3, -1.4), "code " + (fixd < 0.5 ? "red" : "teal"), S(lt(2) + 0.8, lt(2) + 1.4, u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("100% of lines ran", V(Cx, -0.4, 3.4), "code teal", S(lt(3) + 1.4, lt(3) + 1.9, u));
    label("0 assertions → proves nothing", V(Cx, 1.2, 0.0), "code red", S(lt(3) + 2.6, lt(3) + 3.1, u));
    keyTag("Deterministic · one behaviour per test", S(lt(3) + 4.0, lt(3) + 4.8, u), "teal");
  } };
})();

// 15 · Docker images: layers, build cache, image vs container, small images
SC[15] = (() => {
  const g = new THREE.Group();
  const LY = ["FROM python:3.12-slim", "COPY requirements.txt .", "RUN pip install -r requirements.txt", "COPY . ."], LC = [C.blue, C.violet, C.violet, C.teal];
  const lay = LY.map((_, i) => { const b = box(3.2, 0.5, 2.2, mat(LC[i], { e: LC[i], ei: 0.3, r: 0.5 }), 0.06); g.add(b); return b; });
  const cont = [0, 1].map(() => { const gg = new THREE.Group(); LY.forEach((_, i) => gg.add(at(box(2.0, 0.32, 1.4, mat(LC[i], { e: LC[i], ei: 0.25, op: 0.55 }), 0.05), 0, 0.17 + i * 0.36, 0))); const w = box(2.0, 0.16, 1.4, glow(C.amber, 0.9), 0.04); at(w, 0, 0.17 + 4 * 0.36 - 0.08, 0); gg.add(w); gg.userData.w = w; g.add(gg); return gg; });
  const big = Array.from({ length: 5 }, (_, i) => { const b = box(2.6, 0.5, 1.8, mat(i < 2 ? C.grey : C.dim, { e: C.grey, ei: 0.15 }), 0.05); at(b, 8.4, 0.25 + i * 0.54, -0.6); g.add(b); return b; });
  const fin = [C.blue, C.teal].map((c, i) => { const b = box(1.8, 0.5, 1.3, mat(c, { e: c, ei: 0.3 }), 0.05); at(b, 12.4, 0.25 + i * 0.54, -0.6); g.add(b); return b; });
  const bin = packet(C.amber, 0.34); g.add(bin);
  return { group: g, update(u, lt) {
    const t0 = lt(0) + 1.2; const ch = lt(1) + 3.6;
    lay.forEach((b, i) => { const t = t0 + i * 0.55; const k = S(t, t + 0.5, u); const re = i === 3 ? S(ch, ch + 0.5, u) - S(ch + 0.3, ch + 0.9, u) : 0; b.position.set(-4, lerp(4.4, 0.25 + i * 0.56, k) + re * 1.4, 0); pop(b, S(t - 0.2, t, u)); if (i === 3) tint(b, colLerp(C.teal, C.amber, win(ch, ch + 2.0, u, 0.3)), 0.35); });
    cont.forEach((c, i) => { const t = lt(2) + 1.6 + i * 0.6; at(c, 0.4 + i * 3.0, 0, 0.2); pop(c, S(t, t + 0.5, u) * (1 - S(lt(3) - 0.4, lt(3), u))); c.userData.w.scale.y = 1 + 0.2 * Math.sin(u * 3 + i); });
    big.forEach((b, i) => pop(b, S(lt(3) + 0.3 + i * 0.12, lt(3) + 0.6 + i * 0.12, u)));
    fin.forEach((b, i) => pop(b, S(lt(3) + 2.6 + i * 0.3, lt(3) + 2.9 + i * 0.3, u)));
    fly(bin, arc(V(8.4, 2.9, -0.6), V(12.4, 1.4, -0.6), 1.6), (u - lt(3) - 1.6) / 1.2, true);
    big.forEach((b) => b.position.y = b.position.y);
    camKeys(u, [[0, V(-3, 5.5, 11), V(-3.5, 1.3, 0)], [lt(2), V(-0.6, 6, 12.5), V(-0.4, 1.2, 0), 3], [lt(3), V(9.4, 6, 12), V(9.6, 1.2, -0.6), 3]]);
    LY.forEach((s, i) => label(s, V(-4 - 1.75, 0.25 + i * 0.56, 1.1), "code " + (i === 3 && win(ch, ch + 2.4, u, 0.3) > 0.5 ? "amber" : ""), S(t0 + i * 0.55 + 0.3, t0 + i * 0.55 + 0.7, u) * (1 - S(lt(2) + 1, lt(2) + 1.5, u))));
    [0, 1, 2].forEach((i) => label("CACHED", V(-4 + 2.25, 0.25 + i * 0.56, 1.1), "small teal", win(ch + 0.2, lt(2) + 0.6, u, 0.3)));
    label("rebuilt", V(-4 + 2.25, 0.25 + 3 * 0.56, 1.1), "small amber", win(ch + 0.2, lt(2) + 0.6, u, 0.3));
    label("image · read-only", V(-4, 3.2, 0), "tag blue", S(lt(2), lt(2) + 0.6, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("container 1", V(0.4, 2.3, 0.2), "small", S(lt(2) + 1.8, lt(2) + 2.3, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("container 2", V(3.4, 2.3, 0.2), "small", S(lt(2) + 2.4, lt(2) + 2.9, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("+ thin writable layer", V(1.9, -0.5, 1.4), "small amber", S(lt(2) + 3.6, lt(2) + 4.2, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("build stage · compilers, tools", V(8.4, 3.4, -0.6), "small", S(lt(3) + 0.8, lt(3) + 1.3, u));
    label("final image · runtime + app", V(12.4, 1.9, -0.6), "small teal", S(lt(3) + 3.0, lt(3) + 3.5, u));
    label("COPY --from=build", V(10.4, 3.9, -0.6), "code amber", S(lt(3) + 1.8, lt(3) + 2.3, u));
    keyTag("Order layers for the cache · ship small", S(lt(3) + 4.2, lt(3) + 5.0, u), "teal");
  } };
})();

// 16 · Docker Compose and config: services on one network, by name; config from the environment
SC[16] = (() => {
  const g = new THREE.Group();
  const net = at(box(10.5, 0.1, 7.5, mat(C.violet, { e: C.violet, ei: 0.12, op: 0.35 }), 0.05), 0, 0.02, 0); g.add(net);
  const app = crate(C.teal, 2.0, 1.1, 1.2), db = crate(C.blue, 1.8, 1.0, 1.1), ca = crate(C.red, 1.8, 1.0, 1.1);
  at(app, -3, 0.08, 0); at(db, 2.8, 0.08, -2.0); at(ca, 2.8, 0.08, 2.0); g.add(app, db, ca);
  const p1 = packet(C.amber, 0.3), p2 = packet(C.amber, 0.3); g.add(p1, p2);
  const cards = [0, 1].map(() => { const c = box(1.6, 0.8, 0.05, mat(C.amber, { e: C.amber, ei: 0.4 }), 0.03); g.add(c); return c; });
  const EX = [15, 20.5, 26]; const envs = EX.map((x) => { const c = crate(C.teal, 2.0, 1.1, 1.2); at(c, x, 0.08, 0); g.add(c); return c; });
  const envPads = EX.map((x, i) => { const p = at(box(3.6, 0.14, 2.8, mat([C.green, C.amber, C.red][i], { e: [C.green, C.amber, C.red][i], ei: 0.15, r: 0.8 }), 0.05), x, 0, 0); g.add(p); return p; });
  const git = at(box(1.3, 1.3, 1.3, mat(0x2a3844, { e: C.warm, ei: 0.25 }), 0.12), 28.2, 0.65, -2.6); g.add(git);
  return { group: g, update(u, lt) {
    [app, db, ca].forEach((c, i) => pop(c, S(lt(0) + 2.4 + i * 0.4, lt(0) + 2.9 + i * 0.4, u)));
    setOpacity(net, S(lt(1), lt(1) + 0.6, u));
    const AP = V(-2.0, 0.7, 0); const t1 = lt(1) + 2.4; fly(p1, arc(AP, V(1.9, 0.7, -2.0), 1.0), (u - t1) / 1.1, true); fly(p2, arc(AP, V(1.9, 0.7, 2.0), 1.0), (u - t1 - 1.6) / 1.1, true);
    cards.forEach((c, i) => { const t = lt(2) + 0.6 + i * 0.9; const k = S(t, t + 0.9, u); c.position.copy(V(-6.5, 3.4 - i * 0.9, 0.6).lerp(V(-3, 0.7, 0.62), k)); pop(c, S(t - 0.3, t, u) * (1 - S(t + 0.9, t + 1.1, u))); });
    envs.forEach((c, i) => pop(c, S(lt(3) + 0.6 + i * 0.4, lt(3) + 1.0 + i * 0.4, u))); envPads.forEach((p, i) => setOpacity(p, S(lt(3) + 0.4 + i * 0.4, lt(3) + 0.9 + i * 0.4, u)));
    pop(git, S(lt(3) + 4.6, lt(3) + 5.0, u));
    camKeys(u, [[0, V(-0.5, 7, 13.5), V(-0.3, 0.8, 0)], [lt(3) - 0.2, V(21, 7, 13), V(21.5, 0.6, -0.6), 3.2]]);
    label("compose.yaml\n services:\n   app:   build: .\n   db:    image: postgres\n   cache: image: redis", V(-6.0, 1.8, 1.0), "panel", S(lt(0) + 0.8, lt(0) + 1.6, u) * (1 - S(lt(2), lt(2) + 0.5, u)));
    label("$ docker compose up", V(0, 2.6, -1.5), "code teal", win(lt(0) + 2.4, lt(1) + 1, u, 0.3));
    label("app", V(-3, 1.6, 0), "tag teal", S(lt(0) + 2.6, lt(0) + 3.1, u));
    label("db", V(2.8, 1.5, -2.0), "tag blue", S(lt(0) + 3, lt(0) + 3.5, u));
    label("cache", V(2.8, 1.5, 2.0), "tag red", S(lt(0) + 3.4, lt(0) + 3.9, u));
    label("one network", V(4.6, 0.4, 3.6), "small violet", S(lt(1) + 0.4, lt(1) + 1, u));
    label("db:5432", V(0.2, 2.2, -1.2), "code amber", win(t1, lt(2) + 0.3, u, 0.3));
    label("cache:6379", V(0.2, 2.2, 1.4), "code amber", win(t1 + 1.6, lt(2) + 0.3, u, 0.3));
    label("DATABASE_URL=postgres://db:5432/app\nREDIS_URL=redis://cache:6379", V(-3.0, 3.2, 0), "panel", S(lt(2) + 1.6, lt(2) + 2.2, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("code reads config from the environment", V(-3, -0.5, 1.6), "small amber", S(lt(2) + 3.2, lt(2) + 3.8, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    ["local", "staging", "production"].forEach((n, i) => label(n, V(EX[i], -0.5, 1.8), "tag " + ["", "amber", "red"][i], S(lt(3) + 0.8 + i * 0.4, lt(3) + 1.3 + i * 0.4, u)));
    ["DB_HOST=db", "DB_HOST=staging-db", "DB_HOST=prod-db"].forEach((n, i) => label(n, V(EX[i], 2.0, 0), "code", S(lt(3) + 2.0 + i * 0.3, lt(3) + 2.5 + i * 0.3, u)));
    label("same image app:1.4", V(20.5, 3.0, 0), "small teal", S(lt(3) + 1.6, lt(3) + 2.2, u));
    label("secrets ✗ git", V(28.2, 2.0, -2.6), "code red", S(lt(3) + 4.8, lt(3) + 5.3, u));
    keyTag("Same image · config from the environment", S(lt(3) + 5.8, lt(3) + 6.6, u), "teal");
  } };
})();

// 17 · Kubernetes basics: pods, a deployment, the reconcile loop, a service
SC[17] = (() => {
  const g = new THREE.Group(); const NX = [-4.6, 0, 4.6]; const NY = 0.6;
  NX.forEach((x) => { const n = new THREE.Group(); n.add(at(box(3.8, NY, 2.4, mat(0x1c2a35, { r: 0.6 }), 0.06), 0, NY / 2, 0)); for (let i = 0; i < 3; i++) n.add(at(sph(0.07, glow(C.teal, 1.4)), -1.5 + i * 0.25, NY / 2, 1.21)); at(n, x, 0, 0); g.add(n); });
  const SL = [V(-5.4, NY, 0), V(-0.8, NY, 0), V(3.8, NY, 0), V(5.4, NY, 0)];
  const pods = SL.map((p, i) => { const q = pod(C.blue, i === 0 ? 2 : 1); q.position.copy(p); q.scale.setScalar(0.85); g.add(q); return q; });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 12, 64, Math.PI * 1.7), glow(C.violet, 1)); ring.rotation.x = Math.PI / 2; at(ring, 0, 4.2, -1.5); g.add(ring);
  const ringTip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 14), glow(C.violet, 1)); g.add(ringTip);
  const svc = new THREE.Group(); svc.add(at(cyl(0.9, 0.4, mat(C.teal, { e: C.teal, ei: 0.5 })), 0, 1.0, 0)); svc.add(at(cyl(0.45, 0.8, mat(0x1c2a35)), 0, 0.4, 0)); at(svc, -7.4, 0, 3.0); g.add(svc);
  const pk = pool(g, 8, C.teal, 0.26);
  return { group: g, update(u, lt) {
    const A = lt(1) + 1.0, kill = lt(2) + 3.6, born = lt(2) + 5.4;
    pods.forEach((p, i) => {
      let k = i === 3 ? S(born, born + 0.6, u) : i === 0 ? S(0.8, 1.4, u) : S(A + i * 0.6, A + i * 0.6 + 0.5, u);
      if (i === 1) { const d = S(kill, kill + 0.8, u); k *= 1 - d; p.position.y = NY - d * 0.5; paintPod(p, colLerp(C.blue, C.red, S(kill - 0.2, kill + 0.1, u))); }
      pop(p, k * 0.85);
    });
    const rk = S(lt(1) + 0.2, lt(1) + 0.8, u); pop(ring, rk); ring.rotation.z = u * 1.2; const ang = u * 1.2 + Math.PI * 1.7;
    ringTip.position.set(Math.cos(-ang) * 1.1, 4.2, -1.5 + Math.sin(-ang) * 1.1); ringTip.rotation.set(0, 0, 0); ringTip.lookAt(V(Math.cos(-ang - 0.3) * 1.1, 4.2, -1.5 + Math.sin(-ang - 0.3) * 1.1)); ringTip.rotateX(Math.PI / 2); pop(ringTip, rk);
    pop(svc, S(lt(3) - 0.2, lt(3) + 0.4, u));
    const live = [0, 2, 3]; stream(pk, u, lt(3) + 0.6, 999, 0.4, 1.4, (m) => { const i = live[m % 3]; return { pts: [V(-7.0, 1.2, 3.0), V(-4, 1.4, 2.4), pods[i].position.clone().add(V(0, 0.6, 0.4))], smooth: true }; });
    const actual = (u > A + 1.7 ? 3 : u > A + 1.2 ? 2 : u > A + 0.6 ? 1 : 1) - (u > kill + 0.4 ? 1 : 0) + (u > born + 0.4 ? 1 : 0);
    camKeys(u, [[0, V(-5.2, 3.6, 5.8), V(-5.3, 1.0, 0)], [lt(1), V(0, 8, 15), V(0, 1.6, 0), 3.5], [lt(3), V(-2.4, 8, 16.5), V(-2.2, 1.4, 0.6), 3]]);
    fx("poof", SL[1].clone().add(V(0, 0.7, 0)), u, kill + 0.3, { pal: "smoke" });   // pod killed
    fx("spawn", SL[3].clone().add(V(0, 0.7, 0)), u, born - 0.1, { pal: "teal" });   // controller creates a replacement
    label("pod · 2 containers · one IP 10.1.2.7", V(-5.3, 2.2, 0), "tag blue", S(lt(0) + 1.6, lt(0) + 2.4, u) * (1 - S(lt(1), lt(1) + 0.5, u)));
    label("Deployment · replicas: 3", V(0, 5.3, -1.5), "tag violet", S(lt(1) + 0.4, lt(1) + 1, u) * (1 - S(lt(3) + 3.0, lt(3) + 3.5, u)));
    label(`desired 3 · actual ${actual}`, V(0, 3.3, -1.5), "code " + (actual < 3 && u > kill ? "red" : "teal"), S(lt(2) + 0.2, lt(2) + 0.8, u));
    NX.forEach((x, i) => label("node " + (i + 1), V(x, -0.5, 1.6), "small", S(lt(1), lt(1) + 0.8, u)));
    label("kill pod", V(-0.8, 2.6, 0), "code red", win(kill - 0.6, kill + 1.6, u, 0.3));
    label("new pod", V(5.4, 2.6, 0), "code teal", win(born + 0.2, lt(3) + 0.4, u, 0.3));
    label("Service: orders · stable name", V(-7.4, 2.2, 3.0), "tag teal", S(lt(3), lt(3) + 0.6, u));
    keyTag("Declare desired state · controllers reconcile", S(lt(3) + 3.6, lt(3) + 4.4, u), "violet");
  } };
})();

// 18 · Kubernetes in production: requests/limits, liveness vs readiness, autoscaler, rolling update
SC[18] = (() => {
  const g = new THREE.Group(); const PX = [-6, -3, 0, 3, 6];
  g.add(at(box(16, 0.3, 3, mat(0x1c2a35, { r: 0.6 }), 0.06), 0, 0.15, 0));
  const pods = PX.map((x) => { const q = pod(C.blue, 1); at(q, x, 0.3, 0); g.add(q); return q; });
  const gm = gauge(3, 0.3, C.teal); at(gm, -8.2, 0.3, 0); g.add(gm);
  const rq = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 8, 32), glow(C.teal, 1)); rq.rotation.x = Math.PI / 2; at(rq, -8.2, 0.3 + 1.2, 0); g.add(rq);
  const lm = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 8, 32), glow(C.red, 1)); lm.rotation.x = Math.PI / 2; at(lm, -8.2, 0.3 + 2.4, 0); g.add(lm);
  const hub = new THREE.Group(); hub.add(at(cyl(0.9, 0.4, mat(C.teal, { e: C.teal, ei: 0.5 })), 0, 1.0, 0)); hub.add(at(cyl(0.45, 0.8, mat(0x1c2a35)), 0, 0.4, 0)); at(hub, 0, 0, -5); g.add(hub);
  const pk = pool(g, 10, C.teal, 0.24); const probes = [0, 1].map(() => { const o = orb(C.amber, 0.14); g.add(o); return o; });
  const cpu = gauge(2.4, 0.3, C.amber); at(cpu, 9.0, 0.3, -1.4); g.add(cpu);
  return { group: g, update(u, lt) {
    const a = lt(0) + 4.0, b = lt(0) + 9.0; const x = clamp((u - a) / (b - a)); const tk = a + 0.833 * (b - a);
    gm.userData.set(u < tk + 0.3 ? 0.25 + 0.6 * x : 0.25, u < tk ? colLerp(C.teal, C.amber, x) : C.teal);
    const oom = win(tk, tk + 1.2, u, 0.2);
    const L1 = lt(1) + 0.2, rst = L1 + 2.8, ready2 = lt(1) + 6.2;
    const H = lt(2) + 3.4, R = lt(3) + 0.6;
    const ready = (i, t) => (i === 0 && t > tk - 0.1 && t < tk + 1.4) ? false : (i === 1 && t > L1 && t < rst + 0.8) ? false : (i === 2 && t < ready2) ? false : i >= 3 ? t > H + (i - 3) * 0.6 + 0.8 : true;
    pods.forEach((p, i) => {
      let col = new THREE.Color(C.blue); let s = 1;
      if (i === 0) { col = colLerp(C.blue, C.red, oom); s = 1 - 0.3 * oom; }
      if (i === 1) { const st = win(L1, rst, u, 0.3); col = colLerp(C.blue, C.amber, st); const rs = win(rst, rst + 0.8, u, 0.2); s = 1 - rs * 0.4; p.rotation.y = rs * Math.PI; }
      if (i === 2 && u < ready2) col = colLerp(C.grey, C.blue, S(ready2 - 0.4, ready2, u));
      const v2 = S(R + i * 1.0, R + i * 1.0 + 0.5, u); col = col.lerp(new THREE.Color(C.violet), v2); const dip = win(R + i * 1.0 - 0.3, R + i * 1.0 + 0.6, u, 0.25);
      paintPod(p, col); pop(p, (i >= 3 ? S(H + (i - 3) * 0.6, H + (i - 3) * 0.6 + 0.5, u) : 1) * s * (1 - dip * 0.35));
    });
    probes.forEach((o, j) => { const k = ((u - L1 - j * 0.6) % 1.2) / 1.2; fly(o, [V(0, 1.4, -4.4), pods[j + 1].position.clone().add(V(0, 0.8, -0.6)), V(0, 1.4, -4.4)], u > L1 && u < lt(2) ? k : -1); tint(o, (j === 0 && u < rst) || (j === 1 && u < ready2) ? C.red : C.teal, 1.3); });
    stream(pk, u, lt(0) + 1.0, 999, 0.35, 1.0, (m, ts) => { const live = [0, 1, 2, 3, 4].filter((i) => ready(i, ts) && (i < 3 || ts > H + (i - 3) * 0.6 + 0.8)); if (!live.length) return null; const i = live[m % live.length]; return { pts: [V(0, 1.2, -4.4), pods[i].position.clone().add(V(0, 0.9, -0.4))], color: C.teal }; });
    const load = u < H ? 0.85 * S(lt(2), lt(2) + 1.5, u) : lerp(0.85, 0.51, S(H + 1.2, H + 2.4, u)); cpu.userData.set(Math.max(0.05, load), load > 0.7 ? C.red : C.amber); setOpacity(cpu, S(lt(2), lt(2) + 0.5, u));
    camKeys(u, [[0, V(-5, 6, 11), V(-5.6, 1.4, 0)], [lt(1), V(-0.5, 7.5, 13.5), V(-0.5, 1.2, -1), 3], [lt(2), V(1.5, 8, 15.5), V(1.4, 1.2, -0.6), 3], [lt(3), V(0, 8, 15.5), V(0, 1.1, -0.6), 3]]);
    label("memory", V(-8.2, -0.4, 1.2), "small", S(lt(0) + 1.4, lt(0) + 2, u) * (1 - S(lt(1), lt(1) + 0.5, u)));
    label("request 256Mi", V(-9.8, 1.5, 0), "small teal", S(lt(0) + 2.4, lt(0) + 3, u) * (1 - S(lt(1), lt(1) + 0.5, u)));
    label("limit 512Mi", V(-9.8, 2.7, 0), "small red", S(lt(0) + 4, lt(0) + 4.6, u) * (1 - S(lt(1), lt(1) + 0.5, u)));
    label("OOMKilled → restart", V(-6, 2.6, 0), "code red", win(tk, lt(1) + 0.2, u, 0.3));
    label("liveness ✗ → restart", V(-3, 2.6, 0), "code amber", win(L1 + 0.6, rst + 1.4, u, 0.3));
    label(u < ready2 ? "readiness ✗ → no traffic" : "ready ✓", V(0, 2.6, 0), "code " + (u < ready2 ? "" : "teal"), win(lt(1) + 3.4, lt(2) + 0.4, u, 0.3));
    label("Service", V(0, 2.2, -5), "small teal", S(0.6, 1.2, u));
    label(u < H + 1.2 ? "avg CPU 85% > target 70%" : "5 pods · avg CPU 51%", V(9.0, 3.4, -1.4), "code " + (u < H + 1.2 ? "red" : "teal"), S(lt(2) + 1.0, lt(2) + 1.6, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("HPA adds pods", V(4.5, 2.6, 0), "small amber", win(H, lt(3), u, 0.3));
    label("rolling: v1 → v2, one at a time", V(0, 3.6, 0), "tag violet", S(R, R + 0.6, u));
    label("wait for ready before the next", V(0, -0.6, 2.0), "small", S(R + 2.0, R + 2.6, u));
    keyTag("Limits · probes · autoscale · roll", S(lt(3) + 6.2, lt(3) + 7, u), "teal");
  } };
})();

// 19 · CI/CD: commit → build → test → artifact → staging → production, gates, rollback
SC[19] = (() => {
  const g = new THREE.Group();
  const belt = conveyor(-11, -1.8, 0, C.teal); g.add(belt.g);
  const GX = [-7.6, -4.4]; const gates = GX.map((x) => { const gg = gate(C.dim, 1.9, 2.0, 0.3); gg.rotation.y = Math.PI / 2; at(gg, x, 0, 0); g.add(gg); return gg; });
  const reg = glassBox(2.2, 2.6, 1.8, C.blue, 0.1); at(reg, 0.6, 1.3, -0.4); g.add(reg);
  const shelf = at(box(2.1, 0.08, 1.7, mat(0x2a3844), 0.02), 0.6, 1.3, -0.4); g.add(shelf);
  const v1 = crate(C.blue, 1.1, 0.5, 0.8); at(v1, 0.6, 1.36, -0.4); g.add(v1);
  const v2 = crate(C.teal, 1.1, 0.5, 0.8); g.add(v2); const v2c = crate(C.teal, 1.1, 0.5, 0.8); g.add(v2c); const back = crate(C.blue, 1.1, 0.5, 0.8); g.add(back);
  const sg = gate(C.dim, 1.9, 2.0, 0.3); sg.rotation.y = Math.PI / 2; at(sg, 3.0, 0, 0); g.add(sg);
  const ag = gate(C.dim, 1.9, 2.0, 0.3); ag.rotation.y = Math.PI / 2; at(ag, 7.4, 0, 0); g.add(ag);
  const stg = service(C.amber, { w: 1.3, h: 1.6, db: false }); at(stg, 5.2, 0, 0); g.add(stg);
  const prd = service(C.green, { w: 1.5, h: 1.9, db: false }); at(prd, 9.8, 0, 0); g.add(prd);
  const com = orb(C.amber, 0.26), bad = orb(C.red, 0.26); g.add(com, bad);
  return { group: g, update(u, lt) {
    belt.set(u);
    const t0 = lt(0) + 1.0; const xk = clamp((u - t0) / 3.2); com.position.set(lerp(-10.6, -2.4, xk), 0.7, 0); com.visible = u > t0 - 0.3 && u < lt(1) + 0.6; com.scale.setScalar(1);
    const pass = (gx, t) => S(t, t + 0.3, u);
    const tB = t0 + (GX[0] + 10.6) / 8.2 * 3.2, tT = t0 + (GX[1] + 10.6) / 8.2 * 3.2;
    // artifact, staging, production
    const ta = lt(1) + 0.4; const ts = ta + 2.0, tp = ta + 4.6;
    const backT = lt(3) + 1.6;
    const p2 = u < ts ? polyAt([V(-2.4, 0.36, 0), V(0.6, 1.36, 0.4)], S(ta, ta + 1.2, u)) : u < tp ? polyAt([V(0.6, 1.36, 0.4), V(3.0, 1.4, 0), V(5.2, 1.7, 0)], S(ts, ts + 1.4, u)) : polyAt([V(5.2, 1.7, 0), V(7.4, 1.4, 0), V(9.8, 2.0, 0)], S(tp, tp + 1.4, u));
    v2.position.copy(p2); pop(v2, S(ta - 0.3, ta, u) * (1 - S(backT + 0.8, backT + 1.2, u)));
    at(v2c, 0.6, 1.36, 0.45); pop(v2c, S(ts - 0.2, ts + 0.2, u)); v2c.position.set(0.6, 1.36, 0.45);
    at(v1, 0.6, 1.36, -0.55);
    back.position.copy(polyAt([V(0.6, 1.36, -0.55), V(5, 3.2, -0.6), V(9.8, 2.0, -0.2)], S(backT, backT + 1.6, u))); pop(back, S(backT - 0.1, backT, u));
    tint(gates[0].userData.top, C.dim);
    gateTint(gates[0], colLerp(C.dim, C.teal, Math.max(pass(0, tB), pass(0, lt(2) + 1.0))));
    const tb2 = lt(2) + 0.2; const bk = clamp((u - tb2) / 2.2); bad.position.set(lerp(-10.6, Math.min(-4.9, -10.6 + 8.2), bk), 0.7 - S(tb2 + 2.2, tb2 + 2.8, u) * 0.4, 0); bad.visible = u > tb2 - 0.2 && u < lt(3) + 0.5; bad.scale.setScalar(1);
    const tFail = tb2 + 2.0;
    gateTint(gates[1], u > tb2 + 1.0 ? colLerp(C.teal, C.red, S(tFail, tFail + 0.3, u)) : colLerp(C.dim, C.teal, pass(1, tT)));
    gateTint(sg, colLerp(C.dim, C.teal, S(ts + 0.3, ts + 0.6, u))); gateTint(ag, colLerp(C.dim, C.amber, S(tp + 0.2, tp + 0.5, u)));
    const err = win(lt(3) + 0.4, backT + 1.6, u, 0.4); paint(prd, colLerp(C.green, C.red, err), 0.55 + err * 0.4);
    camKeys(u, [[0, V(-6.4, 6.5, 12), V(-6.4, 0.9, 0)], [lt(1), V(2.8, 7, 13.5), V(3.2, 1, 0), 3], [lt(2), V(-3.4, 7, 13.5), V(-3.4, 1, 0), 3], [lt(3), V(4.6, 7, 13.5), V(5, 1.2, 0), 3]]);
    fx("boom", V(GX[1] - 0.4, 0.9, 0), u, tFail, { pal: "fire", size: 1.0 });   // failing tests stop the change
    label("commit", com.position.clone().add(V(0, 0.6, 0)), "code amber", com.visible && u < t0 + 1.2 ? 1 : 0);
    label("build" + (u > tB + 0.3 ? " ✓" : ""), V(GX[0], 2.6, 0), "tag " + (u > tB + 0.3 ? "teal" : ""), S(0.5, 1.2, u));
    label(u > tFail ? "test ✗ stop" : "test" + (u > tT + 0.3 ? " ✓" : ""), V(GX[1], 2.6, 0), "tag " + (u > tFail ? "red" : u > tT + 0.3 ? "teal" : ""), S(0.5, 1.2, u));
    label("artifact registry", V(0.6, 3.1, -0.4), "small blue", S(lt(1), lt(1) + 0.6, u));
    label("app:1.4.2", V(0.6, 2.3, 0.4), "code teal", win(ta + 0.8, ts + 1.0, u, 0.3));
    label("staging ✓", V(5.2, 2.5, 0), "tag amber", S(ts + 1.2, ts + 1.7, u));
    label("production", V(9.8, 2.8, 0), "tag " + (err > 0.5 ? "red" : "teal"), S(tp + 0.8, tp + 1.3, u));
    label("security scan", V(3.0, -0.5, 1.4), "small", S(lt(2) + 3.4, lt(2) + 4, u));
    label("approval", V(7.4, -0.5, 1.4), "small amber", S(lt(2) + 4.6, lt(2) + 5.2, u));
    label("error rate ↑", V(9.8, 3.6, 0), "code red", win(lt(3) + 0.6, backT + 1.6, u, 0.3));
    label("roll back → app:1.4.1", V(5, 4.2, -0.6), "code amber", S(backT, backT + 0.5, u));
    keyTag("Build once · promote · roll back fast", S(lt(3) + 4.0, lt(3) + 4.8, u), "teal");
  } };
})();

// 20 · Monitoring: metrics, logs, traces; golden signals; SLO + error budget; alert on symptoms
SC[20] = (() => {
  const g = new THREE.Group(); const SX = [-6.4, 0, 6.4];
  const scr = SX.map((x) => { const s = screen(5.4, 3.0, C.blue); at(s, x, 2.8, -2.4); g.add(s); return s; });
  const gl = graphLine(g, 16, C.teal); setSeed(7); const GY = Array.from({ length: 16 }, () => -0.9 + rnd() * 1.1);
  const logs = Array.from({ length: 6 }, (_, i) => { const b = box(4.2 - (i % 3) * 0.7, 0.24, 0.05, mat(i === 3 ? C.red : C.grey, { e: i === 3 ? C.red : C.grey, ei: 0.4 }), 0.03); g.add(b); return b; });
  const WF = [[0, 4.2, C.violet], [0.3, 2.0, C.teal], [2.4, 4.0, C.blue], [2.6, 3.8, C.pink]]; const wf = WF.map(([a, b, c]) => { const m = box((b - a) * 1.0, 0.36, 0.1, mat(c, { e: c, ei: 0.55 }), 0.04); g.add(m); return m; });
  const GN = ["latency", "traffic", "errors", "saturation"], GX = [-4.8, -1.6, 1.6, 4.8]; const gs = GX.map((x) => { const gg = gauge(2.4, 0.36, C.teal); at(gg, x, 0, 1.4); g.add(gg); return gg; });
  const budg = box(10, 0.5, 0.5, mat(C.dim, { op: 0.5 }), 0.06); at(budg, 0, 3.0, -2.2); g.add(budg);
  const bfill = box(1, 0.42, 0.42, mat(C.teal, { e: C.teal, ei: 0.6 }), 0.05); g.add(bfill);
  const pager = new THREE.Group(); pager.add(at(box(1.0, 1.4, 0.3, mat(0x22323e, { e: C.red, ei: 0.2 }), 0.12), 0, 0.7, 0)); at(pager, 3.2, 0, 3.6); g.add(pager);
  return { group: g, update(u, lt) {
    const a = lt(0) + 1.6; const fadeS = 1 - S(lt(2) - 0.2, lt(2) + 0.4, u);
    scr.forEach((s, i) => setOpacity(s, S(a + i * 1.4, a + i * 1.4 + 0.5, u) * fadeS));
    const pts = GY.map((y, i) => V(SX[0] - 2.3 + i * 0.307, 2.8 + y, -2.3)); gl(pts, clamp((u - a - 0.3) / 2.2) * fadeS > 0.01 ? clamp((u - a - 0.3) / 2.2) : 0);
    logs.forEach((b, i) => { at(b, SX[1] - 2.1 + (4.2 - (i % 3) * 0.7) / 2, 3.9 - i * 0.42, -2.3); pop(b, S(a + 1.6 + i * 0.25, a + 1.8 + i * 0.25, u) * fadeS); });
    wf.forEach((m, i) => { at(m, SX[2] - 2.2 + (WF[i][0] + WF[i][1]) / 2, 3.7 - i * 0.55, -2.3); pop(m, S(a + 3.0 + i * 0.3, a + 3.3 + i * 0.3, u) * fadeS); });
    const L = [0.45 + 0.1 * Math.sin(u * 1.7), 0.6 + 0.12 * Math.sin(u * 1.1 + 1), 0.15, 0.55 + 0.1 * Math.sin(u * 0.9 + 2)];
    const alarm = S(lt(3) + 0.6, lt(3) + 1.4, u); L[2] = lerp(0.15, 0.8, alarm); const busy = S(lt(3) + 3.6, lt(3) + 4.4, u); L[3] = lerp(L[3], 0.92, busy);
    gs.forEach((gg, i) => { gg.userData.set(L[i] * S(lt(1) + 0.4 + i * 0.5, lt(1) + 0.9 + i * 0.5, u), i === 2 ? colLerp(C.teal, C.red, alarm) : i === 3 ? colLerp(C.teal, C.amber, busy) : C.teal); pop(gg, S(lt(1) + 0.2 + i * 0.5, lt(1) + 0.6 + i * 0.5, u)); });
    const bk = S(lt(2) + 0.2, lt(2) + 0.8, u); setOpacity(budg, bk); const left = 1 - 0.7 * S(lt(2) + 4.6, lt(2) + 6.6, u);
    bfill.visible = bk > 0.05; bfill.scale.set(Math.max(0.01, 9.9 * left), 1, 1); bfill.position.set(-4.95 + 9.9 * left / 2, 3.0, -2.2); tint(bfill, colLerp(C.teal, C.amber, 1 - left), 0.6);
    setOpacity(budg, bk * (1 - S(lt(3) + 6, lt(3) + 6.5, u) * 0)); 
    pop(pager, S(lt(3) + 1.6, lt(3) + 2.0, u)); pager.rotation.z = Math.sin(u * 30) * 0.08 * win(lt(3) + 1.8, lt(3) + 3.4, u, 0.2);
    camKeys(u, [[0, V(0, 6.5, 15.5), V(0, 2.4, -1.2)], [lt(1), V(0, 6.5, 13.5), V(0, 1.0, 0.4), 3], [lt(2), V(0, 6.8, 14.5), V(0, 1.5, -0.6), 3], [lt(3), V(0.5, 6.5, 14), V(0.5, 1.0, 0.8), 3]]);
    ["metrics · numbers over time", "logs · events", "traces · one request"].forEach((s, i) => label(s, V(SX[i], 4.8, -2.4), "tag " + ["teal", "", "violet"][i], S(a + i * 1.4, a + i * 1.4 + 0.5, u) * fadeS));
    GN.forEach((n, i) => label(n, V(GX[i], -0.3, 2.2), "small", S(lt(1) + 0.4 + i * 0.5, lt(1) + 0.9 + i * 0.5, u)));
    label("SLO: 99.9% available · 30 days", V(0, 4.0, -2.2), "tag violet", S(lt(2) + 0.6, lt(2) + 1.2, u));
    label(left > 0.99 ? "error budget: 43 min" : `error budget left: ${Math.round(43 * left)} min`, V(0, 2.2, -2.2), "code " + (left > 0.6 ? "teal" : "amber"), S(lt(2) + 2.6, lt(2) + 3.2, u));
    label("incident", V(3.5, 3.7, -2.2), "small amber", win(lt(2) + 4.6, lt(3) + 0.4, u, 0.3));
    label("errors 5% → page", V(2.6, 2.0, 3.6), "code red", S(lt(3) + 1.8, lt(3) + 2.3, u));
    label("CPU 92%, users fine → no page", V(5.4, 3.3, 1.4), "code", S(lt(3) + 4.2, lt(3) + 4.7, u));
    keyTag("Alert on symptoms · spend the error budget", S(lt(3) + 5.4, lt(3) + 6.2, u), "violet");
  } };
})();

// 21 · Recap: twenty blocks, named
SC[21] = (() => {
  const g = new THREE.Group(); const COL = [C.teal, C.violet, C.amber, C.blue];
  const bs = SHORT.map((_, i) => { const c = i % 5, r = Math.floor(i / 5); const s = service(COL[r], { w: 0.9, h: 1.0, db: false }); at(s, (c - 2) * 3.4, 0, (r - 1.5) * 2.5); g.add(s); return s; });
  return { group: g, update(u, lt) {
    bs.forEach((b, i) => pop(b, S(0.2 + i * 0.12, 0.8 + i * 0.12, u)));
    camKeys(u, [[0, V(0, 12, 15.5), V(0, 0, 0.6)], [lt(1), V(0, 13, 16.5), V(0, 0, 0.8), 5]], 0.5);
    bs.forEach((b, i) => label(SHORT[i], b.position.clone().add(V(0, 1.4, 0.3)), "tag " + ["teal", "violet", "amber", "blue"][Math.floor(i / 5)], S(0.3 + i * 0.12, 0.9 + i * 0.12, u)));
  } };
})();

export { SC, NAMES, SHORT, service, topOf, mid, paint, crate, paintCrate, polyAt, arc, fly, flyPark, stream, pool, orb, link, conveyor, gate, gateTint, laptop, pod, paintPod, gauge, screen, graphLine };
// original film titles:
// const TITLES = [{ k: "Film 6 of 7 · Production engineering", t: "20 concepts" }, ...NAMES.map((t, i) => ({ k: `Production · Concept ${i + 1}`, t, i: i + 1 })), { k: "Production", t: "Recap" }];
// run({ SC, TITLES, total: 20, endTitle: "Production engineering", endSub: "Check every request. Fail safely. Ship the same artifact. Watch what users feel.", endFoot: "Study guide · Film 6 of 7 · Production engineering" });
