// Lesson video prod-04 · Webhooks. Beat 1 reuses the film's Webhooks scene; beats 2-4 cover signing raw bytes + timestamp,
// the receiver's order of checks (the code problem), and slow handlers / out-of-order delivery.
import { THREE, C, S, win, V, clamp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, packet, pad, label,
  screenLabel, keyTag, camKeys, fx, rod } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, paint, fly, gate, gateTint, orb, crate } from "../../kits/prod/kit.js";

const CAM = (u, x = 5.2, y = 1.7) => camKeys(u, [[0, V(x, y + 4.7, 15.5), V(x, y, 0)]], 0.35);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
function hbar(color, h = 0.34) { const b = box(1, h, 0.3, glow(color, 0.8), 0.04); b.userData.set = (x0, y, len) => { b.scale.x = Math.max(0.01, len); b.position.set(x0 + len / 2, y, 0); }; return b; }

// 2 · Signed bytes and time: HMAC over timestamp.rawbody, raw bytes only, tolerance window, rotation
const B2 = (() => {
  const g = new THREE.Group();
  const mac = glassBox(1.6, 1.4, 1.4, C.violet, 0.14); at(mac, 6.2, 2.4, 0); g.add(mac);
  const key = orb(C.amber, 0.22), key2 = orb(C.teal, 0.22); g.add(key, key2);
  const ts = cell(C.amber, 1.0, 0.55, 0.4, 0.4), body = cell(C.blue, 3.4, 0.55, 0.4, 0.4), sig = cell(C.violet, 1.8, 0.55, 0.4, 0.5); g.add(ts, body, sig);
  const axis = rod(C.grey, 0.025, 0.4), band = box(1, 0.5, 0.2, glow(C.teal, 0.5, 0.35), 0.02), rep = packet(C.red, 0.34); g.add(axis, band, rep);
  return { group: g, update(u, lt) {
    CAM(u, 5.6);
    // line 0: "1000" + "." + raw body flow into the HMAC box with the secret; a signature comes out
    const A = 1 - S(lt(2) - 0.4, lt(2) + 0.2, u), m = S(lt(0) + 2.4, lt(0) + 3.6, u);
    at(ts, 1.8 + 4.4 * m, 3.6 - 1.2 * m, 0); at(body, 4.2 + 2.0 * m, 3.6 - 1.2 * m, 0); [ts, body].forEach((c) => { pop(c, S(0.6, 1.1, u) * (1 - S(lt(0) + 3.4, lt(0) + 3.7, u)) + (u > lt(1) - 0.2 ? 1 : 0) * 0); });
    key.position.set(6.2, 4.2 - 1.8 * S(lt(0) + 1.6, lt(0) + 2.4, u), 0.2); let keyA = u > 0.8 && u < lt(0) + 2.6 ? 1 : 0;
    mac.rotation.y = u * (0.2 + win(lt(0) + 3.4, lt(0) + 4.6, u, 0.2) * 3); setOpacity(mac, S(0.6, 1.2, u) * A);
    const o = S(lt(0) + 4.4, lt(0) + 5.0, u); at(sig, 6.2 + 2.6 * o, 2.4, 0.2); pop(sig, o * A);
    label("1000", ts.position.clone().add(V(0, 0, 0.3)), "num s", ts.visible ? S(0.8, 1.2, u) : 0);
    label("{\"type\":\"invoice.paid\"}", body.position.clone().add(V(0, 0, 0.3)), "num s", body.visible ? S(0.8, 1.2, u) : 0);
    label("timestamp", V(1.8, 4.3, 0), "small amber", S(0.8, 1.2, u) * (1 - m));
    label("raw body", V(4.2, 4.3, 0), "small blue", S(0.8, 1.2, u) * (1 - m));
    label("secret", key.position.clone().add(V(0, 0.45, 0)), "small amber", keyA);
    label("HMAC-SHA256", V(6.2, 1.2, 0.8), "tag violet", S(1.0, 1.6, u) * A);
    label("signature", V(8.8, 3.1, 0.2), "small violet", o * A);
    // line 1: the parsed-and-reserialised body differs by one space → a different signature
    const r0 = lt(1) + 0.3, rA = S(r0, r0 + 0.5, u) * A;
    label("raw:        {\"type\":\"invoice.paid\"}", V(5.0, 0.5, 0.6), "code teal", rA);
    label("re-encoded: {\"type\": \"invoice.paid\"}", V(5.0, -0.3, 0.6), "code red", S(r0 + 1.2, r0 + 1.7, u) * A);
    label("one space → no match ✗", V(9.4, -0.3, 0.6), "tag red", S(r0 + 2.6, r0 + 3.1, u) * A);
    fx("boom", V(8.8, 2.4, 0.4), u, r0 + 2.6, { pal: "fire", size: 0.9 });
    // line 2: a request captured and replayed an hour later falls outside the ±300 s window
    const w0 = lt(2) + 0.2, wA = S(w0, w0 + 0.5, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u));
    const X = (s) => 2.0 + s / 3600 * 7.0;    // seconds since the signed timestamp → x
    axis.userData.set(V(1.6, 1.0, 0), V(10.0, 1.0, 0)); setOpacity(axis, wA);
    band.scale.x = X(300) - X(0) + 0.6; band.position.set((X(300) + X(0) - 0.6) / 2 + 0.3, 1.0, 0); setOpacity(band, wA);
    fly(rep, [V(X(0), 2.4, 0.3), V(X(3600), 2.4, 0.3), V(X(3600), 1.2, 0.3)], (u - w0 - 1.6) / 2.0); if (u > lt(3) - 0.3) rep.visible = false;
    label("signed at 1000", V(X(0), 0.4, 0.3), "small", wA); label("± 300 s window", V(X(0) + 0.5, 1.7, 0.3), "small teal", wA);
    label("replayed 1 h later: 3600 s old → stale", V(X(3600) - 1.5, 3.2, 0.3), "tag red", S(w0 + 3.6, w0 + 4.1, u) * wA);
    fx("boom", V(X(3600), 1.2, 0.3), u, w0 + 3.6, { pal: "fire", size: 0.9 });
    // line 3: constant-time compare; rotation window accepts both secrets
    const k0 = lt(3) + 0.2;
    label("compare every byte (constant time)", V(5.6, 4.2, 0), "tag teal", S(k0, k0 + 0.5, u));
    if (u > k0 + 1.6) { key.position.set(4.4, 3.2, 0.3); keyA = S(k0 + 1.6, k0 + 2.0, u); }
    key2.position.set(7.0, 3.2, 0.3); setOpacity(key, keyA); setOpacity(key2, S(k0 + 2.0, k0 + 2.4, u));
    label("old secret ✓", V(4.4, 3.8, 0.3), "small amber", S(k0 + 1.6, k0 + 2.0, u));
    label("new secret ✓", V(7.0, 3.8, 0.3), "small teal", S(k0 + 2.0, k0 + 2.4, u));
    label("rotation: accept both for a while", V(5.7, 2.4, 0.3), "small", S(k0 + 2.4, k0 + 2.9, u));
    keyTag("Raw bytes · signed timestamp", S(lt(2) + 5.0, lt(2) + 5.8, u), "violet");
  } };
})();

// 3 · The receiver, step by step: signature → freshness → duplicate → accept + queue; drain FIFO
const B3 = (() => {
  const g = new THREE.Group();
  const GX = [3.0, 5.4, 7.8], GC = [C.violet, C.amber, C.blue];
  const gates = GX.map((x, i) => { const gt = gate(GC[i], 1.3, 2.0, 0.3); gt.rotation.y = Math.PI / 2; at(gt, x, 0, 0); g.add(gt); return gt; });
  const qs = [0, 1, 2].map((i) => { const c = cell(C.teal, 0.9, 0.45, 0.7, 0.4); g.add(c); return c; });
  // [id, color, stop gate (-1 = accepted), t offset line, result]
  const EV = [["evt_1", 0, -1, "accepted", "teal", 0.8], ["evt_2", 0, 0, "invalid-signature", "red", 3.8], ["evt_9", 1, 1, "stale", "red", 1.4],
    ["evt_1", 2, 2, "duplicate · 2xx", "amber", 1.4], ["evt_9", 3, -1, "accepted", "teal", 1.4]];
  const ARR = (lt) => [lt(0) + 0.8 + 2.0, lt(3) + 1.4 + 2.0];   // when the two accepted events reach the queue
  const pk = EV.map(() => { const p = packet(C.amber, 0.36); g.add(p); return p; });
  return { group: g, update(u, lt) {
    CAM(u, 5.8);
    gates.forEach((gt, i) => { setOpacity(gt, S(0.5 + i * 0.2, 1.0 + i * 0.2, u)); });
    const Y = 1.0, START = V(0.6, Y, 0.3), QX = 10.4;
    // queue (accepted ids, arrival order); line 3 shows two accepted, then a worker drains them
    let flash = [0, 0, 0], fc = [C.violet, C.amber, C.blue];
    EV.forEach(([id, ln, stop, res, col, off], i) => {
      const t = lt(ln) + off;
      const end = stop >= 0 ? V(GX[stop] - 0.4, Y, 0.3) : V(QX, Y, 0.3);
      const k = (u - t) / (stop >= 0 ? 1.0 + stop * 0.5 : 2.0);
      if (stop < 0 && k >= 1) pk[i].visible = false; else fly(pk[i], [START, end], k);
      tint(pk[i], k >= 0.95 ? (col === "teal" ? C.teal : col === "amber" ? C.amber : C.red) : C.amber, 1.1);
      if (pk[i].visible) label(id, pk[i].position.clone().add(V(0, 0.5, 0)), "code", 1);
      if (stop >= 0) { const f = win(t + 1.0 + stop * 0.5, t + 2.4 + stop * 0.5, u, 0.2); if (f > flash[stop]) { flash[stop] = f; fc[stop] = col === "amber" ? C.amber : C.red; } }
      const rk = stop >= 0 ? win(t + 1.0 + stop * 0.5, lt(ln + 1) - 0.2, u, 0.3) : 0;
      if (stop >= 0) label(`"${res}"`, V(GX[stop], 3.1, 0.3), "tag " + col, rk);
    });
    gates.forEach((gt, i) => gateTint(gt, colLerp(GC[i], fc[i], flash[i])));
    fx("boom", V(GX[0] - 0.4, Y, 0.3), u, lt(0) + 3.8 + 1.0, { pal: "fire", size: 0.9 });
    fx("spark", V(GX[1] - 0.4, Y, 0.3), u, lt(1) + 1.4 + 1.5, { pal: "fire", size: 0.8 });
    // queue cells pop in as events are accepted; a worker takes them in order
    const d0 = lt(3) + 5.6;
    const AR = ARR(lt);
    qs.forEach((c, j) => { at(c, QX, 0.3 + j * 0.5, 0); const inn = j < 2 ? S(AR[j] - 0.1, AR[j] + 0.2, u) : 0; const out = S(d0 + j * 0.8, d0 + j * 0.8 + 0.4, u); pop(c, inn * (1 - out)); });
    label("queue", V(QX, 2.0, 0.3), "small teal", S(lt(3), lt(3) + 0.5, u));
    ["evt_1", "evt_9"].forEach((id, j) => label(id, V(QX, 0.3 + j * 0.5, 0.5), "small", S(AR[j], AR[j] + 0.3, u) * (1 - S(d0 + j * 0.8, d0 + j * 0.8 + 0.4, u))));
    label("drain(10) → [evt_1, evt_9]", V(8.6, -0.6, 0.8), "code teal", S(d0 + 1.4, d0 + 1.9, u));
    ["① signature", "② fresh?", "③ seen?"].forEach((t, i) => label(t, V(GX[i], 2.45, 0.3), "small", S(0.7 + i * 0.2, 1.2 + i * 0.2, u)));
    label("|1400 − 1000| = 400 > 300", V(GX[1], -0.5, 0.8), "code red", win(lt(1) + 2.4, lt(2) - 0.2, u, 0.3));
    label("seen = {evt_1}", V(GX[2], -0.5, 0.8), "code amber", win(lt(2) + 0.2, lt(3) - 0.2, u, 0.3));
    label("remember id · queue it · reply fast", V(6.0, 3.9, 0), "tag teal", S(lt(3) + 2.6, lt(3) + 3.1, u));
    fx("sparkle", V(QX, 1.0, 0.3), u, AR[1], { pal: "teal", size: 0.9 });
    label("now 1300: |1300 − 1000| = 300 ✓", V(GX[1], -0.5, 0.8), "code teal", win(lt(3) + 1.0, lt(3) + 4.0, u, 0.3));
    keyTag("Signature → fresh → seen → queue", S(lt(1) + 4.0, lt(1) + 4.8, u), "amber");
  } };
})();

// 4 · Slow handlers and order: 40 s of work vs a 30 s timeout → redelivery; out-of-order events; fetch current state
const B4 = (() => {
  const g = new THREE.Group();
  const pv = server(C.amber, 1.2, 2.0, 1.2); at(pv, 1.4, 0, 0); g.add(pv); g.add(at(pad(2, 2), 1.4, 0, 0));
  const me = service(C.teal, { w: 1.3, h: 1.8 }); at(me, 8.2, 0, 0); g.add(me);
  const work = hbar(C.amber), limit = box(0.08, 0.9, 0.3, glow(C.red, 1.0), 0.02); g.add(work, limit);
  const d1 = packet(C.amber, 0.34), d2 = packet(C.amber, 0.34); g.add(d1, d2);
  const pdfs = [0, 1].map(() => { const c = crate(C.blue, 0.7, 0.5, 0.6); g.add(c); return c; });
  const eA = packet(C.blue, 0.34), eB = packet(C.violet, 0.34), q = packet(C.teal, 0.3), r = packet(C.teal, 0.34); g.add(eA, eB, q, r);
  return { group: g, update(u, lt) {
    CAM(u, 5.0);
    const PP = V(1.9, 1.1, 0.4), MP = V(7.6, 1.1, 0.4);
    const A = 1 - S(lt(2) - 0.4, lt(2) + 0.2, u);
    // line 0: delivery, then a 40 s job against a 30 s timeout (1 s of screen = 10 s of job)
    const t0 = lt(0) + 1.0; fly(d1, [PP, MP], (u - t0) / 0.9);
    const X0 = 2.8, PER = 0.14; // world units per second of job
    const jk = clamp((u - t0 - 1.0) / 4.0) * 40;
    work.userData.set(X0, 3.4, jk * PER); tint(work, jk > 30 ? C.red : C.amber, 0.8); setOpacity(work, S(t0 + 0.9, t0 + 1.1, u) * A);
    limit.position.set(X0 + 30 * PER, 3.4, 0); setOpacity(limit, S(t0 + 0.6, t0 + 1.0, u) * A);
    label(`PDF: ${Math.round(jk)} s`, V(X0 + jk * PER + 0.9, 3.95, 0), "num s", S(t0 + 1.0, t0 + 1.2, u) * A);
    label("provider timeout 30 s", V(X0 + 30 * PER, 2.6, 0.3), "small red", S(t0 + 0.6, t0 + 1.0, u) * A);
    // line 1: at 30 s the provider retries → the PDF is built twice
    const r0 = lt(1) + 0.4; fly(d2, [PP, MP], (u - r0) / 0.9);
    label("delivery failed → retry", V(4.6, 1.9, 0.4), "tag red", S(r0 - 0.2, r0 + 0.3, u) * A);
    pdfs.forEach((c, i) => { at(c, 9.6 + i * 0.85, 0, 1.2); pop(c, S([t0 + 4.8, r0 + 1.6][i], [t0 + 5.2, r0 + 2.0][i], u) * A); });
    label("invoice built twice ✗", V(10.0, 2.1, 1.2), "tag red", S(r0 + 2.0, r0 + 2.5, u) * A);
    fx("boom", V(10.0, 0.5, 1.2), u, r0 + 1.9, { pal: "fire", size: 0.9 });
    // line 2: "updated" arrives first; the retried "created" lands after it
    const o0 = lt(2) + 0.6, oA = S(lt(2) - 0.2, lt(2) + 0.4, u);
    fly(eB, [PP, MP.clone().add(V(0, 0.6, 0))], (u - o0) / 1.2); fly(eA, [PP, V(4.2, 0.3, 0.4), MP.clone().add(V(0, -0.2, 0))], (u - o0 - 0.4) / 2.4);
    label("invoice.updated (paid)", eB.position.clone().add(V(0, 0.5, 0)), "code violet", eB.visible ? 1 : 0);
    label("invoice.created (retried)", eA.position.clone().add(V(0, -0.5, 0)), "code blue", eA.visible ? 1 : 0);
    label("arrived: ① updated  ② created", V(5.0, 3.4, 0.2), "tag amber", S(o0 + 2.8, o0 + 3.3, u) * (1 - S(lt(3) + 0.2, lt(3) + 0.6, u)) * oA);
    // line 3: fetch the current object instead of trusting the order
    const f0 = lt(3) + 0.4; fly(q, [MP, PP], (u - f0) / 1.0); fly(r, [PP, MP], (u - f0 - 1.2) / 1.0);
    label("GET /invoices/42", V(4.6, 2.0, 0.4), "code teal", win(f0, f0 + 1.2, u, 0.2));
    label("current: status = paid ✓", V(5.0, 3.4, 0.2), "tag teal", S(f0 + 2.0, f0 + 2.5, u));
    fx("sparkle", MP.clone().add(V(0, 0.4, 0)), u, f0 + 2.2, { pal: "teal", size: 0.9 });
    label("provider", V(1.4, -0.5, 1.2), "small", S(0.5, 1.0, u)); label("your handler", V(8.2, -0.5, 1.4), "small", S(0.5, 1.0, u));
    keyTag("Ack fast · trust no order", S(lt(3) + 3.0, lt(3) + 3.8, u), "teal");
  } };
})();

lessonRun({
  course: "Production", n: 4, title: "Webhooks", color: C.violet,
  takeaway: "Verify raw bytes and time, dedupe by event id, ack fast, and expect any order.",
  beats: [
    { t: "Verify, dedupe, queue", scene: FILM[4] },
    { t: "Signed bytes and time", scene: B2 },
    { t: "The receiver, in order", scene: B3 },
    { t: "Slow handlers, any order", scene: B4 },
  ],
});
