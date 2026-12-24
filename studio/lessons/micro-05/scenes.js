// Lesson video micro-05 · Asynchronous communication. Beat 1 reuses the film's scene 5; beats 2-4 cover queues vs topics
// with wildcard patterns (the code problem), events vs commands + idempotent consumers, and partitions, DLQs and lag (quiz).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, glassBox, cell, box, mat, glow, at, pop, tint, colLerp, setOpacity, arrow, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, stream, pool, orb, link, gate, arc, conveyor } from "../../kits/micro/kit.js";

// 2 · Queue (competing workers) vs topic (a copy per subscriber, matched by pattern)
const B2 = (() => {
  const g = new THREE.Group();
  const prod = service(C.teal, { w: 1.3, h: 1.8, db: false }); at(prod, 0.2, 0, 0); g.add(prod);
  const SZ = [-3.0, 0, 3.0];
  const subs = SZ.map((z, i) => { const s = service([C.violet, C.amber, C.blue][i], { w: 1.1, h: 1.5, db: false }); at(s, 7.6, 0, z); g.add(s); return s; });
  const late = service(C.green, { w: 1.0, h: 1.3, db: false }); at(late, 11.2, 0, 1.4); g.add(late);
  const qpk = pool(g, 6, C.amber, 0.26);
  // topic phase: published topics and who matches (billing: orders.paid · ship: orders.* · audit: *, orders.*)
  const PUB = [["orders.paid", [0, 1, 2]], ["orders.eu.paid", [1, 2]], ["orders", [2]]];
  const copies = []; PUB.forEach((p, e) => p[1].forEach((s) => { const o = box(0.3, 0.2, 0.3, glow(C.amber, 1.0), 0.04); g.add(o); copies.push({ o, e, s }); }));
  return { group: g, update(u, lt) {
    pop(prod, S(0.3, 0.8, u)); subs.forEach((s, i) => pop(s, S(0.5 + i * 0.15, 1.0 + i * 0.15, u)));
    const PQ = mid(prod, 0.2), SP = (i) => mid(subs[i], 0.1);
    // queue phase: six messages, each to exactly one worker in turn
    const q0 = lt(0) + 1.2;
    qpk.forEach((p, m) => fly(p, [PQ, V(4.0, 1.0, 0), SP(m % 3)], u < lt(1) - 0.2 ? (u - q0 - m * 0.6) / 1.4 : -1));
    // topic phase
    const TP = [lt(2) + 2.6, lt(2) + 4.8, lt(2) + 7.0];
    const qpos = (s, n) => V(6.3, 0.15 + n * 0.24, SZ[s] + 0.0);
    const count = [0, 0, 0];
    copies.forEach(({ o, e, s }) => {
      const t = TP[e], k = clamp((u - t) / 1.3); const n = count[s]++;
      o.visible = u > t; o.scale.setScalar(1);
      o.position.copy(k < 1 ? pathAtArc(PQ, qpos(s, n), k) : qpos(s, n));
      // each subscriber drains at its own pace (billing fastest) after the patterns are explained
      const drain = lt(3) + 2.2 + s * 1.6 + n * 0.9;
      if (u > drain) o.visible = false;
    });
    pop(late, S(lt(3) + 3.6, lt(3) + 4.2, u));
    camKeys(u, [[0, V(4.6, 9, 15), V(4.6, 0.6, 0.2)], [lt(3), V(5.6, 9.5, 16), V(5.6, 0.6, 0.2), 2]]);
    label("producer", topOf(prod, 0.35), "tag teal", S(0.4, 1.0, u));
    const Q = u < lt(1) - 0.2;
    ["worker 1", "worker 2", "worker 3"].forEach((n, i) => label(n, topOf(subs[i], 0.3), "tag", S(0.6, 1.2, u) * (1 - S(lt(1) - 0.6, lt(1) - 0.2, u))));
    label("queue: each message → one worker", V(4.0, 3.4, 0), "code", win(q0, lt(1) - 0.2, u, 0.4));
    const PAT = ["billing  orders.paid", "ship  orders.*", "audit  *  ·  orders.*"];
    PAT.forEach((n, i) => label(n, V(9.6, 0.8, SZ[i]), "code " + ["violet", "amber", "blue"][i], S(lt(1) + 0.2 + i * 0.2, lt(1) + 0.8 + i * 0.2, u)));
    label("topic: every subscriber gets its own copy", V(4.0, 3.4, 0), "code teal", win(lt(1) + 0.4, lt(2) + 0.8, u, 0.4));
    PUB.forEach(([t, who], e) => label(`publish("${t}") → [${who.map((s) => ["billing", "ship", "audit"][s]).sort().join(", ")}]`, V(4.0, 3.4, 0), "code amber", win(TP[e] - 0.2, (TP[e + 1] ?? lt(3) + 0.4) - 0.2, u, 0.3)));
    label("2 patterns match → still 1 copy", V(6.3, 2.1, SZ[2]), "small amber", win(lt(3) + 0.4, lt(3) + 3.6, u, 0.4));
    label("subscribed late → no old messages", topOf(late, 0.3), "small teal", S(lt(3) + 4.0, lt(3) + 4.6, u));
    fx("spawn", mid(late, 0.2), u, lt(3) + 3.6, { pal: "teal", size: 0.9 });
    keyTag("Queue = share work · topic = copy each", S(lt(2) - 0.6, lt(2) + 0.2, u), "teal");
  } };
})();
function pathAtArc(a, b, k) { const m = a.clone().lerp(b, 0.5).add(V(0, 1.4, 0)); const p = a.clone().lerp(m, k), q = m.clone().lerp(b, k); return p.lerp(q, k); }

// 3 · Events (past facts, many listeners) vs commands (do this, one receiver); at-least-once → idempotent consumers
const B3 = (() => {
  const g = new THREE.Group();
  const ord = service(C.teal, { w: 1.3, h: 1.8, db: false }); at(ord, 0.4, 0, -2.4); g.add(ord);
  const lis = [0, 1, 2].map((i) => { const s = service([C.violet, C.amber, C.blue][i], { w: 0.9, h: 1.2, db: false }); at(s, 4.0 + i * 2.2, 0, -3.6); g.add(s); return s; });
  const chk = service(C.amber, { w: 1.3, h: 1.8, db: false }); at(chk, 0.4, 0, 2.6); g.add(chk);
  const pay = service(C.pink, { w: 1.2, h: 1.6, db: false }); at(pay, 6.2, 0, 2.6); g.add(pay);
  const evs = [0, 1, 2].map(() => { const o = orb(C.pink, 0.2); g.add(o); return o; }); const cmd = box(0.36, 0.26, 0.36, glow(C.amber, 1.1), 0.05); g.add(cmd);
  // phase 2: broker → billing, messages 5, 6, 7, then 7 again
  const broker = box(3.0, 0.4, 1.2, mat(C.violet, { e: C.violet, ei: 0.4 }), 0.06); at(broker, 1.4, 0.2, 0); g.add(broker);
  const bill = service(C.violet, { w: 1.4, h: 1.9 }); at(bill, 7.0, 0, 0); g.add(bill);
  const msgs = [5, 6, 7, 7].map(() => { const o = box(0.34, 0.24, 0.34, glow(C.amber, 1.0), 0.04); g.add(o); return o; });
  return { group: g, update(u, lt) {
    const A = 1 - S(lt(1) - 0.4, lt(1) + 0.1, u), B = S(lt(1) - 0.1, lt(1) + 0.4, u);
    [ord, chk, pay, ...lis].forEach((s, i) => pop(s, A * S(0.3 + i * 0.1, 0.8 + i * 0.1, u)));
    const te = lt(0) + 2.0, tc = lt(0) + 5.0;
    evs.forEach((o, i) => fly(o, arc(mid(ord, 0.2), mid(lis[i], 0.1), 1.0), A > 0.5 ? (u - te) / 1.2 : -1, true));
    fly(cmd, [mid(chk, 0.2), mid(pay, 0.2)], A > 0.5 ? (u - tc) / 1.4 : -1);
    pop(broker, B); pop(bill, B);
    const t0 = lt(1) + 1.0, T = [t0, t0 + 1.0, t0 + 2.0, lt(2) - 0.6];
    msgs.forEach((o, i) => { const k = (u - T[i]) / 1.2; if (i < 3) fly(o, [V(2.4, 0.6, 0), mid(bill, 0.2)], k);
      else { const kk = clamp(k); o.visible = k > 0 && u < lt(2) + 5.6; o.scale.setScalar(1); o.position.copy(V(2.4, 0.6, 0).lerp(V(5.6, 0.9, 0), kk)); } });
    camKeys(u, [[0, V(3.8, 9, 14), V(3.8, 0.6, -0.4)], [lt(1), V(4.2, 8, 13.5), V(4.2, 0.8, 0), 2]]);
    label("orders", topOf(ord, 0.3), "tag teal", A * S(0.4, 1.0, u));
    ["email", "billing", "analytics"].forEach((n, i) => label(n, topOf(lis[i], 0.3), "small", A * S(0.6, 1.2, u)));
    label("checkout", topOf(chk, 0.3), "tag amber", A * S(0.4, 1.0, u));
    label("payments", topOf(pay, 0.3), "tag", A * S(0.6, 1.2, u));
    label("event: OrderPlaced · a past fact · anyone listens", V(6.2, 3.2, -3.6), "code teal", A * S(te + 0.2, te + 0.8, u));
    label("command: ChargeCard · do this · one receiver", V(3.3, 2.8, 2.6), "code amber", A * S(tc + 0.2, tc + 0.8, u));
    label("broker", V(1.4, 0.9, 1.0), "tag violet", B);
    label("billing", topOf(bill, 0.35), "tag violet", B);
    label("at-least-once delivery", V(1.4, 2.4, 0), "code", B * win(lt(1) + 0.4, lt(2) + 0.2, u, 0.4));
    [5, 6, 7].forEach((n, i) => label("#" + n, mid(bill, 0.2).add(V(-1.4, 1.2 + 0, 0)), "small amber", win(T[i] + 0.2, T[i] + 1.2, u, 0.2)));
    label("#7 again (redelivered)", V(4.0, 1.7, 0), "small red", win(lt(2) - 0.3, lt(2) + 5.6, u, 0.3));
    const seen = u < T[0] + 1.2 ? "" : u < T[1] + 1.2 ? "5" : u < T[2] + 1.2 ? "5, 6" : "5, 6, 7";
    label(`seen ids = { ${seen} }`, V(7.0, -0.6, 1.6), "code violet", B * S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("7 seen → skip ✓", V(7.0, 3.3, 0), "code teal", S(lt(2) + 5.0, lt(2) + 5.6, u));
    fx("poof", V(5.6, 0.9, 0), u, lt(2) + 5.4, { pal: "smoke", size: 1.0 });
    keyTag("Duplicates are normal: dedupe", S(lt(2) + 6.0, lt(2) + 6.8, u), "violet");
  } };
})();

// 4 · Partitions keep per-key order; poison → dead-letter queue; consumer lag
const B4 = (() => {
  const g = new THREE.Group();
  const LZ = [-2.4, 0, 2.4], X0 = 0.4, X1 = 7.0;
  const lanes = LZ.map((z) => { const b = box(X1 - X0, 0.12, 1.0, mat(C.violet, { e: C.violet, ei: 0.25 }), 0.04); at(b, (X0 + X1) / 2, 0.06, z); g.add(b); return b; });
  const cons = LZ.map((z, i) => { const s = service(C.teal, { w: 0.9, h: 1.2, db: false }); at(s, 8.4, 0, z); g.add(s); return s; });
  // order 42 (amber) in partition 1; other orders elsewhere
  const EV = [[1, C.amber, "placed"], [1, C.amber, "paid"], [1, C.amber, "shipped"], [0, C.teal, ""], [2, C.blue, ""], [0, C.teal, ""], [2, C.blue, ""]];
  const evs = EV.map(([, c]) => { const o = box(0.42, 0.3, 0.42, glow(c, 1.0), 0.05); g.add(o); return o; });
  const poison = box(0.46, 0.34, 0.46, glow(C.red, 1.2), 0.05); g.add(poison);
  const dlq = glassBox(1.4, 0.9, 1.2, C.red, 0.16); at(dlq, 8.4, 0.45, -4.8); g.add(dlq);
  const back = Array.from({ length: 9 }, () => { const o = box(0.34, 0.26, 0.34, glow(C.amber, 0.9), 0.04); g.add(o); return o; });
  const extra = service(C.teal, { w: 0.9, h: 1.2, db: false }); at(extra, 8.4, 0, -4.6); g.add(extra);
  return { group: g, update(u, lt) {
    lanes.forEach((l, i) => pop(l, S(0.3 + i * 0.15, 0.8 + i * 0.15, u))); cons.forEach((s, i) => pop(s, S(0.5 + i * 0.15, 1.0 + i * 0.15, u)));
    const A = 1 - S(lt(2) - 0.4, lt(2), u);
    const t0 = lt(1) + 1.0;
    evs.forEach((o, i) => { const [ln] = EV[i]; const ts = t0 + (i < 3 ? i * 0.9 : 0.4 + (i - 3) * 0.7); const k = (u - ts) / 2.6;
      fly(o, [V(X0, 0.35, LZ[ln]), V(X1 + 0.6, 0.35, LZ[ln])], A > 0.5 ? k : -1); });
    // poison at the head of partition 0
    const tp = lt(2) + 0.6, head = V(X1 - 0.3, 0.35, LZ[0]), fails = [tp + 0.8, tp + 1.8, tp + 2.8], move = lt(2) + 5.4;
    const pk = S(move, move + 1.0, u);
    poison.visible = u > tp - 0.4 && u < lt(3) - 0.2; poison.scale.setScalar(1);
    poison.position.copy(pk > 0 ? pathAtArc(head, V(8.4, 0.6, -4.8), pk) : head);
    pop(dlq, S(lt(2) + 0.2, lt(2) + 0.7, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    paint(cons[0], colLerp(C.teal, C.red, win(tp + 0.6, move, u, 0.3)));
    // lag: a backlog builds up in partition 2, then a new consumer helps drain it
    const tl = lt(3) + 0.3, help = lt(3) + 4.0;
    back.forEach((o, i) => { const inAt = tl + i * 0.35, outAt = help + 0.6 + i * 0.4; o.visible = u > inAt && u < outAt; o.scale.setScalar(1);
      at(o, X1 - 0.3 - i * 0.55, 0.32, LZ[2]); });
    pop(extra, S(help, help + 0.5, u)); extra.position.set(10.0, 0, LZ[2]);
    camKeys(u, [[0, V(4.8, 10.5, 15), V(4.8, 0.2, 0)]], 0.6);
    ["partition 0", "partition 1", "partition 2"].forEach((n, i) => label(n, V(X0 - 1.3, 0.3, LZ[i]), "small", S(0.6 + i * 0.15, 1.1 + i * 0.15, u)));
    label("key = orderId", V(3.7, 2.2, -3.6), "code violet", S(lt(1) + 0.2, lt(1) + 0.8, u) * A);
    ["placed", "paid", "shipped"].forEach((n, i) => { const ts = t0 + i * 0.9; label(n, evs[i].position.clone().add(V(0, 0.55, 0)), "small amber", A * win(ts + 0.3, ts + 2.4, u, 0.2)); });
    label("order 42: placed → paid → shipped, in order", V(3.7, -0.6, 3.6), "code amber", A * S(t0 + 2.6, t0 + 3.2, u));
    label(u < move ? `poison · attempt ${u < fails[1] ? 1 : u < fails[2] ? 2 : 3} ✗` : "→ dead-letter queue + alert", u < move ? head.clone().add(V(-1.2, 0.9, 0)) : V(8.4, 1.6, -4.8), "code red", win(tp + 0.4, lt(3) - 0.3, u, 0.3));
    label("DLQ", V(9.8, 0.4, -4.8), "small red", S(lt(2) + 0.4, lt(2) + 0.9, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    const lag = Math.max(0, Math.min(9, Math.floor((u - tl) / 0.35) + 1) - Math.max(0, Math.floor((u - help - 0.6) / 0.4) + 1));
    label(`consumer lag: ${lag * 150}`, V(3.7, -0.6, 3.6), "code " + (u < help ? "red" : "teal"), S(tl, tl + 0.5, u));
    label("+1 consumer", V(10.0, 1.8, LZ[2]), "small teal", S(help + 0.4, help + 0.9, u));
    fx("spawn", V(10.0, 0.7, LZ[2]), u, help + 0.3, { pal: "teal", size: 0.9 });
    [0, 1, 2].forEach((i) => fx("spark", head.clone().add(V(0.6, 0.2, 0)), u, fails[i], { size: 0.6 }));
    keyTag("Order is per partition key", S(t0 + 3.4, t0 + 4.2, u) * (1 - S(lt(2) + 1, lt(2) + 1.4, u)), "violet");
    keyTag("Poison → DLQ · watch the lag", S(lt(3) + 5.6, lt(3) + 6.4, u), "red");
  } };
})();

lessonRun({
  course: "Microservices", n: 5, title: "Asynchronous communication", color: C.teal,
  takeaway: "Publish facts, consume idempotently, key by what needs order, park the poison, watch the lag.",
  beats: [
    { t: "Publish, don't wait", scene: FILM[5] },
    { t: "Queues and topics", scene: B2 },
    { t: "Events and duplicates", scene: B3 },
    { t: "Order, poison and lag", scene: B4 },
  ],
});
