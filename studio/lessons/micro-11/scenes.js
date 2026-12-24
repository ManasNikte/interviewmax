// Lesson video micro-11 · Saga pattern. Beat 1 reuses the film's saga scene; beats 2-4 cover reverse compensation
// (the code problem's log), the pivot step and pending states, and 2PC vs choreography vs a persisted orchestrator.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, box, sph, at, setOpacity, pop, tint, colLerp, cell, dbCyl, rod, arrow,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, arc, pool, orb } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const tile = (color = C.blue) => cell(color, 1.8, 0.45, 1.2, 0.35);

// 2 · Compensate in reverse: createOrder, reserveStock, chargeCard (fails), shipOrder; a stack pops in reverse
const B2 = (() => {
  const g = new THREE.Group();
  const XS = [2.7, 5.0, 7.3, 9.6], NM = ["createOrder", "reserveStock", "chargeCard", "shipOrder"], CP = ["cancelOrder", "releaseStock"];
  const tiles = XS.map((x) => { const t = tile(); at(t, x, 0.23, 0); g.add(t); return t; });
  const SX = 6.1, SZ = 2.7, slot = (k) => V(SX, 0.4 + k * 0.78, SZ);
  const cubes = [0, 1].map(() => { const c = cell(C.teal, 0.75, 0.7, 0.75, 0.5); g.add(c); return c; });
  const base = box(1.3, 0.06, 1.3, glow(C.glass, 0.4), 0.02); at(base, SX, 0.03, SZ); g.add(base);
  const pk = pool(g, 2, C.amber, 0.3);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(4.2, 7.2, 14.5), V(4.2, 1.0, 0.6)], [lt(2), V(4.8, 7.6, 14.2), V(4.4, 1.0, 0.8), 3]], 0.6);
    const T = [lt(1) + 0.3, lt(1) + 1.4], Tf = lt(1) + 2.4, P = [lt(2) + 2.6, lt(2) + 1.0];   // P[i]: when step i is undone
    tiles.forEach((t, i) => {
      pop(t, S(lt(0) + 1.2 + i * 0.45, lt(0) + 1.6 + i * 0.45, u));
      let c = C.blue;
      if (i < 2) { c = colLerp(c, C.teal, S(T[i], T[i] + 0.4, u)); c = colLerp(c, C.amber, S(P[i] + 0.5, P[i] + 0.9, u)); }
      if (i === 2) c = colLerp(c, C.red, S(Tf, Tf + 0.3, u));
      if (i === 3) c = colLerp(c, C.dim, S(Tf + 0.4, Tf + 1.0, u));
      tint(t, c, 0.4);
    });
    // finished steps fly onto the stack; on failure the stack pops top first, each cube flying back to its step
    cubes.forEach((cb, i) => {
      const on = S(T[i], T[i] + 0.7, u), back = S(P[i], P[i] + 0.7, u);
      const from = V(XS[i], 0.8, 0), to = slot(i);
      const p = back > 0 ? to.clone().lerp(from, back) : from.clone().lerp(to, on);
      p.y += Math.sin(Math.PI * (back > 0 ? back : on)) * 1.4;
      cb.position.copy(p); pop(cb, S(T[i], T[i] + 0.2, u) * (1 - S(P[i] + 0.55, P[i] + 0.75, u)));
      tint(cb, colLerp(C.teal, C.amber, S(P[i] - 0.3, P[i], u)), 0.5);
    });
    setOpacity(base, S(lt(1) - 0.2, lt(1) + 0.4, u));
    // a compensation may time out: cancelOrder is sent again; running it twice leaves the order cancelled once
    const R1 = lt(3) + 2.2, R2 = lt(3) + 3.6;
    fly(pk[0], arc(slot(0.5), V(XS[0], 0.8, 0), 1.6), (u - R1) / 0.8, true);
    fly(pk[1], arc(slot(0.5), V(XS[0], 0.8, 0), 1.6), (u - R2) / 0.8, true);
    tint(pk[0], C.amber, 1.1); tint(pk[1], C.amber, 1.1);
    NM.forEach((n, i) => label(n, V(XS[i], 1.25, 0), "code " + (i === 2 && u > Tf ? "red" : i < 2 && u > T[i] + 0.4 && u < P[i] + 0.5 ? "teal" : i === 3 && u > Tf + 0.4 ? "dim" : ""), S(lt(0) + 1.3 + i * 0.45, lt(0) + 1.8 + i * 0.45, u)));
    CP.forEach((n, i) => label("↩ " + n, V(XS[i], -0.25, 1.1), "code amber", S(P[i] + 0.4, P[i] + 0.9, u)));
    label("stack", V(SX, -0.3, SZ + 0.4), "small", S(lt(1) - 0.2, lt(1) + 0.4, u));
    label("never finished → no undo", V(XS[2], 1.95, 0), "tag red", S(Tf + 0.6, Tf + 1.2, u) * (1 - S(lt(2) + 0.6, lt(2) + 1.0, u)));
    label("never ran", V(XS[3], 1.95, 0), "small", S(Tf + 1.0, Tf + 1.6, u));
    label("timeout → retry", V(XS[0] + 0.6, 2.3, 0.6), "tag red", win(R1 + 0.7, R2 + 0.4, u, 0.3));
    label("ran twice: still cancelled once ✓", V(XS[0] + 1.6, 2.3, 0.6), "tag teal", S(R2 + 0.8, R2 + 1.3, u));
    label("[sendEmail, null] → nothing to undo: skip", V(6.4, 3.4, -0.6), "code", S(lt(4) + 0.6, lt(4) + 1.2, u));
    fx("boom", V(XS[2], 0.8, 0), u, Tf, { size: 1.1 });
    fx("spark", V(XS[0], 0.8, 0), u, R1 + 0.75, { pal: "fire", size: 0.8 });
    // the orchestrator's log: the same format the code problem returns
    const LOG = [["do:createOrder", T[0] + 0.6], ["do:reserveStock", T[1] + 0.6], ["fail:chargeCard", Tf + 0.2], ["undo:releaseStock", P[1] + 0.6], ["undo:cancelOrder", P[0] + 0.6]];
    const shown = LOG.filter(([, t]) => u > t).map(([s]) => s);
    let txt = "// saga log\n" + (shown.length ? shown.join("\n") : "…");
    if (u > lt(3) + 0.4) txt += "\n\n// compensation = new action\n// (refund, release), not a\n// rollback: idempotent,\n// retried until it succeeds";
    panel(txt, S(lt(1) - 0.4, lt(1) + 0.2, u));
    keyTag("Last done, first undone", S(lt(2) + 3.6, lt(2) + 4.4, u), "amber");
  } };
})();

// 3 · Pivot last, stay pending: the irreversible step moves to the end; the order is PENDING until it succeeds
const B3 = (() => {
  const g = new THREE.Group();
  const XS = [-4.2, -1.4, 1.4, 4.2], NM = ["createOrder", "reserveStock", "shipOrder", "chargeCard"];
  const tiles = NM.map(() => { const t = tile(); g.add(t); return t; });
  const card = cell(C.blue, 2.0, 0.3, 1.4, 0.4); at(card, 0, 0.15, 3.0); g.add(card);
  const reader = orb(C.violet, 0.26); g.add(reader);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 7.6, 14.5), V(0, 1.2, 0.6)], [lt(2), V(1.0, 8.0, 14.5), V(0.3, 1.0, 1.4), 3]], 0.6);
    // shipOrder (index 2) and chargeCard (index 3) swap places: the irreversible step goes last
    const sw = S(lt(1) + 0.8, lt(1) + 2.2, u);
    const xOf = (i) => i === 2 ? lerp(XS[2], XS[3], sw) : i === 3 ? lerp(XS[3], XS[2], sw) : XS[i];
    const zOf = (i) => (i === 2 ? 1 : i === 3 ? -1 : 0) * Math.sin(Math.PI * sw) * 1.1;
    const run = [lt(2) - 0.6, lt(2) - 0.2, lt(4) + 1.2, lt(4) + 0.4];    // when each step commits (charge before ship)
    tiles.forEach((t, i) => {
      at(t, xOf(i), 0.23, -0.6 + zOf(i)); pop(t, S(0.6 + i * 0.25, 1.0 + i * 0.25, u));
      let c = i === 2 ? colLerp(C.blue, C.red, S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(1) + 2.2, lt(1) + 2.8, u))) : C.blue;
      c = colLerp(c, C.teal, S(run[i], run[i] + 0.4, u)); tint(t, c, 0.4);
    });
    NM.forEach((n, i) => label(n, V(xOf(i), 1.2, -0.6 + zOf(i)), "code " + (u > run[i] + 0.3 ? "teal" : i === 2 && u > lt(0) + 1.4 ? "red" : ""), S(0.8 + i * 0.25, 1.3 + i * 0.25, u)));
    label("can't undo: pivot", V(xOf(2), 2.0, -0.6), "tag red", S(lt(0) + 1.6, lt(0) + 2.2, u) * (1 - S(lt(2) - 0.6, lt(2) - 0.2, u)));
    label("can still fail", V(xOf(3), 2.0, -0.6), "tag amber", win(lt(1) + 2.4, lt(2) - 0.4, u, 0.4));
    // the order record and another request looking at it
    pop(card, S(lt(2) - 0.4, lt(2) + 0.2, u));
    const st = u < lt(3) + 0.3 ? 0 : u < lt(4) + 1.7 ? 1 : 2;
    const stTxt = ["order 42: stock reserved, not paid", "order 42: PENDING", "order 42: CONFIRMED"][st];
    tint(card, [C.red, C.amber, C.teal][st], 0.45);
    label(stTxt, V(0, 0.9, 3.0), "tag " + ["red", "amber", "teal"][st], S(lt(2) + 0.2, lt(2) + 0.8, u));
    const rk = S(lt(2) + 2.4, lt(2) + 3.6, u), bk = S(lt(3) + 2.4, lt(3) + 3.4, u);
    reader.position.set(lerp(6.5, 2.0, rk) + bk * 2.0, 0.9 + Math.sin(u * 3) * 0.08, 3.0); pop(reader, rk * (1 - S(lt(4) - 0.4, lt(4), u)));
    label("another request", reader.position.clone().add(V(0.3, -0.7, 0.3)), "small violet", rk * (1 - bk) * (1 - S(lt(4) - 0.4, lt(4), u)));
    label("semantic lock: not final, wait", V(4.6, -0.2, 3.4), "tag violet", S(lt(3) + 2.4, lt(3) + 3.0, u) * (1 - S(lt(4) - 0.4, lt(4), u)));
    label("CONFIRMED only after the last step", V(0, -0.35, 4.0), "small teal", S(lt(4) + 2.0, lt(4) + 2.6, u));
    fx("sparkle", V(0, 0.6, 3.0), u, lt(4) + 1.6, { pal: "teal", size: 1.2 });
    keyTag("Irreversible step goes last", S(lt(1) + 2.6, lt(1) + 3.4, u), "amber");
  } };
})();

// 4 · Who runs the saga: 2PC (locks, one stalled coordinator), choreography (events), an orchestrator with saved state
const B4 = (() => {
  const g = new THREE.Group(); const SXs = [-3.6, 0, 3.6], COL = [C.teal, C.violet, C.amber];
  const sv = COL.map((c, i) => { const s = service(c, { w: 1.2, h: 1.6 }); at(s, SXs[i] - 0.5, 0, 0); g.add(s); return s; });
  const hub = sph(0.5, glow(C.blue, 0.9)); at(hub, 0, 5.0, -1.2); g.add(hub);
  const spokes = sv.map(() => { const r = rod(C.glass, 0.035, 0.5); g.add(r); return r; });
  const locks = sv.map(() => { const l = cell(C.amber, 0.45, 0.4, 0.45, 0.6); g.add(l); return l; });
  const log = dbCyl(C.pink, 0.4, 0.8); at(log, 2.4, 4.4, -1.2); g.add(log);
  const ev = pool(g, 6, C.violet, 0.28), ok = pool(g, 4, C.pink, 0.28);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 7.4, 15), V(0, 2.2, 0)], [lt(2), V(-1, 7.0, 14.5), V(0, 2.0, 0), 3], [lt(3), V(1, 7.8, 15), V(0.3, 2.4, -0.4), 3]], 0.6);
    const top = (i) => topOf(sv[i], 0.05), tc = lt(1) + 3.4;
    const is2pc = 1 - S(lt(2) - 0.4, lt(2) + 0.2, u), isOrch = S(lt(3) - 0.2, lt(3) + 0.6, u);
    const crash = lt(4) + 2.0, back = lt(4) + 3.4, dead = S(crash, crash + 0.3, u) * (1 - S(back, back + 0.3, u));
    const hubOn = Math.max(is2pc, isOrch) * (1 - dead);
    pop(hub, hubOn); hub.position.y = 5.0 + Math.sin(u * 2) * 0.08;
    tint(hub, is2pc > 0.5 ? colLerp(C.blue, C.red, S(tc, tc + 0.4, u)) : C.pink, 0.9);
    spokes.forEach((r, i) => { r.userData.set(hub.position, top(i).add(V(0, 0.2, 0))); setOpacity(r, hubOn * 0.8); });
    locks.forEach((l, i) => { at(l, SXs[i] - 0.5, sv[i].userData.h + 0.3, 0); pop(l, S(lt(1) + 0.4 + i * 0.2, lt(1) + 0.8 + i * 0.2, u) * is2pc); });
    sv.forEach((s, i) => paint(s, colLerp(COL[i], C.amber, S(tc + 0.3, tc + 0.9, u) * is2pc)));
    // choreography: events hop service to service
    ev.forEach((p, j) => {
      const t0 = lt(2) + 0.5 + j * 0.7, a = j % 3, b = (j * 2 + 1) % 3;
      fly(p, arc(top(a), top(b === a ? (a + 1) % 3 : b), 1.6), (u - t0) / 1.0, true);
    });
    // orchestrator: commands go out one at a time, in order
    ok.forEach((p, j) => {
      const i = j % 3, t0 = j < 3 ? lt(3) + 0.8 + j * 1.1 : back + 0.4;
      fly(p, [hub.position.clone(), top(j < 3 ? i : 2)], (u - t0) / 0.8);
    });
    pop(log, S(lt(4) + 0.2, lt(4) + 0.8, u));
    label("2PC coordinator", hub.position.clone().add(V(0, 0.9, 0)), "tag " + (u > tc ? "red" : ""), S(lt(0) + 1.0, lt(0) + 1.6, u) * is2pc);
    label("stalled", hub.position.clone().add(V(1.6, 0, 0)), "tag red", S(tc, tc + 0.4, u) * is2pc);
    SXs.forEach((x, i) => label("locked · waiting", V(x - 0.5, sv[i].userData.h + 1.05, 0), "small amber", S(tc + 0.5, tc + 1.0, u) * is2pc));
    label("choreography: no centre, who triggers what?", V(0, 5.0, -1.2), "tag violet", win(lt(2) + 0.6, lt(3) - 0.1, u, 0.4));
    label("orchestrator", hub.position.clone().add(V(-1.7, 0.2, 0)), "tag", isOrch * (1 - dead));
    label("saga state: step 2 done", V(2.4, 3.5, -0.4), "code", S(lt(4) + 0.6, lt(4) + 1.2, u));
    label("restart → resume at step 3", V(0, 6.4, -1.2), "tag teal", S(back + 0.2, back + 0.7, u));
    ["orders", "payments", "inventory"].forEach((n, i) => label(n, V(SXs[i] - 0.5, -0.45, 1.1), "small", S(0.6, 1.2, u)));
    fx("poof", V(0, 5.0, -1.2), u, crash, { size: 1.1 });
    fx("spawn", V(0, 5.0, -1.2), u, back - 0.2, { pal: "teal", size: 1.1 });
    keyTag("Persist state, resume on crash", S(lt(4) + 5.0, lt(4) + 5.8, u), "teal");
  } };
})();

lessonRun({
  course: "Microservices", n: 11, title: "Saga pattern", color: C.teal,
  takeaway: "Local steps with undo steps, reversed on failure; pivot last, pending until the end.",
  beats: [
    { t: "Local steps, undo steps", scene: FILM[11] },
    { t: "Compensate in reverse", scene: B2 },
    { t: "Pivot last, stay pending", scene: B3 },
    { t: "Who runs the saga", scene: B4 },
  ],
});
