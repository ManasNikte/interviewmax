// Lesson video apis-05 · Headers. Beat 1 reuses the film's headers scene; beats 2-5 cover what the quiz,
// exercises, assignment and code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, clamp, mat, glow, box, cell, at, glassBox, setOpacity, pop, tint, colLerp, server, packet,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, person, fly, above, evenly } from "../../kits/apis/kit.js";

const DEF = (u) => camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)]], 0.4);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const tag = (color, w = 4.6) => box(w, 0.5, 0.1, mat(color, { e: color, ei: 0.35, r: 0.4 }), 0.05);

// 2 · Names and case: three spellings are one header; repeats join; standard before X-
const B2 = (() => {
  const g = new THREE.Group();
  const sp = [0, 1, 2].map(() => { const t = tag(C.teal, 3.6); g.add(t); return t; });
  const acc = [0, 1].map(() => { const t = tag(C.blue, 3.6); g.add(t); return t; });
  const xh = tag(C.red, 3.6), std = tag(C.teal, 3.6); g.add(xh, std);
  const SP = ["Content-Type", "content-type", "CONTENT-TYPE"];
  return { group: g, update(u, lt) {
    DEF(u);
    // three spellings fly together and become one
    const m = S(lt(0) + 3.4, lt(0) + 4.4, u), up = S(lt(2) - 0.4, lt(2) + 0.2, u);
    sp.forEach((t, i) => {
      at(t, lerp(2.0 + i * 3.4, 6.0, m), lerp(4.2, 3.9, m) + up * 0.0, -i * 0.02); pop(t, S(lt(0) + 1.0 + i * 0.4, lt(0) + 1.4 + i * 0.4, u) * (i ? 1 - m : 1));
      label(i ? SP[i] : m > 0.5 ? "content-type: application/json" : SP[0], t.position.clone().add(V(0, 0, 0.12)), "code", t.visible ? 1 : 0);
    });
    tint(sp[0], colLerp(C.teal, C.violet, m));
    panel('headers["Content-Type"]   → undefined ✗', S(lt(1) + 0.6, lt(1) + 1.2, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.2, u)), "red");
    panel('lower-case every name once\nheaders["content-type"]   → "application/json" ✓', S(lt(2) - 0.1, lt(2) + 0.5, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "teal");
    label("HTTP/2 · HTTP/3 send: content-type", V(6.0, 4.9, 0), "tag violet", S(lt(1) + 0.4, lt(1) + 1.0, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    // repeated Accept lines join into one list
    const j0 = lt(2) + 3.0, jk = S(j0 + 1.0, j0 + 2.0, u);
    acc.forEach((t, i) => { at(t, 6.0, lerp(2.4 - i * 0.8, 2.4, jk), 0); pop(t, S(j0 + i * 0.4, j0 + 0.4 + i * 0.4, u) * (i ? 1 - jk : 1)); tint(t, colLerp(C.blue, C.violet, i ? 0 : jk)); });
    label(jk > 0.5 ? "accept: text/html, application/json" : "Accept: text/html", acc[0].position.clone().add(V(0, 0, 0.12)), "code", acc[0].visible ? 1 : 0);
    label("Accept: application/json", acc[1].position.clone().add(V(0, 0, 0.12)), "code", acc[1].visible ? 1 : 0);
    // standard header before a new X- one
    const x0 = lt(3) + 0.4;
    at(xh, 6.0, 1.0, 0); pop(xh, S(x0, x0 + 0.4, u)); tint(xh, colLerp(C.amber, C.red, S(x0 + 1.4, x0 + 1.8, u)));
    label("X-Retry-In: 30   ✗", V(6.0, 1.0, 0.12), "code", S(x0, x0 + 0.4, u));
    at(std, 6.0, 0.2, 0); pop(std, S(x0 + 2.0, x0 + 2.4, u));
    label("Retry-After: 30   ✓ standard", V(6.0, 0.2, 0.12), "code", S(x0 + 2.0, x0 + 2.4, u));
    keyTag("Lower-case names before lookup", S(lt(2) + 0.6, lt(2) + 1.4, u), "violet");
  } };
})();

// 3 · Choosing a format: Accept with q-values; most specific range wins; 406 and 415
const B3 = (() => {
  const g = new THREE.Group();
  const sv = server(); at(sv, 9.6, 0, -0.6); g.add(sv);
  const F = ["text/html", "application/json"];
  const fm = F.map((_, i) => { const c = cell(C.blue, 3.0, 0.6, 1.0, 0.4); at(c, 6.4, 2.6 - i * 1.0, 0); g.add(c); return c; });
  const out = envelope(C.teal, 0.6), bad = envelope(C.red, 0.6), body = envelope(C.amber, 0.6); g.add(out, bad, body);
  return { group: g, update(u, lt) {
    DEF(u);
    fm.forEach((c, i) => { pop(c, S(lt(0) + 2.0 + i * 0.3, lt(0) + 2.6 + i * 0.3, u)); label(F[i], c.position.clone().add(V(0, 0, 0.6)), "num s", S(lt(0) + 2.2 + i * 0.3, lt(0) + 2.8 + i * 0.3, u)); });
    label("the server can make, in order:", V(6.4, 3.5, 0), "small", S(lt(0) + 2.0, lt(0) + 2.6, u));
    const ph = [lt(1), lt(2), lt(3)];
    const q = u < ph[1] ? ["q 0.5", "q 1"] : u < ph[2] ? ["q 0 (exact)", "q 1 (*/*)"] : ["", ""];
    const win1 = u < ph[1] ? 1 : 1;
    fm.forEach((c, i) => {
      const a = (u < ph[1] ? S(ph[0] + 2.0, ph[0] + 2.6, u) : S(ph[1] + 2.0, ph[1] + 2.6, u)) * (1 - S(ph[2] - 0.3, ph[2], u));
      label(q[i], c.position.clone().add(V(-2.5, 0, 0.6)), "tag " + (i === 1 ? "teal" : "red"), a);
      tint(c, colLerp(C.blue, i === 1 ? C.teal : C.red, a));
    });
    const s1 = ph[0] + 3.6, s2 = ph[1] + 3.4;
    label("Content-Type: application/json", above(out, 0.5), "code teal", fly(out, u, [V(6.4, 1.6, 0.6), V(3.5, 2.4, 0.6), V(1.0, 1.6, 0.6)], s1, s1 + 1.0, 0.6));
    fx("spark", V(1.0, 1.6, 0.6), u, s1 + 1.0, { size: 0.8 });
    panel("Accept: text/html;q=0.5,\n        application/json", S(ph[0] - 0.2, ph[0] + 0.4, u) * (1 - S(ph[1] - 0.3, ph[1], u)));
    panel("Accept: text/html;q=0, */*", S(ph[1] - 0.2, ph[1] + 0.4, u) * (1 - S(ph[2] - 0.3, ph[2], u)), "amber");
    label("exact  >  text/*  >  */*", V(6.4, 4.4, 0), "tag amber", S(ph[1] + 0.6, ph[1] + 1.2, u) * (1 - S(ph[2] - 0.3, ph[2], u)));
    // no Accept, nothing acceptable, unreadable body
    const r = ph[2];
    panel("no Accept       →  text/html (first choice)\nAccept: text/csv →  406 Not Acceptable\nbody: application/xml  →  415", S(r + 0.4, r + 1.0, u), "violet");
    label("406", above(bad, 0.5), "code red", fly(bad, u, [V(8.8, 1.4, 0.6), V(4.5, 2.4, 0.6), V(1.0, 1.4, 0.6)], r + 3.2, r + 4.2, 1.2));
    label("POST · Content-Type: application/xml", above(body, 0.5), "code amber", fly(body, u, [V(1.0, 0.6, 0.6), V(5.0, 1.0, 0.6), V(8.9, 0.6, 0.4)], r + 5.0, r + 6.0, 0.2));
    fx("boom", V(8.9, 0.8, 0.4), u, r + 6.0, { size: 0.8 });   // the body is refused: 415
    label("415", V(9.6, 2.5, -0.6), "code red", S(r + 6.0, r + 6.4, u));
    keyTag("406: can't answer · 415: can't read", S(r + 6.4, r + 7.2, u), "red");
  } };
})();

// 4 · Caching with ETags: a conditional GET returns 304 with no body; Cache-Control skips the request
const B4 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue, 0.75); at(lap, 1.2, 0, 0); g.add(lap);
  const sv = server(); at(sv, 8.6, 0, -0.4); g.add(sv);
  const cache = cell(C.violet, 1.3, 0.7, 0.9, 0.45); at(cache, 1.2, 2.6, 0); g.add(cache);
  const A = V(1.7, 1.3, 0), B = V(8.0, 1.3, 0), P = [A, V(4.9, 2.1, 0), B], R = [...P].reverse();
  const q1 = envelope(C.amber, 0.6), big = envelope(C.teal, 1.2), q2 = envelope(C.violet, 0.6), small = envelope(C.grey, 0.4); g.add(q1, big, q2, small);
  const ttl = cell(C.violet, 1, 0.25, 0.4, 0.6); g.add(ttl);
  return { group: g, update(u, lt) {
    DEF(u);
    const a = lt(0) + 2.0;
    label("GET /docs/5", above(q1, 0.5), "code amber", fly(q1, u, P, a, a + 0.9, 0.05));
    label('200 · ETag: "v7" · whole document', above(big, 0.8), "code teal", fly(big, u, R, a + 1.2, a + 2.4, 0.2));
    pop(cache, S(a + 2.4, a + 2.8, u)); label('cache: v7', V(1.2, 3.35, 0), "small violet", S(a + 2.5, a + 2.9, u));
    const b = lt(1) + 0.3;
    label('GET · If-None-Match: "v7"', above(q2, 0.5), "code violet", fly(q2, u, P, b, b + 0.9, 0.05));
    label("304 Not Modified · no body", above(small, 0.5), "code", fly(small, u, R, b + 2.6, b + 3.4, 1.0));
    label("v7 still current", V(8.6, 2.5, -0.4), "small teal", win(b + 1.0, b + 2.8, u));
    fx("spark", A, u, b + 3.4, { size: 0.7 });
    label("only headers travel", V(4.9, 3.6, 0), "tag teal", S(b + 3.6, b + 4.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    // Cache-Control: max-age=60 → no request at all while fresh
    const c0 = lt(2) + 0.4, k = S(c0, c0 + 4.5, u);
    ttl.scale.x = Math.max(0.001, 2.0 * (1 - k)); ttl.position.set(0.2 + ttl.scale.x / 2, 3.9, 0); ttl.visible = u > c0 && k < 1;
    label("Cache-Control: max-age=60", V(1.4, 4.4, 0), "code violet", S(c0, c0 + 0.5, u));
    fx("zap", V(1.2, 2.6, 0.3), u, c0 + 1.2, { to: V(1.2, 1.4, 0.4), size: 0.8 });   // served from the cache, no request
    label("fresh: served from cache", V(4.4, 2.6, 0), "tag violet", win(c0 + 1.0, c0 + 4.0, u));
    label("Last-Modified + If-Modified-Since: same idea, with dates", V(4.9, -0.3, 1.2), "small", S(lt(2) + 3.4, lt(2) + 4.0, u));
    keyTag("304 = no body, only headers", S(b + 3.6, b + 4.4, u), "teal");
  } };
})();

// 5 · Safe concurrent edits: If-Match + ETag, 412 on a stale version
const B5 = (() => {
  const g = new THREE.Group();
  const ana = person(C.pink, 0.9); at(ana, -0.6, 0, -1.4); g.add(ana);
  const ben = person(C.blue, 0.9); at(ben, 1.4, 0, 1.6); g.add(ben);
  const doc = cell(C.violet, 2.0, 2.2, 0.4, 0.4); at(doc, 7.6, 1.6, 0); g.add(doc);
  const AN = V(0.0, 1.4, -1.4), BN = V(2.0, 1.4, 1.6), D = V(6.5, 1.6, 0);
  const ea = envelope(C.pink, 0.6), eb = envelope(C.blue, 0.6), rb = envelope(C.red, 0.5), eb2 = envelope(C.blue, 0.6); g.add(ea, eb, rb, eb2);
  return { group: g, update(u, lt) {
    DEF(u);
    const a = lt(1) + 0.6, b = lt(2) + 0.4, c = lt(3) + 0.4;
    const ver = u < a + 1.0 ? "v7" : u < c + 2.0 ? "v8" : "v9";
    label(ver, V(7.6, 1.6, 0.4), "num", S(0.5, 1.2, u));
    label("/docs/5", V(7.6, 3.1, 0), "small", S(0.5, 1.2, u));
    label("Ana · read v7", V(-0.6, 1.9, -1.4), "small", S(lt(0) + 1.8, lt(0) + 2.4, u)); label("Ben · read v7", V(1.4, 2.0, 1.6), "small", S(lt(0) + 2.4, lt(0) + 3.0, u));
    label('PUT · If-Match: "v7"', above(ea, 0.5), "code violet", fly(ea, u, [AN, V(4, 2.6, -0.8), D], a, a + 1.0, 0.1));
    tint(doc, colLerp(C.violet, C.teal, win(a + 1.0, a + 2.2, u, 0.3)));
    label("200 · now v8", V(7.6, 4.0, 0), "tag teal", win(a + 1.1, b - 0.2, u));
    label('PUT · If-Match: "v7"', above(eb, 0.5), "code blue", fly(eb, u, [BN, V(4, 2.6, 1.2), D], b, b + 1.0, 0.1));
    fx("boom", D, u, b + 1.0, { size: 0.8 });   // the stale write is refused
    label("412 Precondition Failed", above(rb, 0.5), "code red", fly(rb, u, [D, V(4, 2.2, 1.2), BN], b + 1.3, b + 2.3, 1.2));
    label("Ana's save is safe", V(7.6, 4.0, 0), "tag teal", win(b + 1.4, c - 0.2, u));
    label('GET → v8 · merge · PUT · If-Match: "v8"', above(eb2, 0.5), "code blue", fly(eb2, u, [BN, V(4, 2.6, 1.2), D], c + 1.0, c + 2.0, 0.3));
    label("200 · now v9", V(7.6, 4.0, 0), "tag teal", S(c + 2.1, c + 2.6, u));
    keyTag("If-Match: no lost updates", S(b + 2.0, b + 2.8, u), "teal");
  } };
})();

lessonRun({
  course: "APIs", n: 5, title: "Headers", color: C.teal,
  takeaway: "Lower-case names, negotiate with Accept, cache with ETags, and edit safely with If-Match.",
  beats: [
    { t: "The common headers", scene: FILM[5] },
    { t: "Names and case", scene: B2 },
    { t: "Choosing a format", scene: B3 },
    { t: "Caching with ETags", scene: B4 },
    { t: "Safe concurrent edits", scene: B5 },
  ],
});
