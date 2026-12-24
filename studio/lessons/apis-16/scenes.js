// Lesson video apis-16 · Versioning. Beat 1 reuses the film's /v1 vs /v2 scene; beats 2-5 cover breaking vs safe
// changes (tolerant reader), resolving the version (path > header > Accept > query, 400s), serving v1 by translating
// from v2 (and Stripe's date gates), and retiring v1 (Deprecation/Sunset, usage). Pure functions of (u, lt).
import { THREE, C, S, V, win, lerp, mat, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, envelope, fly, above } from "../../kits/apis/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const CAM = (u, pos = V(0, 6.0, 16), look = V(0, 1.3, 0)) => camKeys(u, [[0, pos, look]], 0.5);
const phone = (c) => { const p = new THREE.Group(); p.add(at(box(0.8, 1.5, 0.14, mat(0x2a3844), 0.08), 0, 0.75, 0)); p.add(at(box(0.68, 1.26, 0.02, glow(c, 0.5), 0), 0, 0.75, 0.08)); return p; };

// 2 · Safe vs breaking changes; the tolerant reader
const B2 = (() => {
  const g = new THREE.Group();
  const SAFE = ["+ nickname (optional)", "+ GET /badges", "+ ?expand= (optional)"];
  const BRK = ["name → full_name", "− email", "total: 19.99 → 1999", "+ required field in POST"];
  const sc = SAFE.map(() => { const c = cell(C.teal, 3.6, 0.6, 0.4, 0.35); g.add(c); return c; });
  const bc = BRK.map(() => { const c = cell(C.red, 3.6, 0.6, 0.4, 0.35); g.add(c); return c; });
  const ph1 = phone(C.amber), ph2 = phone(C.amber); at(ph1, -6.4, 0, 0.6); at(ph2, -2.6, 0, 3.2); g.add(ph1, ph2);
  const sv = server(); at(sv, 6.6, 0, -0.6); g.add(sv);
  const r1 = envelope(C.teal, 0.6), r2 = envelope(C.teal, 0.6); g.add(r1, r2);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 6.2, 16.5), V(0, 1.6, 0));
    const fadeCards = 1 - S(lt(3) - 0.3, lt(3) + 0.3, u) * 0.75;
    pop(ph1, S(lt(0) + 1.4, lt(0) + 2.0, u)); label("app v3.1 · installed 2022", V(-6.4, -0.5, 1.2), "small amber", S(lt(0) + 1.8, lt(0) + 2.4, u));
    pop(sv, S(0.3, 0.9, u)); label("your API", V(6.6, -0.5, 0), "small", S(0.5, 1.2, u));
    label("safe", V(-1.8, 5.0, 0), "tag teal", S(lt(1) + 0.2, lt(1) + 0.8, u) * fadeCards);
    sc.forEach((c, i) => { const a = S(lt(1) + 0.4 + i * 1.3, lt(1) + 0.9 + i * 1.3, u); at(c, -1.8, 4.1 - i * 0.8, 0); pop(c, a); label(SAFE[i], c.position.clone().add(V(0, 0, 0.3)), "code", a * fadeCards); });
    label("breaking", V(2.6, 5.0, 0), "tag red", S(lt(2) + 0.2, lt(2) + 0.8, u) * fadeCards);
    const bt = [lt(2) + 0.3, lt(2) + 1.6, lt(2) + 2.8, lt(2) + 4.6];
    bc.forEach((c, i) => { const a = S(bt[i], bt[i] + 0.5, u); at(c, 2.6, 4.1 - i * 0.8, 0); pop(c, a); label(BRK[i], c.position.clone().add(V(0, 0, 0.3)), "code", a * fadeCards); });
    fx("spark", V(2.6, 4.1 - 2 * 0.8, 0.3), u, lt(2) + 3.0, { size: 1.0 });
    // line 4: tolerant vs strict reader
    pop(ph2, S(lt(3) + 0.2, lt(3) + 0.7, u));
    label("tolerant reader", V(-6.4, 2.2, 1.0), "small teal", S(lt(3) + 0.4, lt(3) + 1.0, u));
    label("strict reader", V(-2.6, 2.2, 3.6), "small red", S(lt(3) + 0.4, lt(3) + 1.0, u));
    const t0 = lt(3) + 1.2;
    label('{ …, "nickname": "Ana" }', above(r1, 0.5), "code teal", fly(r1, u, [V(6.0, 1.6, -0.4), V(0, 2.2, 0.8), V(-5.9, 1.4, 0.6)], t0, t0 + 1.8, 0.4));
    label('{ …, "nickname": "Ana" }', above(r2, 0.5), "code teal", fly(r2, u, [V(6.0, 1.6, -0.8), V(0, 2.2, 2.0), V(-2.2, 1.4, 3.2)], t0 + 0.2, t0 + 2.0, 0.4));
    fx("sparkle", V(-6.4, 1.0, 0.6), u, t0 + 2.0, { pal: "teal", size: 1.0 });
    fx("boom", V(-2.6, 1.0, 3.2), u, t0 + 2.2, { size: 1.1 });
    label("ignores it ✓", V(-4.4, 0.6, 0.8), "tag teal", S(t0 + 2.2, t0 + 2.8, u));
    label("crashes ✗", V(-0.6, 0.6, 3.4), "tag red", S(t0 + 2.4, t0 + 3.0, u));
    keyTag("Add freely · never rename", S(lt(2) + 5.4, lt(2) + 6.2, u), "teal");
  } };
})();

// 3 · Resolving the version: path > header > Accept > query > default
const B3 = (() => {
  const g = new THREE.Group();
  const SRC = ["path", "header api-version", "header accept", "query version"];
  const slots = SRC.map(() => { const c = cell(C.blue, 4.4, 0.7, 0.5, 0.35); g.add(c); return c; });
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 24), glow(C.amber, 0.8)); ptr.rotation.z = -Math.PI / 2; g.add(ptr);
  const y = (i) => 4.2 - i * 1.0;
  return { group: g, update(u, lt) {
    CAM(u, V(0.6, 5.4, 16), V(0.6, 2.2, 0));
    const VAL = u < lt(1) ? ["/v2/users", "", "application/vnd.acme.v2+json", ""] : ["/users", "API-Version: v1", "—", "?version=3"];
    const appear = S(lt(0) + 1.0, lt(0) + 2.4, u);
    slots.forEach((c, i) => {
      at(c, 2.6, y(i), 0); pop(c, S(lt(0) + 1.0 + i * 0.35, lt(0) + 1.5 + i * 0.35, u));
      label(`${i + 1}  ${SRC[i]}`, V(-1.4, y(i), 0), "small", S(lt(0) + 1.2 + i * 0.35, lt(0) + 1.7 + i * 0.35, u));
    });
    // line 1: order; first one present wins (path in this example)
    const ex1 = u < lt(1);
    [0, 2].forEach((i) => label(VAL[i], slots[i].position.clone().add(V(0, 0, 0.35)), "code", ex1 ? S(lt(0) + 4.4, lt(0) + 4.9, u) : 0));
    tint(slots[0], colLerp(C.blue, C.teal, ex1 ? S(lt(0) + 5.4, lt(0) + 5.8, u) : 0));
    // line 2: example 2: header wins over query
    const e2 = S(lt(2) + 0.6, lt(2) + 1.2, u);
    [0, 1, 3].forEach((i) => label(VAL[i], slots[i].position.clone().add(V(0, 0, 0.35)), "code", ex1 ? 0 : 1));
    if (!ex1) { tint(slots[0], C.dim); tint(slots[1], C.teal); tint(slots[3], C.dim); }
    const pk = S(lt(1) + 2.2, lt(1) + 3.2, u);
    ptr.position.set(0.1, ex1 ? lerp(y(0) + 1, y(0), S(lt(0) + 4.8, lt(0) + 5.4, u)) : lerp(y(0), y(1), pk), 0.3); pop(ptr, S(lt(0) + 4.6, lt(0) + 5.0, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("v2 · source: path", V(2.6, 5.2, 0), "tag teal", S(lt(0) + 5.6, lt(0) + 6.2, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)));
    label("v1 · source: header · deprecated", V(2.6, 5.2, 0), "tag amber", S(lt(1) + 3.4, lt(1) + 4.0, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    // lines: 0 sources + first wins (example 1), 1 example 2, 2 errors + trade-offs
    label("API-Version: two  → 400 invalid version", V(2.6, -0.3, 0.4), "tag red", S(lt(2) + 0.4, lt(2) + 1.0, u) * (1 - S(lt(2) + 3.8, lt(2) + 4.2, u)));
    label("/v9/users  → 400 unsupported version 9", V(2.6, -1.0, 0.4), "tag red", S(lt(2) + 1.8, lt(2) + 2.4, u) * (1 - S(lt(2) + 3.8, lt(2) + 4.2, u)));
    fx("boom", V(2.6, -0.6, 0.4), u, lt(2) + 0.4, { size: 0.9, pal: "smoke" });
    label("path: visible · routable · cacheable", V(2.6, -0.3, 0.4), "tag teal", S(lt(2) + 4.2, lt(2) + 4.8, u));
    label("header: stable URLs · easy to forget", V(2.6, -1.0, 0.4), "tag amber", S(lt(2) + 7.4, lt(2) + 8.0, u));
    keyTag("First source present wins", S(lt(0) + 6.2, lt(0) + 7.0, u), "amber");
  } };
})();

// 4 · One codebase: v2 is the model; v1 is a translation layer. Stripe-style date gates.
const B4 = (() => {
  const g = new THREE.Group();
  const core = server(C.teal, 1.4, 2.2, 1.4); at(core, 5.4, 0, 0); g.add(core);
  const adapt = glassBox(1.0, 2.4, 2.2, C.amber, 0.14); at(adapt, 1.8, 1.2, 0); g.add(adapt);
  const gates = [0, 1, 2].map((i) => { const c = glassBox(0.3, 1.6, 1.6, C.violet, 0.14); at(c, 3.0 - i * 1.8, 0.8, 3.2); g.add(c); return c; });
  const pk = envelope(C.teal, 0.55); g.add(pk);
  return { group: g, update(u, lt) {
    CAM(u, V(1.6, 6.0, 16), V(1.6, 1.6, 0.8));
    pop(core, S(0.3, 0.9, u)); label("one model (v2)", V(5.4, -0.5, 0.8), "small teal", S(0.5, 1.2, u));
    const sB = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    panel('v2:\n{ "total_cents": 1999,\n  "customer": { "id": 7, "name": "Ana" } }', S(lt(0) + 1.6, lt(0) + 2.2, u) * sB, "teal");
    setOpacity(adapt, S(lt(1) + 0.2, lt(1) + 0.8, u) * sB + 0.001); label("v1 adapter", V(1.8, 2.9, 0), "small amber", S(lt(1) + 0.2, lt(1) + 0.8, u) * sB);
    panel('v1:\n{ "total": 19.99,\n  "customer": "Ana" }', S(lt(1) + 1.6, lt(1) + 2.2, u) * sB, "amber", 520);
    fx("zap", V(4.8, 1.4, 0), u, lt(1) + 1.0, { to: V(1.8, 1.4, 0), pal: "teal" });
    label("+ nickname → v1 and v2", V(4.0, 3.8, 0), "tag teal", S(lt(1) + 5.4, lt(1) + 6.0, u) * sB);
    label("cents, nested customer → v2 only", V(4.0, 3.0, 0), "tag red", S(lt(1) + 6.4, lt(1) + 7.0, u) * sB);
    // line 3: date gates
    const D = ["2025-03", "2024-06", "2023-08"];
    gates.forEach((c, i) => { setOpacity(c, S(lt(2) + 0.4 + i * 0.2, lt(2) + 0.9 + i * 0.2, u) + 0.001); label(D[i], V(3.0 - i * 1.8, 2.0, 3.2), "code violet", S(lt(2) + 0.6 + i * 0.2, lt(2) + 1.1 + i * 0.2, u)); });
    label("account pinned: Stripe-Version 2023-08-16", V(-3.6, 3.6, 3.2), "tag violet", S(lt(2) + 2.4, lt(2) + 3.0, u));
    const t0 = lt(2) + 3.6;
    label("today's response", above(pk, 0.5), "code teal", fly(pk, u, [V(5.0, 0.9, 3.2), V(3.0, 0.9, 3.2), V(1.2, 0.9, 3.2), V(-0.6, 0.9, 3.2), V(-2.8, 0.9, 3.2)], t0, t0 + 3.2, 1.0));
    [0, 1, 2].forEach((i) => fx("spark", V(3.0 - i * 1.8, 0.9, 3.2), u, t0 + 0.6 + i * 0.95, { size: 0.7, pal: "arcane" }));
    keyTag("Old versions = translations", S(lt(1) + 2.4, lt(1) + 3.2, u), "amber");
  } };
})();

// 5 · Retiring v1: headers, communication, usage per version, removal after Sunset
const B5 = (() => {
  const g = new THREE.Group(); const N = 10;
  const bars = Array.from({ length: N }, () => { const c = cell(C.amber, 0.45, 1, 0.45, 0.4); g.add(c); return c; });
  const thr = cell(C.teal, 5.6, 0.05, 0.05, 0.8); at(thr, 3.4, 0.4, 0); g.add(thr);
  const sunset = cell(C.red, 0.06, 3.4, 0.06, 0.8); g.add(sunset);
  const H = [3.0, 2.9, 2.6, 2.1, 1.6, 1.1, 0.7, 0.45, 0.3, 0.2];
  return { group: g, update(u, lt) {
    CAM(u, V(1.8, 5.2, 15), V(1.8, 1.6, 0));
    panel("HTTP/1.1 200 OK\nDeprecation: true\nSunset: Sat, 01 Aug 2026 00:00:00 GMT\nLink: <https://docs…/v2-migration>; rel=\"deprecation\"", S(lt(0) + 1.8, lt(0) + 2.4, u) * (1 - S(lt(1) - 0.4, lt(1) + 0.1, u)), "amber");
    label("docs · emails · changelog", V(-2.0, 0.2, 0.4), "tag", S(lt(0) + 4.6, lt(0) + 5.2, u) * (1 - S(lt(1) - 0.4, lt(1) + 0.1, u)));
    // line 1-2: v1 traffic per week falls
    const grow = S(lt(1) + 0.2, lt(1) + 3.0, u);
    bars.forEach((c, i) => { const shown = S(i / N - 0.02, i / N + 0.04, grow); const h = H[i]; c.scale.set(1, Math.max(0.01, h), 1); c.position.set(0.8 + i * 0.6, h / 2, 0); c.visible = grow > 0.01 && shown > 0.05; tint(c, h < 0.4 ? C.teal : C.amber, 0.4); });
    label("v1 requests / week", V(1.6, 3.7, 0), "small amber", S(lt(1) + 0.2, lt(1) + 0.8, u));
    pop(thr, S(lt(1) + 4.4, lt(1) + 5.0, u)); label("agreed threshold", V(7.4, 0.7, 0), "small teal", S(lt(1) + 4.6, lt(1) + 5.2, u));
    at(sunset, 0.8 + 6.5 * 0.6, 1.7, 0); pop(sunset, S(lt(1) + 2.6, lt(1) + 3.1, u)); label("Sunset", V(0.8 + 6.5 * 0.6, 4.1, 0), "tag red", S(lt(1) + 2.7, lt(1) + 3.3, u));
    label("after Sunset + below threshold → remove v1 ✓", V(3.4, -0.7, 0.4), "tag teal", S(lt(1) + 5.8, lt(1) + 6.4, u));
    fx("poof", V(0.8 + 8.5 * 0.6, 0.6, 0.2), u, lt(1) + 6.2, { size: 1.0 });
    keyTag("Remove by the numbers", S(lt(1) + 6.6, lt(1) + 7.4, u), "teal");
  } };
})();

lessonRun({
  course: "APIs", n: 16, title: "Versioning", color: C.teal,
  takeaway: "Add freely, version breaking changes, translate old shapes, retire by Sunset and usage.",
  beats: [
    { t: "Two versions at once", scene: FILM[16] },
    { t: "What breaks a client", scene: B2 },
    { t: "Where the version lives", scene: B3 },
    { t: "One codebase, two shapes", scene: B4 },
    { t: "Retiring v1", scene: B5 },
  ],
});
