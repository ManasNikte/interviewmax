// Lesson video micro-14 · Outbox pattern. Beat 1 reuses the film's outbox scene; beats 2-4 cover the relay walk
// (the code problem: batch, publish then mark sent, crash → redelivery), the consumer's inbox and per-order ordering,
// and polling vs CDC with cleanup. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, mat, box, at, setOpacity, pop, tint, colLerp, cell, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, arc, pool, orb, link, conveyor, stream } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const row = (c = C.amber) => cell(c, 2.0, 0.42, 1.0, 0.4);

// 2 · The relay, step by step
const B2 = (() => {
  const g = new THREE.Group();
  const TX = 4.8, ry = (i) => 2.1 - i * 0.62;
  const rows = [0, 1, 2].map((i) => { const r = row(); at(r, TX, ry(i), 0); g.add(r); return r; });
  const rl = server(C.violet, 0.9, 1.4, 0.9); at(rl, 7.6, 0, 0); g.add(rl);
  const cs = service(C.teal, { w: 1.2, h: 1.7, db: false }); at(cs, 10.4, 0, 0); g.add(cs);
  const pk = pool(g, 4, C.amber, 0.3);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.8, 6.4, 14.0), V(5.8, 1.3, 0)]], 0.6);
    const W = [lt(0) + 2.6, lt(0) + 3.2, lt(0) + 3.8];
    const PUB = [lt(1) + 1.6, lt(1) + 3.2, lt(2) + 0.9, lt(3) + 1.8], TR = 1.2;
    const MARK = [PUB[0] + TR + 0.1, PUB[1] + TR + 0.1, 1e9, PUB[3] + TR + 0.2];
    const crash = PUB[2] + TR + 0.15, back = lt(3) + 0.3;
    const sent = (i) => (i < 2 ? u > MARK[i] : u > MARK[3]);
    rows.forEach((r, i) => {
      const k = S(W[i], W[i] + 0.4, u); pop(r, k); r.position.y = ry(i) + (1 - k) * 1.2;
      tint(r, colLerp(C.amber, C.teal, S((i < 2 ? MARK[i] : MARK[3]), (i < 2 ? MARK[i] : MARK[3]) + 0.3, u)), 0.4);
      label(`m${i + 1} · ${sent(i) ? "sent ✓" : "unsent"}`, V(TX, ry(i), 0.6), "code " + (sent(i) ? "teal" : "amber"), k);
    });
    const RP = V(7.6, 1.0, 0), CP = mid(cs, 0.1);
    pk.forEach((p, j) => { const i = j < 3 ? j : 2; fly(p, [V(TX + 1.1, ry(i), 0), RP, CP], (u - PUB[j]) / TR); });
    const down = win(crash, back + 0.3, u, 0.1);
    tint(rl.children[0] || rl, colLerp(C.violet, C.red, down), 0.5); pop(rl, 1 - 0.85 * down);
    fx("boom", V(7.6, 1.0, 0), u, crash, { size: 1.0 });
    fx("spawn", V(7.6, 1.0, 0), u, back, { pal: "teal", size: 0.9 });
    label("outbox", V(TX, 2.95, 0), "tag amber", S(lt(0) + 2.4, lt(0) + 3.0, u));
    label("relay", V(7.6, 2.0, 0), "tag violet", S(0.6, 1.2, u));
    label("consumer", topOf(cs, 0.4), "tag teal", S(0.6, 1.2, u));
    label("publish, then mark sent", V(7.6, -0.45, 1.0), "small", S(lt(1) + 1.0, lt(1) + 1.6, u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    label("crash before mark-sent", V(7.6, 2.7, 0), "tag red", S(crash, crash + 0.4, u) * (1 - S(back + 0.6, back + 1.0, u)));
    label("m3 received twice", V(10.4, -0.45, 1.0), "tag amber", S(PUB[3] + TR, PUB[3] + TR + 0.5, u));
    // the calls, as in the code problem
    const C0 = [["write(\"m1\")        → 1", W[0]], ["write(\"m2\")        → 2", W[1]], ["write(\"m3\")        → 3", W[2]],
      ["relay(2, null)     → [m1, m2]", MARK[1]], ["relay(10, 1)       → [m3]  crash", crash], ["pending()          → [m3]", back],
      ["relay(10, null)    → [m3]", MARK[3]], ["duplicates()       → 1", MARK[3] + 0.6]];
    const shown = C0.filter(([, t]) => u > t).map(([s]) => s);
    panel(shown.length ? shown.join("\n") : "Outbox()", S(lt(0) + 1.6, lt(0) + 2.2, u));
    keyTag("At-least-once delivery", S(lt(4) + 1.0, lt(4) + 1.8, u), "amber");
  } };
})();

// 3 · Idempotent consumers (inbox) and per-order ordering
const B3 = (() => {
  const g = new THREE.Group();
  const cs = service(C.teal, { w: 1.4, h: 2.0, db: false }); at(cs, 2.4, 0, -1.0); g.add(cs);
  const inbox = dbCyl(C.violet, 0.6, 1.2); at(inbox, 4.6, 0, -1.0); g.add(inbox);
  const dup = orb(C.amber, 0.28); g.add(dup);
  const belt = conveyor(-6.5, 1.2, 2.4); g.add(belt.g);
  const ev = [0, 1, 2, 3].map((i) => { const c = cell(i % 2 ? C.red : C.teal, 1.3, 0.4, 0.7, 0.5); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.6, 7.2, 14.5), V(0.8, 1.1, 0)], [lt(2), V(-1.4, 6.8, 14.0), V(-1.2, 0.9, 0.8), 2.5]], 0.6);
    belt.set(u);
    const t0 = lt(1) + 0.2, k = (u - t0) / 1.4;
    fly(dup, [V(-2.6, 1.2, -1.0), mid(cs, 0.2), V(4.0, 1.6, -1.0)], k);
    const drop = t0 + 1.4;
    fx("poof", V(4.0, 1.6, -1.0), u, drop, { size: 0.9 });
    const IDS = ["m1", "m2", "m3"];
    IDS.forEach((id, i) => label(id, V(5.8, 1.6 - i * 0.42, -1.0), "small violet", S(lt(0) + 2.2 + i * 0.3, lt(0) + 2.6 + i * 0.3, u)));
    label("inbox: processed IDs", V(4.6, 2.3, -1.0), "tag violet", S(lt(0) + 1.8, lt(0) + 2.4, u));
    label("consumer", topOf(cs, 0.4), "tag teal", S(0.6, 1.2, u));
    label("m3 again", V(-1.0, 1.9, -1.0), "code amber", win(t0 - 0.3, t0 + 1.0, u, 0.3));
    label("seen: drop · duplicates = 1", V(3.6, -0.45, 0.2), "tag amber", S(drop, drop + 0.5, u) * (1 - S(lt(2), lt(2) + 0.5, u)));
    // order 7: Placed then Cancelled, in insertion order; then the bad case where they swap
    const xA = (t, i) => lerp(-6.0, 0.8 - (i % 2) * 2.6, clamp((u - t) / 2.6));
    const ok0 = lt(2) + 0.4, bad0 = lt(3) + 0.4;
    const T = [ok0, ok0 + 0.9, bad0, bad0 + 0.9];
    ev.forEach((c, i) => {
      const vis = i < 2 ? u > T[i] && u < lt(3) - 0.2 : u > T[i];
      at(c, xA(T[i], i), 0.55, 2.4); pop(c, vis ? 1 : 0); tint(c, [C.teal, C.red, C.red, C.teal][i], 0.5);
    });
    const NM = ["OrderPlaced o7", "OrderCancelled o7", "OrderCancelled o7", "OrderPlaced o7"];
    ev.forEach((c, i) => label(NM[i], c.position.clone().add(V(0, 0.5, 0.4)), "code " + (i === 1 || i === 2 ? "red" : "teal"), c.visible ? 1 : 0));
    label("insertion order per order ID ✓", V(-2.6, -0.4, 3.4), "tag teal", win(ok0 + 2.4, lt(3) - 0.2, u, 0.3));
    label("cancel o7? not found ✗", V(-0.2, 1.7, 2.4), "tag red", S(bad0 + 2.6, bad0 + 3.0, u));
    fx("boom", V(0.8, 0.6, 2.4), u, bad0 + 2.6, { size: 0.9 });
    keyTag("Dedupe with an inbox", S(lt(1) + 3.6, lt(1) + 4.4, u), "violet");
  } };
})();

// 4 · Polling vs CDC, and cleanup
const B4 = (() => {
  const g = new THREE.Group();
  const db = dbCyl(C.blue, 0.9, 1.8); at(db, 0, 0, 0); g.add(db);
  const pl = server(C.violet, 0.9, 1.4, 0.9); at(pl, -4.6, 0, 0); g.add(pl);
  const cdc = server(C.pink, 0.9, 1.4, 0.9); at(cdc, 4.6, 0, 0); g.add(cdc);
  const tape = box(3.2, 0.08, 0.5, glow(C.pink, 0.6, 0.7), 0.02); at(tape, 2.3, 0.3, 0); g.add(tape);
  const qs = pool(g, 6, C.violet, 0.24), ws = pool(g, 6, C.pink, 0.24);
  const sent = Array.from({ length: 6 }, (_, i) => { const r = cell(C.teal, 1.4, 0.22, 0.8, 0.4); at(r, 0, 0.11 + i * 0.26, 2.6); g.add(r); return r; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 7.0, 14.5), V(0, 1.2, 0.4)]], 0.6);
    const DB = V(-0.9, 1.0, 0), P = V(-4.1, 1.0, 0);
    stream(qs, u, lt(0) + 2.4, lt(2) + 3.0, 0.6, 1.2, () => ({ pts: [P, DB, P] }));
    const cOn = S(lt(1) - 0.2, lt(1) + 0.4, u);
    stream(ws, u, lt(1) + 1.0, 999, 0.55, 1.0, () => ({ pts: [V(0.9, 0.35, 0), V(4.1, 0.35, 0)] }));
    pop(cdc, cOn); setOpacity(tape, cOn);
    sent.forEach((r, i) => pop(r, S(lt(3) - 1.2 + i * 0.15, lt(3) - 0.9 + i * 0.15, u) * (1 - S(lt(3) + 1.6, lt(3) + 1.9, u))));
    fx("poof", V(0, 0.9, 2.6), u, lt(3) + 1.6, { size: 1.0 });
    label("outbox table", V(0, 2.35, 0), "tag blue", S(0.6, 1.2, u));
    label("polling relay", V(-4.6, 2.1, 0), "tag violet", S(lt(0) + 1.4, lt(0) + 2.0, u));
    label("SELECT … WHERE sent = false", V(-4.6, -0.5, 1.2), "code", S(lt(0) + 2.6, lt(0) + 3.2, u));
    label("CDC (Debezium)", V(4.6, 2.1, 0), "tag pink", cOn);
    label("tails WAL / binlog", V(2.3, -0.5, 1.2), "code", S(lt(1) + 1.6, lt(1) + 2.2, u));
    label("still at-least-once", V(4.6, 2.8, 0), "small amber", S(lt(2) + 0.3, lt(2) + 0.9, u));
    label("sent rows", V(1.6, 1.2, 2.6), "small teal", win(lt(3) - 0.8, lt(3) + 1.6, u, 0.3));
    label("delete or archive sent rows", V(0, -0.5, 3.6), "tag teal", S(lt(3) + 1.8, lt(3) + 2.4, u));
    keyTag("CDC: low latency, no polling", S(lt(1) + 4.0, lt(1) + 4.8, u), "violet");
  } };
})();

lessonRun({
  course: "Microservices", n: 14, title: "Outbox pattern", color: C.amber,
  takeaway: "Commit the event with the change, relay it at least once, and dedupe in the consumer.",
  beats: [
    { t: "The dual-write trap", scene: FILM[14] },
    { t: "The relay, step by step", scene: B2 },
    { t: "Inbox and ordering", scene: B3 },
    { t: "Polling or CDC", scene: B4 },
  ],
});
