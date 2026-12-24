// Lesson video prod-13 · The testing pyramid. Beat 1 reuses the film's pyramid scene; beats 2-5 cover what each level
// catches (mock vs real DB), how to sort a test (the code problem's rule), the ice-cream cone and other shapes, and
// contract tests. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, cell, glassBox, setOpacity, tint, colLerp, label, screenLabel, keyTag, camKeys, fx, pop, dbCyl, packet } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, crate, laptop, fly, conveyor, gate, gateTint } from "../../kits/prod/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const bend = (a, b, h = 0.8) => [a, a.clone().lerp(b, 0.5).add(V(0, h, 0)), b];

// 2 · What each level catches: unit pinpoints; integration hits a real DB (mock would lie); e2e drives the whole system
const B2 = (() => {
  const g = new THREE.Group();
  const UX = -7, IX = 0.5, EX = 8.5;
  const fn = glassBox(1.4, 1.4, 1.4, C.teal, 0.14); at3(fn, UX, 0.7, 0); g.add(fn);
  const inner = cell(C.teal, 0.6, 0.6, 0.6, 0.6); at3(inner, UX, 0.7, 0); g.add(inner);
  const app = service(C.violet, { w: 1.3, h: 1.8, db: false }); at3(app, IX - 1.6, 0, 0); g.add(app);
  const box = crate(C.blue, 2.0, 0.25, 1.6); at3(box, IX + 1.9, 0, 0); g.add(box);
  const db = dbCyl(C.blue, 0.6, 1.2); at3(db, IX + 1.9, 0.25, 0); g.add(db);
  const mock = cell(C.amber, 0.8, 0.8, 0.8, 0.5); at3(mock, IX + 1.9, 0.4, 2.6); g.add(mock);
  const q = packet(C.amber, 0.3), qm = packet(C.amber, 0.26); g.add(q, qm);
  const lap = laptop(C.blue); at3(lap, EX - 3.2, 0, 0); g.add(lap);
  const api = service(C.violet, { w: 1.1, h: 1.6, db: true }); at3(api, EX + 0.6, 0, 0); g.add(api);
  const pay = service(C.amber, { w: 0.9, h: 1.3, db: false }); at3(pay, EX + 3.6, 0, -0.4); g.add(pay);
  const jr = packet(C.pink, 0.3); g.add(jr);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(UX, 5.5, 10.5), V(UX, 0.9, 0)], [lt(1) - 0.3, V(IX, 6.5, 12), V(IX, 0.9, 0.6), 2.5], [lt(3) - 0.3, V(EX, 6.5, 12.5), V(EX, 0.9, 0), 2.5]], 0.5);
    const bad = win(lt(0) + 2.4, lt(1) - 0.4, u, 0.3);
    tint(inner, colLerp(C.teal, C.red, bad), 0.6); inner.rotation.y = u * 0.8;
    // integration: the query goes to the real DB in its container and is rejected; the mock just says yes
    const qt = lt(2) + 0.4; fly(q, bend(V(IX - 1.0, 1.2, 0), V(IX + 1.9, 1.5, 0)), (u - qt) / 1.2);
    fly(qm, bend(V(IX - 1.0, 1.0, 0.6), V(IX + 1.9, 0.9, 2.6)), (u - qt - 2.6) / 1.2);
    tint(db, colLerp(C.blue, C.red, win(qt + 1.2, lt(3) - 0.4, u, 0.2)), 0.35);
    // e2e: browser → API → payment and back
    const jt = lt(3) + 1.0; fly(jr, [V(EX - 2.8, 1.0, 0), V(EX + 0.6, 1.2, 0.6), V(EX + 3.6, 1.0, 0.2), V(EX + 0.6, 1.2, 0.6), V(EX - 2.8, 1.0, 0)], (u - jt) / 4.0);
    label("unit · in memory · ms", V(UX, 2.2, 0), "tag teal", S(lt(0) + 0.4, lt(0) + 1.0, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("✗ priceWithTax() · expected 108, got 100", V(UX, -0.5, 1.0), "code red", bad);
    label("integration · real Postgres in a container", V(IX + 0.2, 3.0, 0), "tag violet", S(lt(1) + 0.2, lt(1) + 0.8, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("SELECT total_cents FROM orders", V(IX + 0.2, 2.3, 0.6), "code amber", win(qt - 0.2, lt(3) - 0.4, u, 0.3));
    label("column \"total_cents\" does not exist", V(IX + 1.9, -0.5, 1.4), "code red", win(qt + 1.3, lt(3) - 0.4, u, 0.3));
    label("mock: returns what you told it ✓ (wrong)", V(IX + 2.6, 1.6, 2.6), "small amber", win(qt + 3.8, lt(3) - 0.4, u, 0.3));
    label("end-to-end · browser → API → payment", V(EX + 0.4, 3.0, 0), "tag amber", S(lt(3) + 0.2, lt(3) + 0.8, u));
    label("critical journeys only: checkout", V(EX + 0.4, -0.6, 1.6), "small amber", S(lt(3) + 5.4, lt(3) + 6.0, u));
    fx("boom", V(IX + 1.9, 1.6, 0), u, qt + 1.2, { size: 0.9, pal: "smoke" });
    fx("sparkle", V(EX - 3.2, 1.6, 0), u, jt + 4.0, { pal: "teal", size: 1.1 });
    keyTag("Mocks can't catch schema bugs", S(qt + 4.4, qt + 5.2, u), "amber");
  } };
})();

// 3 · Sort a test by what it touches (e2e first), count, and read the shape
const B3 = (() => {
  const g = new THREE.Group();
  const BX = [9.4, 12.0, 14.6], BC = [C.teal, C.violet, C.amber], BN = ["unit", "integration", "e2e"];
  BX.forEach((x, i) => { const b = crate(BC[i], 2.0, 0.3, 1.5); at3(b, x, 0, -1.0); g.add(b); });
  const T = [["parses price", "[]", 0], ["rounds tax", "[mock]", 0], ["saves order", "[db]", 1], ["checkout flow", "[browser, db]", 2], ["totals cart", "[]", 0]];
  const cards = T.map(() => { const c = cell(C.blue, 1.1, 0.34, 0.8, 0.5); g.add(c); return c; });
  const SRC = V(12.0, 1.2, 3.2);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(10.2, 8.5, 13), V(10.2, 0.6, 0.4)]], 0.4);
    // card k flies at tk; e2e card first ("checkout flow"), as the rule checks e2e first
    const order = [3, 2, 0, 1, 4], t0 = lt(0) + 4.0, dt = 2.2;
    const placed = [0, 0, 0];
    order.forEach((k, j) => {
      const tk = (j === 0 ? t0 : lt(1) + 0.6 + (j - 1) * 1.6), bin = T[k][2], slot = order.slice(0, j).filter((m) => T[m][2] === bin).length;
      const end = V(BX[bin], 0.5 + slot * 0.38, -1.0), kk = S(tk + 0.6, tk + 1.4, u);
      const p = SRC.clone().lerp(end, kk).add(V(0, Math.sin(kk * Math.PI) * 1.2, 0));
      cards[k].position.copy(p); pop(cards[k], S(tk - 0.2, tk + 0.2, u)); tint(cards[k], colLerp(C.blue, BC[bin], kk), 0.5);
      label(`${T[k][0]}  ${T[k][1]}`, p.clone().add(V(0, 0.7, 0)), "code", win(tk - 0.1, tk + 1.6, u, 0.2));
      if (u > tk + 1.4) placed[bin]++;
    });
    BN.forEach((n, i) => label(`${n} · ${placed[i]}`, V(BX[i], -0.4, 0.4), "tag " + ["teal", "violet", "amber"][i], S(0.6, 1.2, u)));
    panel("if uses has browser or deployed:\n    → e2e\nelif uses has db, network,\n     filesystem or queue:\n    → integration\nelse:  → unit   (mock is unit)", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "");
    panel("u=3 ≥ i=1 ≥ e=1, u > e\n→ pyramid", S(lt(2) + 0.6, lt(2) + 1.2, u), "teal");
    fx("sparkle", V(BX[0], 1.8, -1.0), u, lt(2) + 3.2, { pal: "teal", size: 1.2 });
    keyTag("Check e2e first", S(lt(0) + 6.0, lt(0) + 6.8, u), "amber");
  } };
})();

// 4 · Shapes: the ice-cream cone → pyramid, trophy; feedback in minutes
const B4 = (() => {
  const g = new THREE.Group();
  const TC = [C.teal, C.violet, C.amber];   // tiers: 0 unit (bottom), 1 integration, 2 e2e (top)
  const tiers = TC.map((c, r) => Array.from({ length: 10 }, () => { const b = cell(c, 0.62, 0.7, 0.9, 0.4); g.add(b); return b; }));
  const SH = { cone: [2, 3, 10], pyr: [10, 5, 2], trophy: [5, 9, 2] };
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5.5, 13.5), V(0, 1.6, 0)]], 0.5);
    const k1 = S(lt(1) + 0.6, lt(1) + 2.4, u), k2 = S(lt(2) + 3.0, lt(2) + 4.4, u), k3 = S(lt(3) - 0.2, lt(3) + 1.0, u);
    const cnt = (r) => { let a = lerp(SH.cone[r], SH.pyr[r], k1); a = lerp(a, SH.trophy[r], k2); return lerp(a, SH.pyr[r], k3); };
    tiers.forEach((row, r) => { const n = cnt(r), w = 0.68; row.forEach((b, j) => { at3(b, (j - 4.5) * w, 0.4 + r * 0.8, 0); const vis = Math.max(0, Math.min(1, n / 2 + 0.5 - Math.abs(j - 4.5))); pop(b, vis); }); });
    const red = win(lt(0) + 4.0, lt(1) + 0.6, u, 0.3);
    tiers[2].forEach((b, j) => tint(b, colLerp(C.amber, C.red, red * ((j * 7) % 3 === 0 ? 1 : 0)), 0.4));
    label("ice-cream cone", V(-5.6, 2.6, 0), "tag red", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - k1));
    label("40 browser tests", V(5.4, 2.0, 0), "small amber", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - k1));
    label("10 unit tests", V(3.2, 0.4, 0), "small teal", S(lt(0) + 1.6, lt(0) + 2.2, u) * (1 - k1));
    label("build: 50 min · random failures", V(0, 3.6, 0), "code red", red);
    label("push checks down ↓", V(-5.6, 2.6, 0), "tag teal", S(lt(1) + 0.4, lt(1) + 1.0, u) * (1 - S(lt(1) + 2.0, lt(1) + 2.3, u)));
    label("pyramid", V(-5.6, 2.6, 0), "tag teal", S(lt(1) + 2.4, lt(1) + 3.0, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("bugs in wiring → trophy: more integration", V(0, 3.4, 0), "tag violet", S(lt(2) + 3.0, lt(2) + 3.6, u) * (1 - k3));
    label("a guide, not a law", V(-5.6, 2.6, 0), "small", S(lt(2) + 0.6, lt(2) + 1.2, u) * (1 - k3));
    label("whole suite per PR: minutes", V(0, 3.4, 0), "tag teal", S(lt(3) + 0.6, lt(3) + 1.2, u));
    fx("boom", V(1.2, 2.2, 0), u, lt(0) + 4.4, { size: 1.0, pal: "smoke" });
    keyTag("Cone: slow, flaky, top-heavy", S(lt(0) + 5.2, lt(0) + 6.0, u), "red");
  } };
})();

// 5 · Contract tests: the consumer's expectations run in the provider's pipeline
const B5 = (() => {
  const g = new THREE.Group();
  const web = service(C.blue, { w: 1.3, h: 1.8, db: false }); at3(web, 4.6, 0, -2.6); g.add(web);
  const ord = service(C.violet, { w: 1.3, h: 1.8 }); at3(ord, 10.4, 0, -2.6); g.add(ord);
  const belt = conveyor(4.4, 12.4, 2.2, C.violet); g.add(belt.g);
  const gt = gate(C.teal, 1.8, 2.0, 0.3); gt.rotation.y = Math.PI / 2; at3(gt, 9.4, 0, 2.2); g.add(gt);
  const doc = crate(C.blue, 0.9, 0.5, 0.7); g.add(doc);
  const build = crate(C.violet, 1.2, 0.6, 0.9); g.add(build);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(7.4, 8.5, 13.5), V(7.4, 0.6, 0)]], 0.5);
    belt.set(u);
    const dt = lt(0) + 4.0; const k = S(dt, dt + 1.6, u);
    doc.position.copy(V(4.6, 2.4, -2.6).lerp(V(9.4, 0.4, 2.2), k)).add(V(0, Math.sin(k * Math.PI) * 1.5, 0)); pop(doc, S(dt - 0.6, dt - 0.2, u));
    // provider builds move along the belt and pass through the contract gate
    const b1 = lt(1) + 0.4, b2 = lt(2) + 0.8, cur = u < b2 ? b1 : b2;
    const bx = Math.min(9.0, 4.6 + (u - cur) * 2.2), fail = u > b2 && bx >= 8.9;
        build.position.set(u < b2 && u > b1 + 3.0 ? Math.min(12, 9.0 + (u - b1 - 3.0) * 2.0) : bx, 0.35, 2.2); pop(build, S(b1 - 0.2, b1 + 0.2, u) * (u > b2 - 0.5 && u < b2 ? 0 : 1));
    tint(build.userData.body, u > b2 ? colLerp(C.violet, C.red, S(b2 + 2.0, b2 + 2.4, u)) : C.violet, 0.3);
    gateTint(gt, fail ? C.red : C.teal);
    label("web app · team A (consumer)", V(4.6, 2.9, -2.6), "tag blue", S(0.6, 1.2, u));
    label("orders API · team B (provider)", V(10.4, 2.9, -2.6), "tag violet", S(0.6, 1.2, u));
    panel("contract (from team A):\nGET /orders/42 → 200\n{ id: number,\n  total: number }", S(lt(0) + 4.6, lt(0) + 5.2, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "blue");
    panel("team B renames total → amount\ncontract: expects total  ✗", S(lt(2) - 0.2, lt(2) + 0.4, u), "red");
    label("provider's own pipeline · no web app running", V(13.4, 2.2, 0.6), "small", S(lt(1) + 0.6, lt(1) + 1.2, u));
    label("contract ✓", V(9.4, 2.6, 2.2), "tag teal", win(b1 + 2.6, b2, u, 0.3));
    label("build fails before deploy", V(9.4, 2.6, 2.2), "tag red", S(b2 + 2.2, b2 + 2.8, u));
    fx("sparkle", V(9.4, 1.4, 2.2), u, b1 + 2.6, { pal: "teal", size: 1.0 });
    fx("boom", V(9.0, 1.0, 2.2), u, b2 + 2.0, { size: 1.0 });
    keyTag("Consumer-driven contracts", S(lt(1) + 2.0, lt(1) + 2.8, u), "teal");
  } };
})();

lessonRun({
  course: "Production", n: 13, title: "The testing pyramid", color: C.teal,
  takeaway: "Test each behaviour at the lowest level that can catch its bug, and keep feedback in minutes.",
  beats: [
    { t: "Three levels", scene: FILM[13] },
    { t: "What each one catches", scene: B2 },
    { t: "Sorting a test", scene: B3 },
    { t: "The ice-cream cone", scene: B4 },
    { t: "Contract tests", scene: B5 },
  ],
});
