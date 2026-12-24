// Lesson video apis-06 · REST principles. Beat 1 reuses the film's resource-tree scene; beats 2-4 cover what the quiz,
// exercises, assignment and code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, cell, at, glassBox, setOpacity, pop, tint, colLerp, server, packet, rod,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, fly, above, evenly } from "../../kits/apis/kit.js";

const DEF = (u) => camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)]], 0.4);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const stick = (g, a, b) => { const r = rod(C.grey, 0.035, 0.3); r.userData.set(a, b); g.add(r); return r; };

// 2 · Collections, items, shallow nesting, the uniform interface
const B2 = (() => {
  const g = new THREE.Group(), tree = new THREE.Group(), deep = new THREE.Group(), uni = new THREE.Group(); g.add(tree, deep, uni);
  const col = cell(C.blue, 2.4, 0.7, 1.0, 0.4); at(col, -1.0, 4.0, 0); tree.add(col);
  const IX = [-3.6, -1.0, 1.6];
  const items = IX.map((x) => { const c = cell(C.blue, 2.3, 0.6, 1.0, 0.35); at(c, x, 2.5, 0); tree.add(c); return c; });
  const sub = cell(C.teal, 2.9, 0.6, 1.0, 0.45); at(sub, -1.0, 1.0, 0); tree.add(sub);
  const sticks = [...IX.map((x) => stick(tree, V(-1.0, 3.65, 0), V(x, 2.8, 0))), stick(tree, V(-1.0, 2.2, 0), V(-1.0, 1.3, 0))];
  const DP = ["/restaurants/3", "/menus/9", "/items/7", "/reviews"];
  const chain = DP.map((_, i) => { const c = cell(C.red, 3.0, 0.55, 0.8, 0.35); at(c, 7.4, 4.2 - i * 0.85, 0); deep.add(c); return c; });
  const short = cell(C.teal, 2.9, 0.6, 1.0, 0.45); at(short, 7.4, 0.6, 0); deep.add(short);
  const M = ["GET", "POST", "PUT", "PATCH", "DELETE"], SC2 = ["200", "201", "404", "405", "503"];
  const mc = M.map((_, i) => { const c = cell(C.violet, 1.5, 0.45, 0.7, 0.45); at(c, -2.0 + i * 1.8, 3.6, 0); uni.add(c); return c; });
  const scc = SC2.map((_, i) => { const c = cell(C.amber, 1.5, 0.45, 0.7, 0.45); at(c, -2.0 + i * 1.8, 2.7, 0); uni.add(c); return c; });
  const tools = [0, 1, 2].map((i) => { const c = cell(C.teal, 2.2, 0.8, 1.0, 0.4); at(c, -1.2 + i * 3.6, 0.5, 0.8); uni.add(c); return c; });
  return { group: g, update(u, lt) {
    DEF(u);
    const tA = 1 - S(lt(3) - 0.4, lt(3) + 0.1, u), uA = S(lt(3) - 0.1, lt(3) + 0.4, u);
    setOpacity(tree, tA); setOpacity(deep, tA); setOpacity(uni, uA);
    pop(col, S(lt(0) + 1.4, lt(0) + 2.0, u)); label("/orders", V(-1.0, 4.0, 0.6), "num s", S(lt(0) + 1.6, lt(0) + 2.2, u) * tA);
    label("collection · plural", V(2.4, 4.0, 0), "small", S(lt(0) + 1.8, lt(0) + 2.4, u) * tA);
    items.forEach((c, i) => { const a = S(lt(0) + 3.6 + i * 0.3, lt(0) + 4.2 + i * 0.3, u); pop(c, a); setOpacity(sticks[i], a * tA + 0.001); label(`/orders/${41 + i}`, V(IX[i], 2.5, 0.6), "num s", a * tA); });
    tint(items[1], colLerp(C.blue, C.teal, S(lt(1) + 0.4, lt(1) + 1.0, u)));
    const sa = S(lt(1) + 1.4, lt(1) + 2.0, u); pop(sub, sa); setOpacity(sticks[3], sa * tA + 0.001);
    label("/orders/42/items", V(-1.0, 1.0, 0.6), "num s", sa * tA);
    label("contained: nest it", V(2.6, 1.0, 0), "tag teal", S(lt(1) + 2.2, lt(1) + 2.8, u) * tA);
    // too deep → shallow
    chain.forEach((c, i) => { const a = S(lt(2) + 0.3 + i * 0.35, lt(2) + 0.7 + i * 0.35, u); pop(c, a); tint(c, colLerp(C.red, C.dim, S(lt(2) + 3.6, lt(2) + 4.2, u))); label(DP[i], V(7.4, 4.2 - i * 0.85, 0.5), "num s", a * tA * (1 - 0.55 * S(lt(2) + 3.6, lt(2) + 4.2, u))); });
    label("4 levels ✗", V(9.9, 4.6, 0), "tag red", S(lt(2) + 1.8, lt(2) + 2.4, u) * tA);
    pop(short, S(lt(2) + 3.8, lt(2) + 4.4, u)); label("/items/7/reviews ✓", V(7.4, 0.6, 0.6), "num s", S(lt(2) + 4.0, lt(2) + 4.6, u) * tA);
    fx("sparkle", V(7.4, 0.8, 0.3), u, lt(2) + 4.4, { pal: "teal", size: 1.1 });
    // uniform interface: tools understand standard methods and codes without custom knowledge
    mc.forEach((c, i) => { pop(c, S(lt(3) + 0.2 + i * 0.15, lt(3) + 0.6 + i * 0.15, u)); label(M[i], c.position.clone().add(V(0, 0, 0.45)), "num s", uA); });
    scc.forEach((c, i) => { pop(c, S(lt(3) + 0.9 + i * 0.15, lt(3) + 1.3 + i * 0.15, u)); label(SC2[i], c.position.clone().add(V(0, 0, 0.45)), "num s", uA); });
    ["cache: GET 200 is cacheable", "proxy: 503 → try another", "client lib: 201 → read Location"].forEach((s, i) => {
      const a = S(lt(3) + 2.4 + i * 0.7, lt(3) + 3.0 + i * 0.7, u); pop(tools[i], a); label(s, V(-1.2 + i * 3.6, -0.35, 1.4), "small teal", a * uA);
    });
    keyTag("Nest 1–2 levels, no deeper", S(lt(2) + 4.4, lt(2) + 5.2, u) * tA, "teal");
  } };
})();

// 3 · A router: path first, then method → 200, 405 + Allow, or 404
const B3 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue, 0.7); at(lap, -0.6, 0, 0.4); g.add(lap);
  const RT = [["GET", "/users", "listUsers"], ["POST", "/users", "createUser"], ["GET", "/users/:id", "getUser"]];
  const rows = RT.map((_, i) => { const c = cell(C.blue, 5.2, 0.6, 0.9, 0.35); at(c, 7.0, 3.4 - i * 0.9, 0); g.add(c); return c; });
  const env = [0, 1, 2].map(() => { const e = envelope(C.amber, 0.6); g.add(e); return e; });
  const back = [0, 1, 2].map(() => { const e = envelope(C.teal, 0.55); g.add(e); return e; });
  const A = V(-0.2, 1.4, 0.4), G = V(4.0, 2.5, 0.4);
  return { group: g, update(u, lt) {
    DEF(u);
    rows.forEach((c, i) => { pop(c, S(lt(0) + 1.0 + i * 0.3, lt(0) + 1.5 + i * 0.3, u)); label(RT[i].join("   "), c.position.clone().add(V(0, 0, 0.55)), "code", S(lt(0) + 1.2 + i * 0.3, lt(0) + 1.7 + i * 0.3, u)); });
    label("2 paths match · no DELETE → 405", V(2.6, 4.4, 0.4), "tag amber", S(lt(1) + 2.3, lt(1) + 2.8, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("routes, tried in order", V(7.0, 4.3, 0), "small", S(lt(0) + 1.2, lt(0) + 1.8, u));
    // which rows match the path, which match the method
    const ph = u < lt(2) ? 0 : u < lt(3) ? 1 : 2;
    const st = [lt(1) + 0.3, lt(2) + 0.3, lt(3) + 0.3][ph];
    const pm = [[1, 1, 0], [0, 0, 0], [0, 0, 1]][ph], mm = [[0, 0, 0], [0, 0, 0], [0, 0, 1]][ph];
    rows.forEach((c, i) => {
      const k1 = S(st + 1.2, st + 1.6, u), k2 = S(st + 2.0, st + 2.4, u);
      tint(c, mm[i] ? colLerp(C.blue, C.teal, k1) : pm[i] ? colLerp(C.blue, C.amber, k1) : colLerp(C.blue, C.dim, ph === 1 ? k1 : 0));
    });
    const RQ = ["DELETE /users", "GET /usrs", "GET /users/42?x=1"], RS = ["405 · Allow: GET, POST", "404 Not Found", '200 · getUser · { id: "42" }'];
    env.forEach((e, i) => { const t = [lt(1) + 0.3, lt(2) + 0.3, lt(3) + 0.3][i]; label(RQ[i], above(e, 0.5), "code amber", fly(e, u, [A, V(2, 3.0, 0.4), G], t, t + 1.0, 1.0)); });
    back.forEach((e, i) => { const t = [lt(1) + 3.2, lt(2) + 2.6, lt(3) + 3.0][i], end = [lt(2) - 0.4, lt(3) - 0.4, lt(4) + 4][i]; label(RS[i], above(e, 0.5), "code " + ["amber", "red", "teal"][i], fly(e, u, [G, V(2, 2.2, 0.4), A], t, t + 1.0, end - t - 1.0)); });
    fx("boom", G, u, lt(2) + 1.8, { size: 0.7 });   // nothing matches: 404
    label('":id" captures 42', V(7.0, 0.75, 0.5), "tag teal", S(lt(3) + 2.4, lt(3) + 3.0, u));
    label("drop ?x=1 · drop empty segments", V(1.6, 3.6, 0.4), "tag violet", S(lt(4) + 0.2, lt(4) + 0.8, u));
    keyTag("Path first, then method", S(lt(1) + 4.0, lt(1) + 4.8, u), "amber");
  } };
})();

// 4 · Actions that aren't CRUD: cancellation sub-resource, checkout; stateless → any server
const B4 = (() => {
  const g = new THREE.Group(), gA = new THREE.Group(), gB = new THREE.Group(); g.add(gA, gB);
  const ord = cell(C.blue, 2.4, 1.0, 1.2, 0.4); at(ord, 6.0, 2.6, 0); gA.add(ord);
  const canc = cell(C.teal, 2.9, 0.6, 1.0, 0.45); at(canc, 6.0, 1.0, 0); gA.add(canc); const st1 = stick(gA, V(6.0, 2.1, 0), V(6.0, 1.3, 0));
  const cart = cell(C.violet, 2.0, 0.9, 1.1, 0.4); at(cart, 1.4, 0.5, 1.6); gA.add(cart);
  const neu = cell(C.blue, 2.0, 0.9, 1.1, 0.4); at(neu, 9.4, 0.5, 1.6); gA.add(neu);
  const e2 = envelope(C.teal, 0.6), e3 = envelope(C.violet, 0.6); gA.add(e2, e3);
  const lb = cell(C.violet, 1.0, 1.0, 1.0, 0.6); at(lb, 1.6, 1.2, 0); gB.add(lb);
  const lap = laptop(C.blue, 0.7); at(lap, -1.2, 0, 0); gB.add(lap);
  const SV = [-1.6, 0, 1.6].map((z, i) => { const s = server(); at(s, 6.6 + i * 1.1, 0, z); gB.add(s); return s; });
  const pk = [0, 1, 2, 3, 4, 5].map(() => { const p = packet(C.amber, 0.32); gB.add(p); return p; });
  return { group: g, update(u, lt) {
    DEF(u);
    const aA = 1 - S(lt(3) - 0.4, lt(3) + 0.1, u), aB = S(lt(3) - 0.1, lt(3) + 0.4, u);
    setOpacity(gA, aA); setOpacity(gB, aB);
    pop(ord, S(lt(0) + 1.2, lt(0) + 1.8, u));
    const cn = S(lt(1) + 2.6, lt(1) + 3.0, u);
    label("/orders/42", V(6.0, 2.85, 0.65), "num s", S(lt(0) + 1.4, lt(0) + 2.0, u) * aA);
    label(cn > 0.5 ? "status: cancelled" : "status: paid", V(8.7, 2.6, 0), "tag " + (cn > 0.5 ? "teal" : ""), S(lt(0) + 1.4, lt(0) + 2.0, u) * aA);
    label("GET /orders/42/cancel  ✗", V(1.8, 4.5, 0), "code red", S(lt(1) + 0.2, lt(1) + 0.7, u) * aA);
    label("POST /orders/42/cancellation", above(e2, 0.5), "code teal", fly(e2, u, [V(1.0, 3.0, 0.5), V(3.6, 3.4, 0.5), V(6.0, 3.3, 0.4)], lt(1) + 1.4, lt(1) + 2.6, 0.1) * aA);
    pop(canc, cn); setOpacity(st1, cn * aA + 0.001); label("/orders/42/cancellation", V(6.0, 1.0, 0.6), "num s", cn * aA);
    fx("spawn", V(6.0, 1.0, 0.2), u, lt(1) + 2.6, { size: 0.9 });
    label("or PATCH /orders/42 { status: cancelled }", V(6.8, 3.75, 0), "code violet", S(lt(1) + 4.0, lt(1) + 4.6, u) * aA);
    // checkout
    pop(cart, S(lt(2) + 0.2, lt(2) + 0.7, u)); label("/carts/7", V(1.4, -0.25, 2.3), "small", S(lt(2) + 0.3, lt(2) + 0.8, u) * aA);
    label("POST /carts/7/checkout", above(e3, 0.5), "code violet", fly(e3, u, [V(2.0, 1.4, 1.6), V(5.5, 2.0, 1.6), V(8.6, 1.4, 1.6)], lt(2) + 1.0, lt(2) + 2.2, 0.2) * aA);
    const no = S(lt(2) + 2.2, lt(2) + 2.6, u); pop(neu, no); label("201 · /orders/43", V(9.4, -0.25, 2.3), "small teal", no * aA);
    // stateless: any server answers; one can vanish
    const kill = S(lt(3) + 3.6, lt(3) + 4.0, u);
    SV.forEach((s, i) => pop(s, i === 0 ? 1 - kill : 1));
    fx("poof", V(6.6, 1.0, -1.6), u, lt(3) + 3.6, { size: 1.3 });   // a server goes away; nothing is lost
    pk.forEach((p, i) => {
      const t = lt(3) + 0.6 + i * 0.75, z = t > lt(3) + 3.6 ? [0, 1.6][i % 2] : [-1.6, 0, 1.6][i % 3];
      const a = fly(p, u, [V(-0.4, 1.4, 0), V(1.6, 1.9, 0), V(6.1 + (z + 1.6) / 1.6 * 1.1, 1.6, z)], t, t + 1.2, 0);
      if (i === 0) label("token + data", above(p, 0.4), "small", a * aB);
    });
    label("load balancer", V(1.6, 2.3, 0), "small violet", aB);
    label("any server can answer", V(7.4, 3.3, 0), "tag teal", S(lt(3) + 2.4, lt(3) + 3.0, u) * aB);
    keyTag("Actions: POST a sub-resource", S(lt(1) + 3.2, lt(1) + 4.0, u) * aA, "teal");
  } };
})();

lessonRun({
  course: "APIs", n: 6, title: "REST principles", color: C.teal,
  takeaway: "Nouns in paths, verbs in methods, shallow nesting, 404 vs 405, actions as sub-resources.",
  beats: [
    { t: "Nouns and verbs", scene: FILM[6] },
    { t: "Collections and nesting", scene: B2 },
    { t: "404 or 405", scene: B3 },
    { t: "Actions beyond CRUD", scene: B4 },
  ],
});
