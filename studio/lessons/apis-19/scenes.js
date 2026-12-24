// Lesson video apis-19 · Webhooks and real-time. Beat 1 reuses the film's webhook scene; beats 2-5 cover HMAC signing
// (constant-time compare, replay window), the retry schedule (the code problem's examples), the receiver's job (ack fast,
// dedupe, ordering) and browser streams (SSE, WebSocket, long polling). Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, mat, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, packet, tube, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, lock, person, fly, above } from "../../kits/apis/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const CAM = (u, pos = V(0, 6.0, 16), look = V(0, 1.3, 0)) => camKeys(u, [[0, pos, look]], 0.5);

// 2 · Signing: HMAC(secret, timestamp + body); constant-time compare; reject forged bodies and old timestamps
const B2 = (() => {
  const g = new THREE.Group();
  const snd = server(C.violet); at(snd, -6.2, 0, 0); g.add(snd);
  const rcv = server(C.teal); at(rcv, 6.2, 0, 0); g.add(rcv);
  const mac = glassBox(1.6, 1.4, 1.4, C.amber, 0.16); at(mac, -3.6, 0.9, 0); g.add(mac);
  const key1 = lock(C.amber, 0.5), key2 = lock(C.amber, 0.5); at(key1, -3.6, 2.4, 0); at(key2, 6.2, 2.6, 0); g.add(key1, key2);
  const spy = person(C.red, 0.85); at(spy, 0.6, 0, 3.0); g.add(spy);
  const e1 = envelope(C.amber, 0.65), e2 = envelope(C.red, 0.65), e3 = envelope(C.red, 0.65); g.add(e1, e2, e3);
  const A = V(-5.6, 1.6, 0), M = V(-3.6, 1.6, 0), R = V(5.6, 1.6, 0), SP = V(0.6, 2.0, 3.0);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 6.2, 16.5), V(0, 1.6, 0.6));
    pop(snd, S(0.3, 0.9, u)); pop(rcv, S(0.4, 1.0, u));
    label("payment provider", V(-6.2, -0.5, 0.6), "small violet", S(0.5, 1.2, u)); label("your /webhooks", V(6.2, -0.5, 0.6), "small teal", S(0.5, 1.2, u));
    // line 1: HMAC
    setOpacity(mac, S(lt(0) + 3.6, lt(0) + 4.2, u) + 0.001); pop(key1, S(lt(0) + 7.8, lt(0) + 8.3, u)); pop(key2, S(lt(0) + 8.0, lt(0) + 8.5, u));
    label("HMAC-SHA256", V(-3.6, 0.0, 0.9), "small amber", S(lt(0) + 3.8, lt(0) + 4.4, u));
    label("timestamp + \".\" + body", V(-3.6, 3.4, 0), "code", S(lt(0) + 5.6, lt(0) + 6.2, u) * (1 - S(lt(0) + 7.6, lt(0) + 8.0, u)));
    label("shared secret", V(-3.6, 3.3, 0), "small amber", S(lt(0) + 8.0, lt(0) + 8.5, u) * (1 - S(lt(1) + 2.0, lt(1) + 2.5, u)));
    const s0 = lt(0) + 8.6;
    label("Signature: t=1766448000, v1=5f2a…", above(e1, 0.55), "code amber", fly(e1, u, [A, M, V(0, 2.4, 0), R], s0, s0 + 2.2, 0.6));
    // line 2: recompute and compare in constant time
    label("recompute: 5f2a… = 5f2a… ✓", V(6.2, 3.5, 0), "tag teal", S(lt(1) + 0.8, lt(1) + 1.4, u) * (1 - S(lt(1) + 2.6, lt(1) + 3.0, u)));
    label("constant-time compare", V(6.2, 4.3, 0), "small teal", S(lt(1) + 1.6, lt(1) + 2.2, u) * (1 - S(lt(1) + 2.6, lt(1) + 3.0, u)));
    fx("sparkle", R, u, lt(1) + 0.9, { pal: "teal", size: 1.1 });
    // line 3: forged body
    const spyOn = S(lt(1) + 2.4, lt(1) + 2.9, u); pop(spy, spyOn); label("attacker", V(0.6, -0.5, 3.4), "small red", spyOn);
    const f0 = lt(1) + 2.8;
    label('{"amount": 9999} · v1=5f2a…', above(e2, 0.55), "code red", fly(e2, u, [SP, V(3.6, 2.2, 1.6), R], f0, f0 + 1.4, 0.05));
    fx("boom", R, u, f0 + 1.4, { size: 1.1 });
    label("hash mismatch → 401", V(6.2, 3.5, 0), "tag red", win(f0 + 1.4, lt(2) + 0.2, u, 0.3));
    // line 4: replay
    const r0 = lt(2) + 0.6;
    label("real request · t = 3 days ago", above(e3, 0.55), "code red", fly(e3, u, [SP, V(3.6, 2.2, 1.6), R], r0, r0 + 1.4, 0.05));
    fx("boom", R, u, r0 + 1.4, { size: 1.1, pal: "smoke" });
    label("timestamp too old → reject", V(6.2, 3.5, 0), "tag red", S(r0 + 1.4, r0 + 2.0, u));
    keyTag("Sign timestamp + body", S(lt(1) + 1.8, lt(1) + 2.6, u), "amber");
  } };
})();

// 3 · Retry schedule: classify the answer, back off min(cap, base·2ⁿ)
const B3 = (() => {
  const g = new THREE.Group();
  const X1 = (t) => -3.4 + t * 0.28, X2 = (t) => -3.4 + t * 0.78;
  const T1 = [[0, "500", C.red], [10, "timeout", C.red], [30, "200", C.teal]], T2 = [0, 1, 3, 7, 11];
  const ax1 = cell(C.dim, 9.6, 0.08, 0.2, 0.3), ax2 = cell(C.dim, 9.6, 0.08, 0.2, 0.3); at(ax1, 1.4, 3.0, 0); at(ax2, 1.4, 0.4, 0); g.add(ax1, ax2);
  const d1 = T1.map(([, , c]) => { const d = cell(c, 0.45, 0.45, 0.45, 0.6); g.add(d); return d; });
  const d2 = T2.map(() => { const d = cell(C.red, 0.45, 0.45, 0.45, 0.6); g.add(d); return d; });
  return { group: g, update(u, lt) {
    CAM(u, V(1.2, 5.4, 16), V(1.2, 1.8, 0));
    panel("2xx                    → delivered\n410 Gone               → unsubscribed\nother 4xx              → failed (permanent)\n\n0 · 408 · 429 · 5xx    → retry", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)), "");
    label("retry, don't give up", V(4.4, 2.4, 0), "tag amber", S(lt(0) + 7.6, lt(0) + 8.2, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)));
    label("at-least-once: may arrive twice", V(4.4, 3.4, 0), "tag violet", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)));
    // line 3: example 1
    const e1 = S(lt(1) - 0.2, lt(1) + 0.4, u); pop(ax1, e1);
    label("wait = min(cap, base × 2ⁿ)", V(1.4, 5.0, 0), "code violet", S(lt(1) + 0.2, lt(1) + 0.8, u));
    label("base 10", V(-5.0, 3.0, 0), "small", e1);
    const at1 = [lt(1) + 3.0, lt(1) + 4.8, lt(1) + 6.6];
    T1.forEach(([t, s], i) => { const k = S(at1[i], at1[i] + 0.4, u); at(d1[i], X1(t), 3.4, 0); pop(d1[i], k); label(`t=${t}`, V(X1(t), 2.5, 0.3), "small", k); label(s, V(X1(t), 4.1, 0.3), "code " + (i === 2 ? "teal" : "red"), k); });
    label("+10", V((X1(0) + X1(10)) / 2, 3.8, 0), "small violet", S(at1[1] - 0.6, at1[1], u));
    label("+20", V((X1(10) + X1(30)) / 2, 3.8, 0), "small violet", S(at1[2] - 0.6, at1[2], u));
    label("delivered", V(X1(30) + 2.0, 3.4, 0), "tag teal", S(at1[2] + 0.6, at1[2] + 1.2, u));
    fx("sparkle", V(X1(30), 3.4, 0.3), u, at1[2] + 0.2, { pal: "teal", size: 1.0 });
    // line 4: example 2
    const e2 = S(lt(2) - 0.2, lt(2) + 0.4, u); pop(ax2, e2); label("base 1, cap 4", V(-5.0, 0.4, 0), "small", e2);
    T2.forEach((t, i) => { const k = S(lt(2) + 1.4 + i * 0.6, lt(2) + 1.8 + i * 0.6, u); at(d2[i], X2(t), 0.8, 0); pop(d2[i], k); label(`${t}`, V(X2(t), -0.1, 0.3), "small", k); });
    ["+1", "+2", "+4", "+4 (cap)"].forEach((w, i) => label(w, V((X2(T2[i]) + X2(T2[i + 1])) / 2, 1.3, 0), "small violet", S(lt(2) + 1.9 + i * 0.6, lt(2) + 2.3 + i * 0.6, u)));
    label("5 attempts → exhausted", V(X2(11) + 2.4, 0.8, 0), "tag red", S(lt(2) + 5.0, lt(2) + 5.6, u));
    keyTag("Capped exponential backoff", S(lt(1) + 1.0, lt(1) + 1.8, u), "violet");
  } };
})();

// 4 · The receiver: ack fast + queue; slow handler → retry → duplicate; dedupe by event id; out-of-order events
const B4 = (() => {
  const g = new THREE.Group();
  const snd = server(C.violet); at(snd, -6.2, 0, 0); g.add(snd);
  const rcv = server(C.teal); at(rcv, -0.6, 0, 0); g.add(rcv);
  const q = Array.from({ length: 4 }, (_, i) => { const c = cell(C.amber, 0.6, 0.6, 0.6, 0.4); at(c, 1.6 + i * 0.75, 0.3, 0); g.add(c); return c; });
  const wk = server(C.glass, 0.9, 1.4, 0.9); at(wk, 6.2, 0, 0); g.add(wk);
  const S1 = V(-5.6, 1.6, 0), RC = V(-1.0, 1.6, 0);
  const ev = envelope(C.amber, 0.6), ok = envelope(C.teal, 0.55), ev2 = envelope(C.amber, 0.6), re = envelope(C.amber, 0.6), dup = envelope(C.amber, 0.6), ok2 = envelope(C.teal, 0.55);
  const sh = envelope(C.violet, 0.55), pd = envelope(C.violet, 0.55);
  g.add(ev, ok, ev2, re, dup, ok2, sh, pd);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 6.2, 16.5), V(0, 1.6, 0.4));
    pop(snd, S(0.3, 0.9, u)); pop(rcv, S(0.4, 1.0, u)); pop(wk, S(0.5, 1.1, u));
    label("sender (10 s timeout)", V(-6.2, -0.5, 0.6), "small violet", S(0.5, 1.2, u)); label("receiver", V(-0.6, -0.5, 0.6), "small teal", S(0.5, 1.2, u)); label("worker", V(6.2, -0.5, 0.6), "small", S(0.5, 1.2, u));
    q.forEach((c, i) => pop(c, S(lt(0) + 2.6 + i * 0.1, lt(0) + 3.0 + i * 0.1, u))); label("queue", V(2.7, -0.5, 0.6), "small amber", S(lt(0) + 2.6, lt(0) + 3.2, u));
    // line 0: ack fast
    const a0 = lt(0) + 1.0;
    label("evt_1 payment.succeeded", above(ev, 0.55), "code amber", fly(ev, u, [S1, RC], a0, a0 + 1.0, 0.05));
    label("200 in 50 ms", above(ok, 0.55), "code teal", fly(ok, u, [RC, S1], a0 + 1.2, a0 + 2.2, 0.3));
    // line 1: slow handler → retry → twice
    const b0 = lt(0) + 4.4;
    label("evt_2 · handler works 30 s", above(ev2, 0.55), "code amber", fly(ev2, u, [S1, RC], b0, b0 + 1.0, 0.1));
    label("no answer by 10 s → retry", V(-3.4, 3.4, 0), "tag red", win(b0 + 1.8, lt(1) + 0.2, u, 0.3));
    label("evt_2 again", above(re, 0.55), "code amber", fly(re, u, [S1, RC], b0 + 2.6, b0 + 3.6, 0.1));
    fx("boom", RC, u, b0 + 3.8, { size: 1.0 });
    label("work done twice ✗", V(-0.6, 3.4, 0), "tag red", win(b0 + 3.8, lt(1) + 0.2, u, 0.3));
    // line 2: dedupe store
    label("seen ids: evt_1, evt_2", V(-0.6, 4.3, 0), "code teal", S(lt(1) + 1.0, lt(1) + 1.6, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    const c0 = lt(1) + 2.4;
    label("evt_2 (duplicate)", above(dup, 0.55), "code amber", fly(dup, u, [S1, RC], c0, c0 + 1.0, 0.1));
    label("200 · skip", above(ok2, 0.55), "code teal", fly(ok2, u, [RC, S1], c0 + 1.4, c0 + 2.4, 0.3));
    fx("sparkle", RC, u, c0 + 1.1, { pal: "teal", size: 1.0 });
    // line 3: out of order
    const d0 = lt(2) + 0.4;
    label("order.shipped · 10:02", above(sh, 0.55), "code violet", fly(sh, u, [S1, RC], d0, d0 + 1.0, 3));
    label("order.paid · 10:01", above(pd, 0.55), "code violet", fly(pd, u, [S1, RC], d0 + 1.6, d0 + 2.6, 2));
    label("compare created times, or GET /orders/7 for the truth", V(1.6, 4.3, 0), "tag amber", S(d0 + 3.2, d0 + 3.8, u));
    keyTag("Ack fast · dedupe by event id", S(lt(1) + 4.6, lt(1) + 5.4, u), "teal");
  } };
})();

// 5 · Browser streams: SSE (one way, auto-reconnect), WebSocket (both ways), long polling (held request)
const B5 = (() => {
  const g = new THREE.Group();
  const sv = server(); at(sv, 5.8, 0, 0); g.add(sv);
  const br = [-1.6, 0.6, 2.8].map((z) => { const b = laptop(C.blue, 0.7); at(b, -5.8, 0, z); g.add(b); return b; });
  const sse = tube([V(-5.2, 1.2, -1.6), V(5.2, 1.2, -1.6)], 0.16, C.teal, { op: 0.3 }), ws = tube([V(-5.2, 1.2, 0.6), V(5.2, 1.2, 0.6)], 0.2, C.violet, { op: 0.3 });
  g.add(sse, ws);
  const ups = Array.from({ length: 4 }, () => { const p = packet(C.teal, 0.28); g.add(p); return p; });
  const chat = Array.from({ length: 4 }, () => { const p = packet(C.violet, 0.28); g.add(p); return p; });
  const lp = envelope(C.amber, 0.55), lpr = envelope(C.teal, 0.55); g.add(lp, lpr);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 11.5, 12.5), V(0, 0.4, 0.6));
    pop(sv, S(0.3, 0.9, u)); label("server", V(5.8, -0.5, 0.6), "small", S(0.5, 1.2, u));
    label("POST to a browser ✗", V(0, 3.4, 0), "tag red", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - S(lt(0) + 4.2, lt(0) + 4.6, u)));
    // line 1: SSE
    pop(br[0], S(lt(0) + 4.0, lt(0) + 4.5, u)); const brk = win(lt(0) + 8.6, lt(0) + 9.8, u, 0.2);
    setOpacity(sse, S(lt(0) + 4.4, lt(0) + 5.0, u) * (1 - brk) + 0.001);
    const SC = ["2–1", "3–1", "3–2", "4–2"];
    ups.forEach((p, i) => { const s = lt(0) + 5.0 + i * 1.6, k = S(s, s + 1.2, u); p.position.set(lerp(5.2, -5.2, k), 1.2, -1.6); pop(p, k > 0.01 && k < 0.99 && !(brk > 0.5) ? 1 : 0); if (p.visible) label(SC[i], above(p, 0.45), "code teal", 1); });
    label("SSE · live score · one way", V(0, 2.2, -1.6), "small teal", S(lt(0) + 4.6, lt(0) + 5.2, u));
    fx("spawn", V(-5.2, 1.2, -1.6), u, lt(0) + 9.8, { pal: "teal", size: 0.9 });
    label("dropped → reconnects by itself", V(-2.4, 3.2, -1.6), "tag teal", S(lt(0) + 9.8, lt(0) + 10.4, u) * (1 - S(lt(1) + 2, lt(1) + 2.5, u)));
    // line 2: WebSocket
    pop(br[1], S(lt(1), lt(1) + 0.5, u)); setOpacity(ws, S(lt(1) + 0.2, lt(1) + 0.8, u) + 0.001);
    chat.forEach((p, i) => { const s = lt(1) + 0.6 + i * 0.9, k = S(s, s + 1.1, u), fw = i % 2 === 0; p.position.set(lerp(fw ? -5.2 : 5.2, fw ? 5.2 : -5.2, k), 1.2, 0.6); pop(p, k > 0.01 && k < 0.99 ? 1 : 0); });
    label("WebSocket · chat · both ways", V(0, 2.2, 0.6), "small violet", S(lt(1) + 0.4, lt(1) + 1.0, u));
    // line 3: long polling
    pop(br[2], S(lt(2), lt(2) + 0.5, u));
    const l0 = lt(2) + 0.4;
    label("GET /events?wait=30", above(lp, 0.5), "code amber", fly(lp, u, [V(-5.2, 1.2, 2.8), V(5.2, 1.2, 2.8)], l0, l0 + 1.2, 2.6));
    label("held until there's news…", V(3.2, 2.4, 2.8), "small amber", win(l0 + 1.2, l0 + 3.8, u, 0.3));
    label("news", above(lpr, 0.5), "code teal", fly(lpr, u, [V(5.2, 1.2, 2.8), V(-5.2, 1.2, 2.8)], l0 + 3.8, l0 + 5.0, 0.6));
    label("long polling (fallback)", V(0, -0.2, 3.4), "small", S(lt(2) + 0.4, lt(2) + 1.0, u));
    keyTag("SSE one way · WebSocket two", S(lt(1) + 2.0, lt(1) + 2.8, u), "violet");
  } };
})();

lessonRun({
  course: "APIs", n: 19, title: "Webhooks and real-time", color: C.teal,
  takeaway: "Signed, retried, deduped webhooks for servers; SSE or WebSockets for browsers.",
  beats: [
    { t: "Push, don't poll", scene: FILM[19] },
    { t: "Signing webhooks", scene: B2 },
    { t: "Retries and backoff", scene: B3 },
    { t: "The receiver's job", scene: B4 },
    { t: "Streams to the browser", scene: B5 },
  ],
});
