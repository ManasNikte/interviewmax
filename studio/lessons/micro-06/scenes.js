// Lesson video micro-06 · API gateway. Beat 1 reuses the film's scene 6; beats 2-4 cover route matching with 404/405
// (the code problem), aggregation with graceful degradation (200/206/503), and BFFs + what stays out of the gateway.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, glassBox, cell, box, mat, glow, at, pop, tint, colLerp, setOpacity, arrow, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, stream, pool, orb, link, gate, arc } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · Matching routes: method + segments, ':' captures, query string dropped, first match wins, 404 vs 405
const B2 = (() => {
  const g = new THREE.Group();
  const X = [6.0, 8.0, 10.0, 12.0];                               // method, seg 1, seg 2, query
  const pat = X.slice(0, 3).map((x, i) => { const c = cell(C.violet, 1.7, 0.5, 1.0, 0.45); at(c, x, 0.25, -1.2); g.add(c); return c; });
  const req = X.map((x, i) => { const c = cell(C.amber, 1.7, 0.5, 1.0, 0.45); at(c, x, 0.25, 1.2); g.add(c); return c; });
  const links = X.slice(0, 3).map((x) => { const r = box(0.08, 0.08, 1.4, glow(C.teal, 0.9), 0); at(r, x, 0.3, 0); g.add(r); return r; });
  return { group: g, update(u, lt) {
    const t2 = lt(2), t3 = lt(3);
    // three request phases: GET /users/42?expand=1 → match; GET /carts/9 → 404; DELETE /users/7 → 405
    const ph = u < t3 + 1.6 ? 0 : u < t3 + 5.4 ? 1 : 2;
    const RQ = [["GET", "users", "42", "?expand=1"], ["GET", "carts", "9", ""], ["DELETE", "users", "7", ""]][ph];
    const ok = ph === 0 ? [1, 1, 1] : ph === 1 ? [1, 0, 0] : [0, 1, 1];
    pat.forEach((c, i) => pop(c, S(lt(0) + 1.0 + i * 0.2, lt(0) + 1.5 + i * 0.2, u)));
    const rin = S(t2 + 0.2, t2 + 0.8, u);
    req.forEach((c, i) => { pop(c, i < 3 ? rin : rin * (1 - S(t2 + 2.6, t2 + 3.1, u)) * (ph === 0 ? 1 : 0)); c.position.y = 0.25 + (i === 3 ? -1.2 * S(t2 + 2.6, t2 + 3.1, u) : 0); });
    const chk = S(t2 + 4.0, t2 + 4.6, u);
    req.slice(0, 3).forEach((c, i) => tint(c, colLerp(C.amber, ok[i] ? C.teal : C.red, ph === 0 ? chk : S(t3 + (ph === 1 ? 1.8 : 5.6), t3 + (ph === 1 ? 2.3 : 6.1), u)), 0.5));
    links.forEach((r, i) => pop(r, (ph === 0 ? chk : S(t3 + (ph === 1 ? 2.0 : 5.8), t3 + (ph === 1 ? 2.5 : 6.3), u)) * ok[i]));
    camKeys(u, [[0, V(6.4, 7.5, 11.5), V(6.4, 0.2, 0)]], 0.5);
    panel("routes (first match wins)\nGET   /users/:id        → users, orders\nGET   /users/:id/orders → orders\nPOST  /orders           → orders", S(lt(0) + 1.2, lt(0) + 1.8, u));
    ["GET", "users", ":id"].forEach((s, i) => label(s, V(X[i], 0.6, -1.2), "code violet", S(lt(0) + 1.4 + i * 0.2, lt(0) + 1.9 + i * 0.2, u)));
    label("pattern", V(X[3], 0.4, -1.2), "small", S(lt(0) + 1.4, lt(0) + 2.0, u));
    label("captures a parameter", V(X[2], 1.4, -1.6), "small violet", win(lt(1) + 0.6, t2 + 0.4, u, 0.4));
    RQ.forEach((s, i) => s && label(s, V(X[i], 0.6, 1.2) .add(V(0, i === 3 ? -1.2 * S(t2 + 2.6, t2 + 3.1, u) : 0, 0)), "code amber", rin * (i === 3 ? 1 - S(t2 + 2.8, t2 + 3.3, u) : 1)));
    label("request", V(X[3] + 0.4, 0.4, 1.6), "small", rin);
    label("drop the query string", V(X[3], 1.4, 1.6), "small amber", win(t2 + 2.2, t2 + 3.6, u, 0.3));
    label("params { id: \"42\" } → 200", V(9.0, 2.0, 0), "code teal", win(t2 + 4.6, t3 + 1.4, u, 0.3));
    label("no route matches the path → 404", V(9.0, 2.0, 0), "code red", win(t3 + 2.4, t3 + 5.2, u, 0.3));
    label("path matches, method doesn't → 405 · Allow: GET", V(9.0, 2.0, 0), "code red", S(t3 + 6.2, t3 + 6.8, u));
    fx("poof", V(X[3], -0.4, 1.2), u, t2 + 2.9, { pal: "smoke", size: 0.9 });
    keyTag("404 = no path · 405 = wrong method", S(t3 + 7.0, t3 + 7.8, u), "red");
  } };
})();

// 3 · Aggregation: six slow mobile round trips → one call, fan-out in the data centre; 206 when optional data is down; 503 when all are
const B3 = (() => {
  const g = new THREE.Group();
  const phone = box(0.7, 1.2, 0.12, mat(0x22323e, { e: C.blue, ei: 0.3 }), 0.06); at(phone, -0.4, 1.0, 0); g.add(phone);
  const gw = gate(C.violet, 1.6, 2.4); at(gw, 3.2, 0, 0); gw.rotation.y = Math.PI / 2; g.add(gw);
  const SZ = [-3.0, -1.8, -0.6, 0.6, 1.8, 3.0];
  const sv = SZ.map((z, i) => { const s = service([C.teal, C.amber, C.pink, C.blue, C.green, C.violet][i], { w: 0.9, h: 1.1, db: false }); at(s, 8.4, 0, z); g.add(s); return s; });
  const slow = pool(g, 6, C.amber, 0.22); const one = [orb(C.amber, 0.22), orb(C.teal, 0.26)]; one.forEach((o) => g.add(o));
  const fan = [0, 1, 2].map(() => { const o = orb(C.teal, 0.16); g.add(o); return o; });
  return { group: g, update(u, lt) {
    pop(phone, S(0.3, 0.8, u)); sv.forEach((s, i) => pop(s, S(0.4 + i * 0.1, 0.9 + i * 0.1, u) * (i < 3 ? 1 : 1 - S(lt(1) - 0.4, lt(1), u))));
    pop(gw, S(lt(1) - 0.2, lt(1) + 0.4, u));
    const PP = V(-0.4, 1.0, 0);
    // six slow round trips, one after another
    slow.forEach((p, i) => fly(p, [PP, mid(sv[i], 0.1), PP], (u - lt(0) + -1.6 - i * 0.7) / 2.6));
    const t1 = lt(1) + 0.6, GP = V(3.2, 1.0, 0);
    fly(one[0], [PP, GP], (u - t1) / 0.8);
    fan.forEach((o, i) => fly(o, [GP, mid(sv[i], 0.1), GP], (u - t1 - 0.9) / 1.0));
    fly(one[1], [GP, PP], (u - t1 - 2.0) / 0.8);
    // degradation: recs (2) down, then all down
    const d1 = lt(3) + 0.3, d2 = lt(4) + 0.3;
    sv.slice(0, 3).forEach((s, i) => paint(s, colLerp([C.teal, C.amber, C.pink][i], C.red, i === 2 ? S(d1, d1 + 0.4, u) : S(d2 + i * 0.2, d2 + 0.4 + i * 0.2, u))));
    camKeys(u, [[0, V(4.0, 12, 9.5), V(4.0, 0, -0.3)]], 0.6);
    label("mobile app", V(-0.4, 2.2, 0), "tag", S(0.4, 1.0, u));
    label("6 round trips on a slow network", V(4.0, 0, -4.6), "code red", win(lt(0) + 1.8, lt(1) - 0.2, u, 0.4));
    label("gateway", V(3.2, 3.0, 0), "tag violet", S(lt(1), lt(1) + 0.6, u));
    ["users", "orders", "recs"].forEach((n, i) => label(n, sv[i].position.clone().add(V(1.4, 0.5, 0)), "small", S(0.6, 1.2, u)));
    label("1 call · fast fan-out inside", V(4.0, 0, -4.6), "code teal", win(t1 + 0.4, lt(2) + 0.2, u, 0.4));
    label('users {"name":"Ada"} + orders {"orders":3}\n→ {"name":"Ada","orders":3} · same key: later wins', V(4.0, 0, -4.6), "code teal", win(lt(2) + 0.2, lt(3), u, 0.4));
    label('206 · body {"name":"Ada","orders":3} · missing ["recs"]', V(4.0, 0, -4.6), "code amber", win(d1 + 0.8, lt(4) + 0.1, u, 0.3));
    label("503 · body null · missing all", V(4.0, 0, -4.6), "code red", S(d2 + 1.0, d2 + 1.5, u));
    fx("boom", mid(sv[2], 0.2), u, d1, { size: 0.9 });
    keyTag("Optional down → 206, not an error", S(d1 + 2.0, d1 + 2.8, u), "amber");
  } };
})();

// 4 · Backends for frontends; cross-cutting concerns; no business rules; replicas
const B4 = (() => {
  const g = new THREE.Group();
  const CZ = [-2.6, 0, 2.6];
  const cl = CZ.map((z, i) => { const c = i === 2 ? server(C.glass, 0.7, 1.0, 0.7) : box(i ? 0.5 : 1.0, i ? 0.9 : 0.7, 0.1, mat(0x22323e, { e: C.blue, ei: 0.3 }), 0.05);
    if (i < 2) c.position.y = 0.8; const gg = new THREE.Group(); gg.add(c); at(gg, 0.4, 0, z); g.add(gg); return gg; });
  const bffs = CZ.map((z, i) => { const b = gate([C.teal, C.violet, C.amber][i], 1.2, 1.8); at(b, 3.4, 0, z); b.rotation.y = Math.PI / 2; g.add(b); return b; });
  const reps = [0, 1].map((k) => { const b = gate(C.teal, 1.2, 1.8); at(b, 3.4, 0, CZ[0] - 0.9 - k * 0.9); b.rotation.y = Math.PI / 2; g.add(b); return b; });
  const pricing = service(C.green, { w: 1.2, h: 1.6 }); at(pricing, 8.4, 0, 0); g.add(pricing);
  const rule = cell(C.red, 0.6, 0.6, 0.6, 0.7); g.add(rule);
  const pk = pool(g, 6, C.amber, 0.22);
  return { group: g, update(u, lt) {
    cl.forEach((c, i) => pop(c, S(0.3 + i * 0.15, 0.8 + i * 0.15, u))); bffs.forEach((b, i) => pop(b, S(lt(0) + 2.0 + i * 0.3, lt(0) + 2.6 + i * 0.3, u)));
    pop(pricing, S(lt(2) - 0.4, lt(2) + 0.2, u));
    stream(pk, u, lt(0) + 3.0, 999, 0.5, 1.6, (m) => { const i = m % 3; return { pts: [V(0.8, 0.9, CZ[i]), V(3.4, 0.9, CZ[i]), V(6.6, 0.9, CZ[i] * 0.4)], color: [C.teal, C.violet, C.amber][i] }; });
    // a discount rule tries the gateway, gets bounced, lands in pricing
    const tr = lt(2) + 0.4, k1 = clamp((u - tr) / 1.2), k2 = clamp((u - tr - 2.2) / 1.4);
    rule.visible = u > tr && u < lt(3) + 0.2; rule.scale.setScalar(1);
    rule.position.copy(k2 > 0 ? V(3.4, 2.6, 0).lerp(mid(pricing, 0.6), k2) : V(6.0, 2.6, 0).lerp(V(3.4, 2.6, 0), k1));
    tint(rule, colLerp(C.red, C.green, k2), 0.7);
    reps.forEach((b, k) => pop(b, S(lt(3) + 1.6 + k * 0.4, lt(3) + 2.1 + k * 0.4, u)));
    camKeys(u, [[0, V(4.0, 11.5, 10), V(4.0, 0, 0.2)]], 0.6);
    ["web", "mobile", "partners"].forEach((n, i) => label(n, V(-0.9, 0.6, CZ[i]), "small", S(0.4, 1.0, u)));
    ["web BFF", "mobile BFF", "partner gateway"].forEach((n, i) => label(n, V(3.4, 2.4, CZ[i]), "tag " + ["teal", "violet", "amber"][i], S(lt(0) + 2.4 + i * 0.3, lt(0) + 3.0 + i * 0.3, u) * (1 - S(lt(2), lt(2) + 0.4, u))));
    label("own rate limit: 100 req/min", V(5.8, 0.2, CZ[2]), "code amber", S(lt(1) + 0.3, lt(1) + 0.9, u));
    label("TLS · auth · request ID · CORS", V(6.4, 0, -2.6), "code violet", win(lt(1) + 2.0, lt(2) + 0.2, u, 0.4));
    label("pricing service", topOf(pricing, 0.35), "tag", S(lt(2), lt(2) + 0.6, u));
    label("discount rules ✗ gateway", V(6.4, 0, -2.6), "code red", win(tr + 1.0, tr + 2.4, u, 0.3));
    label("→ pricing ✓", topOf(pricing, 1.1), "code teal", win(tr + 3.4, lt(3) + 0.3, u, 0.3));
    label("on every request path → several copies", V(6.4, 0, -2.6), "tag teal", S(lt(3) + 2.2, lt(3) + 2.8, u));
    fx("spawn", V(3.4, 1.0, CZ[0] - 1.35), u, lt(3) + 1.6, { pal: "teal", size: 1.0 });
    keyTag("Thin gateways, one per client type", S(lt(0) + 4.4, lt(0) + 5.2, u), "violet");
  } };
})();

lessonRun({
  course: "Microservices", n: 6, title: "API gateway", color: C.violet,
  takeaway: "One thin front door: route, protect, aggregate, degrade with 206, keep business rules out.",
  beats: [
    { t: "One front door", scene: FILM[6] },
    { t: "Matching routes", scene: B2 },
    { t: "Aggregate and degrade", scene: B3 },
    { t: "Backends for frontends", scene: B4 },
  ],
});
