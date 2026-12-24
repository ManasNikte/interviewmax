// Lesson video apis-13 · CORS. Beat 1 reuses the film's CORS scene; beats 2-5 cover origins, the preflight exchange
// (and how it fails), * with credentials + Vary: Origin, and Max-Age / "CORS is not auth".
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, mat, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, dbCyl, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, person, link, fly, above } from "../../kits/apis/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const CAM = (u, pos = V(0, 7.0, 16), look = V(0, 1.3, 0)) => camKeys(u, [[0, pos, look]], 0.6);

// 2 · An origin = scheme + host + port; compare four URLs with the page's origin
const B2 = (() => {
  const g = new THREE.Group();
  const COLW = [1.8, 4.2, 1.4], COLX = [-3.4, 0.0, 3.0];
  const ROWS = [
    { v: ["https", "app.example.com", "443"], y: 3.6, base: true },
    { v: ["https", "app.example.com", "443"], y: 2.6, extra: "/orders/7", bad: -1 },
    { v: ["http", "app.example.com", "80"], y: 1.7, bad: 0 },
    { v: ["https", "app.example.com", "8443"], y: 0.8, bad: 2 },
    { v: ["https", "api.example.com", "443"], y: -0.1, bad: 1 },
  ];
  ROWS.forEach((r) => { r.c = r.v.map((t, j) => { const c = cell(r.base ? C.violet : C.blue, COLW[j], 0.7, 0.5, 0.35); at(c, COLX[j], r.y, 0); g.add(c); return c; }); });
  const page = laptop(C.blue, 0.7); at(page, -7.0, 1.6, 0); g.add(page);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 4.8, 16.5), V(0, 1.9, 0));
    const tShow = [lt(0) + 1.4, lt(1) + 3.4, lt(1) + 6.4, lt(1) + 8.4, lt(2) + 0.3];
    pop(page, S(lt(0) + 1.2, lt(0) + 1.8, u)); label("the page", V(-7.0, 1.0, 0.4), "small", S(lt(0) + 1.4, lt(0) + 2.0, u));
    ["scheme", "host", "port"].forEach((h, j) => label(h, V(COLX[j], 4.4, 0), "small violet", S(Math.max(lt(0) + 1.0, 7.6), Math.max(lt(0) + 1.6, 8.2), u)));
    ROWS.forEach((r, i) => {
      const a = S(tShow[i], tShow[i] + 0.5, u), v = S(tShow[i] + 1.0, tShow[i] + 1.5, u);
      r.c.forEach((c, j) => {
        pop(c, a);
        if (!r.base) tint(c, colLerp(C.blue, r.bad === j ? C.red : C.teal, v));
        label(r.v[j], c.position.clone().add(V(0, 0, 0.35)), "code", a);
      });
      if (r.extra) label(r.extra + "  (path ignored)", V(6.6, r.y, 0.3), "small", a);
      if (!r.base) label(r.bad < 0 ? "same origin ✓" : "cross-origin ✗", V(r.extra ? 6.6 : 5.6, r.y + (r.extra ? 0.55 : 0), 0.3), "tag " + (r.bad < 0 ? "teal" : "red"), v);
    });
    fx("sparkle", V(0, 2.9, 0.4), u, tShow[1] + 1.2, { pal: "teal", size: 1.2 });
    label("same company, still cross-origin", V(0, -1.0, 0.4), "tag amber", S(lt(2) + 4.0, lt(2) + 4.6, u));
    keyTag("Origin = scheme + host + port", S(lt(0) + 3.0, lt(0) + 3.8, u), "violet");
  } };
})();

// 3 · The preflight: what triggers it, the exchange, and a rejected header
const B3 = (() => {
  const g = new THREE.Group();
  const page = laptop(C.blue, 0.85); at(page, 0.2, 0, 0.4); g.add(page);
  const wall = glassBox(0.35, 3.0, 2.6, C.amber, 0.12); at(wall, 2.0, 1.5, 0.4); g.add(wall);
  const sv = server(); at(sv, 7.0, 0, 0.4); g.add(sv);
  const P = V(0.8, 1.6, 0.4), W = V(2.0, 1.6, 0.4), SV = V(6.6, 1.6, 0.4);
  const opt = envelope(C.violet, 0.6), ok = envelope(C.teal, 0.6), put = envelope(C.amber, 0.6), opt2 = envelope(C.violet, 0.6), no = envelope(C.red, 0.6);
  g.add(opt, ok, put, opt2, no);
  return { group: g, update(u, lt) {
    CAM(u, V(0.0, 6.4, 16.5), V(0.0, 1.4, 0.4));
    pop(page, S(0.2, 0.8, u)); pop(sv, S(0.3, 0.9, u)); setOpacity(wall, S(0.4, 1.0, u));
    label("app.example.com", V(0.2, -0.5, 1.0), "small", S(0.5, 1.2, u)); label("browser check", V(2.0, 3.4, 0.4), "small amber", S(0.5, 1.2, u));
    label("api.example.com", V(7.0, -0.5, 1.0), "small", S(0.5, 1.2, u));
    // line 1: triggers
    panel("triggers a preflight:\n  PUT, PATCH, DELETE …\n  Authorization: Bearer …\n  Content-Type: application/json\n\nsimple (no preflight):\n  GET / HEAD / POST, no custom headers", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)), "amber");
    // line 2-3: the exchange
    const p0 = lt(1) + 0.4;
    panel("OPTIONS /orders/7\nOrigin: https://app.example.com\nAccess-Control-Request-Method: PUT\nAccess-Control-Request-Headers: content-type", S(lt(1) - 0.2, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "violet");
    label("OPTIONS (preflight)", above(opt, 0.55), "code violet", fly(opt, u, [P, W, SV], p0, p0 + 1.8, 0.2));
    panel("204 No Content\nAccess-Control-Allow-Origin: https://app.example.com\nAccess-Control-Allow-Methods: GET, PUT\nAccess-Control-Allow-Headers: content-type\nAccess-Control-Max-Age: 600", S(lt(2) - 0.2, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)), "teal");
    const r0 = lt(2) + 0.4;
    label("204 · allowed", above(ok, 0.55), "code teal", fly(ok, u, [SV, W, P], r0, r0 + 1.6, 0.2));
    fx("sparkle", W, u, r0 + 1.2, { pal: "teal", size: 1.0 });
    tint(wall, colLerp(C.amber, C.teal, win(r0 + 1.2, lt(3), u, 0.3)));
    const q0 = lt(2) + 4.0;
    label("PUT /orders/7 (the real request)", above(put, 0.55), "code amber", fly(put, u, [P, W, SV], q0, q0 + 1.6, 0.4));
    // line 4: a header that is not allowed → 403, the real request never leaves
    panel("OPTIONS /orders/7\nAccess-Control-Request-Headers: x-debug\n\n→ 403: x-debug is not in the allowed list", S(lt(3) - 0.2, lt(3) + 0.4, u), "red");
    const n0 = lt(3) + 0.4;
    label("OPTIONS · x-debug", above(opt2, 0.55), "code violet", fly(opt2, u, [P, W, SV], n0, n0 + 1.6, 0.1));
    label("403", above(no, 0.55), "code red", fly(no, u, [SV, W, P], n0 + 1.9, n0 + 3.1, 0.2));
    fx("boom", W, u, n0 + 2.8, { size: 1.0 });
    tint(wall, colLerp(C.amber, C.red, S(n0 + 2.8, n0 + 3.2, u)));
    label("real request never sent", V(2.0, 4.1, 0.4), "tag red", S(n0 + 3.2, n0 + 3.8, u));
    label("Content-Type = content-type", V(6.4, 3.4, 0.4), "tag", S(lt(3) + 3.4, lt(3) + 4.0, u));
    keyTag("Preflight = OPTIONS first", S(lt(1) + 1.0, lt(1) + 1.8, u), "violet");
  } };
})();

// 4 · Credentials and *: blocked; echo the origin; Vary: Origin keys shared caches per origin
const B4 = (() => {
  const g = new THREE.Group();
  const page = laptop(C.blue, 0.85); at(page, -6.4, 0, 0.6); g.add(page);
  const page2 = laptop(C.pink, 0.75); at(page2, -2.8, 0, -3.6); g.add(page2);
  const wall = glassBox(0.35, 3.0, 2.4, C.amber, 0.12); at(wall, -4.2, 1.5, 0.6); g.add(wall);
  const cache = dbCyl(C.violet, 0.7, 1.2); at(cache, 0.4, 0, -1.0); g.add(cache);
  const sv = server(); at(sv, 6.2, 0, 0.4); g.add(sv);
  const P = V(-5.8, 1.6, 0.6), W = V(-4.2, 1.6, 0.6), SV = V(5.8, 1.6, 0.4), CA = V(0.4, 1.6, -0.6), P2 = V(-2.8, 1.4, -3.6);
  const req = envelope(C.amber, 0.6), bad = envelope(C.red, 0.6), good = envelope(C.teal, 0.6), r2 = envelope(C.pink, 0.6), hit = envelope(C.red, 0.6), hit2 = envelope(C.teal, 0.6);
  g.add(req, bad, good, r2, hit, hit2);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 6.8, 16.5), V(0, 1.4, 0));
    pop(page, S(0.2, 0.8, u)); pop(sv, S(0.3, 0.9, u)); setOpacity(wall, S(0.4, 1.0, u));
    label("app.example.com · cookies", V(-6.4, -0.5, 1.2), "small", S(0.5, 1.2, u)); label("api", V(6.2, -0.5, 1.0), "small", S(0.5, 1.2, u));
    label("Access-Control-Allow-Origin: *", V(1.0, 4.4, 0), "code", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)));
    // line 1: * + credentials → blocked
    const a0 = lt(0) + 3.4;
    label("GET /me · cookie", above(req, 0.55), "code amber", fly(req, u, [P, W, SV], a0, a0 + 1.4, 0.05));
    label("Allow-Origin: * · Allow-Credentials: true", above(bad, 0.55), "code red", fly(bad, u, [SV, V(0, 2.2, 0.6), W], a0 + 1.7, a0 + 3.1, 0.1));
    fx("boom", W, u, a0 + 3.1, { size: 1.1 });
    label("blocked: * with credentials", V(-4.2, 3.6, 0.6), "tag red", win(a0 + 3.1, lt(1) + 0.2, u, 0.3));
    // line 2: echo the origin
    const b0 = lt(1) + 0.4;
    label("Allow-Origin: https://app.example.com", V(1.0, 4.4, 0), "code teal", S(lt(1) + 0.2, lt(1) + 0.8, u) * (1 - S(lt(2) + 3.4, lt(2) + 3.9, u)));
    label("Allow-Origin: app.example.com ✓", above(good, 0.55), "code teal", fly(good, u, [SV, V(0, 2.2, 0.6), W, P], b0, b0 + 1.8, 0.3));
    fx("sparkle", W, u, b0 + 1.2, { pal: "teal", size: 1.0 });
    // line 3: a shared cache without Vary hands that answer to another origin; with Vary it keys per origin
    const c0 = lt(2) + 0.2;
    pop(cache, S(c0, c0 + 0.5, u)); pop(page2, S(c0 + 0.3, c0 + 0.8, u));
    label("shared cache", V(0.4, -0.5, -0.4), "small violet", S(c0, c0 + 0.5, u)); label("partner.com", V(-2.8, -0.5, -3.0), "small", S(c0 + 0.3, c0 + 0.8, u));
    label("GET /me", above(r2, 0.5), "code", fly(r2, u, [P2, V(-1.2, 2.0, -2.2), CA], c0 + 0.8, c0 + 2.0, 0.05));
    label("cached: Allow-Origin app.example.com", above(hit, 0.5), "code red", fly(hit, u, [CA, V(-1.2, 2.4, -2.2), P2], c0 + 2.3, c0 + 3.5, 0.2));
    fx("boom", P2, u, c0 + 3.5, { size: 0.9, pal: "smoke" });
    label("Vary: Origin → one cache entry per origin", V(1.0, 4.4, 0), "code teal", S(c0 + 4.0, c0 + 4.6, u));
    label("its own answer", above(hit2, 0.5), "code teal", fly(hit2, u, [CA, V(-1.2, 2.4, -2.2), P2], c0 + 5.0, c0 + 6.2, 0.6));
    keyTag("No * with credentials", S(lt(0) + 7.0, lt(0) + 7.8, u), "red");
  } };
})();

// 5 · Max-Age caches the preflight; CORS isn't auth; per-route policy
const B5 = (() => {
  const g = new THREE.Group();
  const page = laptop(C.blue, 0.85); at(page, -6.2, 0, 0.6); g.add(page);
  const sv = server(); at(sv, 6.2, 0, 0.4); g.add(sv);
  const term = box(2.2, 1.2, 0.12, mat(0x0d151c), 0.05); at(term, -0.6, 0.8, 3.6); g.add(term);
  const P = V(-5.6, 1.6, 0.6), SV = V(5.8, 1.6, 0.4), T = V(-0.6, 1.6, 3.6);
  const o1 = envelope(C.violet, 0.55), c1 = envelope(C.amber, 0.55), c2 = envelope(C.amber, 0.55), c3 = envelope(C.amber, 0.55), cu = envelope(C.amber, 0.55), rej = envelope(C.red, 0.55);
  g.add(o1, c1, c2, c3, cu, rej);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 6.6, 16.5), V(0, 1.4, 0.6));
    pop(page, S(0.2, 0.8, u)); pop(sv, S(0.3, 0.9, u));
    label("browser page", V(-6.2, -0.5, 1.2), "small", S(0.5, 1.2, u)); label("api", V(6.2, -0.5, 1.0), "small", S(0.5, 1.2, u));
    // lines 0-1: first call pays OPTIONS; next calls within 600 s don't
    const a0 = lt(0) + 2.0;
    label("OPTIONS → Max-Age: 600", above(o1, 0.55), "code violet", fly(o1, u, [P, SV], a0, a0 + 1.2, 0.1));
    label("PUT #1", above(c1, 0.55), "code amber", fly(c1, u, [P, SV], a0 + 1.6, a0 + 2.6, 0.1));
    const b0 = lt(0) + 5.0;
    label("PUT #2 · no preflight", above(c2, 0.55), "code amber", fly(c2, u, [P, SV], b0, b0 + 1.0, 0.1));
    label("PUT #3 · no preflight", above(c3, 0.55), "code amber", fly(c3, u, [P, SV], b0 + 1.4, b0 + 2.4, 0.1));
    label("preflight cached 10 min", V(-6.2, 3.2, 0.6), "tag teal", S(b0 - 0.4, b0 + 0.2, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.3, u)));
    fx("zap", P, u, b0 + 0.1, { to: SV, pal: "teal" });
    // line 2: curl ignores CORS → the server must authenticate
    setOpacity(term, S(lt(1) + 0.2, lt(1) + 0.7, u) + 0.001);
    label("$ curl -X PUT api/orders/7", V(-0.6, 0.8, 3.75), "code", S(lt(1) + 0.4, lt(1) + 0.9, u));
    const c0 = lt(1) + 1.2;
    label("no Origin check, no preflight", above(cu, 0.5), "code amber", fly(cu, u, [T, V(1.5, 2.2, 2.4), SV], c0, c0 + 1.6, 0.05));
    label("401: no token", above(rej, 0.5), "code red", fly(rej, u, [SV, V(1.5, 2.6, 2.4), T], c0 + 2.0, c0 + 3.4, 0.8));
    fx("spark", SV, u, c0 + 1.6, { pal: "holy", size: 1.0 });
    label("auth is the server's job", V(6.2, 3.4, 0.4), "tag amber", S(c0 + 2.2, c0 + 2.8, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    // line 3: per-route policy
    label("/widgets/*  →  Allow-Origin: *  (no cookies)", V(0, 4.6, -0.6), "code teal", S(lt(2) + 0.4, lt(2) + 1.0, u));
    label("/account/*  →  exact origins + credentials", V(0, 3.7, -0.6), "code violet", S(lt(2) + 2.6, lt(2) + 3.2, u));
    keyTag("CORS is not authentication", S(lt(1) + 3.4, lt(1) + 4.2, u), "amber");
  } };
})();

lessonRun({
  course: "APIs", n: 13, title: "CORS", color: C.teal,
  takeaway: "Match scheme + host + port, answer preflights exactly, no * with cookies, auth anyway.",
  beats: [
    { t: "The browser's guard", scene: FILM[13] },
    { t: "What an origin is", scene: B2 },
    { t: "The preflight", scene: B3 },
    { t: "Cookies and the *", scene: B4 },
    { t: "Caching and limits", scene: B5 },
  ],
});
