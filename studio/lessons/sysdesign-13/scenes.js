// Lesson video sysdesign-13 · Message queues. Beat 1 reuses the film's queue scene (spike → backlog); beats 2-4 cover
// what the practice tests: acks and visibility timeouts, at-least-once + idempotency + dead letters, depth/age, scaling, ordering.
import { THREE, C, S, V, lerp, clamp, win, box, mat, glow, glassBox, setOpacity, tint, colLerp, label, keyTag, fx, camKeys, pop, cell, server, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, legs, place, hurt } from "../../kits/sysdesign/kit.js";

const msg = (g, color = C.amber, s = 0.62) => { const m = cell(color, s, s, s, 0.45); m.visible = false; g.add(m); return m; };
const at3 = (o, p, a = 1) => { o.position.copy(p); o.visible = a > 0.01; o.scale.setScalar(Math.max(0.001, a)); };

// 2 · Acks and the visibility timeout
const B2 = (() => {
  const g = new THREE.Group();
  const q = glassBox(5.6, 1.1, 1.3, C.violet, 0.1); q.position.set(-3.6, 0.6, 0); g.add(q);
  const W = [V(3.4, 0, 0), V(6.4, 0, 0)].map((p) => { const s = server(C.teal, 1, 1.6, 1); s.position.copy(p); g.add(s); return s; });
  const m7 = msg(g), m8 = msg(g), m8b = msg(g), m9 = msg(g), m10 = msg(g), g7 = msg(g), g8 = msg(g);
  [g7, g8].forEach((m) => setOpacity(m, 0.3));
  const ack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.26), glow(C.teal, 1.1)); g.add(ack);
  const SL = (i) => V(-1.3 - i * 0.95, 0.6, 0), W1 = V(3.4, 1.95, 0), W2 = V(6.4, 1.95, 0);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.3, 8.5, 17), V(0.3, 1.2, 0)]], 0.5);
    const t7 = lt(1) + 0.6, tAck = lt(2) + 0.6, tDel = tAck + 1.0, shift = S(tDel + 0.4, tDel + 1.0, u);
    const t8 = lt(3) + 0.3, tVis = lt(3) + 3.6, t8b = tVis + 0.8;
    // message 7: to worker 1, then done after the ack
    const r7 = legs(u, t7, [[1.0, SL(0), W1]]); if (r7) at3(m7, r7.p); else if (u > t7 && u < tAck) at3(m7, W1); else m7.visible = false;
    at3(g7, SL(0), u > t7 && u < tDel ? 1 : 0);
    place(ack, legs(u, tAck, [[1.0, W1.clone().add(V(-0.6, 0, 0)), SL(0).add(V(0, 0.6, 0))]]));
    // messages 8, 9, 10 wait, then shift forward when 7 is deleted
    const slot = (i) => SL(i).lerp(SL(Math.max(0, i - 1)), shift);
    const r8 = legs(u, t8, [[1.0, slot(1), W1]]); if (u < t8) at3(m8, slot(1)); else if (r8) at3(m8, r8.p); else at3(m8, W1);
    at3(g8, slot(1), u > t8 && u < t8b ? 1 : 0); tint(g8, colLerp(C.amber, C.red, S(tVis, tVis + 0.3, u)), 0.5); setOpacity(g8, lerp(0.3, 1, S(tVis, tVis + 0.3, u)));
    const r8b = legs(u, t8b, [[1.0, slot(1), W2]]); if (r8b) at3(m8b, r8b.p); else if (u > t8b) at3(m8b, W2); else m8b.visible = false;
    at3(m9, slot(2)); at3(m10, slot(3));
    const twice = S(t8b + 1.0, t8b + 1.4, u); W.forEach((s) => hurt(s, twice * 0.8));
    fx("poof", SL(0), u, tDel - 0.2, { size: 1.0 });                                // acked: the message is deleted
    // labels
    const fake7 = Math.round(clamp((u - t7) / (tAck - t7)) * 12), fake8 = Math.round(clamp((u - t8) * 9.0, 0, 60));
    const clock = u < t8 ? `t = ${fake7} s` : `t = ${fake8} s`;
    label(clock, V(-3.6, 3.6, 0), "code", S(t7 - 0.3, t7 + 0.2, u));
    label("queue", V(-3.6, -0.4, 1.4), "small violet", S(0.4, 1.0, u));
    label("worker 1", V(3.4, -0.5, 1.0), "small", S(0.4, 1.0, u)); label("worker 2", V(6.4, -0.5, 1.0), "small", S(0.4, 1.0, u));
    [["7", () => m7], ["8", () => m8], ["8", () => m8b], ["9", () => m9], ["10", () => m10]].forEach(([n, f]) => { const m = f(); if (m.visible) label(n, m.position.clone().add(V(0, 0.65, 0)), "num s", 1); });
    label("in flight · hidden until t = 30", V(-1.8, 2.3, 0), "tag violet", win(t7 + 0.8, tAck + 0.6, u));
    label("ack at t = 12 → deleted", V(-1.8, 2.3, 0), "tag teal", win(tAck + 1.0, lt(3), u));
    label("job takes 60 s", V(3.4, 3.2, 0), "small amber", S(t8 + 1.0, t8 + 1.6, u));
    label("lease expired · visible again", V(-1.8, 2.3, 0), "tag red", win(tVis, lt(4) + 0.3, u));
    label("#8 running twice ✗", V(4.9, 3.9, 0), "tag red", S(t8b + 1.2, t8b + 1.8, u));
    label("timeout > slowest job · or extend the lease", V(0.4, 4.6, 0), "code teal", S(lt(4) + 1.6, lt(4) + 2.3, u));
    keyTag("No ack in time → delivered again", S(lt(3) + 4.0, lt(3) + 4.8, u), "amber");
  } };
})();

// 3 · At-least-once delivery: idempotency keys, and a dead-letter queue for poison messages
const B3 = (() => {
  const g = new THREE.Group();
  const q = glassBox(4.6, 1.1, 1.3, C.violet, 0.1); q.position.set(-5.0, 0.6, -0.6); g.add(q);
  const dlq = glassBox(2.6, 1.1, 1.3, C.red, 0.1); dlq.position.set(-5.0, 0.6, 4.4); g.add(dlq);
  const wk = server(C.teal, 1, 1.6, 1); wk.position.set(0.8, 0, 0); g.add(wk);
  const pay = dbCyl(C.blue, 0.8, 1.4); pay.position.set(6.0, 0, -0.6); g.add(pay);
  const m21 = msg(g), g21 = msg(g), m30 = msg(g, C.red), m31 = msg(g), m32 = msg(g);
  setOpacity(g21, 0.3);
  const call = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.26), glow(C.blue, 1.1)); g.add(call);
  const call2 = call.clone(); g.add(call2);
  const QF = V(-3.2, 0.6, -0.6), WT = V(0.8, 1.95, 0), PT = V(6.0, 1.6, -0.6), DQ = V(-5.0, 0.6, 4.4);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 8.5, 18), V(0, 1.0, 1.4)]], 0.5);
    // the card charge: receive, charge, crash before the ack
    const ta = lt(1) + 0.3, tCh = ta + 1.1, tCr = ta + 2.6, tBack = lt(2) - 0.4;
    const ra = legs(u, ta, [[1.0, QF, WT]]); if (ra) at3(m21, ra.p); else if (u > ta && u < tCr) at3(m21, WT); else m21.visible = false;
    place(call, legs(u, tCh, [[1.0, WT.clone().add(V(0.5, 0, 0)), PT]]));
    const charged = u > tCh + 1.0;
    // redelivery: the next receive checks the key, skips the charge and acks
    const tb = lt(2) + 0.2, tChk = tb + 1.1, tAck = tb + 2.6;
    const rb = legs(u, tb, [[1.0, QF, WT]]); if (rb) at3(m21, rb.p); else if (u > tb && u < tAck) at3(m21, WT);
    place(call2, legs(u, tChk, [[0.7, WT.clone().add(V(0.5, 0, 0)), PT], [0.7, PT, WT.clone().add(V(0.5, 0, 0))]]));
    at3(g21, QF, (u > ta && u < tb) ? S(tBack, tBack + 0.3, u) * 0.999 + 0.001 : 0);
    // the poison message: three receives, three crashes, then the DLQ
    const tp = [lt(3) + 0.2, lt(3) + 2.0, lt(4) + 0.2], tD = lt(4) + 2.2;
    let rp = null; tp.forEach((t) => { const r = legs(u, t, [[0.8, QF, WT], [0.6, WT], [0.4, WT, QF]]); if (r) rp = r; });
    if (u < tp[0] - 0.2) m30.visible = false; else if (rp) at3(m30, rp.p); else if (u < tD) at3(m30, QF);
    const rd = legs(u, tD, [[1.2, QF, DQ]]); if (rd) at3(m30, rd.p); else if (u >= tD + 1.2) at3(m30, DQ);
    const nRecv = tp.filter((t) => u > t + 0.8).length;
    const poisonHit = tp.reduce((a, t) => Math.max(a, win(t + 0.8, t + 1.6, u, 0.15)), 0);
    hurt(wk, Math.max(win(tCr, tb, u, 0.25), poisonHit) * 0.9);
    const r31 = legs(u, tD + 1.4, [[1.0, QF, WT]]); if (r31) at3(m31, r31.p); else at3(m31, u < tD + 1.4 ? QF.clone().add(V(-1.0, 0, 0)) : WT, u > tp[0] - 0.2 ? 1 : 0);
    if (u > tD + 2.6) m31.visible = false;
    at3(m32, u < tD + 1.4 ? QF.clone().add(V(-2.0, 0, 0)) : QF.clone().add(V(-1.0, 0, 0)).lerp(QF, S(tD + 1.4, tD + 2.0, u)), u > tp[0] - 0.2 ? 1 : 0);
    fx("boom", WT, u, tCr, { size: 1.0 });                                          // the worker crashes before it acks
    // labels
    label("queue", V(-7.8, 0.6, -0.6), "small violet", S(0.4, 1.0, u)); label("dead-letter queue", V(-5.0, -0.4, 5.6), "small red", S(lt(3), lt(3) + 0.6, u));
    label("worker", V(0.8, -0.5, 1.0), "small", S(0.4, 1.0, u)); label("payments", V(6.0, -0.5, 0.4), "small blue", S(0.4, 1.0, u));
    [[m21, "21"], [m30, "bad"], [m31, "31"], [m32, "32"]].forEach(([m, n]) => { if (m.visible) label(n, m.position.clone().add(V(0, 0.65, 0)), "num s " + (n === "bad" ? "red" : ""), 1); });
    label("at-least-once", V(-5.0, 2.4, -0.6), "tag violet", S(lt(0) + 1.0, lt(0) + 1.7, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label(charged ? "charged: key 21 · $40" : "charge $40 · key 21", V(6.0, 2.6, -0.6), "code " + (charged ? "teal" : "amber"), S(tCh, tCh + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("crash before ack", V(0.8, 3.0, 0), "tag red", win(tCr + 0.2, tBack + 0.6, u));
    label("back after its timeout", V(-3.6, 2.0, -0.6), "small amber", win(tBack, tb + 0.4, u));
    label("key 21 seen → skip, just ack", V(3.4, 3.0, 0), "tag teal", S(tChk + 1.3, tChk + 1.8, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("1 charge, not 2 ✓", V(6.0, 3.4, -0.6), "small teal", S(tAck, tAck + 0.5, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label(`receives: ${nRecv} / 3`, V(-5.0, 2.4, -0.6), "code " + (nRecv >= 3 ? "red" : "amber"), S(tp[0] + 0.6, tp[0] + 1.0, u));
    label("crashes every worker", V(0.8, 3.0, 0), "tag red", win(tp[0] + 0.8, tD, u));
    label("parked for inspection · queue flows", V(-1.2, 1.6, 4.4), "tag teal", S(tD + 1.4, tD + 2.0, u));
    keyTag("Idempotent handlers · DLQ after N", S(lt(4) + 3.0, lt(4) + 3.8, u), "teal");
  } };
})();

// 4 · Queue depth and age of the oldest message; sizing and autoscaling; ordering per partition
const B4 = (() => {
  const g = new THREE.Group();
  const q = glassBox(7.6, 1.1, 1.3, C.violet, 0.1); q.position.set(-3.4, 0.6, 0); g.add(q);
  const QC = Array.from({ length: 14 }, (_, i) => { const m = cell(C.amber, 0.42, 0.42, 0.42, 0.45); m.position.set(-0.1 - i * 0.5, 0.6, 0); g.add(m); return m; });
  const pool = Array.from({ length: 15 }, (_, i) => { const c = cell(C.teal, 0.6, 0.5, 0.6, 0.4); c.position.set(2.8 + (i % 5) * 0.95, 0.25, -1.9 + Math.floor(i / 5) * 1.3); g.add(c); return c; });
  const LZ = [-2.2, 0, 2.2], LC = [C.teal, C.amber, C.violet], LN = ["A", "B", "C"];
  const lanes = LZ.map((z) => { const b = glassBox(8.2, 0.7, 0.9, C.violet, 0.08); b.position.set(-2.2, 0.4, z); g.add(b); return b; });
  const lm = LZ.map((z, i) => [0, 1, 2].map((j) => { const m = cell(LC[i], 0.5, 0.5, 0.5, 0.45); g.add(m); return m; }));
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.5, 9, 18), V(0.5, 1.0, 0)]], 0.4);
    const ord = S(lt(4) - 0.3, lt(4) + 0.4, u), main = 1 - ord;
    setOpacity(q, main);
    // backlog: grows 250/s for a minute of story time, then drains after autoscaling
    const tg0 = lt(2) + 0.6, tg1 = lt(3) - 0.2, ts = lt(3) + 0.6, td1 = lt(4) - 0.4;
    const story = clamp((u - tg0) / (tg1 - tg0)) * 60;
    const drain = clamp((u - ts - 0.6) / (td1 - ts - 0.6));
    const depth = Math.round(story * 250 * (1 - drain));
    const age = Math.round(story * (1 - drain) + (drain > 0 && drain < 1 ? 0 : 0));
    const n = Math.min(14, Math.ceil(depth / 1100));
    QC.forEach((m, i) => { pop(m, (i < n ? 1 : 0) * main); tint(m, colLerp(C.amber, C.red, clamp(story / 60) * (1 - drain)), 0.45); });
    const nW = u < ts ? 5 : 15;
    pool.forEach((c, i) => { const k = i < 5 ? S(0.4 + i * 0.1, 0.8 + i * 0.1, u) : S(ts + (i - 5) * 0.08, ts + 0.4 + (i - 5) * 0.08, u); pop(c, k * main); });
    fx("spawn", V(5.7, 0.4, 0.6), u, ts, { size: 1.3, pal: "teal" });                // autoscaling adds workers
    // ordering lanes (partitions): each order's steps stay in sequence
    lanes.forEach((b) => setOpacity(b, ord));
    lm.forEach((row, i) => row.forEach((m, j) => { const t0 = lt(4) + 1.0 + j * 0.9 + i * 0.25; const k = clamp((u - t0) / 2.6);
      m.position.set(lerp(-5.8, 1.6 - j * 0.7, k), 0.4, LZ[i]); pop(m, ord * (u > t0 ? 1 : 0)); }));
    // labels
    label(`depth: ${depth.toLocaleString("en-US")}`, V(-5.0, 2.3, 0), "code " + (depth > 5000 ? "red" : "amber"), S(lt(0) + 2.4, lt(0) + 3.0, u) * main);
    label(`oldest: ${age} s`, V(-1.6, 2.3, 0), "code " + (age > 20 ? "red" : "amber"), S(lt(0) + 3.6, lt(0) + 4.2, u) * main);
    label("in: 500 jobs/s × 2 s each", V(-3.4, 3.4, 0), "code", S(lt(1) + 0.4, lt(1) + 1.0, u) * main);
    label("≈ 1,000 busy workers needed", V(4.7, 3.0, -0.6), "tag teal", win(lt(1) + 3.6, lt(2), u));
    label(`workers: ${nW * 100}`, V(4.7, 3.0, -0.6), "tag " + (nW === 5 ? "red" : "teal"), S(lt(2) + 0.2, lt(2) + 0.6, u) * main);
    label("out: 250/s · backlog +250/s", V(-3.4, -0.7, 1.6), "small red", win(lt(2) + 1.2, ts, u));
    label("autoscale on depth / age → drains", V(-3.4, -0.7, 1.6), "small teal", S(ts + 0.6, ts + 1.2, u) * main);
    LZ.forEach((z, i) => label(`partition ${i + 1} · order ${LN[i]}`, V(-7.4, 1.2, z), "small", ord));
    lm.forEach((row, i) => row.forEach((m, j) => { if (m.visible) label(`${LN[i]}${j + 1}`, m.position.clone().add(V(0, 0.55, 0)), "num s", 1); }));
    label("in order within a partition · no global order", V(-2.2, 3.4, 0), "tag violet", S(lt(4) + 3.0, lt(4) + 3.8, u));
    keyTag("Scale on depth and oldest age", S(lt(3) + 1.6, lt(3) + 2.4, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 13, title: "Message queues", color: C.violet,
  takeaway: "Ack in time, make handlers idempotent, dead-letter poison, and scale on backlog age.",
  beats: [
    { t: "Spike becomes backlog", scene: FILM[13] },
    { t: "Acks and timeouts", scene: B2 },
    { t: "Idempotency and DLQ", scene: B3 },
    { t: "Depth, age and order", scene: B4 },
  ],
});
