// Lesson video micro-13 · CQRS. Beat 1 reuses the film's CQRS scene; beats 2-4 cover projections (the code problem's
// top-customers read model, idempotency), lag and read-your-writes, and one read model per screen with rebuilds.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, mat, box, sph, at, setOpacity, pop, tint, colLerp, cell, dbCyl, rod,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, arc, pool, orb, link, gate, stream } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · Projections: order events fold into a top-customers table; a redelivered event is ignored
const B2 = (() => {
  const g = new THREE.Group();
  const wr = service(C.amber, { w: 1.3, h: 2.0 }); at(wr, 4.2, 0, 0); g.add(wr);
  const pj = gate(C.pink, 1.6, 2.0); at(pj, 7.4, 0, 0); g.add(pj);
  const TX = 10.6, slotY = (k) => 2.3 - k * 0.75;
  const rows = [0, 1].map(() => { const r = cell(C.teal, 2.8, 0.55, 0.9, 0.4); g.add(r); return r; });   // 0 = ana, 1 = bo
  const pk = pool(g, 6, C.violet, 0.3), q = packet2(g);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.6, 6.6, 14.5), V(5.6, 1.6, 0)], [lt(5), V(6.0, 6.8, 14.0), V(6.0, 1.6, 0), 2.5]], 0.6);
    pk[5].visible = false;
    const E = [lt(2) + 0.4, lt(2) + 2.0, lt(2) + 3.8, lt(2) + 5.6, lt(4) + 0.8], TR = 1.1;
    const P0 = mid(wr, 0.2).add(V(0.8, 0, 0)), P1 = V(7.4, 1.0, 0), P2 = V(TX - 1.6, 1.4, 0);
    pk.slice(0, 4).forEach((p, i) => fly(p, [P0, P1, P2], (u - E[i]) / TR));
    // the duplicate stops at the projector and turns back
    const dk = (u - E[4]) / 1.4; fly(pk[4], [P0, P1.clone().add(V(-0.3, 0, 0)), P0.clone().add(V(0.6, 0.4, 0))], dk); tint(pk[4], dk > 0.5 ? C.amber : C.violet, 1.1);
    const done = (i) => u > E[i] + TR;
    const ana = done(2) ? [2, 90] : done(0) ? [1, 50] : null, bo = done(3) ? null : done(1) ? [1, 80] : null;
    const anaTop = ana && (!bo || ana[1] > bo[1]);
    const ya = anaTop ? slotY(0) : slotY(1), yb = anaTop || !ana ? slotY(bo && ana ? 1 : 0) : slotY(0);
    const aOn = S(E[0] + TR, E[0] + TR + 0.3, u), bOn = S(E[1] + TR, E[1] + TR + 0.3, u) * (1 - S(E[3] + TR, E[3] + TR + 0.4, u));
    const sw = S(E[2] + TR, E[2] + TR + 0.6, u);
    at(rows[0], TX, lerp(slotY(1), slotY(0), sw), 0); pop(rows[0], aOn);
    at(rows[1], TX, lerp(slotY(0), slotY(1), sw), 0); pop(rows[1], bOn);
    tint(rows[1], colLerp(C.teal, C.red, S(E[3] + TR - 0.2, E[3] + TR, u)), 0.4);
    if (ana) label(`ana · ${ana[0]} · ${ana[1]}`, rows[0].position.clone().add(V(0, 0, 0.6)), "code teal", aOn);
    label("bo · 1 · 80", rows[1].position.clone().add(V(0, 0, 0.6)), "code", bOn);
    fx("poof", V(TX, slotY(1), 0.3), u, E[3] + TR, { size: 1.0 });
    label("customer · active · total", V(TX, 3.25, 0), "small", S(lt(1) + 0.6, lt(1) + 1.2, u));
    label("write model", topOf(wr, 0.4), "tag amber", S(0.6, 1.2, u));
    label("projector", V(7.4, 2.75, 0), "tag violet", S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("o1 exists: ignore", V(7.4, 3.4, 0), "tag amber", S(E[4] + 0.6, E[4] + 1.0, u));
    // the query: a lookup against the prepared table instead of a scan of every order
    const qk = (u - lt(5) - 1.2) / 0.9; fly(q, [V(TX + 3.4, 3.4, 1.0), V(TX + 1.5, 2.3, 0.4)], qk);
    fx("spark", V(TX + 1.4, 2.3, 0.4), u, lt(5) + 2.1, { size: 0.8, pal: "teal" });
    label("top 10 customers = 1 lookup", V(TX, -0.45, 1.2), "tag teal", S(lt(5) + 2.0, lt(5) + 2.6, u));
    // left panel: command vs query, then the events as they leave the write side
    const cq = "command  PlaceOrder(o1, ana, 50)\n         → changes state, returns \"ok\"\n\nquery    topCustomers(10)\n         → returns rows, changes nothing";
    const EVT = ['["OrderPlaced","o1","ana",50]', '["OrderPlaced","o2","bo",80]', '["OrderPlaced","o3","ana",40]', '["OrderCancelled","o2"]', '["OrderPlaced","o1","ana",50]  again'];
    const shown = EVT.filter((_, i) => u > E[i]);
    panel(cq, S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - S(lt(1) + 0.2, lt(1) + 0.6, u)));
    panel("events\n" + (shown.length ? shown.join("\n") : "…"), S(lt(1) + 0.4, lt(1) + 1.0, u), "violet");
    keyTag("Projections must be idempotent", S(lt(4) + 3.2, lt(4) + 4.0, u), "violet");
  } };
})();
function packet2(g) { const p = box(0.3, 0.21, 0.3, glow(C.teal, 1.1), 0.05); g.add(p); return p; }

// 3 · Lag and read-your-writes
const B3 = (() => {
  const g = new THREE.Group();
  const wr = service(C.amber, { w: 1.3, h: 2.0 }); at(wr, 4.4, 0, -1.6); g.add(wr);
  const rd = service(C.teal, { w: 1.3, h: 2.0 }); at(rd, 9.6, 0, -1.6); g.add(rd);
  const usr = orb(C.green, 0.36); at(usr, 7.0, 1.0, 2.6); g.add(usr);
  link(g, [V(5.9, 1.2, -1.6), V(9.0, 1.2, -1.6)], C.violet, 0.045, 0.5);
  const cmd = packet2(g), ev = packet2(g), q1 = packet2(g), ret = packet2(g), q2 = packet2(g);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(6.8, 6.8, 14.5), V(6.8, 1.2, 0.2)]], 0.6);
    const U = V(7.0, 1.0, 2.6), W = mid(wr, 0.1), R = mid(rd, 0.1);
    const tc = lt(0) + 2.8, tq = lt(0) + 4.4, te = tc + 0.9, arrive = lt(2) + 1.2;
    fly(cmd, [U, W], (u - tc) / 0.9); tint(cmd, C.amber, 1.1);
    fly(ev, [V(5.9, 1.2, -1.6), V(9.0, 1.2, -1.6)], (u - te) / (arrive - te)); tint(ev, C.violet, 1.1);
    fly(q1, [U, R, U], (u - tq) / 1.6); tint(q1, C.teal, 1.1);
    const tr = lt(2) + 1.8; fly(ret, [W, U], (u - tr) / 0.9); tint(ret, C.amber, 1.1);
    const ty = lt(3) + 1.2; fly(q2, [U, W, U], (u - ty) / 1.8); tint(q2, C.green, 1.1);
    const lag = win(te, arrive, u, 0.2);
    label("write model", topOf(wr, 0.4), "tag amber", S(0.6, 1.2, u));
    label("read model", topOf(rd, 0.4), "tag teal", S(0.6, 1.2, u));
    label("user", V(7.0, 1.75, 2.6), "small", S(0.6, 1.2, u));
    label("PlaceOrder o9", V(5.6, 1.9, 0.8), "code amber", win(tc, tc + 1.6, u, 0.3));
    label("OrderPlaced o9: still on its way", V(7.4, 0.3, -0.6), "tag violet", lag);
    label("returns o9", V(5.6, 1.9, 0.8), "code amber", win(tr, tr + 2.4, u, 0.3));
    label("this user's reads → write model", V(5.4, -0.4, 1.4), "tag green", S(ty + 0.4, ty + 1.0, u));
    label("everyone else → read model", V(10.2, -0.4, 0.6), "small teal", S(ty + 1.4, ty + 2.0, u));
    fx("spark", R.clone().add(V(-0.6, 0.2, 0)), u, arrive, { size: 0.7, pal: "teal" });
    // the user's screen
    const missing = u > tq + 1.6 && u < tr + 0.9, fixed = u >= tr + 0.9;
    const list = "My orders\n  o7   $20\n  o8   $35" + (fixed ? "\n  o9   $50  (just placed)" : missing ? "\n\n  where is o9?" : "");
    panel(list, S(lt(0) + 1.6, lt(0) + 2.2, u), fixed ? "teal" : missing ? "red" : "");
    keyTag("Reads lag: design the UI for it", S(lt(3) + 3.6, lt(3) + 4.4, u), "amber");
  } };
})();

// 4 · One read model per screen; rebuild from the log while writes continue; not for simple CRUD
const B4 = (() => {
  const g = new THREE.Group();
  const wr = service(C.amber, { w: 1.2, h: 1.8, db: false }); at(wr, -6.4, 0, 0); g.add(wr);
  const lg = cell(C.violet, 1.2, 1.6, 1.2, 0.4); at(lg, -3.4, 0.8, 0); g.add(lg);
  const ST = [["order history", "document store", C.teal, V(0.8, 0, -2.4)], ["search", "Elasticsearch", C.amber, V(2.8, 0, 0)], ["top customers", "Redis", C.red, V(4.6, 0, 2.4)]];
  const dbs = ST.map(([, , c, p]) => { const d = dbCyl(c, 0.6, 1.2); d.position.copy(p); g.add(d); return d; });
  const nu = dbCyl(C.teal, 0.6, 1.2); at(nu, 6.4, 0, 2.4); g.add(nu);
  const pk = pool(g, 9, C.violet, 0.26), wp = pool(g, 4, C.amber, 0.26), rp = pool(g, 6, C.violet, 0.26);
  const crud = cell(C.grey, 1.6, 0.9, 1.0, 0.3); at(crud, -2.8, 0.45, 3.4); g.add(crud);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.6, 7.4, 15), V(-0.6, 1.0, 0.4)], [lt(2), V(0.8, 7.8, 15), V(0.8, 1.0, 0.8), 2.5]], 0.6);
    const LG = V(-2.7, 1.0, 0);
    stream(wp, u, 1.0, 999, 1.3, 1.0, () => ({ pts: [V(-5.7, 1.0, 0), V(-4.0, 1.0, 0)] }));
    const bug = lt(2) + 2.2, re = lt(2) + 3.6, sw = lt(2) + 8.0;
    stream(pk, u, lt(0) + 1.4, 999, 0.45, 1.3, (m) => { const k = m % 3; if (k === 2 && u > bug - 1.0 && u < sw + 0.5) return null; return { pts: [LG, dbs[k].position.clone().add(V(-0.7, 0.8, 0))] }; });
    stream(rp, u, re + 0.3, sw - 0.6, 0.35, 1.2, () => ({ pts: [LG, V(5.7, 0.8, 2.4)] }));
    ST.forEach(([n, s], i) => {
      pop(dbs[i], S(lt(0) + 0.8 + i * 0.3, lt(0) + 1.2 + i * 0.3, u) * (i === 2 ? 1 - S(bug, bug + 0.3, u) : 1));
      label(`${n} · ${s}`, dbs[i].position.clone().add(V(1.0, 1.75, 0)), "tag " + ["teal", "amber", "red"][i], S(lt(1) + 0.4 + i * 1.4, lt(1) + 1.0 + i * 1.4, u) * (i === 2 ? 1 - S(bug - 0.3, bug, u) : 1));
    });
    pop(nu, S(re, re + 0.5, u)); nu.position.x = lerp(6.4, 4.6, S(sw, sw + 0.8, u));
    const fill = S(re + 0.3, sw - 0.6, u);
    label(u < sw ? `rebuilding v2 · replay ${Math.round(fill * 100)}%` : "top customers v2 · switched", nu.position.clone().add(V(0.0, 1.75, 0)), "tag teal", S(re + 0.2, re + 0.7, u));
    label("bug: drop it", V(4.6, 1.9, 2.4), "tag red", win(bug - 0.4, re + 0.4, u, 0.3));
    fx("poof", V(4.6, 0.8, 2.4), u, bug, { size: 1.0 });
    fx("spawn", V(6.4, 0.8, 2.4), u, re - 0.1, { pal: "teal", size: 1.0 });
    label("writes keep flowing", V(-5.0, 2.4, 0), "small amber", S(lt(2) + 4.0, lt(2) + 4.6, u));
    label("event log", V(-3.4, 2.1, 0), "tag violet", S(0.6, 1.2, u));
    label("write model", topOf(wr, 0.4), "tag amber", S(0.6, 1.2, u) * (1 - S(lt(2) + 3.8, lt(2) + 4.0, u)));
    label("no joins at read time", V(-0.6, -0.6, -1.6), "small", S(lt(0) + 2.6, lt(0) + 3.2, u));
    pop(crud, S(lt(3) + 0.6, lt(3) + 1.1, u));
    label("countries form: one table, plain CRUD", V(-2.8, 1.4, 3.4), "tag", S(lt(3) + 1.0, lt(3) + 1.6, u));
    label("CQRS here = overkill", V(-2.8, -0.25, 4.0), "tag red", S(lt(3) + 3.0, lt(3) + 3.6, u));
    keyTag("Rebuild read models from the log", S(lt(2) + 8.6, lt(2) + 9.4, u), "teal");
  } };
})();

lessonRun({
  course: "Microservices", n: 13, title: "CQRS", color: C.teal,
  takeaway: "Commands write, projections fold events into one table per query, and reads lag.",
  beats: [
    { t: "Split writes and reads", scene: FILM[13] },
    { t: "Projections", scene: B2 },
    { t: "Lag: read your writes", scene: B3 },
    { t: "A read model per screen", scene: B4 },
  ],
});
