// Course kit for apis: the helpers, dataset and the 20 concept scenes of the original film (SC[1..20], SC[0] intro,
// SC[21] recap), exported so each lesson video can reuse them. Generated from films/apis/scenes.js; edit freely.
// Film 4 · APIs: one request, end to end. One scene per concept; every scene is a pure function of (u = seconds into scene, lt = line starts).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, box, sph, cyl, at, glassBox, setOpacity, pop, tint, colLerp,
  rod, arrow, tube, cell, dbCyl, server, packet, pathAt, lineAt, label, screenLabel, keyTag, camKeys, run, fx } from "../../common/lib.js";

const SC = [];
const NAMES = ["What an API is", "Request lifecycle", "HTTP methods", "Status codes", "Headers", "REST principles", "Idempotency",
  "Statelessness", "JSON and serialisation", "Authentication", "Authorisation and OAuth 2.0", "HTTPS / TLS", "CORS", "Pagination",
  "Filtering, sorting, searching", "Versioning", "Rate limiting", "REST vs GraphQL vs gRPC", "Webhooks and real-time", "Docs and error design"];
const SHORT = ["What an API is", "Request lifecycle", "HTTP methods", "Status codes", "Headers", "REST principles", "Idempotency",
  "Statelessness", "JSON", "Authentication", "AuthZ · OAuth 2.0", "HTTPS / TLS", "CORS", "Pagination",
  "Filter · sort · search", "Versioning", "Rate limiting", "REST · GraphQL · gRPC", "Webhooks · real-time", "Docs · errors"];

// ---------- API helpers ----------
// a client: a laptop with a glowing screen (faces +z)
function laptop(color = C.blue, s = 1) {
  const g = new THREE.Group();
  g.add(at(box(2.0, 0.12, 1.3, mat(0x2a3844, { r: 0.5 }), 0.04), 0, 0.06, 0));
  const lid = new THREE.Group(); lid.position.set(0, 0.12, -0.6); lid.rotation.x = -0.22;
  lid.add(at(box(2.0, 1.3, 0.08, mat(0x2a3844, { r: 0.5 }), 0.04), 0, 0.65, 0));
  lid.add(at(box(1.8, 1.1, 0.02, glow(color, 0.55), 0), 0, 0.65, 0.05));
  g.add(lid); g.scale.setScalar(s); return g;
}
// a request / response: a glowing envelope with a flap (faces +z)
function envelope(color = C.amber, s = 1) {
  const g = new THREE.Group();
  g.add(box(1.0 * s, 0.64 * s, 0.1 * s, mat(color, { e: color, ei: 0.6, r: 0.4 }), 0.03));
  const a = rod(C.white, 0.02 * s, 0.5), b = rod(C.white, 0.02 * s, 0.5);
  a.userData.set(V(-0.47 * s, 0.29 * s, 0.06 * s), V(0, -0.05 * s, 0.06 * s)); b.userData.set(V(0, -0.05 * s, 0.06 * s), V(0.47 * s, 0.29 * s, 0.06 * s));
  g.add(a, b); return g;
}
function lock(color = C.amber, s = 1) {
  const g = new THREE.Group();
  g.add(box(0.9 * s, 0.75 * s, 0.35 * s, glow(color, 0.6), 0.08 * s));
  const sh = new THREE.Mesh(new THREE.TorusGeometry(0.3 * s, 0.08 * s, 10, 24, Math.PI), glow(color, 0.6)); sh.position.y = 0.37 * s; g.add(sh);
  return g;
}
function person(color = C.blue, s = 1) {
  const g = new THREE.Group();
  g.add(at(cyl(0.38 * s, 1.1 * s, mat(color, { e: color, ei: 0.3 })), 0, 0.55 * s, 0));
  g.add(at(sph(0.32 * s, mat(color, { e: color, ei: 0.4 })), 0, 1.45 * s, 0));
  return g;
}
// the phone book: a tower of slightly twisted books
function bookTower(n = 7) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const c = [C.violet, C.blue, C.teal][i % 3]; const b = box(1.5, 0.32, 1.1, mat(c, { e: c, ei: 0.25 }), 0.04); at(b, 0, 0.18 + i * 0.36, 0); b.rotation.y = i % 2 ? 0.14 : -0.1; g.add(b); }
  return g;
}
function turnstile() {
  const g = new THREE.Group(); g.add(at(cyl(0.2, 1.4, mat(0x2a3844, { r: 0.5 })), 0, 0.7, 0));
  const hub = new THREE.Group(); hub.position.y = 1.35;
  for (let i = 0; i < 3; i++) { const r = rod(C.amber, 0.07, 0.8); const a = i * 2 * Math.PI / 3; r.userData.set(V(0, 0, 0), V(Math.cos(a) * 1.2, -0.3, Math.sin(a) * 1.2)); hub.add(r); }
  hub.add(sph(0.22, glow(C.amber, 0.8))); g.add(hub); g.userData.hub = hub; return g;
}
const link = (g, pts, color = C.glass, op = 0.28, r = 0.05) => { const t = tube(pts, r, color, { op, ei: 0.35 }); g.add(t); return t; };
// move o along pts between t0 and t1, visible from just before t0 until `hold` after t1; returns its alpha
function fly(o, u, pts, t0, t1, hold = 0.35, sc = 1) {
  const a = S(t0 - 0.25, t0, u) * (1 - S(t1 + hold, t1 + hold + 0.25, u));
  o.position.copy(pathAt(pts, S(t0, t1, u))); pop(o, a * sc); return a;
}
const above = (o, dy = 0.75) => o.position.clone().add(V(0, dy, 0));
const evenly = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * (n === 1 ? 0 : i / (n - 1)));
// n equal phases inside [a, b]: their start times and length
const phases = (a, b, n) => { const d = (b - a) / n; return { t: Array.from({ length: n }, (_, i) => a + i * d), d }; };
const REQ = [V(-5.1, 1.25, 0), V(0, 2.0, 0), V(5.2, 1.25, 0)];
const RES = [...REQ].reverse();
let _s = 7; const rr = () => (_s = (_s * 16807) % 2147483647) / 2147483647;

// 0 · Intro: requests and responses shuttle between a client and a server farm
SC[0] = (() => {
  const g = new THREE.Group(); const lap = laptop(); at(lap, -6, 0, 0); g.add(lap);
  [[4.9, -0.8], [6.2, -0.8], [5.55, -2.6]].forEach(([x, z]) => g.add(at(server(), x, 0, z)));
  link(g, REQ);
  const envs = Array.from({ length: 6 }, (_, j) => { const e = envelope(j % 2 ? C.teal : C.amber, 0.8); g.add(e); return e; });
  const TXT = ["GET /orders", "200 OK", "POST /cart", "201 Created", "GET /users/42", "200 OK"];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6, 16), V(0, 1.2, 0)], [lt(1), V(-3, 5, 13.5), V(0, 1.2, 0), 5], [lt(2), V(2, 6.5, 15), V(0.5, 1.4, 0), 5]]);
    envs.forEach((e, j) => {
      const st = 1.2 + j * 0.7; const c = (u - st) / 4.2; const f = (c - Math.floor(c)) * 2;
      if (u < st || f > 1) { pop(e, 0); return; }
      e.position.copy(pathAt(j % 2 ? RES : REQ, ease(f))); const a = S(0, 0.08, f) * (1 - S(0.92, 1, f)); pop(e, a);
      label(TXT[j], above(e, 0.65), "code " + (j % 2 ? "teal" : "amber"), a);
    });
    label("client", V(-6, -0.5, 0.8), "small", S(0.5, 1.5, u)); label("servers", V(5.6, -0.5, 0.6), "small", S(0.5, 1.5, u));
    label("One request, end to end", V(0, 4.6, -2), "big", S(lt(0) + 1.5, lt(0) + 3, u));
    label("call  →  request  →  server work  →  response", V(0, 3.5, -2), "tag teal", S(lt(1) + 1.5, lt(1) + 2.5, u));
  } };
})();

// 1 · What an API is: a contract between two programs
SC[1] = (() => {
  const g = new THREE.Group(); const lap = laptop(); at(lap, -6, 0, 0); g.add(lap);
  const shell = glassBox(2.6, 2.6, 2.2, C.violet, 0.08); at(shell, 6, 1.3, 0); g.add(shell);
  const sv = server(C.glass, 1.1, 1.8, 1.0); at(sv, 6, 0.2, 0); g.add(sv);
  const micro = [-0.6, 0.6].map((dx, i) => { const m = server(C.amber, 0.6, 1.0, 0.6); at(m, 6 + dx, 0.2, i ? 0.4 : -0.4); g.add(m); return m; });
  const m3 = server(C.amber, 0.6, 1.4, 0.6); at(m3, 6, 0.2, 0.2); g.add(m3); micro.push(m3);
  const doc = glassBox(5.4, 2.2, 0.12, C.violet, 0.2); at(doc, 0, 3.55, -1); g.add(doc);
  link(g, REQ);
  const req = envelope(C.amber), res = envelope(C.teal), req2 = envelope(C.amber), res2 = envelope(C.teal); g.add(req, res, req2, res2);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 4.6, 15.5), V(0, 2.1, 0)], [lt(2), V(-1.2, 4.3, 14.5), V(0, 1.9, 0), 3], [lt(3), V(1.2, 4.6, 15), V(0.8, 2.1, 0), 3]]);
    const rows = evenly(lt(1) + 1.2, lt(2) - 1.2, 3);
    setOpacity(doc, S(lt(1), lt(1) + 0.8, u));
    const ch = S(lt(3) + 0.3, lt(3) + 1.5, u); pop(sv, 1 - ch); micro.forEach((m) => pop(m, ch));
    tint(doc, colLerp(C.violet, C.teal, S(lt(3) + 1.5, lt(3) + 2.2, u)), 0.5);
    const a = lt(2) + 0.4; const r1 = fly(req, u, REQ, a, a + 1.5), r2 = fly(res, u, RES, a + 2.2, a + 3.7, 1.2);
    const b = lt(3) + 2.2; const r3 = fly(req2, u, REQ, b, b + 1.3), r4 = fly(res2, u, RES, b + 1.8, b + 3.1, 1.5);
    label("client", V(-6, -0.5, 0.8), "small", S(0.5, 1.5, u)); label("server: a black box", V(6, -0.5, 1.3), "small", S(0.5, 1.5, u));
    label("?", V(0, 1.7, 0), "big red", win(lt(0) + 1, lt(1) + 0.3, u));
    label("the contract", V(0, 4.95, -1), "tag violet", S(lt(1), lt(1) + 0.8, u));
    label("ask:      GET /weather?city=…", V(0, 4.2, -1), "code", S(rows[0], rows[0] + 0.5, u));
    label("format:   JSON over HTTPS", V(0, 3.55, -1), "code", S(rows[1], rows[1] + 0.5, u));
    label('returns:  { "temp_c", "sky" }', V(0, 2.9, -1), "code", S(rows[2], rows[2] + 0.5, u));
    label("GET /weather?city=London", above(req), "code amber", r1);
    label('200  { "temp_c": 14, "sky": "cloudy" }', above(res), "code teal", r2);
    label("GET /weather?city=Pune", above(req2), "code amber", r3); label('200  { "temp_c": 31, "sky": "sunny" }', above(res2), "code teal", r4);
    label("inside: rewritten", V(6, 3.0, 0), "small amber", S(lt(3) + 1, lt(3) + 1.6, u));
    keyTag("The contract is the product · keep the promise", S(lt(3) + 2.5, lt(3) + 3.3, u));
  } };
})();

// 2 · Request lifecycle: DNS, TCP, TLS, HTTP, work, response
SC[2] = (() => {
  const g = new THREE.Group(); const lap = laptop(); at(lap, -6.4, 0, 0.3); g.add(lap);
  const tower = bookTower(3); at(tower, -1.6, 0, 3.6); g.add(tower);
  const sv = server(); at(sv, 6.2, 0, 0); g.add(sv); const db = dbCyl(C.blue, 0.6, 1.1); at(db, 6.2, 0, -2.6); g.add(db);
  const A = V(-5.4, 1.3, 0.3), B = V(5.5, 1.3, 0.3);
  link(g, [A, B]); const tun = glassBox(10.9, 1.0, 1.0, C.teal, 0.1); at(tun, 0.05, 1.3, 0.3); g.add(tun);
  const lk = lock(C.teal, 0.8); at(lk, 0, 2.35, 0.3); g.add(lk);
  const halo = glassBox(1.7, 2.3, 1.7, C.amber, 0.1); at(halo, 6.2, 1.15, 0); g.add(halo);
  const dbRay = rod(C.amber, 0.04, 1); dbRay.userData.set(V(6.2, 1.9, 0), V(6.2, 1.2, -2.6)); g.add(dbRay);
  const DNSP = [V(-6, 1.8, 0.4), V(-4.0, 2.4, 2.4), V(-1.6, 1.5, 3.6)];
  const q = packet(C.violet, 0.4), ans = packet(C.violet, 0.4); g.add(q, ans);
  const hs = [0, 1, 2].map(() => { const p = packet(C.blue, 0.36); g.add(p); return p; });
  const req = envelope(C.amber), res = envelope(C.teal), req2 = envelope(C.amber, 0.8), res2 = envelope(C.teal, 0.8); g.add(req, res, req2, res2);
  const STG = ["DNS", "TCP", "TLS", "HTTP", "work", "response"];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6.5, 16.5), V(0, 1.4, -0.5)], [lt(1), V(-1.5, 6.5, 16), V(-0.5, 1.4, -0.3), 3], [lt(2), V(2, 5.5, 15), V(1, 1.4, 0), 3], [lt(3), V(0, 6.5, 16.5), V(0, 1.4, -0.5), 3]]);
    const P1 = phases(lt(1) + 0.1, lt(2) - 0.2, 3), P2 = phases(lt(2) + 0.1, lt(3) - 0.2, 3);
    const st = [...P1.t.map((t) => [t, t + P1.d]), ...P2.t.map((t) => [t, t + P2.d])];
    // DNS: ask the phone book, get an address
    const [d0, d1] = st[0]; const dm = (d0 + d1) / 2;
    const qa = fly(q, u, DNSP, d0, dm - 0.1, 0.05), aa = fly(ans, u, [...DNSP].reverse(), dm, d1 - 0.1, 0.1);
    tint(tower, colLerp(C.violet, C.amber, win(dm - 0.4, dm + 0.4, u, 0.3)), 0.4);
    label("api.shop.com ?", above(q, 0.55), "code violet", qa); label("→ 93.184.216.34", above(ans, 0.55), "code violet", aa);
    label("DNS · the phone book", V(0.9, 0.5, 3.6), "small violet", S(d0, d0 + 0.6, u));
    // TCP: SYN, SYN-ACK, ACK
    const [c0, c1] = st[1]; const cd = (c1 - c0) / 3;
    ["SYN", "SYN-ACK", "ACK"].forEach((s, i) => { const a = fly(hs[i], u, i === 1 ? [B, A] : [A, B], c0 + i * cd, c0 + (i + 1) * cd - 0.1, 0.05); label(s, above(hs[i], 0.5), "small blue", a); });
    // TLS: the tunnel and the lock
    const [s0, s1] = st[2]; setOpacity(tun, S(s0, s1, u)); pop(lk, S(s0 + 0.3, s0 + 0.9, u));
    label("handshake: certificate + keys", V(0, 3.1, 0.3), "small teal", win(s0, s1 + 0.3, u));
    // HTTP request, server work, response
    const [h0, h1] = st[3], [w0, w1] = st[4], [r0, r1] = st[5];
    label("GET /orders", above(req), "code amber", fly(req, u, [A, B], h0, h1 - 0.1, 0.1));
    fx("spark", B, u, h1 - 0.15, { pal: "holy", size: 1.7 });   // the request lands on the server
    setOpacity(halo, win(w0, w1, u, 0.3) * (0.6 + 0.4 * Math.sin(u * 9))); setOpacity(dbRay, win(w0 + 0.2, w1 - 0.1, u, 0.2));
    label("query · compute", V(6.2, 2.9, 0), "small amber", win(w0, w1, u, 0.3));
    label("200 OK · JSON", above(res), "code teal", fly(res, u, [B, A], r0, r1 - 0.1, 0.6));
    // the second call reuses the open connection
    const t2 = lt(3) + 1.6;
    label("GET /orders?page=2", above(req2, 0.6), "code amber", fly(req2, u, [A, B], t2, t2 + 0.8, 0.1));
    label("200 OK", above(res2, 0.6), "code teal", fly(res2, u, [B, A], t2 + 1.1, t2 + 1.9, 0.8));
    label("same connection: no DNS, TCP or TLS again", V(0, 3.3, 0.3), "tag teal", S(t2 + 0.2, t2 + 0.9, u));
    STG.forEach((s, i) => { const done = u > st[i][1], act = u >= st[i][0] && !done; label(s, V(-5.5 + i * 2.2, 4.5, 0), "tag " + (act ? "amber" : done ? "teal" : "dim"), S(lt(0) + 1.5 + i * 0.2, lt(0) + 2.1 + i * 0.2, u)); });
    label("client", V(-6.4, -0.5, 1.1), "small", S(0.5, 1.5, u)); label("server", V(6.2, -0.5, 0.8), "small", S(0.5, 1.5, u));
    keyTag("Every step is a round trip · reuse connections", S(lt(3) + 3.8, lt(3) + 4.6, u));
  } };
})();

// 3 · HTTP methods acting on a shelf of user resources
SC[3] = (() => {
  const g = new THREE.Group(); const lap = laptop(); at(lap, -6.3, 0, 0.3); g.add(lap);
  const X = [0.6, 2.6, 4.6, 6.6];
  g.add(at(box(8.6, 0.2, 2.2, mat(0x16222c, { r: 0.85 }), 0.05), 3.6, -0.1, 0));
  const cubes = X.map((x) => { const c = cell(C.blue, 1.3, 1.1, 1.3); at(c, x, 0.55, 0); g.add(c); return c; });
  const stripes = X.map((x) => { const s = box(1.32, 0.22, 1.32, mat(C.blue, { e: C.blue, ei: 0.5 }), 0.04); at(s, x, 1.2, 0); g.add(s); return s; });
  const EV = [["GET", "/users/42", C.blue, 1, "reads it: a copy comes back"], ["POST", "/users", C.teal, 3, "creates /users/44"], ["PUT", "/users/41", C.amber, 0, "replaces the whole user"],
    ["PATCH", "/users/42", C.violet, 1, "changes one field"], ["DELETE", "/users/43", C.red, 2, "removes it"]];
  const envs = EV.map(([, , c]) => { const e = envelope(c, 0.85); g.add(e); return e; });
  const copy = cell(C.blue, 0.5, 0.45, 0.5); g.add(copy);
  const bot = sph(0.35, glow(C.grey, 0.6)); at(bot, -3, 4, -1.5); g.add(bot);
  const botP = [0, 1, 2].map(() => { const p = packet(C.blue, 0.32); g.add(p); return p; });
  const start = V(-5.4, 1.6, 0.3);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.3, 5.5, 15.5), V(0.3, 1.4, 0)], [lt(2), V(-1, 5.5, 15.5), V(0, 1.6, 0), 3]]);
    const T = evenly(lt(1) + 0.3, lt(2) - 1.4, 5); let cur = -1;
    EV.forEach(([m, p, c, tgt], i) => {
      const t0 = T[i], t1 = t0 + 0.9; const dest = V(X[tgt], 2.4, 0);
      const a = fly(envs[i], u, [start, V((start.x + dest.x) / 2, 3.2, 0.3), dest], t0, t1, 0.15);
      label(`${m} ${p}`, above(envs[i], 0.6), "code", a); if (u >= t0) cur = i;
    });
    const hit = (i) => S(T[i] + 0.9, T[i] + 1.3, u);
    fly(copy, u, [V(X[1], 1.6, 0), V(-1.5, 3, 0.3), start], T[0] + 1.0, T[0] + 1.9, 0.1);
    pop(cubes[3], hit(1)); pop(stripes[3], hit(1));
    const sw = hit(2); pop(cubes[0], 1 - Math.sin(sw * Math.PI) * 0.8); pop(stripes[0], 1 - Math.sin(sw * Math.PI) * 0.8);
    tint(cubes[0], colLerp(C.blue, C.amber, sw)); tint(stripes[0], colLerp(C.blue, C.amber, sw));
    tint(stripes[1], colLerp(C.blue, C.violet, hit(3)), 0.5 + 0.6 * win(lt(2) + 1, lt(3), u));
    pop(cubes[2], 1 - hit(4)); pop(stripes[2], 1 - hit(4)); fx("poof", V(X[2], 0.8, 0), u, T[4] + 0.9, { size: 2.0 });   // DELETE: the row is gone
    tint(cubes[2], colLerp(C.blue, C.red, S(T[4] + 0.6, T[4] + 0.9, u)));
    tint(cubes[1], colLerp(C.blue, C.white, win(T[0] + 0.8, T[0] + 1.4, u, 0.2) * 0.5));
    ["/users/41", "/users/42", "/users/43", "/users/44"].forEach((s, i) => label(s, V(X[i], -0.55, 1.1), "small", (i === 3 ? hit(1) : i === 2 ? 1 - hit(4) : 1) * S(0.4, 1.2, u)));
    if (cur >= 0) label(`${EV[cur][0]} → ${EV[cur][4]}`, V(1.5, 4.4, 0), "tag " + ["blue", "teal", "amber", "violet", "red"][cur], S(T[cur] + 0.9, T[cur] + 1.3, u) * (1 - S(lt(2), lt(2) + 0.5, u)));
    screenLabel('GET /users/42\n→ 200 { "id": 42, "email": "ana@old.io" }\n\nPATCH /users/42  { "email": "ana@new.io" }\n→ 200   only the email changed', 110, 250, "panel", win(lt(2), lt(3) + 0.3, u));
    // a crawler calls GET freely: nothing changes
    const bt = lt(3) + 0.8; pop(bot, S(lt(3), lt(3) + 0.5, u));
    botP.forEach((p, i) => { const t0 = bt + i * 0.7; fly(p, u, [V(-3, 4, -1.5), V(X[i], 1.5, 0)], t0, t0 + 0.8, 0.05); });
    label("crawler", V(-3, 4.7, -1.5), "small", S(lt(3), lt(3) + 0.5, u));
    keyTag("GET is safe: it never changes data", S(lt(3) + 2.5, lt(3) + 3.3, u), "teal");
  } };
})();

// 4 · Status codes sorted into four columns by first digit
SC[4] = (() => {
  const g = new THREE.Group();
  const COLS = [
    { h: "2xx · success", n: "done", c: C.teal, codes: [["200", "OK"], ["201", "Created"], ["204", "No Content"]] },
    { h: "3xx · redirect", n: "look elsewhere", c: C.blue, codes: [["301", "Moved"], ["304", "Not Modified"]] },
    { h: "4xx · client error", n: "fix your request", c: C.amber, codes: [["400", "Bad Request"], ["401", "Unauthorized"], ["403", "Forbidden"], ["404", "Not Found"], ["409", "Conflict"], ["429", "Too Many"]] },
    { h: "5xx · server error", n: "server's problem", c: C.red, codes: [["500", "Server Error"], ["502", "Bad Gateway"], ["503", "Unavailable"]] },
  ];
  const PX = [-5.4, -1.8, 1.8, 5.4];
  const pillars = COLS.map((col, i) => { const p = glassBox(3.0, 4.2, 1.4, col.c, 0.06); at(p, PX[i], 2.1, 0); g.add(p); return p; });
  const chips = COLS.map((col) => col.codes.map(() => { const c = cell(col.c, 2.6, 0.5, 1.0, 0.4); g.add(c); return c; }));
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 4, 16.5), V(0, 2.3, 0)], [lt(2), V(1.5, 4.2, 16), V(0.6, 2.3, 0), 3], [lt(3), V(-0.5, 4.2, 16.5), V(0, 2.3, 0), 3]]);
    const T12 = evenly(lt(1) + 1.6, lt(2) - 0.5, 5); const T4 = evenly(lt(2) + 1.6, lt(3) - 0.6, 6); const T5 = evenly(lt(3) + 0.2, lt(3) + 1.8, 3);
    const TT = [T12.slice(0, 3), T12.slice(3), T4, T5];
    pillars.forEach((p, i) => setOpacity(p, S(lt(0) + 0.8 + i * 0.3, lt(0) + 1.5 + i * 0.3, u)));
    COLS.forEach((col, i) => {
      label(col.h, V(PX[i], 4.75, 0), "tag " + ["teal", "blue", "amber", "red"][i], S(lt(0) + 1 + i * 0.3, lt(0) + 1.7 + i * 0.3, u));
      label(col.n, V(PX[i], -0.45, 1), "small dim", S(lt(0) + 1.6 + i * 0.3, lt(0) + 2.3 + i * 0.3, u));
      col.codes.forEach(([code, name], j) => {
        const t = TT[i][j]; const k = S(t, t + 0.6, u); const c = chips[i][j];
        at(c, PX[i], lerp(4.6, 0.35 + j * 0.6, k), 0.1); pop(c, S(t - 0.2, t, u));
        label(`${code} ${name}`, c.position.clone().add(V(0, 0, 0.55)), "num s", S(t + 0.3, t + 0.6, u));
      });
    });
    keyTag("Never send 200 with an error inside", S(lt(3) + 2.6, lt(3) + 3.4, u), "red");
  } };
})();

// 5 · Headers: tags stacked on the envelope
SC[5] = (() => {
  const g = new THREE.Group();
  const env = envelope(C.amber, 2.4); at(env, -2.6, 1.0, 0); g.add(env);
  const H = [["Content-Type: application/json", "what the body is", C.teal], ["Authorization: Bearer eyJhbGci…", "who is calling", C.violet],
    ["Accept: application/json", "what you'd like back", C.blue], ["Cache-Control: max-age=60", "how long it stays fresh", C.green]];
  const tags = H.map(([, , c]) => { const t = box(5.6, 0.56, 0.1, mat(c, { e: c, ei: 0.35, r: 0.4 }), 0.05); g.add(t); return t; });
  const sv = server(); at(sv, 5.8, 0, -0.4); g.add(sv);
  const small = envelope(C.amber, 0.9); g.add(small);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 4.5, 15), V(0, 2.2, 0)], [lt(1), V(-1.5, 4.5, 14), V(-0.5, 2.4, 0), 3], [lt(3), V(1.5, 4.5, 15), V(0.8, 2.2, 0), 3]]);
    const T = [lt(1) + 0.3, lt(1) + 2.2, lt(2) + 0.3, lt(2) + 2.2];
    const off = S(lt(3) + 0.6, lt(3) + 1.6, u);
    tags.forEach((t, i) => {
      const k = S(T[i], T[i] + 0.7, u); const y = 2.35 + i * 0.68;
      t.position.set(lerp(-9, -2.6, k), y, 0); t.rotation.z = 0; pop(t, S(T[i] - 0.2, T[i], u));
      if (i === 0) { t.position.x -= off * 2.5; t.position.y -= off * 3.2; t.rotation.z = off * 0.6; tint(t, colLerp(C.teal, C.red, off)); setOpacity(t, 1 - S(lt(3) + 1.3, lt(3) + 1.8, u)); }
      label(H[i][0], t.position.clone().add(V(0, 0, 0.12)), "code", S(T[i] + 0.4, T[i] + 0.8, u) * (i === 0 ? 1 - off : 1));
      label(H[i][1], V(2.3, y, 0), "small", S(T[i] + 0.7, T[i] + 1.2, u) * (i === 0 ? 1 - off : 1));
    });
    label('{ "item": 7, "qty": 2 }', V(-2.6, 1.0, 0.4), "code", S(0.6, 1.4, u));
    label("body", V(-2.6, -0.4, 0.6), "small dim", S(0.8, 1.6, u)); label("headers", V(-6.6, 3.4, 0), "small amber", S(T[0], T[0] + 1, u));
    const sa = fly(small, u, [V(-0.6, 1.2, 0), V(2.6, 2.2, 0), V(5.2, 1.4, 0)], lt(3) + 1.4, lt(3) + 2.4, 2);
    label("no Content-Type", above(small, 0.6), "code red", sa * (1 - S(lt(3) + 2.4, lt(3) + 2.7, u)));
    label("415 Unsupported Media Type", V(5.8, 2.8, -0.4), "code red", S(lt(3) + 2.4, lt(3) + 2.9, u));
    keyTag("Always set Content-Type on a body", S(lt(3) + 3.3, lt(3) + 4.1, u), "amber");
  } };
})();

// 6 · REST: a tree of nouns
SC[6] = (() => {
  const g = new THREE.Group();
  const N = [["/users", 0, 4.4], ["/users/41", -4.3, 2.9], ["/users/42", 0, 2.9], ["/users/43", 4.3, 2.9], ["/users/42/orders", 0, 1.35], ["/orders/7", -2.3, -0.15], ["/orders/8", 2.3, -0.15]];
  const PAR = [-1, 0, 0, 0, 2, 4, 4];
  const ns = N.map(([, x, y]) => { const c = cell(C.blue, 2.7, 0.7, 0.9, 0.35); at(c, x, y, 0); g.add(c); return c; });
  PAR.forEach((p, i) => { if (p >= 0) { const r = rod(C.grey, 0.04, 0.3); r.userData.set(V(N[p][1], N[p][2] - 0.35, 0), V(N[i][1], N[i][2] + 0.35, 0)); g.add(r); } });
  const pk = packet(C.amber, 0.4); g.add(pk);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 4.5, 15.5), V(0, 2.1, 0)], [lt(2), V(-1.2, 4.2, 15), V(0, 1.9, 0), 3], [lt(3), V(1, 4.5, 15.5), V(0, 2.1, 0), 3]]);
    const path = [0, 2, 4]; const T = evenly(lt(1) + 0.8, lt(1) + 3.2, 3);
    ns.forEach((n, i) => { const j = path.indexOf(i); const on = j >= 0 ? S(T[j], T[j] + 0.5, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.4, u)) : 0; tint(n, colLerp(C.blue, C.teal, on)); pop(n, S(0.3 + i * 0.15, 0.9 + i * 0.15, u)); });
    N.forEach(([s], i) => label(s, ns[i].position.clone().add(V(0, 0, 0.5)), "num s", S(0.6 + i * 0.15, 1.2 + i * 0.15, u)));
    const seg = ["/users", "/users/42", "/users/42/orders"]; const k = T.filter((t) => u >= t).length;
    label("GET " + (seg[k - 1] || ""), V(5.0, 4.4, 0), "code teal", k ? S(T[0], T[0] + 0.4, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.4, u)) : 0);
    label("collection", V(-2.6, 4.4, 0), "small dim", win(lt(1) + 0.8, lt(2), u)); label("one item", V(-4.3, 3.6, 0), "small dim", win(lt(1) + 1.6, lt(2), u));
    label("✗  POST /getUser?id=42", V(-5.6, 0.9, 0), "code red", S(lt(2) + 0.2, lt(2) + 0.9, u)); label("✗  POST /deleteOrder/7", V(-5.6, 0.1, 0), "code red", S(lt(2) + 0.6, lt(2) + 1.3, u));
    label("✓  GET /users/42", V(5.6, 0.9, 0), "code teal", S(lt(2) + 1.4, lt(2) + 2.1, u)); label("✓  DELETE /orders/7", V(5.6, 0.1, 0), "code teal", S(lt(2) + 1.8, lt(2) + 2.5, u));
    // stateless: each request carries its own context
    const a = fly(pk, u, [V(-7, 5.2, 0), V(-2, 3.6, 0.6), V(0, 2.9, 0.6)], lt(3) + 0.3, lt(3) + 1.5, 0.5);
    label("GET /users/42 + token", above(pk, 0.5), "code amber", a);
    keyTag("Nouns in the path · verbs in the method", S(lt(3) + 2.0, lt(3) + 2.8, u));
  } };
})();

// 7 · Idempotency: PUT retries are harmless, POST retries double-charge, keys fix it
SC[7] = (() => {
  const g = new THREE.Group(); const lap = laptop(); at(lap, -6.3, 0, 0.3); g.add(lap);
  const sv = server(); at(sv, 1.8, 0, 0); g.add(sv); const db = dbCyl(C.blue, 0.8, 1.4); at(db, 5.6, 0, 0); g.add(db);
  const A = V(-5.3, 1.3, 0.3), B = V(1.3, 1.3, 0.3);
  const P = [A, V(-2, 1.9, 0.3), B], R = [...P].reverse(); link(g, P);
  const puts = [0, 1, 2].map(() => { const e = envelope(C.amber, 0.8); g.add(e); return e; });
  const posts = [0, 1].map(() => { const e = envelope(C.amber, 0.8); g.add(e); return e; });
  const lost = [0, 1].map(() => { const e = envelope(C.teal, 0.8); g.add(e); return e; });
  const keyed = [0, 1].map(() => { const e = envelope(C.violet, 0.8); g.add(e); return e; });
  const replay = envelope(C.teal, 0.8); g.add(replay);
  const coins = [0, 1, 2].map(() => { const c = cyl(0.55, 0.18, mat(C.amber, { e: C.amber, ei: 0.5, r: 0.3 })); g.add(c); return c; });
  const keyChip = cell(C.violet, 1.5, 0.4, 0.6, 0.5); at(keyChip, 1.8, 2.4, 0); g.add(keyChip);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5.5, 15.5), V(0, 1.4, 0)], [lt(2), V(1, 5.5, 14.5), V(0.5, 1.5, 0), 3], [lt(3), V(-0.5, 5.8, 15), V(0, 1.6, 0), 3]]);
    const TP = evenly(lt(1) + 0.4, lt(2) - 1.6, 3);
    puts.forEach((e, i) => label(i ? "PUT (retry)" : "PUT /users/42 {name: Ana}", above(e, 0.6), "code amber", fly(e, u, P, TP[i], TP[i] + 0.9, 0.05)));
    label("user 42 · name = Ana · rows: 1", V(5.6, 2.3, 0), "code teal", win(TP[0] + 0.9, lt(2) - 0.1, u));
    label("3 calls → same result", V(-1.5, 3.4, 0), "tag teal", win(TP[2] + 1.0, lt(2), u));
    const a = lt(2) + 0.2;
    label("POST /payments  $20", above(posts[0], 0.6), "code amber", fly(posts[0], u, P, a, a + 0.9, 0.05));
    const la = fly(lost[0], u, R, a + 1.2, a + 2.6, 0); tint(lost[0], colLerp(C.teal, C.red, S(a + 1.6, a + 2.0, u)));
    label("timeout", above(lost[0], 0.6), "code red", la * S(a + 1.7, a + 1.9, u));
    label("POST /payments  $20  (retry)", above(posts[1], 0.6), "code amber", fly(posts[1], u, P, a + 2.4, a + 3.3, 0.05));
    const b = lt(3) + 0.2;
    label("POST /payments · Idempotency-Key: k-81f2", above(keyed[0], 0.6), "code violet", fly(keyed[0], u, P, b, b + 0.9, 0.05));
    const lb = fly(lost[1], u, R, b + 1.2, b + 2.4, 0); tint(lost[1], colLerp(C.teal, C.red, S(b + 1.5, b + 1.9, u)));
    label("timeout", above(lost[1], 0.6), "code red", lb * S(b + 1.6, b + 1.8, u));
    label("retry · same key k-81f2", above(keyed[1], 0.6), "code violet", fly(keyed[1], u, P, b + 2.3, b + 3.2, 0.05));
    label("200 · receipt #1 (replayed)", above(replay, 0.6), "code teal", fly(replay, u, R, b + 3.6, b + 4.6, 1.5));
    pop(keyChip, S(b + 0.9, b + 1.3, u)); tint(keyChip, colLerp(C.violet, C.teal, win(b + 3.1, b + 3.9, u, 0.3)), 0.6);
    label("seen k-81f2 → receipt #1", V(1.8, 3.1, 0), "small violet", S(b + 1, b + 1.5, u));
    const reset = S(lt(3) - 0.4, lt(3), u);
    const c1 = S(a + 0.9, a + 1.2, u) * (1 - reset), c2 = S(a + 3.3, a + 3.6, u) * (1 - reset), c3 = S(b + 0.9, b + 1.2, u);
    [c1, c2, c3].forEach((k, i) => { at(coins[i], 5.6, 1.55 + (i === 1 ? 0.22 : 0) + (1 - k) * 1.5, 0); pop(coins[i], k); });
    tint(coins[1], C.red);
    label("charged twice!", V(5.6, 2.9, 0), "tag red", c2);
    fx("boom", V(5.6, 1.9, 0), u, a + 3.3, { size: 0.8 });            // the retry charges the customer a second time
    fx("sparkle", V(5.6, 2.0, 0), u, b + 4.2, { size: 1.2 });         // the key replays receipt #1: charged once
    label("charged once", V(5.6, 2.6, 0), "tag teal", S(b + 4.2, b + 4.8, u));
    label("GET · PUT · DELETE: idempotent", V(-1.5, 4.3, 0), "small teal", win(lt(1) + 2, lt(2) + 0.3, u));
    label("POST: not", V(-1.5, 4.3, 0), "small red", win(lt(2) + 0.3, lt(3), u));
    keyTag("Idempotency-Key makes retries safe", S(lt(3) + 5.0, lt(3) + 5.7, u));
  } };
})();

// 8 · Statelessness: sticky to one server vs any server; scale out
SC[8] = (() => {
  const g = new THREE.Group(); const lap = laptop(); at(lap, -6.4, 0, 0); g.add(lap);
  const lb = cell(C.violet, 1.0, 1.0, 1.0, 0.6); at(lb, -2.2, 1.2, 0); g.add(lb);
  const SP = [V(1.8, 0, 0), V(3.9, 0, 0), V(6.0, 0, 0), V(2.85, 0, -3), V(4.95, 0, -3), V(7.05, 0, -3)];
  const svs = SP.map((p) => { const s = server(); s.position.copy(p); g.add(s); return s; });
  const halo = glassBox(1.6, 2.3, 1.6, C.red, 0.12); halo.position.copy(SP[0]).add(V(0, 1.15, 0)); g.add(halo);
  const mem = sph(0.32, glow(C.pink, 1.2)); mem.position.copy(SP[0]).add(V(0, 2.3, 0)); g.add(mem);
  const envs = [0, 1, 2, 3].map(() => { const e = new THREE.Group(); e.add(packet(C.amber, 0.45)); const b = cell(C.teal, 0.24, 0.24, 0.24, 0.8); b.position.y = 0.3; e.add(b); e.userData.badge = b; g.add(e); return e; });
  const top = (i) => SP[i].clone().add(V(0, 2.0, 0));
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.5, 6.5, 15), V(0.6, 1.0, -0.5)], [lt(3), V(0.3, 7.5, 16), V(1.0, 1.0, -1.2), 3]]);
    const t0 = 1.0, PER = 0.7, FL = 1.6;
    envs.forEach((e, j) => {
      const n = Math.floor((u - t0) / PER) - j; const ts = t0 + n * PER; const k = (u - ts) / FL;
      if (n < 0 || k < 0 || k > 1) { pop(e, 0); return; }
      const sticky = ts < lt(2); const tgt = sticky ? 0 : ts < lt(3) + 0.8 ? n % 3 : n % 6;
      e.position.copy(pathAt([V(-5.6, 1.6, 0), V(-2.2, 1.9, 0), top(tgt)], ease(k))); pop(e, S(0, 0.08, k) * (1 - S(0.92, 1, k)));
      e.userData.badge.visible = !sticky;
    });
    const grow = S(lt(3) + 0.2, lt(3) + 1.2, u);
    svs.forEach((s, i) => { pop(s, i < 3 ? 1 : S(lt(3) + 0.2 + (i - 3) * 0.3, lt(3) + 0.8 + (i - 3) * 0.3, u)); });
    const over = S(lt(1), lt(1) + 1, u) * (1 - S(lt(2), lt(2) + 0.8, u));
    fx("fire", V(SP[0].x, 0.2, 0.7), u, lt(1) + 0.4, { until: lt(2) + 0.4, w: 26 });   // the one sticky server is overloaded
    for (let i = 3; i < 6; i++) fx("spawn", SP[i].clone().add(V(0, 0.9, 0)), u, lt(3) - 0.25 + (i - 3) * 0.3, { size: 0.8, seed: i * 17 });   // scale out: new servers
    setOpacity(halo, over * (0.7 + 0.3 * Math.sin(u * 8))); pop(mem, 1 - S(lt(2), lt(2) + 0.8, u));
    label("session lives here", SP[0].clone().add(V(0, 2.9, 0)), "small", S(lt(0) + 1, lt(0) + 1.8, u) * (1 - S(lt(2), lt(2) + 0.8, u)));
    label("overloaded", SP[0].clone().add(V(0, -0.5, 1.2)), "tag red", over);
    label("idle", SP[1].clone().add(V(0, 2.5, 0)), "small dim", over); label("idle", SP[2].clone().add(V(0, 2.5, 0)), "small dim", over);
    label("load balancer", V(-2.2, 2.3, 0), "small violet", S(0.5, 1.5, u));
    label("each request: token + everything it needs", V(-3.5, 3.6, 0), "tag teal", S(lt(2) + 0.5, lt(2) + 1.3, u) * (1 - S(lt(3) + 1.5, lt(3) + 2, u)));
    label("+ 3 servers", V(4.95, 3.0, -3), "tag teal", grow);
    keyTag("Stateless servers scale horizontally", S(lt(3) + 2.2, lt(3) + 3, u));
  } };
})();

// 9 · JSON: an object in memory becomes text on the wire; validate what arrives
SC[9] = (() => {
  const g = new THREE.Group();
  const root = sph(0.6, mat(C.violet, { e: C.violet, ei: 0.5 })); at(root, -4.6, 2.2, 0); g.add(root);
  const KIDS = [["id: 42", C.blue], ["name: Ana", C.teal], ["active: true", C.amber], ["tags: [2]", C.green], ["address: {…}", C.pink]];
  const kp = KIDS.map((_, i) => { const a = Math.PI / 2 + (i - 2) * 0.62 + Math.PI / 2; return V(-4.6 + Math.cos(a) * 2.2, 2.2 + Math.sin(a) * 2.0, 0); });
  const kids = KIDS.map(([, c], i) => { const k = cell(c, 0.7, 0.7, 0.7, 0.45); k.position.copy(kp[i]); g.add(k); const r = rod(C.grey, 0.03, 0.3); r.userData.set(root.position, kp[i]); g.add(r); return k; });
  const W0 = V(-2.0, 2.2, 0), W1 = V(1.0, 2.2, 0); const wire = link(g, [W0, W1], C.glass, 0.3);
  const bits = [0, 1, 2, 3, 4].map(() => { const p = packet(C.amber, 0.3); g.add(p); return p; });
  const gate = glassBox(0.3, 2.6, 2.2, C.teal, 0.12); at(gate, -0.6, 1.3, 0); g.add(gate);
  const good = envelope(C.teal, 0.9), bad = envelope(C.red, 0.9); g.add(good, bad);
  const JSONL = ["{", '  "id": 42,', '  "name": "Ana",', '  "active": true,', '  "tags": ["admin", "beta"],', '  "address": { "city": "Pune" }', "}"];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 4.5, 15), V(0, 2, 0)], [lt(3), V(0.6, 4.3, 14.8), V(0.5, 1.9, 0), 3]]);
    const fade3 = 1 - S(lt(3) - 0.3, lt(3) + 0.4, u);
    const T = evenly(lt(1) + 0.3, lt(2) - 0.9, 5);
    bits.forEach((b, i) => fly(b, u, [kp[i], W0, W1], T[i], T[i] + 0.8, 0));
    kids.forEach((k, i) => tint(k, colLerp(KIDS[i][1], C.white, win(T[i], T[i] + 0.5, u, 0.2) * 0.5)));
    setOpacity(wire, S(lt(1), lt(1) + 0.5, u) * fade3 + 0.001);
    const shown = T.filter((t) => u >= t + 0.8).length; const lines = shown >= 5 ? 7 : shown ? shown + 1 : 1;
    screenLabel(JSONL.slice(0, lines).join("\n"), 1060, 290, "panel", S(lt(1), lt(1) + 0.6, u) * fade3);
    label("object in memory", V(-4.6, 4.9, 0), "small violet", S(7.0, 7.8, u) * fade3);
    kids.forEach((k, i) => label(KIDS[i][0], k.position.clone().add(V(0, -0.65, 0.3)), "small", S(0.6 + i * 0.15, 1.2 + i * 0.15, u)));
    label("serialise →", V(-0.5, 2.9, 0), "small amber", win(lt(1), lt(3) - 0.4, u));
    const TY = [[2, "string"], [1, "number"], [3, "boolean"], [4, "list"], [5, "nested object"]]; const TA = evenly(lt(2) + 0.2, lt(3) - 1.0, 5);
    TY.forEach(([ln, s], i) => screenLabel("← " + s, 1650, 290 + 20 + ln * 37.5, "small " + ["teal", "blue", "amber", "violet", "violet"][i], S(TA[i], TA[i] + 0.4, u) * fade3));
    setOpacity(gate, S(lt(3), lt(3) + 0.6, u) + 0.001);
    const t1 = lt(3) + 0.5; label('{ "qty": 2 }', above(good, 0.6), "code teal", fly(good, u, [V(6, 1.4, 0), V(-0.6, 1.4, 0), V(-5, 1.4, 0)], t1, t1 + 1.6, 0.1));
    const t2 = t1 + 1.5; const bk = S(t2 + 1.0, t2 + 1.6, u);
    bad.position.copy(lineAt(V(6, 1.4, 0.4), V(0.1, 1.4, 0.4), S(t2, t2 + 1.0, u))).add(V(bk * 2.5, 0, 0)); pop(bad, S(t2 - 0.2, t2, u) * (1 - S(t2 + 2.6, t2 + 3, u)));
    label('{ "qty": "-5; DROP" }', above(bad, 0.6), "code red", bad.visible ? 1 : 0);
    fx("boom", V(-0.1, 1.4, 0.4), u, t2 + 1.0, { size: 0.9 });       // the injection hits the validation gate and is rejected
    label("400 · qty must be a positive integer", V(2.5, 3.2, 0), "code red", S(t2 + 1, t2 + 1.4, u));
    label("validate", V(-0.6, 3.0, 0), "small teal", S(lt(3), lt(3) + 0.6, u));
    keyTag("Never trust input · validate every field", S(lt(3) + 4.0, lt(3) + 4.8, u), "amber");
  } };
})();

// 10 · Authentication: API key, session cookie, JWT at the gate
SC[10] = (() => {
  const g = new THREE.Group();
  const bm = glassBox(0.35, 3.0, 3.0, C.red, 0.22); at(bm, 0, 1.5, 0); g.add(bm);
  const lap = laptop(); at(lap, -6.6, 0, 0); g.add(lap);
  const sv = server(); at(sv, 5.2, 0, 0); g.add(sv); const db = dbCyl(C.blue, 0.7, 1.2); at(db, 3, 0, -3.4); g.add(db);
  const ray = rod(C.amber, 0.045, 1); ray.userData.set(V(0.2, 2.6, 0), V(3, 1.3, -3.4)); g.add(ray);
  const key = cell(C.amber, 1.0, 0.36, 0.2, 0.6); g.add(key);
  const cookie = cyl(0.42, 0.16, mat(C.warm, { e: C.warm, ei: 0.45 })); cookie.rotation.x = Math.PI / 2; const ck = new THREE.Group(); ck.add(cookie); g.add(ck);
  const jwt = new THREE.Group(); [C.red, C.violet, C.teal].forEach((c, i) => jwt.add(at(box(0.42, 0.5, 0.12, glow(c, 0.6), 0.04), (i - 1) * 0.46, 0, 0))); g.add(jwt);
  const old = new THREE.Group(); [0, 1, 2].forEach((i) => old.add(at(box(0.42, 0.5, 0.12, mat(C.grey), 0.04), (i - 1) * 0.46, 0, 0))); g.add(old);
  const pass = (o, u, t0, t1, ok = true) => { // to the gate, checked, then on to the server (or bounced)
    const m = t0 + (t1 - t0) * 0.4, n = t0 + (t1 - t0) * 0.65;
    const p = u < n ? lineAt(V(-5.6, 1.5, 0), V(-0.8, 1.5, 0), S(t0, m, u)) : ok ? lineAt(V(-0.8, 1.5, 0), V(4.4, 1.5, 0), S(n, t1, u)) : lineAt(V(-0.8, 1.5, 0), V(-4, 1.5, 0), S(n, t1, u));
    o.position.copy(p); pop(o, S(t0 - 0.2, t0, u) * (1 - S(t1 + 0.2, t1 + 0.5, u)));
    return { a: o.visible ? 1 : 0, check: win(m, n + 0.2, u, 0.2), open: ok ? win(m + 0.3, t1, u, 0.3) : 0 };
  };
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.5, 6, 14), V(0, 1.4, -0.8)], [lt(2), V(-2.5, 6, 13.5), V(0, 1.5, -0.8), 3], [lt(3), V(-0.5, 5.5, 14), V(0.3, 1.5, -0.5), 3]]);
    const K = pass(key, u, lt(1) + 0.3, lt(2) - 0.4);
    const half = (lt(3) - lt(2)) * 0.42; const CK = pass(ck, u, lt(2) + 0.2, lt(2) + half), J = pass(jwt, u, lt(2) + half + 0.2, lt(3) - 0.3);
    const O = pass(old, u, lt(3) + 0.3, lt(3) + 3.2, false);
    const open = Math.max(K.open, CK.open, J.open); tint(bm, colLerp(C.red, C.teal, open), 0.5);
    setOpacity(ray, Math.max(K.check, CK.check) + 0.001);
    jwt.children.forEach((m, i) => tint(m, colLerp([C.red, C.violet, C.teal][i], C.white, J.check * 0.4)));
    label("API key · key_7f3a…", above(key, 0.6), "code amber", K.a); label("lookup", V(1.6, 2.6, -1.7), "small amber", Math.max(K.check, CK.check));
    label("cookie · session=9b2c", above(ck, 0.7), "code amber", CK.a);
    label("JWT · header.payload.signature", above(jwt, 0.7), "code violet", J.a);
    label("signature checked locally · no DB", V(0, 3.4, 0), "tag teal", J.check);
    label("Authorization: Bearer eyJhbGciOi…", V(0, 4.3, 0), "code violet", S(lt(3), lt(3) + 0.6, u));
    label("expired token", above(old, 0.7), "code", O.a); label("401 Unauthorized", V(-2.5, 2.8, 0), "code red", S(lt(3) + 2.2, lt(3) + 2.6, u));
    label("checkpoint", V(0, 3.4, 1.5), "small", S(0.5, 1.5, u) * (1 - J.check)); label("session store", V(3, -0.4, -2.4), "small", S(0.5, 1.5, u));
    label("who is calling?", V(-3.5, 3.4, 0), "tag", win(lt(0) + 0.4, lt(1) + 0.5, u));
    keyTag("Bearer tokens · short-lived", S(lt(3) + 3.2, lt(3) + 4.0, u));
  } };
})();

// 11 · Authorisation (scopes) and OAuth 2.0
SC[11] = (() => {
  const g = new THREE.Group(); const gA = new THREE.Group(), gB = new THREE.Group(); g.add(gA, gB);
  const badge = new THREE.Group(); badge.add(box(1.7, 1.0, 0.12, mat(C.teal, { e: C.teal, ei: 0.45 }), 0.08)); gA.add(badge);
  const DX = [1.8, 5.4], DC = [C.teal, C.red];
  DX.forEach((x, i) => { const f = glassBox(2.2, 3.0, 0.4, DC[i], 0.08); at(f, x, 1.5, 0); gA.add(f); });
  const doors = DX.map((x, i) => { const d = box(2.0, 2.8, 0.12, mat(DC[i], { e: DC[i], ei: 0.3, op: 0.55 }), 0.04); at(d, x, 1.4, 0); gA.add(d); return d; });
  const app = laptop(C.blue, 0.9); at(app, -5.6, 0, 0); gB.add(app);
  const user = person(C.pink); at(user, -2.2, 0, 2.2); gB.add(user);
  const prov = server(C.violet); at(prov, 1.8, 0, -2.8); gB.add(prov); const shield = lock(C.violet, 0.7); at(shield, 1.8, 2.5, -2.8); gB.add(shield);
  const api = server(); at(api, 6, 0, 0.4); gB.add(api);
  const e1 = envelope(C.violet, 0.8), pw = cell(C.pink, 0.8, 0.3, 0.2, 0.7), tok = envelope(C.teal, 0.8), call = envelope(C.amber, 0.8), back = envelope(C.teal, 0.8);
  gB.add(e1, pw, tok, call, back);
  const AP = V(-5.4, 1.5, 0), UP = V(-2.2, 1.9, 2.2), PP = V(1.6, 2.0, -2.6), XP = V(5.6, 1.6, 0.4);
  return { group: g, update(u, lt) {
    const aA = 1 - S(lt(2) - 0.5, lt(2) + 0.2, u), aB = S(lt(2) - 0.2, lt(2) + 0.6, u);
    setOpacity(gA, aA); setOpacity(gB, aB);
    camKeys(u, [[0, V(0.5, 4.0, 14), V(0.5, 2.0, 0)], [lt(2), V(0, 7.5, 15.5), V(0.2, 1.0, 0), 1.5]]);
    const t0 = lt(1) + 0.4, t1 = lt(1) + 2.4;
    const bp = u < t1 - 0.3 ? lineAt(V(-5, 1.5, 0.8), V(DX[0] - 1.6, 1.5, 0.8), S(t0, t0 + 1, u)) : lineAt(V(DX[0] - 1.6, 1.5, 0.8), V(DX[1] - 1.6, 1.5, 0.8), S(t1, t1 + 1, u));
    badge.position.copy(bp); pop(badge, S(0.3, 1, u) * (aA > 0.01 ? 1 : 0));
    const o1 = S(t0 + 1, t0 + 1.6, u); if (aA > 0.01) setOpacity(doors[0], aA * (1 - o1 * 0.92));
    const no = S(t1 + 1, t1 + 1.4, u); doors[1].position.x = DX[1] + Math.sin(u * 40) * 0.04 * win(t1 + 1, t1 + 1.8, u, 0.2);
    label("token · Ana", badge.position.clone().add(V(0, 0, 0.2)), "code teal", aA * S(0.5, 1.2, u));
    label("scopes: orders:read", badge.position.clone().add(V(0, -0.85, 0.2)), "small teal", aA * S(lt(1) - 0.2, lt(1) + 0.4, u));
    label("authenticated ✓  (who)", V(-5, 3.0, 0.8), "small", aA * win(0.8, lt(1) + 0.6, u));
    label("GET /orders", V(DX[0], 3.4, 0), "code teal", aA * S(lt(1), lt(1) + 0.6, u)); label("DELETE /users/7", V(DX[1], 3.4, 0), "code red", aA * S(lt(1), lt(1) + 0.6, u));
    label("✓ allowed", V(DX[0], -0.5, 0.8), "tag teal", aA * o1); label("403 Forbidden", V(DX[1], -0.5, 0.8), "tag red", aA * no);
    const P = phases(lt(2) + 0.6, lt(3) - 0.2, 3);
    label("redirect · scope=orders:read", above(e1, 0.6), "code violet", aB * fly(e1, u, [AP, V(-2, 3, -1.5), PP], P.t[0], P.t[0] + P.d - 0.2, 0.1));
    label("password", above(pw, 0.5), "code red", aB * fly(pw, u, [UP, V(0, 2.8, 0.5), PP], P.t[1], P.t[1] + P.d * 0.6, 0.1));
    label("Allow orders:read?  ✓", V(1.8, 4.2, -2.8), "tag violet", aB * S(P.t[1] + P.d * 0.6, P.t[1] + P.d * 0.8, u));
    label("access token · orders:read", above(tok, 0.6), "code teal", aB * fly(tok, u, [PP, V(-2, 3, -1.5), AP], P.t[2], P.t[2] + P.d - 0.2, 0.3));
    const c0 = lt(3) + 0.2;
    label("GET /orders · Bearer …", above(call, 0.6), "code amber", aB * fly(call, u, [AP, V(0, 2.4, 0.5), XP], c0, c0 + 1.3, 0.1));
    label("200 · Ana's orders", above(back, 0.6), "code teal", aB * fly(back, u, [XP, V(0, 2.4, 0.5), AP], c0 + 1.6, c0 + 2.9, 1));
    label("app", V(-5.6, -0.5, 0.8), "small", aB); label("user", V(-3.2, 0.6, 2.2), "small", aB); label("login provider", V(1.8, 3.3, -2.8), "small violet", aB); label("API", V(6, -0.5, 1.2), "small", aB);
    label("the app never sees the password", V(-5.6, 3.3, 0), "tag teal", aB * S(c0 + 2.9, c0 + 3.5, u));
    keyTag("Scoped tokens, not passwords", S(lt(3) + 3.8, lt(3) + 4.6, u));
  } };
})();

// 12 · HTTPS: an eavesdropper, a tunnel, a certificate
SC[12] = (() => {
  const g = new THREE.Group(); const lap = laptop(); at(lap, -6.3, 0, 0); g.add(lap);
  const sv = server(); at(sv, 6.2, 0, 0); g.add(sv);
  const A = V(-5.3, 1.4, 0), B = V(5.6, 1.4, 0); link(g, [A, B]);
  const tun = glassBox(10.9, 1.1, 1.1, C.teal, 0.12); at(tun, 0.15, 1.4, 0); g.add(tun);
  const spy = person(C.red, 0.8); at(spy, 0.5, 0, 2.0); g.add(spy);
  const eye = rod(C.red, 0.025, 1); g.add(eye);
  const e1 = envelope(C.amber), e2 = envelope(C.teal); g.add(e1, e2);
  const cert = new THREE.Group(); cert.add(box(1.9, 1.2, 0.06, mat(0xe8eef2, { e: 0xe8eef2, ei: 0.15 }), 0.04)); cert.add(at(sph(0.2, glow(C.red, 0.8)), 0.6, -0.35, 0.06)); g.add(cert);
  const ca = server(C.violet, 1.2, 3.4, 1.2); at(ca, 3, 0, -6); g.add(ca); const sig = rod(C.violet, 0.035, 1); g.add(sig);
  const lk = lock(C.teal, 1.6); at(lk, 0, 3.4, 0); g.add(lk);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5, 15.5), V(0, 1.6, 0)], [lt(2), V(0.5, 5.5, 16), V(0.2, 2.0, -0.8), 3], [lt(3), V(0, 5.2, 15.5), V(0, 1.8, 0), 3]]);
    const a = lt(0) + 1.2; const a1 = fly(e1, u, [A, B], a, lt(1) - 0.3, 0.1);
    const near = Math.max(0, 1 - Math.abs(e1.position.x - 0.5) / 2.5) * a1;
    eye.userData.set(V(0.5, 1.3, 2.0), e1.position.clone()); setOpacity(eye, near + 0.001); eye.visible = near > 0.05;
    label("password=hunter2", above(e1, 0.6), "code red", a1);
    label("I can read it", V(0.5, 2.2, 2.0), "tag red", win(a + 1, lt(1) + 0.4, u));
    setOpacity(tun, S(lt(1), lt(1) + 1, u) + 0.001);
    const b = lt(1) + 1.2; const a2 = fly(e2, u, [A, B], b, lt(2) - 0.4, 0.1);
    label("x9#Kq!f2…7zP", above(e2, 0.6), "code teal", a2); label("only noise", V(0.5, 2.2, 2.0), "tag dim", win(b + 0.5, lt(2) + 0.3, u));
    const c0 = lt(2) + 0.3; const ck = S(c0 + 1.6, c0 + 3.2, u);
    cert.position.copy(lineAt(V(5.6, 3.2, 0), V(-5.4, 3.2, 0.2), ck)); pop(cert, S(c0, c0 + 0.5, u) * (1 - S(lt(3) + 0.2, lt(3) + 0.6, u)));
    const sa = win(c0 + 0.5, c0 + 1.8, u, 0.3); sig.userData.set(V(3, 3.4, -6), cert.position.clone()); setOpacity(sig, sa + 0.001); sig.visible = sa > 0.05;
    label("certificate · api.shop.com", cert.position.clone().add(V(0, 0.95, 0)), "code", cert.visible ? 1 : 0);
    label("signed by a CA", V(3, 4.1, -6), "small violet", S(c0 + 0.4, c0 + 1, u));
    fx("sparkle", V(-5.4, 3.2, 0.2), u, c0 + 3.2, { size: 1.8, pal: "teal" });      // the certificate checks out
    label("identity verified ✓", V(-6.3, 2.2, 0.5), "tag teal", S(c0 + 3.2, c0 + 3.7, u) * (1 - S(lt(3) + 0.2, lt(3) + 0.6, u)));
    pop(lk, S(lt(3) + 0.3, lt(3) + 1, u)); lk.rotation.y = Math.sin(u * 0.8) * 0.3;
    label("eavesdropper", V(2.4, 0.5, 2.0), "small red", S(0.5, 1.5, u));
    keyTag("HTTPS = encryption + identity", S(lt(3) + 1.6, lt(3) + 2.4, u));
  } };
})();

// 13 · CORS: the browser wall and its guard
SC[13] = (() => {
  const g = new THREE.Group();
  g.add(at(box(7.6, 0.12, 6.0, mat(0x182632, { r: 0.85 }), 0.05), -3.3, -0.06, 0));
  [-2.0, 2.0].forEach((z) => g.add(at(box(0.3, 3.2, 2.0, mat(C.violet, { op: 0.35, e: C.violet, ei: 0.2 }), 0.04), 0.6, 1.6, z)));
  const gate = box(0.3, 3.2, 2.0, mat(C.red, { op: 0.5, e: C.red, ei: 0.3 }), 0.04); g.add(gate);
  const guard = person(C.amber, 0.9); at(guard, -0.4, 0, 1.6); g.add(guard);
  const page = box(2.4, 1.6, 0.1, glow(C.blue, 0.5), 0.05); at(page, -4.6, 1.4, 0); g.add(page);
  const sv = server(); at(sv, 5.6, 0, 0); g.add(sv);
  const term = box(2.2, 1.2, 0.12, mat(0x0d151c), 0.05); at(term, 2.4, 0.8, 3.8); g.add(term);
  const req = envelope(C.amber, 0.8), pre = envelope(C.violet, 0.7), allow = envelope(C.teal, 0.7), req2 = envelope(C.amber, 0.8), res = envelope(C.teal, 0.8), cu = envelope(C.amber, 0.7);
  g.add(req, pre, allow, req2, res, cu);
  const PG = V(-3.3, 1.5, 0), WL = V(0.1, 1.5, 0), SV = V(5.1, 1.5, 0);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6.5, 15.5), V(0, 1.2, 0.5)], [lt(3), V(1.5, 6.5, 15.5), V(1, 1.2, 1), 3]]);
    const t0 = lt(0) + 1.2, bk = S(lt(1) + 0.6, lt(1) + 1.6, u);
    req.position.copy(lineAt(PG, WL, S(t0, t0 + 1.2, u))).add(V(-bk * 3.2, 0, 0)); pop(req, S(t0 - 0.2, t0, u) * (1 - S(lt(1) + 1.8, lt(1) + 2.2, u)));
    tint(req, colLerp(C.amber, C.red, S(lt(1) + 0.3, lt(1) + 0.7, u)));
    label("GET api.other.com/data", above(req, 0.6), "code amber", req.visible ? 1 : 0);
    const blocked = win(lt(1) + 0.4, lt(2) + 0.3, u);
    fx("boom", V(-0.3, 1.5, 0), u, lt(1) + 0.35, { size: 0.8 });       // the browser blocks the cross-site request
    label("blocked by CORS policy", V(2.6, 3.4, 0), "tag red", blocked);
    const P = phases(lt(2) + 0.2, lt(3) - 0.2, 3);
    label("OPTIONS (preflight) · Origin: shop.com", above(pre, 0.6), "code violet", fly(pre, u, [WL, SV], P.t[0], P.t[0] + P.d - 0.2, 0.05));
    label("Access-Control-Allow-Origin: https://shop.com", above(allow, 0.6), "code teal", fly(allow, u, [SV, WL], P.t[1], P.t[1] + P.d - 0.2, 0.2));
    const open = S(P.t[2] - 0.2, P.t[2] + 0.3, u);
    at(gate, 0.6, 1.6 * (1 - open) + 0.001, 0); gate.scale.y = Math.max(0.001, 1 - open); tint(gate, colLerp(C.red, C.teal, open));
    tint(guard, open > 0.01 ? colLerp(C.amber, C.teal, open) : colLerp(C.amber, C.red, blocked));
    label("GET /data", above(req2, 0.6), "code amber", fly(req2, u, [PG, WL, SV], P.t[2], P.t[2] + P.d - 0.1, 0.05));
    label("200 + data", above(res, 0.6), "code teal", fly(res, u, [SV, WL, PG], lt(3) + 0.1, lt(3) + 1.2, 0.5));
    const c0 = lt(3) + 1.6;
    setOpacity(term, S(lt(3) + 0.6, lt(3) + 1.2, u) + 0.001);
    label("$ curl api.other.com/data", V(2.4, 0.8, 3.95), "code", S(lt(3) + 0.8, lt(3) + 1.3, u));
    label("no browser, no CORS", above(cu, 0.55), "code", fly(cu, u, [V(2.4, 1.6, 3.8), V(4.5, 1.8, 2), SV], c0, c0 + 1.2, 0.6));
    label("browser · shop.com", V(-3.3, 3.6, -2.6), "tag blue", S(0.4, 1.2, u)); label("api.other.com", V(5.6, 2.6, 0), "small", S(0.6, 1.4, u));
    label("page", V(-4.6, 0.25, 0.3), "small", S(0.6, 1.4, u)); label("guard", V(-0.4, -0.45, 2.2), "small amber", S(0.6, 1.4, u));
    keyTag("CORS: enforced by browsers, configured by servers", S(lt(3) + 3.0, lt(3) + 3.8, u));
  } };
})();

// 14 · Pagination: offset/limit shifts, cursor stays put
SC[14] = (() => {
  const g = new THREE.Group(); const IDS = Array.from({ length: 18 }, (_, i) => 122 - i); const SPX = 0.9;
  const cards = IDS.map(() => { const c = box(0.72, 1.6, 1.2, mat(C.blue, { e: C.blue, ei: 0.35 }), 0.06); g.add(c); return c; });
  const winB = glassBox(3.6, 2.2, 1.7, C.amber, 0.1); g.add(winB);
  const mark = box(0.12, 2.6, 0.9, glow(C.violet, 0.9), 0.03); g.add(mark);
  const sx = (slot) => -7.2 + slot * SPX;
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5, 15), V(0, 1.1, 0)], [lt(2), V(0.6, 5.2, 14.5), V(0.4, 1.2, 0), 3]]);
    const i1 = S(lt(1) + 3.4, lt(1) + 4.2, u), i2 = S(lt(2) + 3.2, lt(2) + 4.0, u); const ins = i1 + i2;
    const cursorOn = S(lt(2), lt(2) + 0.6, u); const offOn = S(lt(1) + 0.3, lt(1) + 1, u) * (1 - cursorOn);
    const slot = (i) => i - 2 + ins;
    const w0 = lerp(8, slot(IDS.indexOf(112)), cursorOn);
    cards.forEach((c, i) => {
      const s = slot(i); c.position.set(sx(s), 0.8 + (i < 2 ? (1 - clamp(s + 1)) * 1.5 : 0), 0); pop(c, clamp(s + 1) * (1 - S(15.2, 16, s)));
      const inW = s >= w0 - 0.3 && s <= w0 + 3.3; const skipped = s < 8 - 0.3 && offOn > 0.5 && u > lt(1) + 1.5;
      const dup = IDS[i] === 113 && offOn > 0.5 && i1 > 0.5;
      tint(c, dup ? C.red : inW && (offOn + cursorOn) > 0.5 ? C.amber : skipped ? 0x2a3540 : C.blue, inW ? 0.6 : 0.35);
      if (c.visible) label(String(IDS[i]), c.position.clone().add(V(0, 0.2, 0.65)), "num s", S(0.3, 1.2, u));
    });
    at(winB, sx(w0 + 1.5), 0.85, 0); setOpacity(winB, offOn + cursorOn + 0.001);
    const ms = slot(IDS.indexOf(113)) + 0.5; at(mark, sx(ms), 1.3, 0); pop(mark, cursorOn);
    label("?offset=8&limit=4", V(sx(w0 + 1.5), 2.6, 0), "code amber", offOn);
    label("DB still reads and skips 8 rows", V(sx(3.5), -0.55, 0.9), "small dim", offOn * S(lt(1) + 1.5, lt(1) + 2.2, u));
    label("a new row arrives → 113 shows up twice", V(-2, 3.7, 0), "tag red", offOn * S(lt(1) + 4.2, lt(1) + 4.8, u));
    label("?cursor=after_113&limit=4", V(sx(w0 + 1.5), 2.7, 0), "code violet", cursorOn);
    label("bookmark", V(sx(ms), 3.4, 0), "small violet", cursorOn);
    label("new rows don't move the bookmark", V(-2, 3.7, 0), "tag teal", S(lt(2) + 4.0, lt(2) + 4.6, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    screenLabel('{\n  "data": [ 112, 111, 110, 109 ],\n  "next_cursor": "after_109"\n}', 150, 240, "panel", S(lt(3) + 0.2, lt(3) + 0.9, u));
    label("newest first →", V(-6.4, 2.3, 0), "small dim", S(0.5, 1.4, u) * clamp(1 - offOn - cursorOn));
    keyTag("Paginate every list · cursors are stable and fast", S(lt(3) + 2.0, lt(3) + 2.8, u));
  } };
})();

// 15 · Filtering, sorting, searching
SC[15] = (() => {
  const g = new THREE.Group(); _s = 7;
  const ORD = Array.from({ length: 20 }, (_, i) => ({ open: [0, 3, 5, 8, 12, 14, 17].includes(i), day: 1 + Math.floor(rr() * 20) }));
  const opens = ORD.map((o, i) => (o.open ? i : -1)).filter((i) => i >= 0).sort((a, b) => ORD[b].day - ORD[a].day);
  const cubes = ORD.map((o) => { const c = cell(o.open ? C.teal : C.grey, 0.9, 0.9, 0.9, o.open ? 0.5 : 0.15); g.add(c); return c; });
  const home = (i) => V(-4.2 + (i % 5) * 1.5, 0.45, -3.4 + Math.floor(i / 5) * 1.3);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 8, 13.5), V(0, 0.4, -0.6)], [lt(2), V(0.5, 6.5, 14.5), V(0.3, 0.8, 0.4), 3]]);
    const f = S(lt(2) + 0.2, lt(2) + 1.2, u), so = S(lt(2) + 1.4, lt(2) + 2.8, u);
    ORD.forEach((o, i) => {
      const c = cubes[i]; const h = home(i);
      if (!o.open) { c.position.copy(h).add(V(0, -f * 1.2, 0)); pop(c, S(0.2 + i * 0.05, 0.6 + i * 0.05, u) * (1 - f * 0.9)); return; }
      const r = opens.indexOf(i); const dest = V(-4.8 + r * 1.6, 0.6, 2.6);
      c.position.copy(h.clone().lerp(dest, so)); c.position.y += Math.sin(so * Math.PI) * 1.2 + f * 0.3 * (1 - so); pop(c, S(0.2 + i * 0.05, 0.6 + i * 0.05, u));
      label(`Dec ${o.day}`, c.position.clone().add(V(0, 0.75, 0)), "small", so);
    });
    const parts = ["GET /orders", "?status=open", "&sort=-created_at"]; const T = [lt(1) + 0.2, lt(1) + 1.6, lt(1) + 3.2];
    const k = T.filter((t) => u >= t).length;
    label(parts.slice(0, Math.max(1, k)).join(""), V(0, 3.5, -1), "code amber", S(T[0], T[0] + 0.5, u));
    label("filter: only open", V(-5.6, 2.0, -2.2), "tag teal", S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("sort: newest first →", V(-0.5, 2.2, 2.6), "tag violet", S(lt(2) + 2.4, lt(2) + 3, u));
    label("open", V(-6.2, 0.45, -3.4), "small teal", S(0.8, 1.6, u) * (1 - so)); label("closed", V(-6.2, 0.45, -2.1), "small dim", S(0.8, 1.6, u) * (1 - f));
    label("search: ?q=lamp   ·   then paginate the result", V(0, -0.5, 2.8), "tag", S(lt(3) + 0.5, lt(3) + 1.2, u));
    keyTag("Consistent names · filter on indexed fields", S(lt(3) + 1.6, lt(3) + 2.4, u));
  } };
})();

// 16 · Versioning: /v1/ and /v2/ side by side
SC[16] = (() => {
  const g = new THREE.Group(); const sv = server(C.glass, 1.4, 2.4, 1.4); at(sv, 6, 0, 0); g.add(sv);
  const ring = (c) => new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 12, 40), glow(c, 0.9));
  const r1 = ring(C.amber), r2 = ring(C.teal); r1.rotation.y = Math.PI / 2; r2.rotation.y = Math.PI / 2; at(r1, 2.8, 1.5, -2); at(r2, 2.8, 1.5, 2); g.add(r1, r2);
  const OLD = [V(-6, 0, -3.2), V(-4.4, 0, -2.2)], NEW = [V(-6, 0, 2.2), V(-4.4, 0, 3.2)];
  const phone = (c) => { const p = new THREE.Group(); p.add(at(box(0.7, 1.3, 0.12, mat(0x2a3844), 0.08), 0, 0.65, 0)); p.add(at(box(0.6, 1.1, 0.02, glow(c, 0.5), 0), 0, 0.65, 0.07)); return p; };
  const olds = OLD.map((p) => { const o = phone(C.amber); o.position.copy(p); g.add(o); return o; }), news = NEW.map((p) => { const o = phone(C.teal); o.position.copy(p); g.add(o); return o; });
  const pk = Array.from({ length: 6 }, (_, j) => { const p = packet(j % 2 ? C.teal : C.amber, 0.36); g.add(p); return p; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1, 7, 15), V(0, 1, 0)], [lt(3), V(0, 7.5, 16), V(0, 1.3, 0), 3]]);
    const s0 = lt(1) - 0.5;
    pk.forEach((p, j) => {
      const isNew = j % 2 === 1; const st = (isNew ? lt(2) - 0.5 : s0) + Math.floor(j / 2) * 0.8;
      if (u < st) { pop(p, 0); return; }
      const c = (u - st) / 2.4; const f = c - Math.floor(c);
      const src = (isNew ? NEW : OLD)[Math.floor(c) % 2].clone().add(V(0, 1.4, 0)); const via = isNew ? V(2.8, 1.5, 2) : V(2.8, 1.5, -2);
      p.position.copy(pathAt([src, via, V(5.4, 1.5, 0)], f)); pop(p, S(0, 0.06, f) * (1 - S(0.94, 1, f)));
    });
    pop(r2, S(lt(1) + 1.2, lt(1) + 1.8, u)); pop(r1, S(lt(1) + 0.2, lt(1) + 0.8, u));
    label("/v1/", V(2.8, 2.9, -2), "code amber", S(lt(1) + 0.4, lt(1) + 1, u)); label("/v2/", V(2.8, 2.9, 2), "code teal", S(lt(1) + 1.4, lt(1) + 2, u));
    label("or a header:  API-Version: 2", V(0, 4.4, 0), "code", S(lt(1) + 3, lt(1) + 3.6, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    label("old apps", V(-5.2, 2.2, -2.7), "small amber", S(0.5, 1.3, u)); label("new apps", V(-5.2, 2.2, 2.7), "small teal", S(lt(2), lt(2) + 0.8, u));
    news.forEach((n) => pop(n, S(lt(2) - 0.6, lt(2), u)));
    label("+ phone      added → safe", V(0, 4.6, 0), "code teal", S(lt(3) + 0.3, lt(3) + 0.9, u));
    label("name → full_name      renamed → breaks v1", V(0, 3.9, 0), "code red", S(lt(3) + 1.6, lt(3) + 2.2, u));
    olds.forEach((o) => tint(o.children[1], colLerp(C.amber, C.red, win(lt(3) + 1.8, lt(3) + 3.2, u, 0.3))));
    keyTag("Version your API · never break clients", S(lt(3) + 3.8, lt(3) + 4.6, u));
  } };
})();

// 17 · Rate limiting: a turnstile with a budget
SC[17] = (() => {
  const g = new THREE.Group(); const lap = laptop(); at(lap, -6.3, 0, 0); g.add(lap);
  const ts = turnstile(); at(ts, 0, 0, 0); g.add(ts); const sv = server(); at(sv, 5.8, 0, 0); g.add(sv);
  const A = V(-5.3, 1.3, 0), M = V(-0.9, 1.3, 0), B = V(5.2, 1.3, 0); link(g, [A, B]);
  const pk = Array.from({ length: 5 }, () => { const p = packet(C.amber, 0.38); g.add(p); return p; });
  const ret = packet(C.teal, 0.45); g.add(ret);
  const marks = [1, 2, 4, 8].map(() => { const m = cell(C.violet, 0.3, 0.3, 0.3, 0.6); g.add(m); return m; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5, 14.5), V(0, 1.4, 0)], [lt(2), V(-1.5, 5, 13.5), V(-0.8, 1.4, 0), 3], [lt(3), V(0, 5.5, 14.5), V(0, 1.2, 0), 3]]);
    const t0 = lt(1) + 0.2, PER = 0.42, stop = lt(3);
    const cnt = Math.min(100, Math.round(37 + 63 * S(t0, lt(2) - 0.3, u)));
    pk.forEach((p, j) => {
      const n = Math.floor((u - t0) / PER) - j; const st = t0 + n * PER; const k = (u - st) / 1.6;
      if (n < 0 || k < 0 || k > 1 || st > stop) { pop(p, 0); return; }
      const blocked = st > lt(2) - 0.3; tint(p, blocked && k > 0.5 ? C.red : C.amber);
      p.position.copy(blocked ? (k < 0.5 ? lineAt(A, M, k * 2) : lineAt(M, A, (k - 0.5) * 2)) : lineAt(A, B, k));
      pop(p, S(0, 0.06, k) * (1 - S(0.94, 1, k)));
    });
    ts.userData.hub.rotation.y = (cnt - 37) * 0.35;
    const full = S(lt(2) - 0.4, lt(2), u);
    label(`${cnt} / 100 this minute`, V(0, 3.2, 0), "code " + (full > 0.5 ? "red" : "amber"), S(lt(1), lt(1) + 0.6, u) * (1 - S(lt(3) + 3.4, lt(3) + 3.6, u)));
    label("429 Too Many Requests · Retry-After: 30", V(-3, 2.4, 0.5), "code red", win(lt(2) + 0.6, lt(3) + 0.2, u));
    const X = [-5.6, -4.6, -3.1, -0.6]; const tm = evenly(lt(3) + 0.3, lt(3) + 2.6, 4);
    marks.forEach((m, i) => { at(m, X[i], 0.2, 2.2); pop(m, S(tm[i], tm[i] + 0.3, u)); });
    ["wait 1s", "2s", "4s", "8s"].forEach((s, i) => label(s, V(X[i], -0.35, 2.4), "small violet", S(tm[i], tm[i] + 0.3, u)));
    label("0 / 100 · new minute", V(0, 3.2, 0), "code teal", S(lt(3) + 3.6, lt(3) + 3.9, u));
    label("200 OK", above(ret, 0.55), "code teal", fly(ret, u, [A, B], lt(3) + 3.8, lt(3) + 5, 0.5));
    label("budget: 100 requests / minute", V(0, 4.3, 0), "tag", win(lt(1) + 1.2, lt(2) + 0.3, u));
    keyTag("429 + Retry-After · back off exponentially", S(lt(3) + 1.8, lt(3) + 2.6, u));
  } };
})();

// 18 · REST vs GraphQL vs gRPC: three lanes
SC[18] = (() => {
  const g = new THREE.Group(); const Z = [3.6, 0, -3.6]; const lanes = Z.map(() => { const l = new THREE.Group(); g.add(l); return l; });
  Z.forEach((z, i) => {
    const c = i === 2 ? server(C.violet, 0.9, 1.4, 0.9) : laptop(C.blue, 0.75); at(c, -6, 0, z); lanes[i].add(c);
    const s = server(C.glass, 1.0, 1.6, 1.0); at(s, 5.6, 0, z); lanes[i].add(s);
    link(lanes[i], [V(-5.2, 1.0, z), V(5.0, 1.0, z)], i === 2 ? C.violet : C.glass, i === 2 ? 0.45 : 0.25, i === 2 ? 0.14 : 0.05);
  });
  const cache = glassBox(1.2, 1.0, 1.0, C.teal, 0.12); at(cache, 0, 2.3, Z[0]); lanes[0].add(cache);
  const rq = envelope(C.amber, 0.7), big = envelope(C.blue, 1.15); lanes[0].add(rq, big);
  const FIELDS = ["id", "name", "email", "orders", "avatar", "address"];
  const fc = FIELDS.map((f, i) => { const c = cell(C.blue, 0.6, 0.6, 0.6, 0.4); at(c, 2.3 + (i % 3) * 1.1, 0.35, Z[1] - 0.45 + Math.floor(i / 3) * 0.9); lanes[1].add(c); return c; });
  const q = envelope(C.amber, 0.7), small = envelope(C.teal, 0.7); lanes[1].add(q, small);
  const bits = Array.from({ length: 14 }, (_, j) => { const p = box(0.16, 0.16, 0.16, glow(j % 2 ? C.teal : C.violet, 1.2), 0.02); lanes[2].add(p); return p; });
  return { group: g, update(u, lt) {
    const end = lt(4);
    const focus = u < lt(1) ? -1 : u < lt(2) ? 0 : u < lt(3) ? 1 : 2;
    camKeys(u, [[0, V(0, 15.5, 14.5), V(0, 0, 0.0)], [lt(1), V(-0.6, 13.5, 14), V(0, 0, 1.8), 2.5], [lt(2), V(0.6, 13.5, 12.8), V(0, 0, 0.6), 2.5], [lt(3), V(0, 13.5, 11.5), V(0, 0, -0.4), 2.5], [end - 4.2, V(0, 15.5, 14.5), V(0, 0, 0.0), 2.5]], 0.6);
    const wide = S(end - 4.2, end - 2.5, u);
    const al = (i) => (focus < 0 || wide > 0.5 || focus === i ? 1 : 0.2);
    lanes.forEach((l, i) => setOpacity(l, al(i) === 1 ? 1 : 0.35));
    ["REST", "GraphQL", "gRPC"].forEach((s, i) => label(s, V(-6, 0.3, Z[i] + 1.2), "tag " + ["blue", "teal", "violet"][i], S(0.6 + i * 0.4, 1.2 + i * 0.4, u) * al(i)));
    const r0 = lt(1) + 0.3;
    label("GET /users/42", above(rq, 0.55), "code amber", fly(rq, u, [V(-5, 1.0, Z[0]), V(5, 1.0, Z[0])], r0, r0 + 1.1, 0.05));
    const bp = fly(big, u, [V(5, 1.0, Z[0]), V(0, 2.3, Z[0]), V(-5, 1.0, Z[0])], r0 + 1.4, r0 + 2.8, 0.6);
    label("the whole user, every field", above(big, 0.75), "code blue", bp);
    setOpacity(cache, S(r0 + 1.8, r0 + 2.3, u) * al(0) + 0.001); label("cached", V(0, 3.15, Z[0]), "small teal", S(r0 + 2, r0 + 2.5, u) * al(0));
    const q0 = lt(2) + 0.3;
    label("POST /graphql  { user(id: 42) { name orders } }", above(q, 0.55), "code amber", fly(q, u, [V(-5, 1.0, Z[1]), V(2.4, 1.0, Z[1])], q0, q0 + 1.4, 0.05));
    const pick = S(q0 + 1.7, q0 + 2.4, u);
    fc.forEach((c, i) => { const chosen = i === 1 || i === 3; tint(c, colLerp(C.blue, chosen ? C.teal : 0x2a3540, pick)); c.position.y = 0.35 + (chosen ? pick * 0.9 : 0); });
    FIELDS.forEach((f, i) => label(f, fc[i].position.clone().add(i < 3 ? V(0, 0.5, 0) : V(0, -0.35, 0.55)), "small", S(lt(2), lt(2) + 0.6, u) * al(1)));
    label("{ name, orders }", above(small, 0.55), "code teal", fly(small, u, [V(3, 1.4, Z[1]), V(-5, 1.0, Z[1])], q0 + 2.6, q0 + 3.8, 0.8));
    bits.forEach((b, j) => { const dir = j % 2; const f = ((u * 0.9 + j * 0.137) % 1); const x = dir ? lerp(5, -5.2, f) : lerp(-5.2, 5, f); at(b, x, 1.0 + (dir ? -0.05 : 0.05), Z[2] + (dir ? -0.06 : 0.06)); pop(b, S(lt(3), lt(3) + 0.5, u)); });
    label("UserService.GetUser(42)", V(0, 1.9, Z[2] - 0.6), "code violet", S(lt(3) + 0.3, lt(3) + 0.9, u) * al(2));
    label("protobuf · binary · HTTP/2", V(0, 0.2, Z[2] + 1.0), "small violet", S(lt(3) + 0.9, lt(3) + 1.5, u) * al(2));
    keyTag("REST: cacheable · GraphQL: pick fields · gRPC: fast", S(end - 3.4, end - 2.6, u));
  } };
})();

// 19 · Webhooks and real-time
SC[19] = (() => {
  const g = new THREE.Group(); const you = server(C.blue); at(you, -5.8, 0, 0); g.add(you); const prov = server(C.violet); at(prov, 5.8, 0, 0); g.add(prov);
  const A = V(-5.1, 1.3, 0), B = V(5.1, 1.3, 0); const main = link(g, [A, B]);
  const ws = link(g, [V(-5.1, 2.7, -0.6), V(5.1, 2.7, -0.6)], C.violet, 0.4, 0.09), sse = link(g, [V(-5.1, 0.5, 0.6), V(5.1, 0.5, 0.6)], C.teal, 0.4, 0.09);
  const polls = [0, 1, 2, 3].map(() => { const p = packet(C.grey, 0.36); g.add(p); return p; });
  const hook = envelope(C.teal, 1.1); g.add(hook);
  const wsb = Array.from({ length: 8 }, () => { const p = packet(C.violet, 0.26); g.add(p); return p; });
  const sseb = Array.from({ length: 4 }, () => { const p = packet(C.teal, 0.26); g.add(p); return p; });
  const h2 = envelope(C.teal, 0.9), h3 = envelope(C.teal, 0.9); g.add(h2, h3);
  const gate = glassBox(0.3, 2.4, 2.0, C.amber, 0.12); at(gate, -3.6, 1.2, 0); g.add(gate);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5, 15), V(0, 1.5, 0)], [lt(2), V(1, 5.5, 14.5), V(0, 1.6, 0), 3], [lt(3), V(-1.5, 5, 14), V(-1, 1.4, 0), 3]]);
    const t0 = 0.8, PER = 0.6;
    polls.forEach((p, j) => {
      const n = Math.floor((u - t0) / PER) - j; const st = t0 + n * PER; const k = (u - st) / 1.6;
      if (n < 0 || k < 0 || k > 1 || st > lt(1) - 0.3) { pop(p, 0); return; }
      p.position.copy(k < 0.5 ? lineAt(A, B, k * 2) : lineAt(B, A, (k - 0.5) * 2)); pop(p, 1);
      label(k < 0.5 ? "done yet?" : "pending", above(p, k < 0.5 ? 0.45 : -0.5), "small", 1);
    });
    label("polling: mostly wasted calls", V(0, 3.6, 0), "tag red", win(lt(0) + 2, lt(1), u));
    const h0 = lt(1) + 1.2;
    label("POST you.com/webhooks · payment.succeeded", above(hook, 0.7), "code teal", fly(hook, u, [B, V(0, 2.0, 0), A], h0, h0 + 1.8, 0.8));
    label("the server calls you", V(0, 3.6, 0), "tag teal", win(h0, lt(2), u));
    fx("zap", B, u, h0 + 1.3, { to: A });                                   // the provider pushes to your URL
    setOpacity(main, 1 - S(lt(2), lt(2) + 0.5, u) * 0.8 + S(lt(3), lt(3) + 0.5, u) * 0.8);
    const rt = S(lt(2), lt(2) + 0.6, u) * (1 - S(lt(3), lt(3) + 0.5, u)); setOpacity(ws, rt + 0.001); setOpacity(sse, rt + 0.001);
    wsb.forEach((p, j) => { const dir = j % 2; const f = (u * 0.5 + j * 0.25) % 1; at(p, dir ? lerp(5, -5, f) : lerp(-5, 5, f), 2.7, -0.6); pop(p, rt); });
    sseb.forEach((p, j) => { const f = (u * 0.4 + j * 0.25) % 1; at(p, lerp(5, -5, f), 0.5, 0.6); pop(p, rt); });
    label("WebSocket · two-way", V(0, 3.5, -0.6), "code violet", rt); label("Server-Sent Events · server → you", V(0, -0.35, 0.6), "code teal", rt);
    setOpacity(gate, S(lt(3), lt(3) + 0.5, u) + 0.001);
    const v0 = lt(3) + 0.4;
    label("evt_9 · signature ✓", above(h2, 0.6), "code teal", fly(h2, u, [B, V(-3.2, 1.4, 0)], v0, v0 + 1.4, 0.6));
    const d = fly(h3, u, [B, V(-3.2, 1.4, 0)], v0 + 1.8, v0 + 3.0, 0.8); tint(h3, colLerp(C.teal, C.grey, S(v0 + 3, v0 + 3.3, u)));
    label("evt_9 again → already handled, skip", above(h3, 0.6), "code", d);
    label("your app", V(-5.8, -0.5, 0.8), "small", S(0.5, 1.5, u)); label("payments provider", V(5.8, -0.5, 0.8), "small violet", S(0.5, 1.5, u));
    keyTag("Verify the signature · expect duplicates", S(lt(3) + 3.6, lt(3) + 4.4, u));
  } };
})();

// 20 · Documentation and error design
SC[20] = (() => {
  const g = new THREE.Group();
  const OUT = [["docs", C.blue, V(3.6, 3.7, 0)], ["client SDKs", C.violet, V(3.6, 2.0, 0)], ["tests", C.teal, V(3.6, 0.3, 0)]];
  const outs = OUT.map(([, c, p]) => { const o = new THREE.Group(); for (let i = 0; i < 3; i++) o.add(at(cell(c, 0.6, 0.6, 0.6, 0.45), (i - 1) * 0.8, 0, 0)); o.position.copy(p); g.add(o); return o; });
  const ars = OUT.map(([, c, p]) => { const a = arrow(c, 0.05, 0.8); a.userData.set(V(-2.4, 2.0, 0), p.clone().add(V(-1.4, 0, 0))); g.add(a); return a; });
  const lap = laptop(); at(lap, -5.6, 0, 0.5); g.add(lap); const sv = server(); at(sv, 5.6, 0, 0); g.add(sv);
  const err = envelope(C.red, 1.0); g.add(err);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 4.5, 15), V(0, 2, 0)], [lt(2), V(0.5, 4.5, 15), V(0.2, 2, 0), 3]]);
    const A = 1 - S(lt(2) - 0.3, lt(2) + 0.3, u), B = S(lt(2), lt(2) + 0.6, u);
    screenLabel("openapi: 3.1.0\npaths:\n  /users/{id}:\n    get:\n      responses:\n        200: User\n        404: Error", 200, 300, "panel", S(lt(1) + 0.2, lt(1) + 0.8, u) * A);
    const T = evenly(lt(1) + 1.6, lt(2) - 1.2, 3);
    outs.forEach((o, i) => pop(o, S(T[i] + 0.3, T[i] + 0.8, u) * A));
    ars.forEach((a, i) => { const k = S(T[i], T[i] + 0.5, u) * A; setOpacity(a, k + 0.001); a.visible = k > 0.02; });
    OUT.forEach(([s, , p], i) => label(s, p.clone().add(V(0, 0.7, 0)), "small", S(T[i] + 0.4, T[i] + 0.9, u) * A));
    label("one spec, many outputs", V(3.6, 4.8, 0), "tag violet", S(T[2] + 0.4, T[2] + 1, u) * A);
    label("unclear API → unused API", V(0, 3.2, 0), "tag red", win(lt(0) + 1.5, lt(1) + 0.2, u));
    pop(lap, B); pop(sv, B);
    const ea = fly(err, u, [V(5, 1.3, 0), V(0, 2.2, 0.5), V(-4.8, 1.3, 0.5)], lt(2) + 0.3, lt(2) + 1.6, 30);
    label("402", above(err, 0.6), "code red", ea * B);
    screenLabel('{\n  "code": "card_declined",\n  "message": "Your card was declined.",\n  "details": { "reason": "insufficient_funds" }\n}', 520, 250, "panel", S(lt(2) + 1.2, lt(2) + 1.8, u));
    const R = [["machine-readable", 1], ["human-readable", 2], ["what to fix", 3]]; const TR = evenly(lt(2) + 1.8, lt(3) - 0.4, 3);
    R.forEach(([s, ln], i) => screenLabel("← " + s, 1340, 250 + 22 + ln * 37.5, "small " + ["teal", "blue", "amber"][i], S(TR[i], TR[i] + 0.4, u)));
    label("the same shape on every endpoint", V(0, -0.2, 1), "tag teal", S(lt(3), lt(3) + 0.6, u));
    keyTag("One error shape · say what to fix", S(lt(3) + 2, lt(3) + 2.8, u));
  } };
})();

// 21 · Close: all twenty, named
SC[21] = (() => {
  const g = new THREE.Group(); const blocks = [];
  for (let i = 0; i < 20; i++) { const c = i % 5, r = Math.floor(i / 5); const b = cell([C.teal, C.violet, C.amber, C.blue][r], 1.5, 0.6, 1.5, 0.5); at(b, (c - 2) * 3.9, 0.3, (r - 1.5) * 2.5); g.add(b); blocks.push(b); }
  return { group: g, update(u, lt) {
    blocks.forEach((b, i) => { const k = S(0.2 + i * 0.12, 0.8 + i * 0.12, u); pop(b, k); b.position.y = 0.3 + Math.sin(u * 1.3 + i) * 0.05; });
    camKeys(u, [[0, V(0, 13.5, 16.5), V(0, 0, 0.2)], [lt(1), V(0, 13.5, 16.5), V(0, 0, 0.2), 5]], 0.5);
    blocks.forEach((b, i) => label(SHORT[i], b.position.clone().add(V(0, 0.75, 0.3)), "tag " + ["teal", "violet", "amber", "blue"][Math.floor(i / 5)], S(0.3 + i * 0.12, 0.9 + i * 0.12, u)));
  } };
})();

export { SC, NAMES, SHORT, laptop, envelope, lock, person, bookTower, turnstile, link, fly, above, evenly, phases, REQ, RES, _s };
// original film titles:
// const TITLES = [{ k: "Film 4 of 7 · APIs", t: "20 concepts" }, ...NAMES.map((t, i) => ({ k: `APIs · Concept ${i + 1}`, t, i: i + 1 })), { k: "APIs", t: "Recap" }];
// run({ SC, TITLES, total: 20, endTitle: "20 API concepts", endSub: "One request, end to end: from the client's call to the server's answer.", endFoot: "Study guide · Film 4 of 7 · APIs" });
