// Lesson video sysdesign-14 · Pub/sub and event-driven design. Beat 1 reuses the film's pub/sub scene; beats 2-4 cover
// queue vs topic and topic wildcards (the code problem), log retention/offsets/replay/partitions, and the transactional outbox.
import { THREE, C, S, V, lerp, clamp, win, box, mat, glow, glassBox, rod, setOpacity, tint, colLerp, label, screenLabel, keyTag, fx, camKeys, pop, cell, server, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, legs, place, hurt, ring } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const pk = (g, color, s = 0.3) => { const p = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), glow(color, 1.1)); p.visible = false; g.add(p); return p; };
const hubM = (color) => new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 12, 48), glow(color, 0.8));

// 2 · Queue vs topic; topic patterns with * and #
const B2 = (() => {
  const g = new THREE.Group();
  // part 1: a queue (top row) and a topic (bottom row)
  const p1 = new THREE.Group(); g.add(p1);
  const QZ = -3.4, TZ = 3.0, WX = [2.0, 3.8, 5.6];
  const q = glassBox(2.6, 0.9, 1.1, C.violet, 0.1); q.position.set(-2.5, 0.5, QZ); p1.add(q);
  const th = hubM(C.violet); th.position.set(-2.5, 1.0, TZ); p1.add(th);
  const qw = WX.map((x) => { const s = server(C.teal, 0.8, 1.2, 0.8); s.position.set(x, 0, QZ); p1.add(s); return s; });
  const tw = WX.map((x) => { const s = server(C.teal, 0.8, 1.2, 0.8); s.position.set(x, 0, TZ); p1.add(s); return s; });
  const qm = [0, 1, 2].map(() => pk(g, C.amber)), te = pk(g, C.amber), tc = [0, 1, 2].map(() => pk(g, C.violet, 0.24));
  // part 2: a topic hub and three subscriptions with patterns
  const p2 = new THREE.Group(); g.add(p2);
  const hub = hubM(C.violet); hub.position.set(-1.6, 1.3, 0); p2.add(hub);
  const pub = server(C.amber, 1, 1.5, 1); pub.position.set(-7.2, 0, 0); p2.add(pub);
  const SXS = [2.4, 5.0, 7.6], SN = ["billing", "audit", "ops"], SP = ["orders.*.created", "#", "orders.#"];
  const subs = SXS.map((x) => { const s = server(C.teal, 1, 1.4, 1); s.position.set(x, 0, 0); p2.add(s); return s; });
  const ev = pk(g, C.amber, 0.34), cp = [0, 1, 2].map(() => pk(g, C.violet, 0.26));
  const H = V(-1.6, 1.3, 0), PB = V(-7.2, 1.3, 0), ST = (i) => V(SXS[i], 1.6, 0);
  // the three publishes in part 2: topic, matching subscribers, start time (set per frame)
  const PUBS = [["orders.eu.created", [0, 1, 2]], ["users.signup", [1]], ["orders", [1, 2]]];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.0, 10, 17), V(-1.0, 0.6, 0)]], 0.4);
    const a1 = 1 - S(lt(2) - 0.4, lt(2) + 0.2, u), a2 = S(lt(2) - 0.2, lt(2) + 0.5, u);
    setOpacity(p1, a1); p1.visible = a1 > 0.01; setOpacity(p2, a2); p2.visible = a2 > 0.01;
    th.rotation.y = u * 0.8; hub.rotation.y = u * 0.8;
    // queue: three messages, one worker each
    qm.forEach((p, i) => { const r = legs(u, lt(0) + 2.0 + i * 0.7, [[0.8, V(-6.5, 1.0, QZ), V(-2.5, 1.0, QZ)], [0.8, V(-2.5, 1.0, QZ), V(WX[i], 1.5, QZ)]]); place(p, a1 > 0.5 ? r : null); });
    // topic: one event, a copy for every subscriber
    place(te, a1 > 0.5 ? legs(u, lt(1) + 0.4, [[0.9, V(-6.5, 1.2, TZ), V(-2.5, 1.0, TZ)]]) : null);
    tc.forEach((p, i) => place(p, a1 > 0.5 ? legs(u, lt(1) + 1.3, [[0.9, V(-2.5, 1.0, TZ), V(WX[i], 1.5, TZ)]]) : null));
    fx("ring", V(-2.5, 1.0, TZ), u, lt(1) + 1.25, { flat: 0.45, pal: "arcane", size: 1.1 });   // one event fans out to every subscription
    // part 2: publishes
    const tP = [lt(3) + 0.3, lt(4) + 0.3, lt(5) + 0.3]; let cur = -1;
    tP.forEach((t, j) => { if (u >= t) cur = j; });
    const inbox = [0, 0, 0];
    tP.forEach((t, j) => { PUBS[j][1].forEach((i) => { if (u > t + 2.0) inbox[i]++; }); });
    if (cur >= 0) {
      const t = tP[cur], [topic, hit] = PUBS[cur];
      place(ev, legs(u, t, [[1.0, PB, H]]));
      cp.forEach((p, i) => place(p, hit.includes(i) ? legs(u, t + 1.0, [[1.0, H, ST(i)]]) : null));
      subs.forEach((s, i) => tint(s.children[0], colLerp(0x1c2a35, C.teal, hit.includes(i) ? win(t + 1.9, t + 3.2, u, 0.2) * 0.7 : 0), 0.4));
      label(topic, V(-4.4, 2.6, 0), "code amber", win(t, t + 3.6, u, 0.2));
      label(`fan-out: ${hit.length}`, V(-1.6, 2.7, 0), "tag violet", win(t + 1.6, t + 3.8, u, 0.2));
    } else { cp.forEach((p) => place(p, null)); place(ev, null); }
    // labels, part 1
    label("queue: each message → one worker", V(-0.6, 2.4, QZ), "tag amber", S(lt(0) + 1.2, lt(0) + 1.9, u) * a1);
    label("topic: each event → every subscription", V(-0.6, 2.4, TZ), "tag violet", S(lt(1) + 0.4, lt(1) + 1.1, u) * a1);
    // labels, part 2
    label("publisher", V(-7.2, -0.5, 1.0), "small", a2);
    SXS.forEach((x, i) => { label(SN[i], V(x, -0.5, 1.0), "small", a2); label(SP[i], V(x, 2.5, 0), "code " + (i === 0 ? "" : "violet"), a2 * S(lt(2) + 0.6 + i * 0.4, lt(2) + 1.1 + i * 0.4, u)); label(`inbox ${inbox[i]}`, V(x, -1.2, 1.0), "small dim", a2 * S(lt(3), lt(3) + 0.5, u)); });
    label("* = exactly one word   # = zero or more words", V(-1.6, -1.0, 1.6), "small violet", a2 * S(lt(2) + 2.0, lt(2) + 2.8, u));
    label("one copy per subscriber", V(5.0, 3.6, 0), "tag teal", S(lt(5) + 5.0, lt(5) + 5.7, u));
    keyTag("Queue: one worker · topic: every subscriber", S(lt(1) + 2.4, lt(1) + 3.2, u), "violet");
  } };
})();

// 3 · A retained log: offsets per consumer, catching up, replay from 0, order within a partition
const B3 = (() => {
  const g = new THREE.Group(); const N = 12, cx = (i) => -6.0 + i * 1.05;
  const cells = Array.from({ length: N }, (_, i) => { const c = cell(C.amber, 0.85, 0.6, 1.0, 0.4); c.position.set(cx(i), 0.3, 0); g.add(c); return c; });
  const mkPtr = (color) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 20), glow(color, 0.8)); m.rotation.x = Math.PI; g.add(m); return m; };
  const pA = mkPtr(C.violet), pE = mkPtr(C.red), pS = mkPtr(C.teal);
  const PZ = [-2.2, 0, 2.2], PC = [C.teal, C.violet, C.pink];
  const parts = PZ.map((z) => { const b = glassBox(9.0, 0.8, 1.0, C.violet, 0.08); b.position.set(-1.6, 0.4, z); g.add(b); return b; });
  const pc = PZ.map((z, r) => [0, 1, 2].map((j) => { const c = cell(PC[r], 0.7, 0.5, 0.7, 0.45); c.position.set(-5.4 + j * 1.1, 0.4, z); g.add(c); return c; }));
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.6, 9, 17), V(-0.6, 0.8, 0)]], 0.4);
    const pp = S(lt(4) - 0.3, lt(4) + 0.4, u), main = 1 - pp;
    const shown = Math.min(N, 9 + Math.floor(clamp((u - lt(2) - 0.2) / 1.5) * 3));
    cells.forEach((c, i) => pop(c, (i < 9 ? S(0.4 + i * 0.12, 0.8 + i * 0.12, u) : i < shown ? 1 : 0) * main));
    // analytics keeps pace; email waits at 3, then catches up; search replays from 0
    const offA = shown - 1;
    const catchK = clamp((u - lt(2) - 0.8) / 3.0), offE = Math.round(lerp(3, offA, catchK));
    const repK = clamp((u - lt(3) - 0.6) / 3.2), offS = Math.round(lerp(0, offA, repK));
    const ptr = (m, off, y, a) => { m.position.set(cx(Math.min(off, N - 1)) - (off >= N ? -1.05 : 0), y, 0); pop(m, a); };
    ptr(pA, Math.min(offA, N), 1.3, S(lt(1) - 0.2, lt(1) + 0.3, u) * main);
    ptr(pE, offE, 2.3, S(lt(1) + 2.2, lt(1) + 2.8, u) * main);
    ptr(pS, offS, 3.3, S(lt(3) + 0.2, lt(3) + 0.7, u) * main);
    const down = win(lt(1) + 2.2, lt(2) + 0.6, u, 0.3); tint(pE, colLerp(C.teal, C.red, down), 0.8);
    cells.forEach((c, i) => tint(c, colLerp(C.amber, C.blue, i < offA ? 0.6 : 0), 0.4));
    // partitions
    parts.forEach((b) => setOpacity(b, pp));
    pc.forEach((row, r) => row.forEach((c, j) => pop(c, pp * S(lt(4) + 1.2 + j * 0.5 + r * 0.15, lt(4) + 1.6 + j * 0.5 + r * 0.15, u))));
    fx("sparkle", V(cx(offA - 1), 2.9, 0), u, lt(2) + 3.9, { pal: "teal", size: 1.0 });   // email has caught up, nothing lost
    // labels
    cells.forEach((c, i) => label(String(i), V(cx(i), -0.4, 0.9), "num s", (i < shown ? 1 : 0) * S(0.6, 1.2, u) * main));
    label("offsets", V(-7.4, -0.4, 0.9), "small dim", S(0.6, 1.2, u) * main);
    label("events stay after reading", V(-0.4, 4.4, 0), "tag violet", S(lt(0) + 1.6, lt(0) + 2.3, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label(`analytics @ ${offA}`, pA.position.clone().add(V(1.9, 0.1, 0)), "small violet", S(lt(1), lt(1) + 0.5, u) * main);
    label(down > 0.5 ? `email down @ ${offE}` : `email @ ${offE}`, pE.position.clone().add(V(1.9, 0.1, 0)), "small " + (down > 0.5 ? "red" : "teal"), S(lt(1) + 2.4, lt(1) + 3.0, u) * main);
    label(`new search index @ ${offS}`, pS.position.clone().add(V(2.6, 0.1, 0)), "small teal", S(lt(3) + 0.3, lt(3) + 0.9, u) * main);
    label("replays from 0", V(-4.2, 4.4, 0), "tag teal", S(lt(3) + 1.0, lt(3) + 1.6, u) * main);
    PZ.forEach((z, r) => label(`partition ${r} · order ${["A", "B", "C"][r]}`, V(-7.9, 1.2, z), "small", pp));
    pc.forEach((row, r) => row.forEach((c, j) => { if (c.visible) label(`${["A", "B", "C"][r]}${j + 1}`, c.position.clone().add(V(0, 0.55, 0)), "num s", 1); }));
    label("key = order_id → same partition → in order", V(-1.6, 3.4, 0), "tag violet", S(lt(4) + 3.4, lt(4) + 4.1, u));
    keyTag("Consumers own their offsets", S(lt(1) + 3.0, lt(1) + 3.8, u), "violet");
  } };
})();

// 4 · The transactional outbox
const B4 = (() => {
  const g = new THREE.Group();
  const svc = server(C.amber, 1.1, 1.6, 1.1); svc.position.set(1.6, 0, 0); g.add(svc);
  const db = dbCyl(C.blue, 1.0, 1.8); db.position.set(5.0, 0, 0); g.add(db);
  const relay = server(C.violet, 0.8, 1.2, 0.8); relay.position.set(7.4, 0, 2.2); g.add(relay);
  const hub = hubM(C.violet); hub.position.set(9.6, 1.4, 0); g.add(hub);
  const w1 = pk(g, C.blue), e1 = pk(g, C.amber), w2 = pk(g, C.blue), e2 = pk(g, C.amber), r1 = pk(g, C.amber), r2 = pk(g, C.amber);
  const ST = V(1.6, 1.8, 0), DT = V(5.0, 2.0, 0), HB = V(9.6, 1.4, 0), RT = V(7.4, 1.4, 2.2);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.6, 9, 17.5), V(5.6, 1.1, 0)], [lt(4) - 0.4, V(2.4, 12.2, 24.4), V(2.4, 1.1, 0), 1.2]], 0.4);
    hub.rotation.y = u * 0.8;
    // the naive way: save, then publish (works), then crash between
    place(w1, legs(u, lt(0) + 2.4, [[1.0, ST, DT]]));
    place(e1, legs(u, lt(0) + 3.6, [[1.2, ST.clone().add(V(0, 0.6, 0)), V(5.0, 3.6, 0), HB]]));
    const tCr = lt(1) + 1.6; place(w2, legs(u, lt(1) + 0.2, [[1.0, ST, DT]]));
    hurt(svc, win(tCr, lt(2) + 0.2, u, 0.3) * 0.9);
    // the outbox: both rows in one transaction; the relay publishes, maybe twice
    const tTx = lt(2) + 0.4, tx = S(tTx + 0.8, tTx + 1.2, u);
    place(e2, legs(u, tTx, [[1.0, ST.clone().add(V(0, 0.4, 0)), DT.clone().add(V(0, 0.4, 0))]]));
    place(r1, legs(u, lt(3) + 0.4, [[0.9, DT, RT], [1.0, RT, HB]]));
    place(r2, legs(u, lt(3) + 2.6, [[1.0, RT, HB]]));
    tint(db, colLerp(C.blue, C.teal, tx * (1 - S(lt(4) - 0.3, lt(4), u)) * 0.6), 0.4);
    fx("boom", ST, u, tCr, { size: 1.0 });                                          // crash between the save and the publish
    // labels
    label("order service", V(1.6, -0.5, 1.2), "small", S(0.4, 1.0, u)); label("database", V(5.0, -0.5, 1.4), "small blue", S(0.4, 1.0, u)); label("broker", V(9.6, 2.6, 0), "small violet", S(0.4, 1.0, u));
    label("1 · save order", V(3.3, 2.9, 0), "small", win(lt(0) + 2.4, lt(1), u)); label("2 · publish OrderPlaced", V(7.4, 4.2, 0), "small amber", win(lt(0) + 3.8, lt(1), u));
    label("crash before publish", V(1.6, 3.1, 0), "tag red", win(tCr + 0.2, lt(2) + 0.2, u));
    label("order #7 saved · event lost ✗", V(5.0, 3.4, 0), "tag red", win(tCr + 0.8, lt(2) + 0.2, u));
    label("orders: #7", V(5.0, 3.0, 0), "code", S(tTx + 0.9, tTx + 1.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    label("outbox: OrderPlaced #7", V(5.0, 3.7, 0), "code amber", S(tTx + 0.9, tTx + 1.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    label("one transaction: both or neither", V(3.3, 4.6, 0), "tag teal", S(tTx + 1.3, tTx + 2.0, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    label("relay", V(7.4, -0.5, 3.0), "small violet", S(lt(3), lt(3) + 0.5, u));
    label("sent twice? consumers dedupe", V(8.6, 3.2, 2.2), "tag amber", S(lt(3) + 3.4, lt(3) + 4.0, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    panel('{ "type": "OrderPlaced",\n  "version": 2,\n  "orderId": 7,\n  "correlationId": "c-91f" }', S(lt(4) + 0.8, lt(4) + 1.4, u), "violet");
    keyTag("State and event commit together", S(lt(2) + 3.0, lt(2) + 3.8, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 14, title: "Pub/sub and event-driven design", color: C.violet,
  takeaway: "Topics fan out, logs replay, outboxes commit events with state, consumers dedupe.",
  beats: [
    { t: "Publish once, many react", scene: FILM[14] },
    { t: "Queues, topics, patterns", scene: B2 },
    { t: "Logs, offsets, replay", scene: B3 },
    { t: "The outbox", scene: B4 },
  ],
});
