// Lesson video apis-03 · HTTP methods. Beat 1 reuses the film's methods scene; beats 2-4 cover what the quiz,
// exercises, assignment and code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, cyl, sph, cell, at, glassBox, setOpacity, pop, tint, colLerp, server, packet,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, fly, above, evenly } from "../../kits/apis/kit.js";

const DEF = (u) => camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)]], 0.4);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const disc = (r, color, op = 0.22) => cyl(r, 0.06, mat(color, { op, e: color, ei: 0.25 }), 64);

// 2 · Safe and idempotent: methods sorted into nested sets; DELETE twice; case and unknown names
const B2 = (() => {
  const g = new THREE.Group(), sets = new THREE.Group(); g.add(sets);
  const outer = disc(3.4, C.violet, 0.16); at(outer, 1.5, 0.03, -0.3); sets.add(outer);
  const inner = disc(1.75, C.teal, 0.28); at(inner, 0.6, 0.07, -0.3); sets.add(inner);
  const nei = at(box(2.6, 0.06, 3.2, mat(C.red, { op: 0.2, e: C.red, ei: 0.2 }), 0.04), 7.6, 0.03, -0.6); sets.add(nei);
  const unk = at(box(2.6, 0.06, 1.2, mat(C.grey, { op: 0.25 }), 0.04), 7.6, 0.03, 1.9); sets.add(unk);
  const M = [["GET", 0.0, -0.8, 0], ["HEAD", 1.25, -0.8, 0], ["OPTIONS", 0.0, 0.2, 0], ["TRACE", 1.25, 0.2, 0],
    ["PUT", 3.7, -1.2, 1], ["DELETE", 3.7, 0.7, 1], ["POST", 7.6, -1.6, 2], ["PATCH", 7.6, -0.6, 2], ["CONNECT", 7.6, 0.4, 2]];
  const CC = [C.teal, C.violet, C.red];
  const chips = M.map(([, , , r]) => { const c = cell(CC[r], 1.45, 0.4, 0.7, 0.45); sets.add(c); return c; });
  const low = cell(C.teal, 1.45, 0.4, 0.7, 0.45), purge = cell(C.grey, 1.45, 0.4, 0.7, 0.3); g.add(low, purge);
  // DELETE twice, on the left
  const ord = cell(C.blue, 1.3, 1.0, 1.0, 0.4); at(ord, 5.6, 0.5, 3.4); g.add(ord);
  const d1 = envelope(C.red, 0.6), d2 = envelope(C.red, 0.6), r1 = envelope(C.teal, 0.6), r2 = envelope(C.amber, 0.6); g.add(d1, d2, r1, r2);
  const DA = V(0.6, 1.3, 3.4), DB = V(4.8, 1.3, 3.4);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(2.6, 8.5, 13), V(2.6, 0.3, 0)]], 0.3);
    const dimA = 1 - 0.75 * win(lt(3) - 0.2, lt(4) - 0.1, u, 0.5);
    setOpacity(inner, S(lt(0) + 0.6, lt(0) + 1.4, u) + 0.001); setOpacity(outer, S(lt(1), lt(1) + 0.8, u) + 0.001);
    setOpacity(nei, S(lt(2) - 0.2, lt(2) + 0.5, u) + 0.001);
    const T = [...evenly(lt(0) + 2.6, lt(0) + 4.6, 4), lt(1) + 4.2, lt(1) + 4.8, ...evenly(lt(2) + 0.4, lt(2) + 1.6, 3)];
    M.forEach(([s, x, z], i) => {
      const k = S(T[i], T[i] + 0.7, u); at(chips[i], x, lerp(4.5, 0.3, k), z); pop(chips[i], S(T[i] - 0.2, T[i], u));
      label(s, chips[i].position.clone().add(V(0, 0.05, 0.45)), "num s", S(T[i] + 0.3, T[i] + 0.6, u) * dimA);
    });
    label("safe", V(0.6, 0.1, 1.65), "tag teal", S(lt(0) + 1.0, lt(0) + 1.6, u) * dimA);
    label("idempotent", V(1.5, 0.1, 3.3), "tag violet", S(lt(1) + 0.4, lt(1) + 1.0, u) * dimA);
    label("neither", V(7.6, 0.1, -2.6), "tag red", S(lt(2) + 0.2, lt(2) + 0.8, u) * dimA);
    label("every safe method is idempotent", V(1.5, 3.2, -0.3), "small violet", win(lt(1) + 2.0, lt(3) - 0.6, u));
    // DELETE /orders/7, twice
    const a = lt(3) + 0.8;
    label("DELETE /orders/7", above(d1, 0.5), "code red", fly(d1, u, [DA, DB], a, a + 0.8, 0.05));
    const gone = S(a + 0.8, a + 1.1, u); pop(ord, S(lt(3) - 0.2, lt(3) + 0.3, u) * (1 - gone));
    fx("poof", V(5.6, 0.6, 3.4), u, a + 0.8, { size: 1.3 });   // the order is deleted
    label("204", above(r1, 0.5), "code teal", fly(r1, u, [DB, DA], a + 1.1, a + 1.8, 0.4));
    label("DELETE /orders/7 (again)", above(d2, 0.5), "code red", fly(d2, u, [DA, DB], a + 2.6, a + 3.4, 0.05));
    label("404", above(r2, 0.5), "code amber", fly(r2, u, [DB, DA], a + 3.6, a + 4.3, 1.4));
    label("/orders/7", V(5.6, 1.45, 3.4), "small", S(lt(3), lt(3) + 0.5, u) * (1 - gone));
    label("server state: order 7 gone · both times", V(2.8, 2.5, 3.4), "tag teal", S(a + 4.4, a + 5.0, u) * (1 - S(lt(4) - 0.4, lt(4), u)));
    if (dimA < 0.999) { setOpacity(sets, dimA); setOpacity(unk, 0); }
    // case and unknown names
    const l0 = lt(4) + 0.6, lk = S(l0, l0 + 0.9, u);
    at(low, lerp(-1.6, 0.0, lk), lerp(2.6, 0.75, lk), -0.8); pop(low, S(l0 - 0.2, l0, u) * (1 - S(l0 + 1.2, l0 + 1.6, u)));
    label("get → GET", low.position.clone().add(V(0, 0.05, 0.45)), "num s", low.visible ? 1 : 0);
    const p0 = lt(4) + 3.4, pk = S(p0, p0 + 0.9, u);
    at(purge, 7.6, lerp(4.0, 0.3, pk), 1.9); pop(purge, S(p0 - 0.2, p0, u)); setOpacity(unk, S(p0 - 0.4, p0, u) + 0.001);
    label("PURGE", purge.position.clone().add(V(0, 0.05, 0.45)), "num s", S(p0 + 0.3, p0 + 0.6, u));
    label("unknown", V(7.6, 0.1, 2.9), "tag dim", S(p0 + 0.5, p0 + 1.0, u));
    keyTag("Idempotent = same server state", S(a + 4.6, a + 5.4, u), "teal");
  } };
})();

// 3 · PUT replaces, PATCH changes part, POST creates (server picks the id)
const B3 = (() => {
  const g = new THREE.Group(); const X = 5.4;
  const F = [["name", "Ana"], ["email", "ana@old.io"], ["city", "Pune"]];
  const slabs = F.map((_, i) => { const s = cell(C.blue, 3.2, 0.6, 1.4, 0.4); at(s, X, 0.4 + i * 0.75, 0); g.add(s); return s; });
  const req = envelope(C.amber, 0.7), pat = envelope(C.violet, 0.7); g.add(req, pat);
  const CX = [2.0, 3.8, 5.6, 7.4, 9.2];
  const coll = CX.map((x, i) => { const c = cell(i < 3 ? C.blue : i === 3 ? C.teal : C.red, 1.4, 1.1, 1.2, 0.4); at(c, x, 0.55, 0); g.add(c); return c; });
  const posts = [0, 1].map(() => { const e = envelope(C.teal, 0.6); g.add(e); return e; });
  return { group: g, update(u, lt) {
    DEF(u);
    const stack = 1 - S(lt(3) - 0.3, lt(3) + 0.3, u);
    // PUT: the whole profile, city left out
    const p0 = lt(1) + 0.8, put = S(p0 + 1.0, p0 + 1.4, u);
    label("PUT /users/42", above(req, 0.5), "code amber", fly(req, u, [V(1.2, 3.6, 0.5), V(X, 3.4, 0.5)], p0, p0 + 1.0, 0.1));
    const gone = S(p0 + 1.2, p0 + 1.6, u), pt = S(lt(2) + 0.8, lt(2) + 1.2, u);
    slabs.forEach((s, i) => { pop(s, S(0.5 + i * 0.2, 1.1 + i * 0.2, u) * stack * (i === 2 ? 1 - gone : 1)); });
    tint(slabs[1], pt > 0 ? colLerp(C.amber, C.violet, pt) : colLerp(C.blue, C.amber, put));
    tint(slabs[0], colLerp(C.blue, C.amber, put));
    fx("poof", V(X, 1.9, 0.3), u, p0 + 1.2, { size: 1.2 });   // the field left out of the PUT is gone
    const val = [F[0][1], pt > 0.5 ? "ana@pm.io" : put > 0.5 ? "ana@new.io" : F[1][1], F[2][1]];
    F.forEach(([k], i) => label(`${k}: ${val[i]}`, slabs[i].position.clone().add(V(0, 0, 0.8)), "code", slabs[i].visible ? stack : 0));
    label("/users/42", V(X, 2.9, 0), "small", S(0.8, 1.4, u) * stack);
    label("city: gone", V(X + 2.6, 1.9, 0), "tag red", win(p0 + 1.4, lt(2) + 0.2, u));
    label("PATCH /users/42", above(pat, 0.5), "code violet", fly(pat, u, [V(1.2, 3.6, 0.5), V(X, 3.4, 0.5)], lt(2) + 0.1, lt(2) + 0.9, 0.1));
    label("only email changed", V(X + 3.7, 1.15, 0), "tag violet", win(lt(2) + 1.3, lt(3) - 0.2, u));
    panel('PUT /users/42\n{ "name": "Ana",\n  "email": "ana@new.io" }', win(lt(1) + 0.2, lt(2) - 0.1, u, 0.4));
    panel('PATCH /users/42\n{ "email": "ana@pm.io" }', win(lt(2) - 0.1, lt(3) - 0.1, u, 0.4), "violet");
    // POST to the collection: the server picks the id; twice = two users
    const q0 = lt(3) + 0.4, c1 = S(q0 + 2.2, q0 + 2.6, u), c2 = S(q0 + 4.8, q0 + 5.2, u);
    coll.forEach((c, i) => { pop(c, i < 3 ? S(q0, q0 + 0.5, u) : i === 3 ? c1 : c2); label(String(41 + i), c.position.clone().add(V(0, 0, 0.8)), "num s", i < 3 ? S(q0 + 0.2, q0 + 0.7, u) : i === 3 ? c1 : c2); });
    label("POST /users", above(posts[0], 0.5), "code teal", fly(posts[0], u, [V(-0.5, 3.6, 0.5), V(CX[3], 1.8, 0.4)], q0 + 1.2, q0 + 2.2, 0.05));
    label("POST /users (again)", above(posts[1], 0.5), "code teal", fly(posts[1], u, [V(-0.5, 3.6, 0.5), V(CX[4], 1.8, 0.4)], q0 + 3.8, q0 + 4.8, 0.05));
    fx("spawn", V(CX[3], 0.6, 0.2), u, q0 + 2.2, { size: 0.9 });   // a new user, id chosen by the server
    label("server picked 44", V(CX[3], 2.6, 0), "tag teal", win(q0 + 2.6, q0 + 4.6, u));
    label("two users!", V(CX[4], 2.6, 0), "tag red", S(q0 + 5.2, q0 + 5.8, u));
    panel('POST /users\n{ "name": "Ben" }\n→ 201 Created\n  Location: /users/44', S(lt(3) - 0.1, lt(3) + 0.5, u), "teal");
    keyTag("PUT = whole thing, known URL", S(lt(1) + 3.0, lt(1) + 3.8, u) * (1 - S(lt(3) - 0.4, lt(3), u)), "amber");
    label("/users/…", V(CX[1], 1.6, 0), "small", S(q0 + 0.2, q0 + 0.7, u));
    keyTag("POST: the server picks the id", S(lt(3) + 3.0, lt(3) + 3.8, u), "teal");
  } };
})();

// 4 · The wrong verb: a prefetcher deletes an email via GET; retries after a timeout
const B4 = (() => {
  const g = new THREE.Group(), gA = new THREE.Group(), gB = new THREE.Group(); g.add(gA, gB);
  const mails = [7, 8, 9].map((n, i) => { const m = cell(C.blue, 2.6, 0.6, 1.2, 0.4); at(m, 7.2, 0.4 + i * 0.8, 0); gA.add(m); return m; });
  const bot = sph(0.4, glow(C.grey, 0.7)); at(bot, 2.4, 3.4, 0); gA.add(bot);
  const hit = packet(C.red, 0.34); gA.add(hit);
  const cache = cell(C.violet, 1.4, 0.8, 1.0, 0.45); at(cache, 4.6, 0.4, 1.6); gA.add(cache);
  const lap = laptop(C.blue, 0.7); at(lap, 1.6, 0, 0); gB.add(lap);
  const sv = server(); at(sv, 8.6, 0, 0); gB.add(sv);
  const A = V(2.0, 1.3, 0), B = V(8.0, 1.3, 0), P = [A, V(5, 2.1, 0), B], R = [B, V(5, 2.1, 0), A];
  const e1 = envelope(C.violet, 0.6), lost = envelope(C.teal, 0.6), e2 = envelope(C.violet, 0.6), rep = envelope(C.teal, 0.6); gB.add(e1, lost, e2, rep);
  const ok = [0, 1, 2].map(() => { const p = packet(C.teal, 0.3); gB.add(p); return p; });
  return { group: g, update(u, lt) {
    DEF(u);
    const aA = 1 - S(lt(3) - 0.4, lt(3) + 0.2, u), aB = S(lt(3) - 0.2, lt(3) + 0.4, u);
    setOpacity(gA, aA); setOpacity(gB, aB);
    const h0 = lt(1) + 3.2;
    const ha = fly(hit, u, [V(2.4, 3.4, 0), V(5.5, 3.0, 0.4), V(7.2, 2.0, 0.4)], h0, h0 + 0.9, 0) * aA;
    const gone = S(h0 + 0.9, h0 + 1.2, u);
    mails.forEach((m, i) => { pop(m, S(0.4 + i * 0.2, 1.0 + i * 0.2, u) * (i === 2 ? 1 - gone : 1)); label(`email ${7 + i}`, m.position.clone().add(V(0, 0, 0.7)), "num s", aA * (i === 2 ? 1 - gone : 1) * S(0.6, 1.2, u)); });
    fx("poof", V(7.2, 2.0, 0.3), u, h0 + 0.9, { size: 1.3 });   // a GET deleted the email
    pop(bot, S(lt(1) + 1.8, lt(1) + 2.4, u) * aA);
    label("link prefetcher", V(2.4, 4.3, 0), "small", S(lt(1) + 2.0, lt(1) + 2.6, u) * aA);
    label("GET /emails/9/delete", above(hit, 0.45), "code red", ha);
    pop(cache, S(lt(2) + 0.4, lt(2) + 0.9, u) * aA);
    label("cache: may replay GET", V(4.6, -0.4, 2.2), "tag violet", S(lt(2) + 0.6, lt(2) + 1.2, u) * aA);
    panel('<a href="/emails/9/delete">', S(lt(1) - 0.2, lt(1) + 0.5, u) * (1 - S(lt(2) + 2.0, lt(2) + 2.5, u)), "red");
    panel("✗ GET    /emails/9/delete\n✓ DELETE /emails/9", S(lt(2) + 2.2, lt(2) + 2.8, u) * aA, "teal");
    // retries: safe and idempotent calls freely
    const r0 = lt(3) + 0.6;
    ["GET", "PUT", "DELETE"].forEach((m, i) => { const t = r0 + i * 0.5; label(`${m} · retry ✓`, above(ok[i], 0.45), "code teal", fly(ok[i], u, P, t, t + 1.0, 0.1) * aB); });
    // POST with an idempotency key: the retry gets the first answer back
    const b = lt(4) + 0.4;
    label("POST /payments · Idempotency-Key: k-81f2", V(5, 3.6, 0), "code violet", S(b, b + 0.5, u));
    fly(e1, u, P, b + 0.2, b + 1.1, 0.05);
    const la = fly(lost, u, R, b + 1.4, b + 2.6, 0); tint(lost, colLerp(C.teal, C.red, S(b + 1.7, b + 2.1, u)));
    label("timeout", above(lost, 0.5), "code red", la * S(b + 1.8, b + 2.0, u));
    label("retry · same key", above(e2, 0.5), "code violet", fly(e2, u, P, b + 2.8, b + 3.7, 0.05));
    label("200 · receipt #1 (replayed)", above(rep, 0.5), "code teal", fly(rep, u, R, b + 4.0, b + 5.0, 1.5));
    fx("sparkle", V(2.0, 1.6, 0), u, b + 5.0, { pal: "teal", size: 1.1 });   // charged once
    label("seen k-81f2", V(8.6, 2.5, 0), "small violet", S(b + 3.7, b + 4.1, u));
    keyTag("Never change state on GET", S(lt(2) + 1.2, lt(2) + 2.0, u) * (1 - S(lt(4) - 0.3, lt(4), u)), "red");
    keyTag("POST retries need a key", S(lt(4) + 5.2, lt(4) + 5.9, u), "violet");
  } };
})();

lessonRun({
  course: "APIs", n: 3, title: "HTTP methods", color: C.teal,
  takeaway: "Safe changes nothing, idempotent repeats safely, and never change state on GET.",
  beats: [
    { t: "Five verbs", scene: FILM[3] },
    { t: "Safe and idempotent", scene: B2 },
    { t: "PUT, PATCH or POST", scene: B3 },
    { t: "The wrong verb", scene: B4 },
  ],
});
