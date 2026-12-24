// Lesson video apis-20 · Documentation and error design. Beat 1 reuses the film's docs/errors scene; beats 2-5 cover
// spec-first OpenAPI (docs, SDKs, mocks, contract tests, good docs), the Problem Details envelope with a stable code,
// 422 field errors and not leaking internals in 500s, and choosing one error by priority (the code problem).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, mat, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, rod, cell, server, dbCyl, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, bookTower, fly, above } from "../../kits/apis/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const CAM = (u, pos = V(0, 6.0, 16), look = V(0, 1.3, 0)) => camKeys(u, [[0, pos, look]], 0.5);
const grow = (r, a, b, k) => { r.userData.set(a, a.clone().lerp(b, Math.max(0.01, k))); r.visible = k > 0.01; };

// 2 · Spec first: one OpenAPI file → docs, SDKs, mock server, contract tests
const B2 = (() => {
  const g = new THREE.Group();
  const spec = box(1.6, 2.0, 0.12, mat(C.violet, { e: C.violet, ei: 0.5 }), 0.05); at(spec, 1.4, 1.6, 0); g.add(spec);
  const OUT = [["reference docs", V(6.6, 3.8, 0)], ["SDKs: Python · JS · Go", V(6.6, 2.4, 0)], ["mock server", V(6.6, 1.0, 0)], ["contract tests", V(6.6, -0.4, 0)]];
  const outs = OUT.map(([, p], i) => { const c = cell([C.blue, C.teal, C.amber, C.green][i], 1.0, 0.7, 0.7, 0.45); c.position.copy(p); g.add(c); return c; });
  const rays = OUT.map(() => { const r = rod(C.violet, 0.04); g.add(r); return r; });
  const fe = laptop(C.pink, 0.6); at(fe, 8.6, 0, 0.8); g.add(fe);
  return { group: g, update(u, lt) {
    CAM(u, V(2.4, 5.4, 16), V(2.4, 1.6, 0));
    panel("openapi: 3.1.0\npaths:\n  /v1/transfers:\n    post:\n      requestBody: { $ref: Transfer }\n      responses:\n        '201': { $ref: Transfer }\n        '422': { $ref: Problem }", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "violet");
    pop(spec, S(lt(0) + 1.8, lt(0) + 2.4, u)); label("openapi.yaml", V(1.4, 3.0, 0), "code violet", S(lt(0) + 2.0, lt(0) + 2.6, u));
    label("reviewed like code", V(1.4, 0.0, 0.4), "small", S(lt(0) + 4.0, lt(0) + 4.6, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    OUT.forEach(([t, p], i) => {
      const k = S(lt(1) + 0.3 + i * 1.2, lt(1) + 0.9 + i * 1.2, u);
      grow(rays[i], V(2.2, 1.6, 0), p.clone().add(V(-0.55, 0, 0)), k); pop(outs[i], k); label(t, p.clone().add(V(0, 0.62, 0.2)), "small", k);
    });
    fx("ring", V(1.4, 1.6, 0.2), u, lt(1) + 0.4, { size: 1.4, pal: "arcane" });
    // line 2: front end builds against the mock
    pop(fe, S(lt(1) + 3.0, lt(1) + 3.6, u)); label("front-end team", V(8.6, -0.6, 1.4), "small", S(lt(1) + 3.2, lt(1) + 3.8, u));
    fx("zap", V(8.2, 1.0, 0.8), u, lt(1) + 4.0, { to: V(7.0, 1.0, 0), pal: "teal" });
    // line 3: what great docs contain
    panel("Quick start (5 minutes)\n  1. get a sandbox key\n  2. curl -X POST …/v1/transfers\n\nExamples: curl · Python · JavaScript\nErrors:   every code + what to do", S(lt(2) - 0.1, lt(2) + 0.5, u), "teal");
    keyTag("One spec, many outputs", S(lt(1) + 5.4, lt(1) + 6.2, u), "violet");
  } };
})();

// 3 · One error shape: RFC 9457 Problem Details + code + request_id; branch on code, not message
const B3 = (() => {
  const g = new THREE.Group();
  const cl = laptop(C.blue, 0.8); at(cl, 3.6, 0, 1.2); g.add(cl);
  const good = cell(C.teal, 3.4, 0.55, 0.4, 0.4), bad = cell(C.red, 3.4, 0.55, 0.4, 0.4); at(good, 3.6, 3.4, 0); at(bad, 3.6, 2.4, 0); g.add(good, bad);
  return { group: g, update(u, lt) {
    CAM(u, V(2.0, 5.4, 16), V(2.0, 1.8, 0));
    panel('HTTP/1.1 422\nContent-Type: application/problem+json\n\n{ "type": "https://errors.example.com/insufficient_funds",\n  "title": "Unprocessable Content",\n  "status": 422,\n  "detail": "Balance is 12.00, transfer is 50.00",\n  "code": "insufficient_funds",\n  "request_id": "req_9f2c" }', S(lt(0) + 1.8, lt(0) + 2.4, u) * (1 - S(lt(2) + 0.1, lt(2) + 0.6, u)), "");
    label("type · title · status · detail", V(4.6, 4.6, 0), "tag violet", S(lt(0) + 3.4, lt(0) + 4.0, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("+ code · request_id", V(4.6, 3.8, 0), "tag teal", S(lt(1) + 0.4, lt(1) + 1.0, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    // line 3: branching
    pop(cl, S(lt(2), lt(2) + 0.5, u)); label("client code", V(3.6, -0.5, 1.8), "small", S(lt(2), lt(2) + 0.5, u));
    pop(good, S(lt(2) + 0.3, lt(2) + 0.8, u)); pop(bad, S(lt(2) + 1.0, lt(2) + 1.5, u));
    label('if (err.code === "insufficient_funds")', V(3.6, 3.4, 0.3), "code teal", S(lt(2) + 0.5, lt(2) + 1.0, u));
    label('if (err.detail.includes("Balance"))', V(3.6, 2.4, 0.3), "code red", S(lt(2) + 1.2, lt(2) + 1.7, u));
    label('detail reworded: "Not enough money" → breaks ✗', V(3.6, 4.4, 0), "tag red", S(lt(2) + 2.8, lt(2) + 3.4, u));
    fx("boom", V(5.4, 2.4, 0.3), u, lt(2) + 3.2, { size: 1.0 });
    fx("sparkle", V(5.4, 3.4, 0.3), u, lt(2) + 4.2, { pal: "teal", size: 1.0 });
    keyTag("Branch on code, not message", S(lt(2) + 4.4, lt(2) + 5.2, u), "teal");
  } };
})();

// 4 · 422 with sorted field errors; a 500 that leaks vs a safe 500 + logs
const B4 = (() => {
  const g = new THREE.Group();
  const form = box(3.0, 2.6, 0.12, mat(0xe8eef2, { e: 0xe8eef2, ei: 0.12 }), 0.05); at(form, 5.0, 2.0, 0); g.add(form);
  const f1 = cell(C.blue, 2.4, 0.5, 0.2, 0.4), f2 = cell(C.blue, 2.4, 0.5, 0.2, 0.4); at(f1, 5.0, 2.6, 0.15); at(f2, 5.0, 1.6, 0.15); g.add(f1, f2);
  const logs = dbCyl(C.violet, 0.7, 1.1); at(logs, 5.2, 0, -0.4); g.add(logs);
  return { group: g, update(u, lt) {
    CAM(u, V(2.0, 5.4, 16), V(2.0, 1.8, 0));
    const pA = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    pop(form, S(lt(0) + 0.8, lt(0) + 1.4, u) * pA); pop(f1, S(lt(0) + 1.0, lt(0) + 1.6, u) * pA); pop(f2, S(lt(0) + 1.2, lt(0) + 1.8, u) * pA);
    const bad = S(lt(0) + 2.0, lt(0) + 2.6, u);
    tint(f1, colLerp(C.blue, C.red, bad)); tint(f2, colLerp(C.blue, C.red, bad));
    label("email: ada@", V(5.0, 2.6, 0.4), "code", S(lt(0) + 1.8, lt(0) + 2.4, u) * pA); label("age: 16", V(5.0, 1.6, 0.4), "code", S(lt(0) + 2.0, lt(0) + 2.6, u) * pA);
    panel('422 Unprocessable Content\n{ "code": "validation_failed",\n  "detail": "2 validation errors",\n  "errors": [\n    { "field": "age",   "message": "must be >= 18" },\n    { "field": "email", "message": "must be an email" } ],\n  "request_id": "req_1" }', S(lt(0) + 3.6, lt(0) + 4.2, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "amber");
    label("both fields marked at once ✓", V(5.0, 3.9, 0), "tag teal", S(lt(0) + 6.4, lt(0) + 7.0, u) * pA);
    fx("sparkle", V(5.0, 2.1, 0.3), u, lt(0) + 6.4, { pal: "teal", size: 1.1 });
    label('one bad field → "1 validation error"', V(5.0, 0.2, 0.4), "small amber", S(lt(1) + 2.0, lt(1) + 2.6, u) * pA);
    // lines 3-4: leaking 500 vs safe 500
    panel('500 Internal Server Error\nNullPointerException at OrderRepo.java:88\n  SELECT * FROM orders WHERE …\n  host db-prod-3.internal', S(lt(2) - 0.1, lt(2) + 0.5, u) * (1 - S(lt(2) + 4.2, lt(2) + 4.7, u)), "red");
    fx("boom", [760, 400], u, lt(2) + 1.6, { size: 1.2 });
    panel('500 Internal Server Error\n{ "code": "internal_error",\n  "detail": "An unexpected error occurred",\n  "request_id": "req_9f2c" }', S(lt(2) + 4.4, lt(2) + 5.0, u), "teal");
    pop(logs, S(lt(2) + 8.0, lt(2) + 8.6, u)); label("server logs", V(5.2, -0.5, 0.4), "small violet", S(lt(2) + 8.0, lt(2) + 8.6, u));
    label("req_9f2c → stack trace, SQL, host", V(5.2, 1.8, -0.4), "code violet", S(lt(2) + 8.6, lt(2) + 9.2, u));
    keyTag("No internals in a 500", S(lt(2) + 6.0, lt(2) + 6.8, u), "red");
  } };
})();

// 5 · When errors collide: pick the winner by priority (the code problem)
const B5 = (() => {
  const g = new THREE.Group();
  const PR = ["internal · 500", "unauthenticated · 401", "forbidden · 403", "not_found · 404", "conflict · 409", "validation · 422"];
  const rungs = PR.map((t, i) => { const c = cell(i === 0 ? C.red : C.blue, 3.4, 0.5, 0.4, 0.35); at(c, -3.6, 4.4 - i * 0.7, 0); g.add(c); return c; });
  const LAY = ["auth", "router + db", "validator"];
  const lay = LAY.map((t, i) => { const c = glassBox(2.2, 0.7, 1.6, C.glass, 0.12); at(c, 5.4, 3.6 - i * 1.2, 0); g.add(c); return c; });
  const ch1 = envelope(C.amber, 0.5), ch2 = envelope(C.amber, 0.5), ch3 = envelope(C.red, 0.5); g.add(ch1, ch2, ch3);
  return { group: g, update(u, lt) {
    CAM(u, V(0.8, 5.2, 16), V(0.8, 2.0, 0));
    lay.forEach((c, i) => { setOpacity(c, S(lt(0) + 0.6 + i * 0.3, lt(0) + 1.2 + i * 0.3, u) + 0.001); label(LAY[i], V(5.4, 3.6 - i * 1.2, 0.9), "small", S(lt(0) + 0.8 + i * 0.3, lt(0) + 1.4 + i * 0.3, u)); });
    rungs.forEach((c, i) => { pop(c, S(lt(0) + 2.6 + i * 1.0, lt(0) + 3.1 + i * 1.0, u)); label(PR[i], c.position.clone().add(V(0, 0, 0.3)), "code", S(lt(0) + 2.6 + i * 1.0, lt(0) + 3.1 + i * 1.0, u)); });
    label("highest wins ↑", V(-3.6, 5.2, 0), "small amber", S(lt(0) + 3.0, lt(0) + 3.6, u));
    // line 2: not_found + validation → 404
    const a0 = lt(1) + 0.4;
    label("not_found: order 42", above(ch1, 0.45), "code amber", fly(ch1, u, [V(5.4, 2.4, 0.3), V(1.0, 2.6, 0.6), V(0.6, 4.4 - 3 * 0.7, 0.3)], a0, a0 + 1.6, 30));
    label("validation: x", above(ch2, 0.45), "code amber", fly(ch2, u, [V(5.4, 1.2, 0.3), V(1.0, 1.0, 0.6), V(0.6, 4.4 - 5 * 0.7, 0.3)], a0 + 1.6, a0 + 3.0, 30));
    const win404 = S(lt(1) + 4.6, lt(1) + 5.2, u);
    tint(rungs[3], colLerp(C.blue, C.teal, win404 * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u))));
    label('404 · "order 42 was not found"', V(2.6, -0.4, 0.4), "tag teal", win404 * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    fx("sparkle", V(-3.6, 4.4 - 3 * 0.7, 0.3), u, lt(1) + 4.6, { pal: "teal", size: 1.1 });
    // line 3: unknown kind → internal
    const b0 = lt(2) + 0.3;
    label("kind: \"quota_glitch\" (unknown)", above(ch3, 0.45), "code red", fly(ch3, u, [V(5.4, 3.6, 0.3), V(1.0, 4.6, 0.6), V(0.6, 4.4, 0.3)], b0, b0 + 1.8, 30));
    tint(rungs[0], colLerp(C.red, C.amber, S(b0 + 1.8, b0 + 2.2, u)));
    label('500 · "An unexpected error occurred"', V(2.6, -0.4, 0.4), "tag red", S(b0 + 2.0, b0 + 2.6, u));
    keyTag("One error out: highest priority", S(lt(1) + 5.4, lt(1) + 6.2, u), "amber");
  } };
})();

lessonRun({
  course: "APIs", n: 20, title: "Documentation and error design", color: C.teal,
  takeaway: "One OpenAPI spec, one error shape with a stable code, nothing internal in a 500.",
  beats: [
    { t: "Docs and errors", scene: FILM[20] },
    { t: "Spec first", scene: B2 },
    { t: "One error shape", scene: B3 },
    { t: "Validation and leaks", scene: B4 },
    { t: "When errors collide", scene: B5 },
  ],
});
