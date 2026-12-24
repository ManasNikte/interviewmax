// Lesson video apis-09 · JSON and serialisation. Beat 1 reuses the film's JSON scene; beats 2-4 cover what the quiz,
// exercises, assignment and code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, clamp, mat, glow, box, sph, cell, at, glassBox, setOpacity, pop, tint, colLerp, server, packet, rod,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, fly, above, evenly } from "../../kits/apis/kit.js";

const DEF = (u) => camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)]], 0.4);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · Six types, and the traps: big ids, dates, money
const B2 = (() => {
  const g = new THREE.Group();
  const TY = [["object", "{ }", C.violet], ["array", "[ ]", C.violet], ["string", '"Ana"', C.teal], ["number", "1.5", C.blue], ["boolean", "true", C.amber], ["null", "null", C.grey]];
  const tys = TY.map(([, , c], i) => { const k = cell(c, 1.7, 0.6, 0.9, 0.45); at(k, -3.0 + i * 2.2, 4.0, -0.5); g.add(k); return k; });
  const sv = server(); at(sv, 9.0, 0, 0); g.add(sv);
  const lap = laptop(C.blue, 0.7); at(lap, -1.6, 0, 0.4); g.add(lap);
  const num = cell(C.blue, 3.6, 0.5, 0.8, 0.5), str = cell(C.teal, 3.8, 0.5, 0.8, 0.5); g.add(num, str);
  const P = [V(8.4, 1.4, 0), V(3.6, 2.4, 0.4), V(-1.0, 1.4, 0.4)];
  return { group: g, update(u, lt) {
    DEF(u);
    const dim = 1 - 0.5 * S(lt(1) - 0.3, lt(1) + 0.3, u);
    TY.forEach(([n, ex], i) => {
      const a = S(lt(0) + 1.2 + i * 0.45, lt(0) + 1.7 + i * 0.45, u); pop(tys[i], a);
      label(ex, V(-3.0 + i * 2.2, 4.0, 0.0), "code", a * dim); label(n, V(-3.0 + i * 2.2, 4.75, -0.5), "small", a * dim);
    });
    label("no dates · no decimals · no big integers", V(2.5, 3.1, 0), "tag amber", S(lt(0) + 4.2, lt(0) + 4.8, u) * (1 - S(lt(1) - 0.3, lt(1), u)));
    // a big id loses precision as a number, survives as a string
    const a = lt(1) + 6.6, b = lt(1) + 10.4;
    const na = fly(num, u, P, a, a + 1.4, Math.max(0.2, b - a - 1.4));
    label(u < a + 1.4 ? "9007199254740993" : "9007199254740992 ✗", above(num, 0) , "code " + (u < a + 1.4 ? "" : "red"), na * (1 - S(lt(2) - 0.4, lt(2), u)));
    fx("boom", V(-1.0, 1.4, 0.4), u, a + 1.4, { size: 0.7, pal: "smoke" });   // the last digit is silently lost
    const sa = fly(str, u, [P[0], P[1], V(1.8, 0.5, 0.6)].map((p) => p.clone().add(V(0, 0, 0))), b, b + 1.4, 2.0);
    label('"9007199254740993" ✓', above(str, 0), "code teal", sa * (1 - S(lt(2) - 0.4, lt(2), u)));
    label("id > 2^53", V(9.0, 2.5, 0), "small", S(lt(1) + 1.0, lt(1) + 1.6, u) * (1 - S(lt(2) - 0.4, lt(2), u)));
    // dates and money
    label('"starts_at": "2026-12-21T10:00:00Z"', V(3.6, 2.1, 0.6), "code teal", S(lt(2) + 1.6, lt(2) + 2.2, u));
    label('✗  "price": 19.99   (0.1 + 0.2 = 0.30000000000000004)', V(3.6, 1.2, 0.6), "code red", S(lt(3) + 0.4, lt(3) + 1.0, u));
    label('✓  "amount": 1999, "currency": "EUR"', V(3.6, 0.4, 0.6), "code teal", S(lt(3) + 2.6, lt(3) + 3.2, u));
    keyTag("Big ids as strings", S(b + 1.4, b + 2.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "teal");
    keyTag("Money in whole cents + currency", S(lt(3) + 3.2, lt(3) + 4.0, u), "teal");
  } };
})();

// 3 · Conventions: one casing; null vs absent in a PATCH; JSON vs a binary format
const B3 = (() => {
  const g = new THREE.Group(), gA = new THREE.Group(), gB = new THREE.Group(); g.add(gA, gB);
  const F = [["name", '"Bo Diaz"'], ["nickname", '"Bo"']];
  const slabs = F.map((_, i) => { const s = cell(C.blue, 3.4, 0.6, 1.2, 0.4); at(s, 7.0, 1.0 + (1 - i) * 0.8, 0); gA.add(s); return s; });
  const p1 = envelope(C.violet, 0.6), p2 = envelope(C.amber, 0.6); gA.add(p1, p2);
  const js = envelope(C.amber, 1.4), pb = packet(C.violet, 0.9); gB.add(js, pb);
  return { group: g, update(u, lt) {
    DEF(u);
    const aA = 1 - S(lt(2) - 0.4, lt(2) + 0.1, u), aB = S(lt(2) - 0.1, lt(2) + 0.4, u);
    setOpacity(gA, aA); setOpacity(gB, aB);
    label("✗  user_id, createdAt, Email", V(2.5, 4.4, 0), "code red", S(lt(0) + 0.8, lt(0) + 1.4, u) * aA);
    label("✓  user_id, created_at, email", V(2.5, 3.6, 0), "code teal", S(lt(0) + 2.4, lt(0) + 3.0, u) * aA);
    // absent vs null
    const a = lt(1) + 2.0, b = lt(1) + 5.4, clr = S(b + 1.0, b + 1.3, u);
    slabs.forEach((s, i) => pop(s, S(lt(1), lt(1) + 0.5, u) * (i === 1 ? 1 - clr : 1)));
    F.forEach(([k, v], i) => label(`${k}: ${v}`, V(7.0, 1.0 + (1 - i) * 0.8, 0.7), "code", S(lt(1) + 0.2, lt(1) + 0.7, u) * aA * (i === 1 ? 1 - clr : 1)));
    label("nickname: null", V(7.0, 1.0, 0.7), "code dim", clr * aA);
    label('PATCH { "name": "Bo D." }', above(p1, 0.5), "code violet", fly(p1, u, [V(1.0, 2.4, 0.5), V(7.0, 2.6, 0.5)], a, a + 1.0, 0.6) * aA);
    label("nickname absent → untouched", V(2.4, 1.4, 0.6), "tag teal", win(a + 1.2, b - 0.1, u) * aA);
    label('PATCH { "nickname": null }', above(p2, 0.5), "code amber", fly(p2, u, [V(1.0, 2.4, 0.5), V(7.0, 2.6, 0.5)], b, b + 1.0, 0.4) * aA);
    fx("poof", V(7.0, 1.0, 0.3), u, b + 1.0, { size: 1.1 });   // null clears the value
    label("null → cleared", V(2.4, 1.4, 0.6), "tag amber", S(b + 1.2, b + 1.7, u) * aA);
    // JSON vs a binary schema format between services
    js.position.set(3.0, 2.0, 0); js.rotation.y = Math.sin(u * 0.7) * 0.2; pb.position.set(7.6, 2.0, 0); pb.rotation.y = u * 0.6;
    label('JSON · readable: { "id": "42", … }', V(3.0, 3.4, 0), "code amber", aB); label("Protobuf · binary", V(7.6, 3.4, 0), "code violet", aB);
    label("public APIs, people, browsers", V(3.0, 0.4, 0.6), "small", S(lt(2) + 1.4, lt(2) + 2.0, u) * aB);
    label("smaller · faster · strict schema", V(7.6, 0.4, 0.6), "small violet", S(lt(2) + 2.2, lt(2) + 2.8, u) * aB);
    keyTag("null ≠ absent", S(b + 1.6, b + 2.4, u) * aA, "amber");
  } };
})();

// 4 · Validate with a schema: walk the value, collect errors with paths
const B4 = (() => {
  const g = new THREE.Group();
  const root = sph(0.42, glow(C.violet, 0.6)); at(root, 5.0, 3.6, 0); g.add(root);
  const id = cell(C.blue, 1.8, 0.6, 0.9, 0.4); at(id, 3.4, 1.8, 0); g.add(id);
  const em = glassBox(1.8, 0.6, 0.9, C.red, 0.12); at(em, 6.6, 1.8, 0); g.add(em);
  [id.position, em.position].forEach((p) => { const r = rod(C.grey, 0.035, 0.3); r.userData.set(V(5.0, 3.3, 0), p.clone().add(V(0, 0.3, 0))); g.add(r); });
  const cur = packet(C.amber, 0.3); g.add(cur);
  return { group: g, update(u, lt) {
    DEF(u);
    panel('{ "type": "object",\n  "required": ["id", "email"],\n  "properties": {\n    "id":    { "type": "integer" },\n    "email": { "type": "string" } } }',
      S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    pop(root, S(lt(1) + 0.4, lt(1) + 0.9, u)); pop(id, S(lt(1) + 4.0, lt(1) + 4.5, u));
    label("$", V(5.0, 3.6, 0.5), "num s", S(lt(1) + 0.6, lt(1) + 1.1, u));
    label("id: 7.5", V(3.4, 1.8, 0.55), "num s", S(lt(1) + 4.2, lt(1) + 4.7, u));
    setOpacity(em, S(lt(1) + 5.6, lt(1) + 6.2, u) + 0.001); label("email: (missing)", V(6.6, 1.8, 0.55), "small red", S(lt(1) + 5.8, lt(1) + 6.4, u));
    // the walk: $ → required → properties
    const w = lt(2) + 0.4, P0 = V(5.0, 4.2, 0.4);
    const k1 = S(w + 1.4, w + 2.2, u), k2 = S(w + 4.0, w + 4.8, u);
    cur.position.copy(k2 > 0 ? em.position.clone().add(V(0, 0.6, 0.4)).lerp(id.position.clone().add(V(0, 0.6, 0.4)), k2) : P0.clone().lerp(em.position.clone().add(V(0, 0.6, 0.4)), k1));
    pop(cur, S(w, w + 0.3, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("$.email: required", V(8.8, 3.6, 0), "code red", S(w + 2.2, w + 2.6, u));
    label("$.id: expected integer", V(8.8, 2.9, 0), "code red", S(w + 4.8, w + 5.2, u));
    fx("spark", id.position.clone().add(V(0, 0.4, 0.4)), u, w + 4.8, { size: 0.7 });
    tint(id, colLerp(C.blue, C.red, S(w + 4.8, w + 5.2, u)));
    label("1 required  2 properties  3 extra keys", V(5.0, 4.6, 0), "tag amber", S(w, w + 0.6, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    // type checks stop the branch
    label("true  → not a number", V(4.0, 0.4, 1.2), "code amber", S(lt(3) + 1.8, lt(3) + 2.4, u)); label("7.5  → not an integer", V(8.0, 0.4, 1.2), "code amber", S(lt(3) + 3.2, lt(3) + 3.8, u));
    // arrays and extra keys
    panel('$.tiers[0]  ok\n$.tiers[1]  ok\n$.tiers[2].price: expected integer\n$.promo: not allowed', S(lt(4) + 0.2, lt(4) + 0.8, u), "amber");
    keyTag("Collect every error, with its path", S(w + 5.2, w + 6.0, u), "amber");
  } };
})();

lessonRun({
  course: "APIs", n: 9, title: "JSON and serialisation", color: C.teal,
  takeaway: "Six types: strings for big ids, ISO dates, whole cents, one casing, and a schema.",
  beats: [
    { t: "Objects on the wire", scene: FILM[9] },
    { t: "Six types, three traps", scene: B2 },
    { t: "Conventions", scene: B3 },
    { t: "Validate with a schema", scene: B4 },
  ],
});
