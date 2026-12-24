// Lesson video micro-03 · Database per service. Beat 1 reuses the film's scene 3; beats 2-4 cover ranking shared tables
// (the code problem), queries without joins (quiz), and owning the schema + the migration off a shared DB (assignment).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, glassBox, cell, box, mat, glow, at, pop, tint, colLerp, setOpacity, arrow, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, stream, pool, orb, link, gate, arc } from "../../kits/micro/kit.js";

// 2 · Ranking shared tables: write-write, read-write, read-only
const B2 = (() => {
  const g = new THREE.Group();
  const SN = ["orders", "billing", "catalog", "search"], SCOL = [C.teal, C.violet, C.amber, C.blue];
  const SX = [-1.5, 2.0, 5.5, 9.0];
  const sv = SN.map((n, i) => { const s = service(SCOL[i], { w: 1.2, h: 1.6, db: false }); at(s, SX[i], 0, -3.6); g.add(s); return s; });
  const TN = ["customers", "orders", "currencies", "products"], TX = [-0.8, 2.6, 5.0, 8.2];
  const plat = box(12.4, 0.3, 2.6, mat(C.blue, { e: C.blue, ei: 0.2 }), 0.05); at(plat, 3.7, 0.15, 1.2); g.add(plat);
  const tabs = TN.map((n, i) => { const t = cell(C.blue, 2.4, 0.5, 1.6, 0.4); at(t, TX[i], 0.6, 1.2); g.add(t); return t; });
  // [service, table, mode]
  const A = [[0, 1, "w"], [0, 0, "w"], [1, 0, "w"], [1, 1, "r"], [0, 2, "r"], [1, 2, "r"], [2, 3, "w"], [3, 3, "r"]];
  const ln = A.map(([s, t, m]) => link(g, [mid(sv[s], 0.0), V(TX[t], 0.9, 1.2)], m === "w" ? C.amber : C.glass, m === "w" ? 0.06 : 0.035, 0.85));
  const KIND = ["write-write", "read-write", "read-only", "read-write"], KC = ["red", "amber", "blue", "amber"], KT = [2, 3, 4, 3];
  return { group: g, update(u, lt) {
    sv.forEach((s, i) => pop(s, S(0.3 + i * 0.15, 0.8 + i * 0.15, u)));
    pop(plat, S(0.5, 1.0, u)); tabs.forEach((t, i) => pop(t, S(0.6 + i * 0.15, 1.1 + i * 0.15, u)));
    ln.forEach((l, j) => setOpacity(l, S(1.6 + j * 0.35, 2.1 + j * 0.35, u)));
    const kt = (i) => lt(KT[i]) + 1.2 + (i === 3 ? 2.4 : 0);
    tabs.forEach((t, i) => tint(t, colLerp(C.blue, [C.red, C.amber, C.blue, C.amber][i], S(kt(i), kt(i) + 0.5, u)), 0.5));
    const hot = win(lt(2) + 1.2, lt(3), u, 0.4); [1, 2].forEach((j) => tint(ln[j], colLerp(C.amber, C.red, hot), 0.8));
    camKeys(u, [[0, V(3.7, 9, 13.5), V(3.7, 0.2, -0.6)], [lt(2), V(2.6, 9, 13), V(2.6, 0.2, -0.6), 2], [lt(4), V(4.6, 9, 13.5), V(4.6, 0.2, -0.6), 2]]);
    SN.forEach((n, i) => label(n + " service", topOf(sv[i], 0.35), "tag " + ["teal", "violet", "amber", "blue"][i], S(0.5 + i * 0.15, 1.1 + i * 0.15, u)));
    TN.forEach((n, i) => label(n, V(TX[i], 0.6, 2.3), "small", S(0.8 + i * 0.15, 1.3 + i * 0.15, u) * (1 - S(kt(i), kt(i) + 0.3, u))));
    TN.forEach((n, i) => label(`${n}: ${KIND[i]}`, V(TX[i], 0.6, 2.4), "tag " + KC[i], S(kt(i), kt(i) + 0.4, u)));
    label("shared database", V(-2.8, 0.2, 2.4), "small blue", S(0.8, 1.4, u));
    label("thick = writes · thin = reads", V(3.7, 3.2, -3.6), "code", win(lt(0) + 4.0, lt(2) + 0.5, u, 0.4));
    label("read + write = writer", V(3.7, 3.2, -3.6), "code amber", win(lt(1) + 0.4, lt(2) + 0.6, u, 0.3));
    label("no owner → fix first", V(TX[0], 2.2, 1.2), "code red", S(lt(2) + 5.0, lt(2) + 5.6, u) * (1 - S(lt(3) + 0.5, lt(3) + 1, u)));
    label("owner: orders · billing → API / events", V(3.7, -0.6, 3.6), "code amber", win(lt(3) + 3.6, lt(4) + 0.3, u, 0.4));
    label("readers still break on schema change", V(3.7, -0.6, 3.6), "code blue", S(lt(4) + 2.6, lt(4) + 3.2, u));
    fx("boom", V(TX[0], 1.0, 1.2), u, lt(2) + 3.2, { size: 1.0 });
    keyTag("write-write → read-write → read-only", S(lt(4) + 3.6, lt(4) + 4.4, u), "red");
  } };
})();

// 3 · Queries without joins: API composition, an event-fed read model, reference data cached locally
const B3 = (() => {
  const g = new THREE.Group();
  const os = service(C.teal, { w: 1.4, h: 1.9 }); at(os, 0.6, 0, -2.6); g.add(os);
  const cs = service(C.violet, { w: 1.4, h: 1.9 }); at(cs, 0.6, 0, 2.2); g.add(cs);
  const comp = service(C.amber, { w: 1.1, h: 1.5, db: false }); at(comp, 5.0, 0, -0.2); g.add(comp);
  const rep = service(C.blue, { w: 1.3, h: 1.7 }); at(rep, 8.6, 0, -0.2); g.add(rep);
  const caches = [os, cs].map((s) => { const c = dbCyl(C.green, 0.22, 0.4); at(c, s.position.x - 1.3, 0, s.position.z + 0.6); g.add(c); return c; });
  const call = [orb(C.amber, 0.18), orb(C.amber, 0.18), orb(C.teal, 0.18), orb(C.violet, 0.18)]; call.forEach((o) => g.add(o));
  const evs = pool(g, 6, C.pink, 0.24);
  const refs = [orb(C.green, 0.16), orb(C.green, 0.16)]; refs.forEach((o) => g.add(o));
  return { group: g, update(u, lt) {
    pop(os, S(0.3, 0.8, u)); pop(cs, S(0.5, 1.0, u));
    const t1 = lt(1) + 0.4, CP = mid(comp, 0.2), C1 = win(lt(1) - 0.3, lt(2) + 0.3, u, 0.4);
    pop(comp, C1);
    fly(call[0], [CP, mid(os, 0.3)], (u - t1 - 1.0) / 0.9); fly(call[1], [CP, mid(cs, 0.3)], (u - t1 - 1.0) / 0.9);
    fly(call[2], [mid(os, 0.3), CP], (u - t1 - 2.0) / 0.9); fly(call[3], [mid(cs, 0.3), CP], (u - t1 - 2.0) / 0.9);
    const t2 = lt(2) + 0.4; pop(rep, S(t2, t2 + 0.6, u));
    stream(evs, u, t2 + 1.4, lt(4) - 0.5, 0.6, 1.6, (m) => ({ pts: arc(mid(m % 2 ? cs : os, 0.3), mid(rep, 0.3), 1.5), smooth: true, color: m % 2 ? C.violet : C.teal }));
    const t3 = lt(3) + 0.3; caches.forEach((c, i) => pop(c, S(t3 + 1.6 + i * 0.3, t3 + 2.1 + i * 0.3, u)));
    fly(refs[0], arc(V(0.6, 3.4, -0.2), caches[0].position.clone().add(V(0, 0.4, 0)), 0.5), (u - t3) / 1.4, true);
    fly(refs[1], arc(V(0.6, 3.4, -0.2), caches[1].position.clone().add(V(0, 0.4, 0)), 0.5), (u - t3 - 0.3) / 1.4, true);
    camKeys(u, [[0, V(4.2, 8.5, 14), V(4.2, 0.6, 0)], [lt(4), V(4.2, 9, 14.5), V(4.2, 0.6, 0.2), 2]]);
    label("orders service", topOf(os, 0.35), "tag teal", S(0.4, 1.0, u));
    label("customers service", topOf(cs, 0.35), "tag violet", S(0.6, 1.2, u));
    label("report: order #42 · Ada", V(4.6, 4.0, -0.2), "code", win(lt(0) + 3.0, lt(1) + 0.4, u, 0.4));
    label("API composition", topOf(comp, 0.35), "tag amber", C1 * S(t1, t1 + 0.5, u));
    label("GET /orders · GET /customers → join in memory", V(4.6, 3.6, -0.2), "code amber", win(t1 + 2.6, lt(2) + 0.3, u, 0.3));
    label("read model", topOf(rep, 0.35), "tag blue", S(t2 + 0.4, t2 + 1.0, u));
    label("OrderPlaced · CustomerRenamed", V(4.8, 3.4, -0.2), "code", win(t2 + 1.4, lt(3), u, 0.4));
    label("#42 · Ada · $60", V(8.6, -0.5, 1.3), "code blue", S(t2 + 3.6, t2 + 4.2, u));
    label("currencies → cached locally", V(0.6, 4.1, -0.2), "small teal", win(t3 + 0.4, lt(4) + 0.3, u, 0.4));
    label("✗ cross-service JOIN · ✗ one transaction across services", V(4.6, 1.8, 2.6), "code red", S(lt(4) + 0.4, lt(4) + 1.0, u));
    label("✓ ACID inside each database", V(4.4, 4.6, -1.6), "tag teal", S(lt(4) + 3.4, lt(4) + 4.0, u));
    fx("sparkle", mid(rep, 0.5), u, t2 + 3.6, { pal: "teal", size: 1.0 });
    keyTag("Joins become composition or projections", S(lt(2) + 4.8, lt(2) + 5.6, u), "blue");
  } };
})();

// 4 · Own the schema, pick the store, migrate off a shared database step by step
const B4 = (() => {
  const g = new THREE.Group();
  const os = service(C.teal, { w: 1.4, h: 1.9 }); at(os, 0.4, 0, 0); g.add(os);
  const others = [0, 1].map((i) => { const s = service([C.violet, C.amber][i], { w: 1.1, h: 1.5, db: false }); at(s, -2.8 + i * 0.4, 0, -2.6 + i * 2.6); g.add(s); return s; });
  // polyglot stores
  const SX = [4.4, 7.0, 9.6];
  const st = [dbCyl(C.blue, 0.5, 1.1), box(1.0, 0.9, 1.0, glow(C.red, 0.6), 0.08), new THREE.Group()];
  for (let k = 0; k < 4; k++) st[2].add(at(box(1.1, 0.22, 0.8, mat(C.amber, { e: C.amber, ei: 0.5 }), 0.05), 0, 0.15 + k * 0.28, 0));
  st[1].position.y = 0.45; st.forEach((s, i) => { s.position.x = SX[i]; s.position.z = -0.4; g.add(s); });
  // migration steps
  const STEPS = ["1 one owner per table", "2 API / event feed", "3 backfill a copy", "4 move readers", "5 revoke access"];
  const chips = STEPS.map((_, i) => { const c = cell(C.dim, 2.0, 0.35, 0.9, 0.4); at(c, -1.0 + i * 2.5, 0.2, 3.8); g.add(c); return c; });
  return { group: g, update(u, lt) {
    pop(os, S(0.3, 0.8, u)); others.forEach((s, i) => pop(s, S(0.5 + i * 0.2, 1.0 + i * 0.2, u)));
    const al = win(lt(0) + 2.6, lt(1) + 0.6, u, 0.4);
    os.userData.db.scale.setScalar(1 + 0.25 * al * Math.abs(Math.sin(u * 3)));
    others.forEach((s) => paint(s, colLerp(s === others[0] ? C.violet : C.amber, C.teal, al * 0.5)));
    st.forEach((s, i) => pop(s, S(lt(1) + 1.2 + i * 0.7, lt(1) + 1.8 + i * 0.7, u)));
    const m0 = lt(2) + 0.6;
    const on = [m0, m0 + 2.6, lt(3) + 0.3, lt(3) + 1.6, lt(3) + 3.2];
    chips.forEach((c, i) => { pop(c, S(lt(2) - 0.4 + i * 0.1, lt(2) + i * 0.1, u)); tint(c, colLerp(C.dim, C.teal, S(on[i], on[i] + 0.4, u)), 0.5); c.position.y = 0.2 + 0.15 * S(on[i], on[i] + 0.4, u); });
    camKeys(u, [[0, V(3.4, 8.5, 14.5), V(3.4, 0.8, 0.6)]]);
    label("orders", topOf(os, 0.35), "tag teal", S(0.4, 1.0, u));
    label("ALTER TABLE orders RENAME total TO amount", V(3.4, 4.0, 0), "code teal", win(lt(0) + 2.2, lt(1) + 0.6, u, 0.4));
    others.forEach((s, i) => label("unaffected ✓", topOf(s, 0.35), "small teal", win(lt(0) + 3.6, lt(1) + 0.6, u, 0.4)));
    ["Postgres", "Redis", "Elasticsearch"].forEach((n, i) => label(n, V(SX[i], 1.9, -0.4), "tag " + ["blue", "red", "amber"][i], S(lt(1) + 1.4 + i * 0.7, lt(1) + 2.0 + i * 0.7, u)));
    label("polyglot persistence", V(7.0, 3.0, -0.4), "small", S(lt(1) + 3.4, lt(1) + 4.0, u));
    STEPS.forEach((s, i) => label(s, V(-1.0 + i * 2.5, 0.9, 3.8), "small " + (u > on[i] ? "teal" : ""), S(lt(2) + i * 0.1, lt(2) + 0.5 + i * 0.1, u)));
    label("never lose or double-apply a write", V(4.0, -0.7, 5.0), "code amber", S(lt(3) + 5.2, lt(3) + 5.8, u));
    fx("sparkle", V(9.0, 0.8, 3.8), u, lt(3) + 3.4, { pal: "teal", size: 1.0 });
    keyTag("Migrate in steps, one owner each", S(lt(3) + 6.0, lt(3) + 6.8, u), "teal");
  } };
})();

lessonRun({
  course: "Microservices", n: 3, title: "Database per service", color: C.teal,
  takeaway: "Private tables, one owner each; joins become API composition or event-fed read models.",
  beats: [
    { t: "Each service owns data", scene: FILM[3] },
    { t: "Ranking shared tables", scene: B2 },
    { t: "Queries without joins", scene: B3 },
    { t: "Own it, then migrate", scene: B4 },
  ],
});
