// Lesson video micro-01 · Monolith vs microservices. Beat 1 reuses the film's scene 1; beats 2-4 cover when to split,
// the strangler fig and the dependency graph (deploy order + blast radius) that the quiz, assignment and code problem test.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, glassBox, cell, box, mat, glow, at, pop, tint, colLerp, setOpacity, arrow, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, stream, pool, orb, link, gate, arc } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · When splitting pays off: teams on one release train, the cost of a hop, availability multiplies, modular monolith
const B2 = (() => {
  const g = new THREE.Group();
  // phase A: one monolith, three teams queueing at one release gate
  const mono = glassBox(3.4, 2.8, 2.6, C.glass, 0.12); at(mono, 2.2, 1.4, 0); g.add(mono);
  const TC = [C.teal, C.violet, C.amber];
  const mods = TC.map((c, i) => { const m = cell(C.blue, 2.6, 0.7, 2.0, 0.4); at(m, 2.2, 0.5 + i * 0.85, 0); g.add(m); return m; });
  const teams = TC.map((c, i) => { const t = cell(c, 0.8, 0.8, 0.8, 0.6); at(t, -5.2, 0.4, -2.4 + i * 2.4); g.add(t); return t; });
  const gt = gate(C.red, 1.6, 2.2); at(gt, -1.4, 0, 0); g.add(gt);
  const commits = pool(g, 9, C.amber, 0.26);
  // phase B: a chain of four services
  const CX = [-4.5, -1.5, 1.5, 4.5];
  const ch = CX.map((x, i) => { const s = service([C.teal, C.violet, C.amber, C.blue][i], { w: 1.2, h: 1.7, db: false }); at(s, x, 0, 0); g.add(s); return s; });
  const hops = [0, 1, 2].map((i) => link(g, [mid(ch[i], 0.2), mid(ch[i + 1], 0.2)], C.glass, 0.04, 0.6));
  const req = orb(C.amber, 0.22); g.add(req);
  // phase C: a modular monolith
  const mm = glassBox(6.2, 2.2, 2.6, C.teal, 0.1); at(mm, 1, 1.1, 0); g.add(mm);
  const mmods = [0, 1, 2].map((i) => { const m = cell([C.teal, C.violet, C.amber][i], 1.7, 1.4, 2.0, 0.45); at(m, -1.1 + i * 2.1, 0.8, 0); g.add(m); return m; });
  return { group: g, update(u, lt) {
    const A = 1 - S(lt(2) - 0.4, lt(2) + 0.2, u), B = win(lt(2) - 0.1, lt(4) + 0.2, u, 0.5), Cc = S(lt(4) - 0.1, lt(4) + 0.6, u);
    pop(mono, A); mods.forEach((m, i) => { pop(m, A); tint(m, colLerp(C.blue, TC[i], S(lt(1) + 0.4, lt(1) + 1.4, u)), 0.45); });
    teams.forEach((t, i) => { pop(t, A); t.position.y = 0.4 + Math.sin(u * 2 + i) * 0.05; });
    pop(gt, A);
    // commits pile up at the release gate and only pass on release day
    const rel = lt(1) + 4.5;
    commits.forEach((p, m) => {
      const i = m % 3, j = Math.floor(m / 3), t0 = 0.8 + m * 0.35;
      const from = V(-5.2, 0.9, -2.4 + i * 2.4), wait = V(-2.4 - j * 0.45, 0.9, -0.6 + i * 0.6), into = V(2.2, 1.2, -0.6 + i * 0.6);
      const k1 = clamp((u - t0) / 1.0), k2 = clamp((u - rel - m * 0.08) / 1.0);
      p.visible = u > t0 && k2 < 1 && A > 0.5; p.scale.setScalar(1);
      p.position.copy(k2 > 0 ? wait.clone().lerp(into, k2) : from.clone().lerp(wait, k1));
    });
    ch.forEach((s, i) => pop(s, S(lt(2) - 0.1 + i * 0.15, lt(2) + 0.4 + i * 0.15, u) * B)); hops.forEach((h) => setOpacity(h, B));
    const hot = win(lt(2) + 0.6, lt(3), u, 0.4);
    tint(hops[0], colLerp(C.glass, C.amber, hot), 0.7);
    fly(req, [mid(ch[0], 0.2), mid(ch[1], 0.2), mid(ch[2], 0.2), mid(ch[3], 0.2)], (u - lt(3) - 0.6) / 3.0);
    pop(mm, Cc); mmods.forEach((m) => pop(m, Cc));
    camKeys(u, [[0, V(-1, 7.5, 15), V(-0.6, 1.0, 0)], [lt(2) - 0.4, V(0, 7, 14.5), V(0, 1.0, 0), 2], [lt(4) - 0.2, V(1, 7, 14), V(1, 1.0, 0), 2]]);
    ["team A", "team B", "team C"].forEach((n, i) => label(n, V(-6.3, 0.5, -2.4 + i * 2.4), "tag " + ["teal", "violet", "amber"][i], S(0.4, 1.0, u) * A));
    label("one weekly release · everyone waits", V(-1.4, 3.0, 0), "code red", win(1.6, lt(2) - 0.3, u, 0.4));
    label("Conway's law: system shape = team shape", V(2.2, 3.4, 0), "tag violet", win(lt(1) + 1.2, lt(2) - 0.3, u, 0.4));
    ["+ latency", "+ a new way to fail", "+ a contract to version"].forEach((s, i) =>
      label(s, V(-3.0, 2.4 + i * 0.6, 0), "small amber", win(lt(2) + 1.4 + i * 0.9, lt(3) + 0.2, u, 0.3)));
    label("function call → network call", V(-3.0, 4.3, 0), "code amber", win(lt(2) + 0.6, lt(3) + 0.2, u, 0.3));
    ch.forEach((s, i) => label("99.9%", topOf(s, 0.35), "tag teal", win(lt(3) + 0.3 + i * 0.3, lt(4) + 0.1, u, 0.3)));
    label("0.999 × 0.999 × 0.999 × 0.999 ≈ 99.6%", V(0, -0.9, 1.5), "code amber", win(lt(3) + 3.0, lt(4) + 0.1, u, 0.3));
    ["catalog", "cart", "checkout"].forEach((n, i) => label(n, V(-1.1 + i * 2.1, 2.7, 0), "tag " + ["teal", "violet", "amber"][i], S(lt(4) + 0.5 + i * 0.2, lt(4) + 1.0 + i * 0.2, u)));
    label("modular monolith: one deploy · clear modules · no shared internals", V(1, -0.8, 1.6), "code teal", S(lt(4) + 2.2, lt(4) + 2.9, u));
    keyTag("Small team? Modular monolith first", S(lt(4) + 3.4, lt(4) + 4.2, u), "teal");
  } };
})();

// 3 · Strangler fig: a routing facade, catalog peels off, a rollback is a route flip; then the distributed monolith
const B3 = (() => {
  const g = new THREE.Group();
  const users = server(C.glass, 0.9, 1.3, 0.9); at(users, 0.2, 0, 0); g.add(users);
  const fac = gate(C.violet, 1.8, 2.4); at(fac, 2.6, 0, 0); fac.rotation.y = Math.PI / 2; g.add(fac);
  const mono = glassBox(2.8, 2.6, 3.6, C.glass, 0.12); at(mono, 7.2, 1.3, 0.6); g.add(mono);
  const MC = [C.teal, C.violet, C.amber];
  const mods = MC.map((c, i) => { const m = cell(c, 2.2, 0.62, 1.0, 0.45); at(m, 7.2, 0.5 + i * 0.8, 0.6); g.add(m); return m; });
  const cat = service(C.teal, { w: 1.2, h: 1.6 }); at(cat, 4.4, 0, 3.4); g.add(cat);
  const pk = pool(g, 10, C.amber, 0.26);
  // the distributed monolith: three services tied together
  const DX = [1.6, 4.6, 7.6];
  const dm = DX.map((x, i) => { const s = service([C.teal, C.violet, C.amber][i], { w: 1.2, h: 1.7 }); at(s, x, 0, 0); g.add(s); return s; });
  const ties = [0, 1].map((i) => link(g, arc(mid(dm[i], 0.3), mid(dm[i + 1], 0.3), 0.8), C.red, 0.05, 0.8));
  return { group: g, update(u, lt) {
    const D = S(lt(3) - 0.2, lt(3) + 0.4, u), A = 1 - D;
    const ext = S(lt(1) + 0.6, lt(1) + 2.2, u);                    // catalog extracted
    const rb = win(lt(2) + 0.4, lt(3) - 0.3, u, 0.3);               // rollback window
    pop(users, A); pop(fac, S((lt(0) + 2.4) - 0.2, (lt(0) + 2.4) + 0.5, u) * A); pop(mono, A);
    mods.forEach((m, i) => { pop(m, A); if (i === 0) tint(m, colLerp(C.teal, C.dim, ext * (1 - rb)), 0.45); });
    pop(cat, ext * A); cat.position.y = (1 - ext) * 0.8;
    const FP = V(2.6, 1.0, 0), UP_ = V(0.2, 1.0, 0);
    stream(pk, u, 0.6, lt(3) - 0.6, 0.55, 1.8, (m, ts) => {
      const toCat = m % 3 === 0;                                     // every third request is /catalog
      const routed = toCat && ts > lt(1) + 2.2 && !(ts > lt(2) + 0.4 && ts < lt(3) - 0.6);
      const end = routed ? mid(cat, 0.2) : V(7.2, 0.8 + (m % 3) * 0.8, 0.6);
      const via = ts > (lt(0) + 2.4) ? [UP_, FP, end] : [UP_, end];
      return { pts: via, color: toCat ? C.teal : C.amber };
    });
    dm.forEach((s, i) => { pop(s, S(lt(3) + i * 0.15, lt(3) + 0.5 + i * 0.15, u)); paint(s, colLerp([C.teal, C.violet, C.amber][i], C.red, win(lt(3) + 3.0, lt(3) + 6.5, u, 0.4))); });
    ties.forEach((t) => setOpacity(t, S(lt(3) + 0.8, lt(3) + 1.4, u)));
    camKeys(u, [[0, V(4.2, 7.5, 15), V(4.6, 1.0, 0)], [lt(1), V(5.0, 8, 15), V(5.0, 1.0, -0.8), 3], [lt(3), V(4.6, 7, 14), V(4.6, 1.0, 0), 2]]);
    label("users", V(0.2, -0.4, 1.0), "tag", S(0.4, 1.0, u) * A);
    label("monolith", V(7.2, 3.2, 0.6), "tag blue", S(0.4, 1.0, u) * A);
    label("routing facade", V(2.6, 3.3, 0), "tag violet", S((lt(0) + 2.4) + 0.3, (lt(0) + 2.4) + 1.0, u) * A);
    label("catalog service", topOf(cat, 0.4), "tag teal", S(lt(1) + 1.8, lt(1) + 2.4, u) * A);
    panel("facade routes\n/*         → monolith", S((lt(0) + 2.4) + 0.4, (lt(0) + 2.4) + 1.0, u) * (1 - S(lt(1) + 1.6, lt(1) + 2.0, u)));
    panel("facade routes\n/catalog/* → catalog service\n/*         → monolith", S(lt(1) + 1.8, lt(1) + 2.2, u) * (1 - rb) * A, "teal");
    panel("facade routes  (rollback)\n/catalog/* → monolith\n/*         → monolith", rb, "amber");
    label("rollback = flip the route", V(7.2, -0.6, 3.0), "code amber", rb);
    dm.forEach((s, i) => label(["cart", "checkout", "payments"][i], topOf(s, 0.4), "tag", S(lt(3) + 0.5, lt(3) + 1.1, u)));
    label("one feature → release all 3 together", V(4.6, -0.7, 1.8), "code red", S(lt(3) + 2.6, lt(3) + 3.2, u));
    label("distributed monolith", V(4.6, 3.9, 0), "tag red", S(lt(3) + 4.4, lt(3) + 5.0, u));
    fx("spawn", mid(cat, 0.2), u, lt(1) + 1.6, { pal: "teal", size: 1.2 });
    keyTag("Peel off one capability at a time", S(lt(2) + 1.2, lt(2) + 2.0, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "violet");
  } };
})();

// 4 · Deploy order (count what each service waits on, deploy the zeros) and blast radius (arrows backwards)
const B4 = (() => {
  const g = new THREE.Group();
  const NM = ["db", "payments", "orders", "web"], COL = [C.blue, C.amber, C.violet, C.teal];
  const P = [V(1.2, 0, 1.0), V(3.8, 0, -1.6), V(6.4, 0, 1.0), V(9.0, 0, -1.0)];
  const nodes = NM.map((n, i) => {
    if (i === 0) { const d = dbCyl(C.blue, 0.65, 1.3); d.position.copy(P[0]); g.add(d); d.userData = { h: 1.3, core: d }; return d; }
    const s = service(COL[i], { w: 1.2, h: 1.7, db: false }); s.position.copy(P[i]); g.add(s); return s;
  });
  const top = (i) => P[i].clone().add(V(0, i === 0 ? 1.3 : 1.7, 0));
  const ctr = (i) => P[i].clone().add(V(0, 0.8, 0));
  const E = [[3, 2], [2, 1], [2, 0], [1, 0]];                     // a depends on b: arrow a → b
  const arrows = E.map(([a, b]) => { const ar = arrow(C.glass, 0.05); const d = ctr(b).clone().sub(ctr(a)).normalize();
    ar.userData.set(ctr(a).add(d.clone().multiplyScalar(0.9)), ctr(b).sub(d.clone().multiplyScalar(0.9))); g.add(ar); return ar; });
  const blast = [orb(C.red, 0.2), orb(C.red, 0.2)]; blast.forEach((b) => g.add(b));
  const nodeCol = (i, c, ei = 0.55) => { if (i === 0) tint(nodes[0], c, 0.45); else paint(nodes[i], c, ei); };
  const fail_ = (i, k) => tint(nodes[i], colLerp(COL[i], C.red, k));
  return { group: g, update(u, lt) {
    nodes.forEach((n, i) => pop(n, S(lt(1) - 0.6 + i * 0.2, lt(1) - 0.1 + i * 0.2, u)));
    [1, 2, 3].forEach((i) => fail_(i, 0));
    const ea = [lt(1) + 0.3, lt(1) + 1.6, lt(1) + 2.6, lt(1) + 4.2];
    arrows.forEach((a, j) => setOpacity(a, S(ea[j], ea[j] + 0.5, u)));
    // Kahn steps: deploy times
    const T0 = lt(2) + 4.2, dt = 1.6, ORDER = [0, 1, 2, 3], dep = ORDER.map((_, k) => T0 + k * dt);
    const waits = (i) => E.filter(([a, b]) => a === i && !(u > dep[b])).length;
    const fail = lt(4) + 0.3;
    nodes.forEach((n, i) => {
      const done = S(dep[i], dep[i] + 0.4, u);
      let c = colLerp(COL[i], C.teal, done * 0.0);
      nodeCol(i, colLerp(C.dim, COL[i], done));
    });
    // blast radius: payments fails, red travels backwards along the arrows
    const red1 = S(fail, fail + 0.4, u);
    if (u > fail) {
      fail_(1, red1);
      const hitO = S(fail + 2.0, fail + 2.3, u), hitW = S(fail + 3.6, fail + 3.9, u);
      fail_(2, hitO); fail_(3, hitW);
    }
    fly(blast[0], [ctr(1), ctr(2)], (u - fail - 0.8) / 1.2); fly(blast[1], [ctr(2), ctr(3)], (u - fail - 2.4) / 1.2);
    camKeys(u, [[0, V(5.2, 8.5, 14.5), V(5.4, 0.6, 0)], [lt(4), V(5.6, 8.8, 14.5), V(5.6, 0.6, 0), 2]]);
    NM.forEach((n, i) => label(n, top(i).add(V(0, 0.4, 0)), "tag " + (u > fail && i > 0 && i < 4 && u > fail + [0, 0.2, 2.2, 3.8][i] ? "red" : ["blue", "amber", "violet", "teal"][i]), S(lt(1) - 0.4 + i * 0.2, lt(1) + 0.2 + i * 0.2, u)));
    label("A → B: A depends on B", V(5.2, -1.1, 2.6), "code", win(lt(1) + 0.4, lt(2) + 0.2, u, 0.4));
    NM.forEach((n, i) => {
      const w = waits(i), done = u > dep[i];
      label(done ? `#${i + 1} deployed` : `waits on ${w}`, P[i].clone().add(V(0, -0.5, 1.3)), "small " + (done ? "teal" : w === 0 ? "amber" : ""), win(lt(2) + 1.0, fail - 0.2, u, 0.4));
    });
    label("order: db, payments, orders, web", V(5.2, -1.1, 2.6), "code teal", win(dep[3] + 0.6, fail - 0.2, u, 0.4));
    label("cycle (a → b → a): nobody reaches 0 → no order", V(5.2, 4.3, 0), "code amber", win(lt(3) + 2.4, fail - 0.2, u, 0.4));
    label("impacted: orders, web · db is fine", V(5.2, -1.1, 2.6), "code red", S(fail + 4.0, fail + 4.6, u));
    fx("boom", ctr(1), u, fail, { size: 1.1 });
    keyTag("Blast radius = arrows backwards", S(fail + 4.8, fail + 5.6, u), "amber");
  } };
})();

lessonRun({
  course: "Microservices", n: 1, title: "Monolith vs microservices", color: C.teal,
  takeaway: "Split for teams, not fashion: modular monolith first, strangle it, keep the graph acyclic.",
  beats: [
    { t: "Monolith vs micro", scene: FILM[1] },
    { t: "When splitting pays", scene: B2 },
    { t: "Strangler fig", scene: B3 },
    { t: "Deploys and blast radius", scene: B4 },
  ],
});
