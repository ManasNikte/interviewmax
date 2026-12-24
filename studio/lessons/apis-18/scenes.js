// Lesson video apis-18 · REST vs GraphQL vs gRPC. Beat 1 reuses the film's three-lanes scene; beats 2-5 cover over-/
// under-fetching (7 REST calls vs 1 query), field selection (the code problem's projection), GraphQL's N+1 / caching /
// cost limits, and gRPC (proto, HTTP/2, streaming, gRPC-Web) plus choosing by client. Pure functions of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, mat, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, rod, cell, server, dbCyl, packet, tube, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, person, fly, above } from "../../kits/apis/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const CAM = (u, pos = V(0, 6.0, 16), look = V(0, 1.3, 0)) => camKeys(u, [[0, pos, look]], 0.5);
const phone = (c) => { const p = new THREE.Group(); p.add(at(box(0.9, 1.7, 0.14, mat(0x2a3844), 0.08), 0, 0.85, 0)); p.add(at(box(0.78, 1.44, 0.02, glow(c, 0.5), 0), 0, 0.85, 0.08)); return p; };
const grow = (r, a, b, k) => { r.userData.set(a, a.clone().lerp(b, Math.max(0.01, k))); r.visible = k > 0.01; };

// 2 · Over- and under-fetching: 7 REST round trips vs 1 GraphQL query
const B2 = (() => {
  const g = new THREE.Group();
  const ph = phone(C.blue); at(ph, 0.4, 0, 0.6); g.add(ph);
  const sv = server(); at(sv, 7.0, 0, 0.2); g.add(sv);
  const P = V(0.9, 1.6, 0.6), SV = V(6.6, 1.6, 0.2);
  const reqs = Array.from({ length: 7 }, () => { const e = envelope(C.amber, 0.5); g.add(e); return e; });
  const gq = envelope(C.violet, 0.7), gr = envelope(C.teal, 0.7); g.add(gq, gr);
  const RQ = ["GET /users/1", "GET /users/1/orders?last=5", "GET /orders/31/items", "GET /orders/32/items", "GET /orders/33/items", "GET /orders/34/items", "GET /orders/35/items"];
  return { group: g, update(u, lt) {
    CAM(u, V(1.6, 6.0, 16), V(1.6, 1.6, 0.4));
    pop(ph, S(0.3, 0.9, u)); pop(sv, S(0.4, 1.0, u));
    label("user · 5 orders · their items", V(0.4, -0.7, 1.0), "small", S(lt(0) + 2.0, lt(0) + 2.6, u));
    // line 1: 7 trips
    const t0 = lt(1) + 0.3, d = (lt(1) + 6.2 - t0) / 7;
    let n = 0;
    reqs.forEach((e, i) => { const s = t0 + i * d; if (u > s + d * 0.9) n = i + 1; label(RQ[i], above(e, 0.5), "code amber", fly(e, u, [P, V(3.8, 2.4 - (i % 2) * 0.6, 0.6), SV], s, s + d * 0.8, 0.05)); });
    label(`round trips: ${n}`, V(3.8, 4.0, 0.4), "tag " + (n >= 7 ? "red" : "amber"), S(t0, t0 + 0.4, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    // line 2: over-fetching
    panel('GET /users/1  →\n{ "id": 1, "name": "Ada", "email": …,\n  "phone": …, "address": {…}, "prefs": {…},\n  "created_at": …, "avatar": …, … 20 fields }', S(lt(1) + 6.8, lt(1) + 7.4, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "amber");
    label("screen needs: name, avatar", V(3.8, 3.2, 0.4), "tag red", S(lt(1) + 7.8, lt(1) + 8.4, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    // line 3: one query
    panel("query {\n  user(id: 1) {\n    name avatar\n    orders(last: 5) { id items { name } }\n  }\n}", S(lt(2) - 0.1, lt(2) + 0.5, u), "violet");
    const q0 = lt(2) + 0.8;
    label("POST /graphql", above(gq, 0.55), "code violet", fly(gq, u, [P, V(3.8, 2.4, 0.6), SV], q0, q0 + 1.4, 0.1));
    label("exactly that shape", above(gr, 0.55), "code teal", fly(gr, u, [SV, V(3.8, 2.4, 0.6), P], q0 + 1.8, q0 + 3.2, 1.0));
    fx("sparkle", P, u, q0 + 3.2, { pal: "teal", size: 1.1 });
    label("round trips: 1", V(3.8, 4.0, 0.4), "tag teal", S(q0 + 3.2, q0 + 3.8, u));
    keyTag("7 calls → 1 query", S(q0 + 3.6, q0 + 4.4, u), "violet");
  } };
})();

// 3 · Selecting fields: { name posts { title } }, aliases, missing → null
const B3 = (() => {
  const g = new THREE.Group();
  const F = [["id", -5.6], ["name", -4.1], ["email", -2.4], ["address", -0.6], ["posts", 1.3]];
  const fc = F.map(([t, x]) => { const c = cell(C.blue, 1.4, 0.55, 0.5, 0.35); at(c, x, 3.2, 0); g.add(c); return c; });
  const root = cell(C.violet, 1.6, 0.6, 0.5, 0.4); at(root, -2.2, 4.6, 0); g.add(root);
  const POSTS = [["Engines", 0.2], ["Notes", 2.6]];
  const pc = POSTS.map(([t, x]) => { const c = cell(C.blue, 1.8, 0.55, 0.5, 0.35); at(c, x, 1.8, 0); g.add(c); return c; });
  const sub = POSTS.flatMap(([t, x]) => [["id", x - 0.6], ["title", x + 0.6]].map(([f, xx]) => { const c = cell(C.blue, 1.0, 0.45, 0.4, 0.3); at(c, xx, 0.8, 0); g.add(c); return { c, f }; }));
  const nick = cell(C.red, 1.6, 0.55, 0.5, 0.35); at(nick, -4.6, 1.6, 0); g.add(nick);
  const edges = [...F.map(() => rod(C.dim, 0.025)), ...POSTS.map(() => rod(C.dim, 0.025))]; edges.forEach((e) => g.add(e));
  return { group: g, update(u, lt) {
    CAM(u, V(0, 5.6, 16), V(0, 2.2, 0));
    const a0 = S(lt(0) + 0.6, lt(0) + 1.4, u);
    pop(root, a0); label("user", V(-2.2, 4.6, 0.35), "code", a0);
    F.forEach(([t, x], i) => { pop(fc[i], a0); grow(edges[i], V(-2.2, 4.3, 0), V(x, 3.5, 0), a0); });
    POSTS.forEach(([t, x], i) => { pop(pc[i], a0); grow(edges[F.length + i], V(1.3, 2.9, 0), V(x, 2.1, 0), a0); });
    sub.forEach((s) => pop(s.c, a0));
    const sel = S(lt(0) + 2.4, lt(0) + 3.2, u), each = S(lt(0) + 5.0, lt(0) + 6.2, u);
    F.forEach(([t, x], i) => { const on = t === "name" || t === "posts"; tint(fc[i], colLerp(C.blue, on ? C.teal : C.dim, sel)); label(t === "name" && S(lt(1) + 1.0, lt(1) + 1.6, u) > 0.5 ? "author: name" : t, V(x, 3.2, 0.35), "code", a0 * (on ? 1 : 1 - 0.5 * sel)); });
    POSTS.forEach(([t, x], i) => { tint(pc[i], colLerp(C.blue, C.teal, each)); label(`post: ${t}`, V(x, 1.8, 0.35), "small ink", a0); });
    sub.forEach((s) => { tint(s.c, colLerp(C.blue, s.f === "title" ? C.teal : C.dim, each)); label(s.f, s.c.position.clone().add(V(0, 0, 0.3)), "small ink", a0); });
    label("{ name posts { title } }", V(5.8, 4.6, 0), "code violet", S(lt(0) + 1.6, lt(0) + 2.2, u));
    label('→ { "name": "Ada", "posts": [', V(5.0, 3.6, 0), "code teal", S(lt(0) + 3.4, lt(0) + 4.0, u) * (1 - S(lt(1) + 0.8, lt(1) + 1.2, u)));
    label('{ "title": "Engines" }, { "title": "Notes" } ] }', V(4.6, 2.9, 0), "code teal", S(lt(0) + 5.6, lt(0) + 6.2, u) * (1 - S(lt(1) + 0.8, lt(1) + 1.2, u)));
    fx("sparkle", V(1.4, 1.0, 0.3), u, lt(0) + 6.0, { pal: "teal", size: 1.3 });
    label("{ author: name }", V(5.8, 3.6, 0), "code violet", S(lt(1) + 1.2, lt(1) + 1.8, u));
    label('→ { "author": "Ada" }', V(5.8, 2.9, 0), "code teal", S(lt(1) + 2.2, lt(1) + 2.8, u));
    // line 3: missing → null; scalars copied
    pop(nick, S(lt(2) + 0.2, lt(2) + 0.7, u)); label("nickname?", V(-4.6, 1.6, 0.35), "code red", S(lt(2) + 0.2, lt(2) + 0.7, u));
    label('{ nickname } → { "nickname": null }', V(-4.0, 0.6, 0.4), "code amber", S(lt(2) + 1.0, lt(2) + 1.6, u));
    label("lists: per element · null → null · values copied", V(0, -0.4, 0.4), "tag", S(lt(2) + 3.0, lt(2) + 3.6, u));
    keyTag("Exactly the selected keys", S(lt(0) + 6.6, lt(0) + 7.4, u), "teal");
  } };
})();

// 4 · GraphQL's costs: N+1 → DataLoader; caching; cost limits
const B4 = (() => {
  const g = new THREE.Group();
  const users = Array.from({ length: 10 }, (_, i) => { const c = cell(C.blue, 0.5, 0.5, 0.5, 0.4); at(c, -5.4 + (i % 5) * 0.7, 2.8 - Math.floor(i / 5) * 0.8, 0); g.add(c); return c; });
  const db = dbCyl(C.violet, 0.8, 1.4); at(db, 3.4, 0, 0); g.add(db);
  const q = Array.from({ length: 11 }, () => { const p = packet(C.amber, 0.26); g.add(p); return p; });
  const batch = packet(C.teal, 0.42); g.add(batch);
  const cdn = glassBox(1.0, 2.6, 2.0, C.blue, 0.14); at(cdn, 6.0, 1.3, 2.6); g.add(cdn);
  const DB = V(3.4, 1.0, 0);
  return { group: g, update(u, lt) {
    CAM(u, V(0.6, 6.0, 16), V(0.6, 1.6, 0.6));
    const part = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u) * 0.6;
    users.forEach((c, i) => pop(c, S(lt(0) + 1.2 + i * 0.06, lt(0) + 1.6 + i * 0.06, u) * part));
    pop(db, S(0.4, 1.0, u)); label("database", V(3.4, -0.5, 0.8), "small", S(0.5, 1.2, u));
    label("users { posts { title } }", V(-4.0, 4.2, 0), "code violet", S(lt(0) + 1.0, lt(0) + 1.6, u) * part);
    // line 1: 1 + 10 queries
    const t0 = lt(0) + 2.6; let n = 0;
    q.forEach((p, i) => {
      const s = t0 + (i === 0 ? 0 : 1.0 + (i - 1) * 0.32); if (u > s + 0.6) n = i + 1;
      const from = i === 0 ? V(-3.6, 2.4, 0) : users[i - 1].position.clone();
      const k = (u - s) / 0.6; if (k < 0 || k > 1 || u > lt(1) + 0.4) { pop(p, 0); return; }
      p.position.copy(from.clone().lerp(DB, k)); pop(p, 1);
    });
    label(`queries: ${n}`, V(0, 4.2, 0), "tag " + (n > 1 ? "red" : "amber"), S(t0, t0 + 0.4, u) * (1 - S(lt(1) + 2.4, lt(1) + 2.8, u)));
    // line 2: DataLoader → 1 batched query
    const b0 = lt(1) + 0.4;
    users.forEach((c, i) => tint(c, colLerp(C.blue, C.teal, S(b0 - 0.4, b0, u))));
    label("WHERE user_id IN (1 … 10)", above(batch, 0.5), "code teal", fly(batch, u, [V(-3.6, 2.4, 0), V(0, 2.8, 0), DB], b0, b0 + 1.4, 0.4));
    fx("spark", DB, u, b0 + 1.4, { pal: "holy", size: 1.1 });
    label("queries: 2 (users + one batch)", V(0, 4.2, 0), "tag teal", S(lt(1) + 2.6, lt(1) + 3.2, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    // line 3: caching + limits
    setOpacity(cdn, S(lt(2) + 0.2, lt(2) + 0.8, u) + 0.001); label("CDN", V(6.0, 3.0, 2.6), "small", S(lt(2) + 0.2, lt(2) + 0.8, u));
    label("POST /graphql · body varies → miss", V(3.0, 4.2, 2.6), "code red", S(lt(2) + 1.6, lt(2) + 2.2, u) * (1 - S(lt(2) + 4.0, lt(2) + 4.4, u)));
    label("GET /graphql?id=q_7f3 (persisted) → cacheable", V(3.0, 4.2, 2.6), "code teal", S(lt(2) + 4.4, lt(2) + 5.0, u));
    label("depth > 10 or cost > 1000 → rejected", V(-2.6, -0.8, 1.4), "tag amber", S(lt(2) + 6.4, lt(2) + 7.0, u));
    keyTag("Batch resolvers (DataLoader)", S(lt(1) + 1.6, lt(1) + 2.4, u), "teal");
  } };
})();

// 5 · gRPC: proto contract, HTTP/2 multiplexing + streaming, gRPC-Web; then choose by client
const B5 = (() => {
  const g = new THREE.Group();
  const a = server(C.teal, 1.0, 1.6, 1.0), b = server(C.violet, 1.0, 1.6, 1.0); at(a, 0.6, 0, 0); at(b, 6.6, 0, 0); g.add(a, b);
  const pipe = tube([V(1.2, 1.0, 0), V(6.0, 1.0, 0)], 0.42, C.glass, { op: 0.18, ei: 0.2 }); g.add(pipe);
  const pk = Array.from({ length: 8 }, (_, i) => { const p = packet(i % 2 ? C.violet : C.teal, 0.22); g.add(p); return p; });
  const jsonBar = cell(C.amber, 1, 0.35, 0.35, 0.4), pbBar = cell(C.teal, 1, 0.35, 0.35, 0.5); g.add(jsonBar, pbBar);
  const br = laptop(C.blue, 0.7); at(br, -4.8, 0, 3.0); g.add(br);
  const proxy = glassBox(0.9, 1.4, 1.2, C.amber, 0.14); at(proxy, -1.6, 0.7, 3.0); g.add(proxy);
  const CL = [["partners", -5.2, 4.2, "REST", C.amber], ["web + TV apps", -5.2, 2.6, "GraphQL (edge)", C.violet], ["40 internal services", -5.2, 1.0, "gRPC", C.teal]];
  const lanes = CL.map(([, , y, , c]) => { const r = rod(c, 0.05); g.add(r); return r; });
  return { group: g, update(u, lt) {
    CAM(u, V(1.4, 6.0, 16), V(1.4, 1.6, 0.6));
    const pA = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    pop(a, S(0.3, 0.9, u) * pA); pop(b, S(0.4, 1.0, u) * pA); setOpacity(pipe, S(lt(0) + 4.0, lt(0) + 4.6, u) * pA + 0.001);
    label("playback", V(0.6, -0.5, 0.6), "small", S(0.5, 1.2, u) * pA); label("catalog", V(6.6, -0.5, 0.6), "small", S(0.5, 1.2, u) * pA);
    panel("service Catalog {\n  rpc GetVideo (VideoId) returns (Video);\n  rpc Watch (stream Event) returns (stream Event);\n}\nmessage Video { int32 id = 1; string title = 2; }", S(lt(0) + 0.8, lt(0) + 1.4, u) * (1 - S(lt(0) + 6.4, lt(0) + 6.9, u)), "teal");
    // line 1: multiplexed, both directions; size
    pk.forEach((p, i) => { const s = lt(0) + 4.6 + i * 0.35, k = ((u - s) / 1.6) % 1; const fw = i % 2 === 0; if (u < s || u > lt(2) - 0.3) { pop(p, 0); return; }
      p.position.set(lerp(fw ? 1.3 : 5.9, fw ? 5.9 : 1.3, k), 1.0 + ((i % 4) - 1.5) * 0.18, ((i % 3) - 1) * 0.18); pop(p, 1); });
    label("one HTTP/2 connection · many calls · streams both ways", V(3.6, 2.4, 0), "tag teal", S(lt(0) + 5.4, lt(0) + 6.0, u) * pA);
    const sz = S(lt(0) + 7.0, lt(0) + 7.8, u) * pA;
    jsonBar.scale.set(Math.max(0.01, 27 * 0.16 * sz), 1, 1); jsonBar.position.set(2.0 + 27 * 0.08 * sz, 3.6, 0); jsonBar.visible = sz > 0.01;
    pbBar.scale.set(Math.max(0.01, 11 * 0.16 * sz), 1, 1); pbBar.position.set(2.0 + 11 * 0.08 * sz, 3.1, 0); pbBar.visible = sz > 0.01;
    label('JSON {"id":42,"title":"Engines"}: 27 bytes', V(4.6, 4.1, 0), "small amber", sz);
    label("protobuf: 11 bytes", V(4.6, 2.85, 0.3), "small teal", sz * 0);
    label("protobuf: 11 bytes", V(5.6, 3.1, 0.3), "small teal", sz);
    // line 2: browsers need gRPC-Web via a proxy
    const w0 = lt(1) + 0.1; pop(br, S(w0, w0 + 0.5, u) * pA); setOpacity(proxy, S(w0 + 1.2, w0 + 1.8, u) * pA + 0.001);
    label("browser", V(-4.8, -0.5, 3.6), "small", S(w0, w0 + 0.5, u) * pA);
    label("native gRPC ✗", V(-4.8, 2.4, 3.0), "tag red", S(w0 + 0.3, w0 + 0.8, u) * (1 - S(w0 + 1.6, w0 + 2.0, u)) * pA);
    label("gRPC-Web → proxy (Envoy) → gRPC ✓", V(-1.6, 2.4, 3.0), "tag teal", S(w0 + 1.8, w0 + 2.4, u) * pA);
    fx("zap", V(-4.4, 1.0, 3.0), u, w0 + 2.2, { to: V(0.6, 1.0, 0), pal: "teal" });
    // line 3: choose by client
    CL.forEach(([who, x, y, style, c], i) => {
      const k = S(lt(2) + 0.8 + i * 1.6, lt(2) + 1.4 + i * 1.6, u);
      label(who, V(x, y, 0), "tag", k); grow(lanes[i], V(x + 1.8, y, 0), V(x + 6.6, y, 0), k); label(style, V(x + 8.0, y, 0), "code", k);
    });
    keyTag("Choose by who calls you", S(lt(2) + 5.6, lt(2) + 6.4, u), "teal");
  } };
})();

lessonRun({
  course: "APIs", n: 18, title: "REST vs GraphQL vs gRPC", color: C.teal,
  takeaway: "REST for partners, GraphQL for many-screen apps, gRPC inside: pick by who calls you.",
  beats: [
    { t: "Three styles", scene: FILM[18] },
    { t: "Over- and under-fetching", scene: B2 },
    { t: "Selecting fields", scene: B3 },
    { t: "GraphQL's costs", scene: B4 },
    { t: "gRPC, and choosing", scene: B5 },
  ],
});
