// Lesson video apis-04 · Status codes. Beat 1 reuses the film's four-columns scene; beats 2-4 cover what the quiz,
// exercises, assignment and code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, clamp, mat, glow, box, sph, cell, at, glassBox, setOpacity, pop, tint, colLerp, server, packet,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, fly, above, evenly } from "../../kits/apis/kit.js";

const DEF = (u) => camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)]], 0.4);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const bar = (b, x0, y, z, w, k) => { b.scale.x = Math.max(0.001, k); b.position.set(x0 + (w * k) / 2, y, z); b.visible = k > 0.002; };

// 2 · Success, precisely: 200, 201 + Location, 202 + status URL, 204
const B2 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue, 0.75); at(lap, 1.2, 0, 0); g.add(lap);
  const sv = server(); at(sv, 8.6, 0, -0.4); g.add(sv);
  const A = V(1.7, 1.3, 0), B = V(8.0, 1.3, 0), P = [A, V(4.9, 2.2, 0), B], R = [...P].reverse();
  const req = [0, 1, 2, 3].map(() => { const e = envelope(C.amber, 0.6); g.add(e); return e; });
  const res = [0, 1, 2, 3].map((i) => { const e = envelope(i === 3 ? C.grey : C.teal, i === 3 ? 0.45 : 0.6); g.add(e); return e; });
  const neu = cell(C.teal, 1.2, 0.9, 1.0, 0.45); at(neu, 6.6, 0.45, 2.0); g.add(neu);
  const job = cell(C.violet, 1, 0.3, 0.5, 0.6); g.add(job);
  const polls = [0, 1].map(() => { const p = packet(C.violet, 0.3); g.add(p); return p; });
  const RQ = ["GET /orders/7", "POST /orders", "POST /reports", "DELETE /orders/8"];
  const RS = ['200 OK  { "id": 7, … }', "201 Created · Location: /orders/8", "202 Accepted · /reports/jobs/91", "204 No Content"];
  return { group: g, update(u, lt) {
    DEF(u);
    for (let i = 0; i < 4; i++) {
      const t = lt(i) + (i ? 0.4 : 1.6), last = i === 2 ? t + 3.0 : lt(i + 1) - 0.4;
      label(RQ[i], above(req[i], 0.5), "code amber", fly(req[i], u, P, t, t + 0.9, 0.05));
      const ra = fly(res[i], u, R, t + 1.2, t + 2.1, Math.max(0.3, last - t - 2.1));
      label(RS[i], i === 3 ? V(4.9, 3.0, 0) : above(res[i], 0.5), "code " + (i === 3 ? "" : "teal"), i === 3 ? S(t + 1.3, t + 1.7, u) * (1 - S(lt(4) - 0.6, lt(4), u)) : ra);
    }
    // 201: the new resource exists, and Location points at it
    const made = S(lt(1) + 1.4, lt(1) + 1.8, u), del = S(lt(3) + 1.2, lt(3) + 1.5, u);
    pop(neu, made * (1 - del)); label("/orders/8", V(6.6, -0.3, 2.6), "small teal", made * (1 - del));
    fx("spawn", V(6.6, 0.5, 2.0), u, lt(1) + 1.4, { size: 0.9 });     // created
    fx("poof", V(6.6, 0.5, 2.0), u, lt(3) + 1.2, { size: 1.1 });      // deleted
    // 202: a job runs on its own; the client polls the status URL
    const j0 = lt(2) + 1.4, jk = S(j0, j0 + 3.6, u);
    bar(job, 7.6, 2.6, 0, 2.0, jk * (1 - S(lt(3) - 0.4, lt(3), u)));
    label(jk < 1 ? "report job · running" : "report job · done ✓", V(8.6, 3.2, 0), "small violet", S(j0, j0 + 0.4, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    polls.forEach((p, i) => { const t = j0 + 1.6 + i * 1.8; label(i ? "GET …/91 → done" : "GET …/91 → running", above(p, 0.45), "code violet", fly(p, u, P, t, t + 0.9, 0.3)); });
    keyTag("202 = queued, not done", S(lt(2) + 2.0, lt(2) + 2.8, u), "violet");
  } };
})();

// 3 · Choosing a 4xx: questions in order; a request drops through until the first yes
const B3 = (() => {
  const g = new THREE.Group();
  const Q = [["429", "too many requests?"], ["400", "body won't parse?"], ["401", "no valid credentials?"], ["403", "known, but not allowed?"],
    ["404", "not there?"], ["405", "wrong method?"], ["409", "clashes with state?"], ["422", "parses, makes no sense?"]];
  const Y = (j) => 4.6 - j * 0.6, X = 4.6;
  const rows = Q.map((_, j) => { const c = cell(C.amber, 1.3, 0.42, 0.8, 0.35); at(c, X, Y(j), 0); g.add(c); return c; });
  const balls = [0, 1].map(() => { const b = sph(0.22, glow(C.red, 1.0)); g.add(b); return b; });
  // the ball reaches row r one row at a time, then is thrown out to the right with that code
  const drop = (b, u, t, r) => {
    const f = clamp((u - t) / 0.3, 0, r + 0.0001); const out = S(t + r * 0.3 + 0.3, t + r * 0.3 + 0.9, u);
    b.position.set(lerp(X - 1.2, 2.3, out), lerp(Y(0) + 0.6 - 0.6 * f, Y(r), S(0, 1, out)), 0.4);
    pop(b, S(t - 0.2, t, u)); return out;
  };
  return { group: g, update(u, lt) {
    DEF(u);
    const RT = [lt(1), lt(1) + 2.8, lt(1) + 5.6, lt(2), lt(2) + 3.0, lt(2) + 5.4, lt(3), lt(3) + 3.4];
    rows.forEach((c, j) => {
      const a = S(RT[j], RT[j] + 0.5, u); pop(c, a);
      label(Q[j][0], c.position.clone().add(V(0, 0, 0.5)), "num s", a);
      label(Q[j][1], V(X + 3.1, Y(j), 0), "small", a);
    });
    label("else → 2xx", V(X, Y(8) - 0.15, 0), "small teal", S(lt(3) + 3.0, lt(3) + 3.6, u));
    label("stop at the first yes", V(X, Y(0) + 0.9, 0), "tag amber", S(lt(0) + 1.8, lt(0) + 2.4, u) * (1 - S(lt(4) - 0.4, lt(4), u)));
    // examples: another customer's invoice → 403; end before start → 422
    const t1 = lt(4) + 0.6, t2 = lt(4) + 5.4;
    const o1 = drop(balls[0], u, t1, 3), o2 = drop(balls[1], u, t2, 7);
    tint(rows[3], colLerp(C.amber, C.red, win(t1 + 0.9, t2, u, 0.3))); tint(rows[7], colLerp(C.amber, C.red, S(t2 + 2.1, t2 + 2.5, u)));
    label("403 · or 404 to hide it", V(1.3, Y(3) + 0.5, 0.4), "code red", o1 * (1 - S(t2 - 0.3, t2, u)));
    label("422 · not 400", V(1.3, Y(7) + 0.5, 0.4), "code red", o2);
    pop(balls[0], (balls[0].visible ? 1 : 0) * (1 - S(t2 - 0.3, t2, u)));
    panel('GET /invoices/77\ncaller: Ana (logged in)\ninvoice owner: Ben', S(t1 - 0.4, t1, u) * (1 - S(t2 - 0.6, t2 - 0.2, u)));
    panel('POST /bookings\n{ "start_date": "2025-05-10",\n  "end_date":   "2025-05-01" }', S(t2 - 0.4, t2, u), "amber");
    fx("spark", V(2.3, Y(7), 0.4), u, t2 + 2.6, { size: 0.9 });
    keyTag("401 who? · 403 not allowed", S(lt(2) + 1.0, lt(2) + 1.8, u), "amber");
  } };
})();

// 4 · Retry or not: 4xx unchanged fails again; 5xx with backoff; Retry-After; never 200 with an error inside
const B4 = (() => {
  const g = new THREE.Group(), gA = new THREE.Group(), gB = new THREE.Group(); g.add(gA, gB);
  const lap = laptop(C.blue, 0.75); at(lap, 1.2, 0, 0); gA.add(lap);
  const sv = server(); at(sv, 8.6, 0, -0.4); gA.add(sv);
  const A = V(1.7, 1.3, 0), B = V(8.0, 1.3, 0), P = [A, V(4.9, 2.1, 0), B], R = [...P].reverse();
  const env = Array.from({ length: 10 }, (_, i) => { const e = envelope(i % 2 ? C.red : C.amber, 0.55); gA.add(e); return e; });
  const waits = [1, 2, 4].map(() => { const b = cell(C.violet, 1, 0.3, 0.5, 0.6); gA.add(b); return b; });
  // the dashboard
  const b2 = cell(C.teal, 1.4, 1, 1.0, 0.45), b5 = cell(C.red, 1.4, 1, 1.0, 0.45); at(b2, 5.0, 0, 0); at(b5, 7.6, 0, 0); gB.add(b2, b5);
  const lie = envelope(C.teal, 0.6); gB.add(lie);
  return { group: g, update(u, lt) {
    DEF(u);
    const aA = 1 - S(lt(3) - 0.4, lt(3) + 0.2, u), aB = S(lt(3) - 0.2, lt(3) + 0.4, u);
    setOpacity(gA, aA); setOpacity(gB, aB);
    const ex = (i, rq, rs, t, cls = "red") => {
      label(rq, above(env[2 * i], 0.5), "code amber", fly(env[2 * i], u, P, t, t + 0.8, 0.05) * aA);
      label(rs, above(env[2 * i + 1], 0.5), "code " + cls, fly(env[2 * i + 1], u, R, t + 1.0, t + 1.8, 0.3) * aA);
    };
    // 4xx: resend unchanged → same answer
    ex(0, 'POST /orders { "qty": -1 }', "422", lt(0) + 0.6); ex(1, "same again", "422 again", lt(0) + 3.0);
    label("✗ don't retry unchanged", V(4.9, 3.6, 0), "tag red", win(lt(0) + 4.8, lt(1) + 1.8, u));
    // 5xx: back off 1 s, 2 s, 4 s, then it works
    const b0 = lt(1) + 0.2;
    ex(2, "GET /orders", "503", b0);
    let x = 2.6; const W = [b0 + 2.0, b0 + 2.6, b0 + 3.4];
    [1, 2, 4].forEach((s, i) => { const k = S(W[i], W[i] + 0.5, u) * (1 - S(lt(2) + 3.4, lt(2) + 3.8, u)); bar(waits[i], x, 3.4, 0, s * 0.8, k); label(`wait ${s} s`, V(x + s * 0.4, 4.0, 0), "small violet", k); x += s * 0.8 + 0.25 * k; });
    ex(3, "retry", "200 OK", b0 + 4.2, "teal");
    fx("sparkle", A.clone().add(V(0, 0.4, 0)), u, b0 + 6.0, { pal: "teal", size: 1.0 });
    // 429 / 503 carry Retry-After
    ex(4, "GET /orders", "429 · Retry-After: 30", lt(2) + 0.4, "amber");
    label("Retry-After: wait 30 s, then try again", V(4.9, 4.6, 0), "tag amber", S(lt(2) + 1.6, lt(2) + 2.2, u) * aA);
    // the dashboard: a 200 with an error inside is counted as success
    const t0 = lt(3) + 0.6, n = S(t0 + 1.2, t0 + 1.6, u);
    b2.scale.y = 2.4 + 0.6 * n; b2.position.y = b2.scale.y / 2; b5.scale.y = 0.4; b5.position.y = 0.2;
    label("2xx", V(5.0, -0.4, 0.8), "num s", aB); label("5xx", V(7.6, -0.4, 0.8), "num s", aB);
    label('200 { "error": "db down" }', above(lie, 0.5), "code red", fly(lie, u, [V(1.5, 2.5, 0), V(3.5, 3.6, 0), V(5.0, 3.2, 0)], t0, t0 + 1.2, 0.2) * aB);
    label("counted as success · alert never fires", V(5.6, 4.2, 0), "tag red", S(t0 + 1.8, t0 + 2.4, u) * aB);
    label("dashboard", V(6.3, 4.9, 0), "small", aB);
    keyTag("Retry 5xx · 429 with backoff", S(lt(2) + 2.4, lt(2) + 3.2, u), "violet");
  } };
})();

lessonRun({
  course: "APIs", n: 4, title: "Status codes", color: C.teal,
  takeaway: "Pick the precise code, retry only 5xx and 429, and never hide an error in a 200.",
  beats: [
    { t: "Four families", scene: FILM[4] },
    { t: "Success, precisely", scene: B2 },
    { t: "Choosing a 4xx", scene: B3 },
    { t: "Retry or not", scene: B4 },
  ],
});
