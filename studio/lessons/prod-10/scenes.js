// Lesson video prod-10 · Background jobs and queues. Beat 1 reuses the film's background-jobs scene; beats 2-4 cover the
// queue's poll / fail / backoff / dead-letter / redrive rules (the code problem), acks and idempotency, enqueue-after-commit
// and the metrics that show workers falling behind.
import { THREE, C, S, win, V, clamp, lerp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, packet, pad,
  label, screenLabel, keyTag, camKeys, fx, rod, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, fly, orb, gauge, laptop } from "../../kits/prod/kit.js";

const CAM = (u, x = 5.2, y = 1.7) => camKeys(u, [[0, V(x, y + 4.7, 15.5), V(x, y, 0)]], 0.35);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
function hbar(color, h = 0.3) { const b = box(1, h, 0.3, glow(color, 0.8), 0.04); b.userData.set = (x0, y, len) => { b.scale.x = Math.max(0.01, len); b.position.set(x0 + len / 2, y, 0); }; return b; }

// 2 · The queue, traced: JobQueue(3, 10): enqueue, duplicate ignored, poll, fail → ready at 11, ack, poll(5) = null, poll(11), DLQ, redrive
const B2 = (() => {
  const g = new THREE.Group();
  const wk = server(C.teal, 1.1, 1.7, 1.1); at(wk, 8.0, 0, 0); g.add(wk); g.add(at(pad(1.8, 1.8), 8.0, 0, 0));
  const dlq = glassBox(1.6, 1.0, 1.2, C.red, 0.14); at(dlq, 10.4, 0.5, 0); g.add(dlq);
  const lane = box(3.6, 0.1, 1.2, glow(C.violet, 0.4, 0.4), 0.03); at(lane, 4.2, 0.05, 0); g.add(lane);
  const j1 = cell(C.amber, 1.4, 0.55, 0.6, 0.45), j2 = cell(C.blue, 1.4, 0.55, 0.6, 0.45), dup = packet(C.amber, 0.3); g.add(j1, j2, dup);
  return { group: g, update(u, lt) {
    CAM(u, 6.2);
    const Q = (i) => V(3.2 + i * 1.6, 0.4, 0), W = V(8.0, 2.2, 0.2), D = V(10.4, 0.6, 0);
    // timeline (scene seconds) of the trace
    const T = { enq: lt(1) + 0.3, dup: lt(1) + 2.6, p0: lt(2) + 0.6, f1: lt(2) + 2.4, p1: lt(3) + 0.3, ack: lt(3) + 1.8, p5: lt(3) + 3.0, p11: lt(3) + 5.0,
      f2: lt(4) + 0.4, p21: lt(4) + 1.4, f3: lt(4) + 2.2, red: lt(4) + 5.0 };
    const mv = (a, b, t) => a.clone().lerp(b, S(t, t + 0.6, u));
    // email-1 path
    let p1 = Q(0);
    if (u > T.p0) p1 = mv(Q(0), W, T.p0);
    if (u > T.f1) p1 = mv(W, Q(1), T.f1);
    if (u > T.p11) p1 = mv(Q(1), W, T.p11);
    if (u > T.f2) p1 = mv(W, Q(0), T.f2);
    if (u > T.p21) p1 = mv(Q(0), W, T.p21);
    if (u > T.f3) p1 = mv(W, D, T.f3);
    if (u > T.red) p1 = mv(D, Q(0), T.red);
    j1.position.copy(p1); pop(j1, S(T.enq, T.enq + 0.3, u));
    const fails = (u > T.f1 ? 1 : 0) + (u > T.f2 ? 1 : 0) + (u > T.f3 ? 1 : 0);
    tint(j1, u > T.f3 && u < T.red ? C.red : fails ? C.amber : C.amber, 0.45);
    // email-2 path
    let p2 = Q(1); if (u > T.p1) p2 = mv(Q(1), W, T.p1);
    j2.position.copy(p2); pop(j2, S(T.enq + 0.3, T.enq + 0.6, u) * (1 - S(T.ack + 0.4, T.ack + 0.8, u)));
    if (u > T.f1 && u < T.p1) j2.position.copy(Q(1).clone().lerp(Q(0), S(T.f1, T.f1 + 0.6, u)));
    if (u > T.p1) j2.position.copy(mv(u < T.p1 + 0.01 ? Q(0) : Q(0), W, T.p1));
    tint(j2, u > T.ack ? C.teal : C.blue, 0.45);
    // labels on the jobs
    const ready1 = u > T.red ? "ready 50 · fails 0" : u > T.f2 && u < T.p21 ? "ready 31" : u > T.f1 && u < T.p11 ? "ready 11" : u > T.f3 ? `failed ${fails}× → DLQ` : u > T.p0 ? `running · fails ${fails}` : "ready 0";
    label("email-1", p1.clone().add(V(0, 0.05, 0.4)), "small", S(T.enq, T.enq + 0.3, u));
    label(ready1, p1.clone().add(V(0, 0.75, 0.3)), "code " + (u > T.f3 && u < T.red ? "red" : "amber"), S(T.enq, T.enq + 0.3, u));
    label("email-2", j2.position.clone().add(V(0, 0.05, 0.4)), "small", S(T.enq + 0.3, T.enq + 0.6, u) * (1 - S(T.ack + 0.4, T.ack + 0.8, u)));
    fly(dup, [V(0.6, 1.4, 0.4), V(2.4, 0.8, 0.3), V(1.6, 2.2, 0.4)], (u - T.dup) / 1.2);
    label("enqueue(email-1) again → false", V(2.4, 2.8, 0.3), "tag amber", win(T.dup + 0.4, lt(2) - 0.2, u, 0.3));
    fx("spark", V(2.4, 0.8, 0.3), u, T.dup + 0.55, { pal: "elec", size: 0.7 });
    fx("boom", W, u, T.f1 - 0.1, { pal: "fire", size: 0.8 });
    fx("sparkle", W, u, T.ack, { pal: "teal", size: 0.8 });
    fx("boom", D, u, T.f3 + 0.5, { pal: "fire", size: 0.9 });
    fx("spawn", Q(0), u, T.red + 0.4, { pal: "teal", size: 0.9 });
    // clock + op log
    const clock = u > T.red ? 50 : u > T.f3 ? 42 : u > T.p21 ? 31 : u > T.f2 ? 20 : u > T.p11 ? 11 : u > T.p5 ? 5 : u > T.f1 ? 1 : 0;
    label(`t = ${clock}`, V(5.6, 3.6, 0), "num s amber", S(lt(1), lt(1) + 0.4, u));
    const LOG = [[T.enq, "enqueue(email-1, 0)  → true"], [T.enq + 0.3, "enqueue(email-2, 0)  → true"], [T.dup, "enqueue(email-1, 0)  → false"], [T.p0, "poll(0)   → email-1"],
      [T.f1, "fail(email-1, 1) → retry  (1 + 10·2⁰ = 11)"], [T.p1, "poll(1)   → email-2"], [T.ack, "ack(email-2)       → true"], [T.p5, "poll(5)   → null"], [T.p11, "poll(11)  → email-1"],
      [T.f2, "fail(email-1, 11) → retry (11 + 10·2¹ = 31)"], [T.p21, "poll(31)  → email-1"], [T.f3, "fail(email-1, 42) → dead"], [T.red, "redrive(50) → 1"]];
    const shown = LOG.filter(([t]) => u > t).map(([, s]) => s);
    panel(shown.length ? shown.slice(-7).join("\n") : "JobQueue(3, 10)", S(lt(1) - 0.3, lt(1) + 0.2, u));
    label("worker", V(8.0, -0.5, 1.2), "small", S(0.6, 1.2, u)); label("dead-letter queue", V(10.4, -0.5, 1.2), "small red", S(0.6, 1.2, u));
    label("queue", V(4.2, -0.5, 1.2), "small violet", S(0.6, 1.2, u));
    label("delay = base × 2^(failures − 1)", V(6.2, 4.4, 0), "tag amber", S(T.f1 + 0.6, T.f1 + 1.1, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    keyTag("After maxAttempts → DLQ", S(T.f3 + 1.0, T.f3 + 1.8, u), "red");
  } };
})();

// 3 · Ack only when done: visibility timeout, a crash after the side effect, redelivery, and an idempotency record
const B3 = (() => {
  const g = new THREE.Group();
  const q = glassBox(1.8, 1.0, 1.2, C.violet, 0.12); at(q, 1.8, 0.5, 0); g.add(q);
  const w1 = server(C.teal, 1.0, 1.5, 1.0), w2 = server(C.teal, 1.0, 1.5, 1.0); at(w1, 5.6, 0, -1.2); at(w2, 5.6, 0, 1.6); g.add(w1, w2);
  const inbox = laptop(C.blue); at(inbox, 9.8, 0, 0); g.add(inbox);
  const job = cell(C.amber, 0.9, 0.45, 0.6, 0.45), m1 = packet(C.blue, 0.3), m2 = packet(C.red, 0.3); g.add(job, m1, m2);
  const vis = hbar(C.amber); g.add(vis);
  const flag = cell(C.teal, 2.6, 0.5, 0.5, 0.4); g.add(flag);
  return { group: g, update(u, lt) {
    CAM(u, 5.8);
    const QP = V(1.8, 1.2, 0.3), W1 = V(5.6, 1.8, -1.0), W2 = V(5.6, 1.8, 1.8), IN = V(9.6, 1.0, 0.3);
    // line 0: the job leaves the queue invisibly; a visibility timer runs
    const h0 = lt(0) + 2.0, crash = lt(2) + 2.0, back = crash + 1.8, done2 = back + 1.6;
    let jp = QP; if (u > h0) jp = QP.clone().lerp(W1, S(h0, h0 + 0.6, u)); if (u > back) jp = W1.clone().lerp(QP, S(back, back + 0.4, u)); if (u > back + 0.6) jp = QP.clone().lerp(W2, S(back + 0.6, back + 1.2, u));
    job.position.copy(jp); pop(job, S(0.6, 1.0, u)); setOpacity(job, 1);
    const ghost = win(h0, back, u, 0.2);
    label(ghost > 0.5 ? "invisible (held)" : "queued", V(1.8, 2.1, 0.3), "small " + (ghost > 0.5 ? "dim" : "violet"), S(0.6, 1.0, u));
    const vk = clamp((u - h0) / (back - h0));
    vis.userData.set(3.0, 3.6, 4.0 * (1 - vk)); setOpacity(vis, win(h0, back, u, 0.2)); tint(vis, vk > 0.8 ? C.red : C.amber, 0.8);
    label("visibility timeout > job time", V(5.0, 4.2, 0), "small amber", S(lt(1) + 0.2, lt(1) + 0.7, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    // line 2: email sent, then the worker crashes before ack
    fly(m1, [W1, IN], (u - lt(2) + 0.0 - 0.6) / 0.9);
    fx("boom", W1, u, crash, { pal: "fire", size: 1.0 });
    tint(w1.children[0], u > crash ? C.red : 0x1c2a35, 0.2);
    label("email sent ✓ … crash before ack ✗", V(5.6, 3.0, -1.0), "tag red", S(crash, crash + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("no ack → job comes back", V(1.8, 2.8, 0.3), "tag amber", win(back, lt(3) + 0.2, u, 0.3));
    // second worker: without a record it sends again; with the record it skips
    const fixOn = u > lt(3);
    fly(m2, [W2, IN], (u - back - 1.2) / 0.9); m2.visible = m2.visible && !fixOn;
    label("2nd welcome email ✗", V(9.8, 2.4, 0.3), "tag red", win(back + 2.0, lt(3) + 0.2, u, 0.3));
    // line 3: an idempotency record keyed by the user
    const f0 = lt(3) + 0.3, fA = S(f0, f0 + 0.5, u);
    at(flag, 5.6, 3.3, 0); pop(flag, fA);
    label("sent:welcome:user42 ✓", V(5.6, 3.3, 0.35), "num s", fA);
    label("already sent → skip, ack", V(5.6, -0.4, 2.2), "tag teal", S(f0 + 1.4, f0 + 1.9, u));
    fx("sparkle", W2, u, f0 + 1.4, { pal: "teal", size: 0.9 });
    label("queue", V(1.8, -0.5, 1.0), "small", S(0.6, 1.0, u)); label("user inbox", V(9.8, -0.5, 1.2), "small", S(0.6, 1.0, u));
    keyTag("At-least-once → idempotent jobs", S(lt(3) + 3.0, lt(3) + 3.8, u), "teal");
  } };
})();

// 4 · Commit first: a job enqueued inside the transaction races the commit; enqueue after commit or via an outbox; depth and oldest age
const B4 = (() => {
  const g = new THREE.Group();
  const db = dbCyl(C.blue, 0.8, 1.4); at(db, 5.4, 0, 0); g.add(db);
  const tx = box(3.4, 0.12, 1.6, glow(C.amber, 0.6, 0.5), 0.03); at(tx, 5.4, 1.7, 0); g.add(tx);
  const q = glassBox(1.6, 1.0, 1.2, C.violet, 0.12); at(q, 9.4, 0.5, 0); g.add(q);
  const wk = server(C.teal, 1.0, 1.5, 1.0); at(wk, 9.4, 0, -2.6); g.add(wk);
  const job = packet(C.amber, 0.32), look = packet(C.red, 0.3), row = cell(C.blue, 1.2, 0.4, 0.5, 0.4), ob = cell(C.violet, 1.2, 0.4, 0.5, 0.4), relay = packet(C.violet, 0.3); g.add(job, look, row, ob, relay);
  const gg = gauge(2.4, 0.3, C.amber); at(gg, 2.0, 0, 0.6); g.add(gg);
  return { group: g, update(u, lt) {
    CAM(u, 5.8);
    const A = 1 - S(lt(3) - 0.3, lt(3) + 0.2, u);
    [db, q, wk].forEach((o) => setOpacity(o, A));
    // line 0-1: BEGIN · INSERT order · enqueue · (worker looks) · COMMIT
    const b0 = lt(0) + 2.0, cm = lt(1) + 3.4;
    setOpacity(tx, win(b0, cm + 0.2, u, 0.3) * A);
    at(row, 5.4, 1.1, 0.9); pop(row, S(b0 + 0.6, b0 + 0.9, u) * A); tint(row, u > cm ? C.teal : C.dim, 0.4);
    fly(job, [V(6.4, 1.2, 0.4), V(9.0, 0.8, 0.3)], (u - b0 - 1.4) / 0.8);
    fly(look, [V(9.0, 1.2, -2.2), V(6.2, 1.0, 0.6)], (u - lt(1) - 0.2) / 0.9);
    label("BEGIN … COMMIT", V(5.4, 2.6, 0), "code amber", win(b0, cm + 0.4, u, 0.3) * A);
    label(u > cm ? "order #91 (committed)" : "order #91 (not committed)", V(5.4, 0.3, 1.6), "small " + (u > cm ? "teal" : "dim"), S(b0 + 0.6, b0 + 1.0, u) * A);
    label("worker: SELECT order 91 → not found ✗", V(8.2, 3.0, -1.6), "tag red", win(lt(1) + 1.1, lt(2) - 0.2, u, 0.3) * A);
    fx("spark", V(6.2, 1.0, 0.6), u, lt(1) + 1.05, { pal: "fire", size: 0.8 });
    // line 2: outbox in the same transaction; a relay enqueues after commit
    const o0 = lt(2) + 0.3, oA = S(o0, o0 + 0.5, u) * A;
    at(ob, 5.4, 0.6, 1.4); pop(ob, oA);
    label("outbox: send_receipt(91)", V(5.4, -0.3, 2.0), "small violet", oA);
    fly(relay, [V(6.0, 0.6, 1.4), V(9.0, 0.8, 0.3)], (u - o0 - 3.2) / 1.0);
    label("relay after COMMIT ✓", V(7.6, 1.9, 1.0), "tag teal", S(o0 + 3.4, o0 + 3.9, u) * A);
    panel("BEGIN;\n  INSERT INTO orders …;\n  INSERT INTO outbox (job) VALUES ('send_receipt:91');\nCOMMIT;\n-- relay: read outbox → enqueue → mark sent", oA * S(o0 + 0.6, o0 + 1.2, u), "teal");
    // line 3: depth and the oldest job's age; a growing age means falling behind
    const m0 = lt(3) + 0.2, mA = S(m0, m0 + 0.4, u);
    gg.userData.set(0.2 + 0.7 * S(m0 + 0.4, m0 + 4.0, u), colLerp(C.teal, C.red, S(m0 + 2.0, m0 + 4.0, u))); setOpacity(gg, mA); at(gg, 4.0, 0, 0.6);
    const age = Math.round(lerp(3, 240, S(m0 + 0.6, m0 + 4.6, u)));
    label("queue depth", V(4.0, 3.0, 0.6), "small", mA);
    label(`oldest job: ${age} s`, V(7.6, 2.2, 0.6), "num " + (age > 120 ? "red" : ""), mA);
    label("growing → workers falling behind", V(7.6, 1.2, 0.6), "tag red", S(m0 + 3.6, m0 + 4.1, u));
    fx("fire", V(7.6, 1.8, 0.6), u, m0 + 3.8, { until: lt(4), w: 1.0, size: 0.8 });
    keyTag("Enqueue after commit", S(lt(2) + 4.2, lt(2) + 5.0, u), "violet");
  } };
})();

lessonRun({
  course: "Production", n: 10, title: "Background jobs and queues", color: C.teal,
  takeaway: "Queue slow work, back off, dead-letter poison jobs, keep jobs idempotent, enqueue after commit.",
  beats: [
    { t: "Queues and retries", scene: FILM[10] },
    { t: "The queue, traced", scene: B2 },
    { t: "Ack, crash, repeat", scene: B3 },
    { t: "Commit first, then watch", scene: B4 },
  ],
});
