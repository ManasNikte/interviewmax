// Lesson video apis-01 · What an API is. Beat 1 reuses the film's contract scene; beats 2-4 cover what the quiz,
// exercises, assignment and code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, cell, at, glassBox, setOpacity, pop, tint, colLerp, server, dbCyl, packet,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, fly, above, evenly } from "../../kits/apis/kit.js";

const DEF = (u) => camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)]], 0.4);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
function phone(color = C.blue) {
  const g = new THREE.Group();
  g.add(box(2.1, 3.2, 0.16, mat(0x2a3844, { r: 0.5 }), 0.12));
  g.add(at(box(1.9, 2.9, 0.02, mat(0x14202b, { e: color, ei: 0.08 }), 0), 0, 0, 0.09));
  return g;
}

// 2 · What is in the contract: rewrite the inside (nothing breaks), rename a field (everything breaks), APIs everywhere
const B2 = (() => {
  const g = new THREE.Group(), main = new THREE.Group(); g.add(main);
  const LZ = [-2.4, -0.6, 1.2];
  const LX = [1.6, 2.5, 3.4];
  const laps = LZ.map((z, i) => { const l = laptop(C.blue, 0.6); at(l, LX[i], 0, z); main.add(l); return l; });
  const shell = glassBox(3.2, 3.0, 2.6, C.violet, 0.08); at(shell, 8.2, 1.5, -0.6); main.add(shell);
  const py = cell(C.amber, 1.9, 0.6, 1.0, 0.5); at(py, 8.2, 2.2, -0.2); main.add(py);
  const go = cell(C.teal, 1.9, 0.6, 1.0, 0.5); at(go, 8.2, 2.2, -0.2); main.add(go);
  const db = dbCyl(C.blue, 0.5, 0.9); at(db, 8.2, 0.05, -0.6); main.add(db);
  const P = (z) => [V(z < -1 ? 1.7 : z < 0 ? 2.6 : 3.5, 1.0, z), V(5.2, 2.0, z * 0.5), V(6.6, 1.3, -0.3)];
  const reqs = [0, 1, 2, 3].map(() => { const e = envelope(C.amber, 0.6); main.add(e); return e; });
  const ress = [0, 1, 2].map(() => { const e = envelope(C.teal, 0.6); main.add(e); return e; });
  const bad = LZ.map(() => { const e = envelope(C.red, 0.55); main.add(e); return e; });
  const OTH = [["HTTP + JSON", "GET /orders/7", C.amber], ["a library", "list.sort()", C.violet], ["an OS call", "read(fd, buf, 512)", C.blue], ["a message queue", "publish(\"orders\", msg)", C.teal]];
  const oth = OTH.map(([, , c], i) => { const k = cell(c, 2.6, 0.7, 1.4, 0.45); at(k, -3.8 + i * 3.8, 0.6, 0); g.add(k); return k; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)], [lt(4) - 0.3, V(1.2, 5.5, 16.5), V(1.2, 1.8, 0), 1.5]], 0.4);
    const mainA = 1 - S(lt(4) - 0.4, lt(4) + 0.3, u); setOpacity(main, mainA);
    // traffic: one round trip per moment, on the middle client
    const T = [lt(0) + 2.0, lt(1) + 2.2, lt(2) + 0.6, lt(3) + 0.4];
    const sw = S(lt(1) + 0.8, lt(1) + 1.6, u), brk = S(lt(3) + 1.2, lt(3) + 1.8, u);
    T.forEach((t, i) => {
      const a = fly(reqs[i], u, P(-0.6), t, t + 1.0, 0.05) * mainA;
      label("GET /orders/7", above(reqs[i], 0.55), "code amber", a);
      if (i === 3) return;
      const b = fly(ress[i], u, [...P(-0.6)].reverse(), t + 1.2, t + 2.2, 0.4) * mainA;
      label('200 { "total": 40 }', above(ress[i], 0.55), "code teal", b);
    });
    // the rename: every client gets a shape it does not understand
    bad.forEach((e, i) => { const a = fly(e, u, [...P(LZ[i])].reverse(), T[3] + 1.2, T[3] + 2.2, 1.6) * mainA; if (i === 1) label('200 { "amount": 40 }', above(e, 0.55), "code red", a); });
    laps.forEach((l) => tint(l.children[1].children[1], colLerp(C.blue, C.red, brk)));
    LZ.forEach((z, i) => fx("boom", V(LX[i], 0.9, z), u, T[3] + 2.15 + i * 0.08, { size: 0.7, seed: i * 31 + 5 }));   // every client breaks
    pop(py, 1 - sw); pop(go, sw);
    label("Python", go.position.clone().add(V(0, 0, 0.6)), "num s", (1 - sw) * mainA * S(0.6, 1.2, u));
    label("Go", go.position.clone().add(V(0, 0, 0.6)), "num s", sw * mainA);
    label("order service", V(8.2, 3.45, -0.6), "small violet", mainA * S(0.6, 1.2, u));
    label("clients", V(2.3, 2.3, -1.2), "small", mainA * S(0.6, 1.2, u));
    label("clients: no change ✓", V(4.6, 3.6, 0), "tag teal", win(lt(1) + 3.4, lt(2) + 0.2, u));
    label("table: ord_tbl_v2 · internal", V(8.2, -0.5, 1.2), "small dim", S(lt(2) + 0.3, lt(2) + 0.9, u) * mainA);
    label("✗ not in the contract", V(8.2, 4.1, -0.6), "tag red", win(lt(2) + 1.0, lt(3) - 0.2, u));
    label("total → amount: breaking change", V(5.0, 4.0, 0), "tag red", S(lt(3) + 2.4, lt(3) + 3.0, u) * mainA);
    panel('GET /orders/{id}\nAuthorization: Bearer …\n\n200 { "id", "status", "total" }\n404 { "error": "not_found" }',
      S(lt(0) + 1.0, lt(0) + 1.8, u) * mainA);
    // APIs everywhere
    oth.forEach((k, i) => {
      const a = S(lt(4) + 0.3 + i * 0.9, lt(4) + 0.9 + i * 0.9, u); pop(k, a);
      label(OTH[i][0], k.position.clone().add(V(0, 1.0, 0)), "tag " + ["amber", "violet", "blue", "teal"][i], a);
      label(OTH[i][1], k.position.clone().add(V(0, -0.85, 0.9)), "code", a);
    });
    keyTag("Change the inside, keep the shape", S(lt(3) + 3.0, lt(3) + 3.8, u), "amber");
  } };
})();

// 3 · Check requests at the door: collect every violation, reply 400 once
const B3 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue, 0.8); at(lap, 2.0, 0, 0); g.add(lap);
  const gate = glassBox(0.3, 3.0, 2.4, C.red, 0.2); at(gate, 5.4, 1.5, 0); g.add(gate);
  const sv = server(); at(sv, 8.6, 0, -0.4); g.add(sv);
  const req = envelope(C.amber, 0.7), res = envelope(C.red, 0.7); g.add(req, res);
  const pings = [0, 1, 2, 3].map(() => { const p = packet(C.red, 0.3); g.add(p); return p; });
  const ERR = ["method: expected POST", "path: expected /orders", "missing: sku", "type: qty should be number"];
  const A = V(2.4, 1.3, 0), G = V(5.1, 1.3, 0);
  return { group: g, update(u, lt) {
    DEF(u);
    // the request walks up to the gate and waits there
    const t0 = lt(2) + 0.2; const k = S(t0, t0 + 1.4, u);
    req.position.copy(A.clone().lerp(G, k)); pop(req, S(t0 - 0.3, t0, u) * (1 - S(lt(3) + 3.4, lt(3) + 3.8, u)));
    label('PUT /order  { "qty": "2" }', above(req, 0.6), "code amber", req.visible ? 1 : 0);
    tint(gate, colLerp(C.violet, C.red, S(lt(3), lt(3) + 0.5, u)), 0.5);
    // every check runs; every violation is collected
    const E = evenly(lt(3) + 0.3, lt(3) + 2.4, 4);
    ERR.forEach((s, i) => label(s, V(8.4, 4.3 - i * 0.62, 0), "code red", S(E[i], E[i] + 0.4, u) * (1 - S(lt(5) - 0.4, lt(5), u))));
    fx("boom", G, u, lt(3) + 2.6, { size: 0.8 });   // the request is rejected at the door
    const ra = fly(res, u, [G, V(3.8, 2.0, 0), A], lt(3) + 3.0, lt(3) + 4.0, 0.8);
    label("400 · errors: [4 items]", above(res, 0.6), "code red", ra);
    // first-error-only: one error per reply, four round trips
    const R = evenly(lt(4) + 0.4, lt(4) + 3.4, 4);
    pings.forEach((p, i) => {
      const a = S(R[i], R[i] + 0.1, u) * (1 - S(R[i] + 0.8, R[i] + 0.9, u)); const f = S(R[i], R[i] + 0.8, u);
      p.position.copy(A.clone().lerp(G, 1 - Math.abs(2 * f - 1)).add(V(0, 0.4, 0))); pop(p, a * (u < lt(5) ? 1 : 0));
    });
    const n = R.filter((t) => u >= t).length;
    label(`one error per reply: round trip ${n}`, V(3.8, 3.2, 0), "tag red", n ? win(lt(4) + 0.4, lt(5) - 0.3, u) : 0);
    label("all errors at once: 1 round trip", V(3.8, 4.0, 0), "tag teal", win(lt(4) + 3.8, lt(5) - 0.3, u));
    label("client", V(2.0, -0.5, 0.9), "small", S(0.6, 1.2, u)); label("the door", V(5.4, 3.4, 0), "small", S(0.6, 1.2, u) * (1 - S(lt(4), lt(4) + 0.4, u)));
    label("business logic", V(8.6, -0.5, 0.8), "small", S(0.6, 1.2, u));
    panel('contract\n  POST /orders\n  required: sku, qty\n  types: sku string,\n         qty number', S(lt(1) - 0.2, lt(1) + 0.6, u) * (1 - S(lt(5) - 0.4, lt(5), u)));
    panel('"put" vs "PUT"   compare ignoring case\nqty: true        not a number ✗\nbody: null       = {} → missing sku, qty',
      S(lt(5) - 0.2, lt(5) + 0.4, u), "amber");
    keyTag("Report every error at once", S(lt(4) + 4.0, lt(4) + 4.8, u), "teal");
  } };
})();

// 4 · Design outside-in: table-shaped endpoints (4 round trips) vs one use-case endpoint; name the failures
const B4 = (() => {
  const g = new THREE.Group();
  const ph = phone(C.blue); at(ph, -0.2, 1.75, 1.2); g.add(ph);
  const TB = ["members", "loans", "books"];
  const tabs = TB.map((s, i) => { const c = cell(C.blue, 2.0, 0.7, 1.2, 0.35); at(c, 8.4, 0.5 + i * 1.15, -0.4); g.add(c); return c; });
  const me = cell(C.teal, 2.6, 0.8, 1.4, 0.5); at(me, 5.0, 1.6, 0); g.add(me);
  const pk = [0, 1, 2, 3].map(() => { const p = packet(C.amber, 0.32); g.add(p); return p; });
  const one = envelope(C.teal, 0.6); g.add(one);
  const PH = V(0.9, 2.2, 1.2);
  const CALLS = ["GET /loans?member=7", "GET /books/12", "GET /books/31", "GET /books/58"];
  return { group: g, update(u, lt) {
    DEF(u);
    label("My loans", V(-0.2, 2.95, 1.4), "small", S(lt(1), lt(1) + 0.6, u));
    ["Dune · due May 3", "Emma · due May 9", "Ubik · due May 14"].forEach((s, i) => label(s, V(-0.2, 2.3 - i * 0.55, 1.4), "small", S(lt(1) + 0.6 + i * 0.3, lt(1) + 1.1 + i * 0.3, u)));
    const inside = 1 - S(lt(3) - 0.4, lt(3) + 0.3, u);
    tabs.forEach((c, i) => { pop(c, S(0.5 + i * 0.2, 1.1 + i * 0.2, u)); setOpacity(c, 1 - 0.7 * (1 - inside)); label(TB[i], c.position.clone().add(V(0, 0, 0.7)), "num s", S(0.8, 1.4, u) * (0.3 + 0.7 * inside)); });
    label("your tables", V(8.4, 4.1, -0.4), "small dim", S(0.8, 1.4, u) * inside);
    const R = evenly(lt(2) + 1.0, lt(2) + 5.0, 4);
    pk.forEach((p, i) => { const tgt = tabs[i ? 2 : 1].position.clone().add(V(-1.1, 0, 0.3)); fly(p, u, [PH, V(4.5, 3.2, 0.5), tgt], R[i], R[i] + 0.8, 0.05); });
    CALLS.forEach((s, i) => label(s, V(4.6, 4.6 - i * 0.55, 0), "code amber", S(R[i], R[i] + 0.3, u) * inside));
    label("4 round trips · tied to your schema", V(4.6, 2.2, 0.6), "tag red", S(R[3] + 0.9, R[3] + 1.5, u) * inside);
    // the use-case endpoint
    pop(me, S(lt(3) + 0.2, lt(3) + 0.8, u));
    label("GET /me/loans", me.position.clone().add(V(0, 0, 0.8)), "num s", S(lt(3) + 0.4, lt(3) + 1.0, u));
    const oa = fly(one, u, [me.position.clone().add(V(-1.3, 0.2, 0.4)), V(2.6, 2.9, 1), PH], lt(3) + 1.8, lt(3) + 2.8, 0.6);
    label('[{ "title": "Dune", "due": "2025-05-03" }, …]', V(5.0, 3.4, 0), "code teal", S(lt(3) + 2.6, lt(3) + 3.2, u) * (1 - S(lt(4) - 0.3, lt(4) + 0.2, u)));
    fx("sparkle", PH, u, lt(3) + 2.8, { pal: "teal", size: 1.2 });   // the screen gets everything in one call
    label("1 round trip", V(5.0, 0.6, 0.6), "tag teal", S(lt(3) + 3.0, lt(3) + 3.6, u));
    pop(one, oa);
    // failures, named in the contract
    label("POST /holds { book: 999 }  →  404 Not Found", V(5.6, 4.4, 0), "code red", S(lt(4) + 1.4, lt(4) + 2.0, u));
    label("POST /holds { book: 12 } again  →  409 Conflict", V(5.6, 3.6, 0), "code red", S(lt(4) + 3.4, lt(4) + 4.0, u));
    keyTag("Design from the use case", S(lt(3) + 3.4, lt(3) + 4.2, u), "teal");
  } };
})();

lessonRun({
  course: "APIs", n: 1, title: "What an API is", color: C.teal,
  takeaway: "A contract: change the inside, keep the shape, validate at the door, design outside-in.",
  beats: [
    { t: "The contract", scene: FILM[1] },
    { t: "What's in the contract", scene: B2 },
    { t: "Check at the door", scene: B3 },
    { t: "Design outside-in", scene: B4 },
  ],
});
