// Lesson video apis-17 · Rate limiting and throttling. Beat 1 reuses the film's turnstile scene; beats 2-5 cover the
// fixed window's edge burst, the sliding-window log (the code problem's example), the token bucket, and limits across
// many servers (shared store, keys, headers, fail-open/closed, jitter). Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, mat, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, dbCyl, packet, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, fly, above } from "../../kits/apis/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const CAM = (u, pos = V(0, 6.0, 16), look = V(0, 1.3, 0)) => camKeys(u, [[0, pos, look]], 0.5);

// 2 · Fixed window: 100 at 0:59 + 100 at 1:00 = 200 in 2 s; a sliding window sees both
const B2 = (() => {
  const g = new THREE.Group(); const X = (sec) => -6 + sec * 0.1;   // 0..120 s → x -6..6
  const axis = cell(C.dim, 12.2, 0.12, 0.3, 0.3); at(axis, 0, 0, 0); g.add(axis);
  const w1 = glassBox(6, 2.6, 1.4, C.amber, 0.08), w2 = glassBox(6, 2.6, 1.4, C.amber, 0.08); at(w1, -3, 1.4, 0); at(w2, 3, 1.4, 0); g.add(w1, w2);
  const sw = glassBox(6, 2.9, 1.6, C.violet, 0.12); g.add(sw);
  const burstA = Array.from({ length: 10 }, (_, i) => { const p = packet(C.amber, 0.3); g.add(p); return p; });
  const burstB = Array.from({ length: 10 }, (_, i) => { const p = packet(C.amber, 0.3); g.add(p); return p; });
  return { group: g, update(u, lt) {
    CAM(u, V(0, 5.0, 15), V(0, 1.4, 0));
    pop(axis, S(lt(0) + 1.0, lt(0) + 1.6, u));
    ["0:00", "1:00", "2:00"].forEach((t, i) => label(t, V(-6 + i * 6, -0.5, 0.6), "small", S(lt(0) + 1.2, lt(0) + 1.8, u)));
    setOpacity(w1, S(lt(0) + 1.6, lt(0) + 2.2, u) + 0.001); setOpacity(w2, S(lt(0) + 2.0, lt(0) + 2.6, u) + 0.001);
    const cA = Math.round(100 * S(lt(1) + 0.4, lt(1) + 1.6, u)), cB = Math.round(100 * S(lt(1) + 2.4, lt(1) + 3.6, u));
    label(`minute 1: ${cA} / 100 ✓`, V(-3, 3.2, 0), "code " + (cA ? "teal" : ""), S(lt(0) + 2.0, lt(0) + 2.6, u));
    label(`minute 2: ${cB} / 100 ✓`, V(3, 3.2, 0), "code " + (cB ? "teal" : ""), S(lt(0) + 2.4, lt(0) + 3.0, u));
    label("1 counter per client", V(0, 4.2, 0), "tag", S(lt(0) + 4.4, lt(0) + 5.0, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.3, u)));
    burstA.forEach((p, i) => { const k = S(lt(1) + 0.4 + i * 0.1, lt(1) + 0.7 + i * 0.1, u); p.position.set(X(59) - 0.25, 0.3 + i * 0.22, 0); pop(p, k); });
    burstB.forEach((p, i) => { const k = S(lt(1) + 2.4 + i * 0.1, lt(1) + 2.7 + i * 0.1, u); p.position.set(X(60) + 0.25, 0.3 + i * 0.22, 0); tint(p, colLerp(C.amber, C.red, S(lt(1) + 4.4, lt(1) + 5.0, u))); pop(p, k); });
    burstA.forEach((p) => tint(p, colLerp(C.amber, C.red, S(lt(1) + 4.4, lt(1) + 5.0, u))));
    label("100 at 0:59", V(X(59) - 1.4, 2.4, 0.4), "small amber", S(lt(1) + 1.2, lt(1) + 1.8, u));
    label("100 at 1:00", V(X(60) + 1.4, 2.4, 0.4), "small amber", S(lt(1) + 3.2, lt(1) + 3.8, u));
    label("200 in 2 seconds ✗", V(0, 4.2, 0), "tag red", S(lt(1) + 4.6, lt(1) + 5.2, u));
    fx("boom", V(0, 1.4, 0.3), u, lt(1) + 4.6, { size: 1.2 });
    // line 3: a sliding 60 s window ending "now" covers both bursts
    const sk = S(lt(2) + 0.6, lt(2) + 2.4, u); at(sw, lerp(-3.0, 0.1 + 3 - 0.1, sk) - 2.9 * sk + 2.9 * sk, 1.4, 0);
    sw.position.x = lerp(-3, 0, sk); setOpacity(sw, S(lt(2) + 0.2, lt(2) + 0.8, u) + 0.001);
    label("last 60 s: 200 > 100 → 429", V(0, 5.0, 0), "tag violet", S(lt(2) + 2.4, lt(2) + 3.0, u));
    keyTag("Fixed window: 2× at the edge", S(lt(1) + 5.4, lt(1) + 6.2, u), "red");
  } };
})();

// 3 · Sliding-window log: limit 3, window 10 (the code problem's example)
const B3 = (() => {
  const g = new THREE.Group(); const X = (t) => -5.6 + t * 0.9;
  const axis = cell(C.dim, 12.2, 0.1, 0.3, 0.3); at(axis, X(6), 0, 0); g.add(axis);
  const TS = [0, 1, 2, 10, 11];
  const dots = TS.map(() => { const c = cell(C.teal, 0.5, 0.5, 0.5, 0.6); g.add(c); return c; });
  const rej = cell(C.red, 0.5, 0.5, 0.5, 0.6); g.add(rej);
  const winB = glassBox(9.0, 1.6, 1.2, C.violet, 0.1); g.add(winB);
  const now = cell(C.amber, 0.06, 2.2, 0.06, 0.9); g.add(now);
  const bDot = cell(C.blue, 0.5, 0.5, 0.5, 0.6); at(bDot, X(3), 0.5, -2.2); g.add(bDot);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 5.4, 15.5), V(0, 1.2, 0));
    pop(axis, S(lt(0) + 1.0, lt(0) + 1.6, u));
    for (let t = 0; t <= 12; t += 1) label(String(t), V(X(t), -0.45, 0.4), "small", S(lt(0) + 1.2, lt(0) + 1.8, u));
    // time cursor "now" per line
    const tNow = u < lt(1) ? lerp(0, 2, S(lt(0) + 5.6, lt(0) + 7.6, u)) : u < lt(2) ? lerp(2, 3, S(lt(1) + 0.2, lt(1) + 0.8, u)) : u < lt(3) ? lerp(3, 10, S(lt(2) + 0.2, lt(2) + 1.6, u)) : lerp(10, 11, S(lt(3) + 0.2, lt(3) + 0.8, u));
    at(now, X(tNow), 1.1, 0); pop(now, S(lt(0) + 5.2, lt(0) + 5.6, u));
    at(winB, X(tNow) - 4.5, 0.8, 0); setOpacity(winB, S(lt(0) + 5.4, lt(0) + 6.0, u) + 0.001);
    label("window: last 10 s", V(X(tNow) - 4.5, 2.1, 0), "small violet", S(lt(0) + 5.6, lt(0) + 6.2, u));
    const born = [lt(0) + 5.6, lt(0) + 6.6, lt(0) + 7.6, lt(2) + 3.2, lt(3) + 0.8];
    const gone = [lt(2) + 1.8, lt(3) + 0.8, 1e9, 1e9, 1e9];
    dots.forEach((d, i) => { at(d, X(TS[i]), 0.5, 0); pop(d, S(born[i], born[i] + 0.3, u) * (1 - S(gone[i], gone[i] + 0.3, u))); });
    label("remaining 2", V(X(0), 1.6, 0.3), "small teal", win(born[0], born[1], u, 0.3));
    label("remaining 1", V(X(1), 1.6, 0.3), "small teal", win(born[1], born[2], u, 0.3));
    label("remaining 0", V(X(2), 1.6, 0.3), "small teal", win(born[2], lt(1) + 0.4, u, 0.3));
    // t = 3: rejected, retry_after 7, not recorded
    const r0 = lt(1) + 0.7; at(rej, X(3), 0.5 + 0.8 * S(r0 + 0.3, r0 + 0.9, u), 0); pop(rej, S(r0, r0 + 0.3, u) * (1 - S(r0 + 1.2, r0 + 1.6, u)));
    fx("boom", V(X(3), 0.9, 0.3), u, r0 + 0.3, { size: 0.9 });
    label("t=3 → 429 · retry_after = 0 + 10 − 3 = 7", V(X(6), 3.0, 0), "tag red", win(r0 + 0.3, lt(2) + 0.2, u, 0.3));
    label("not recorded", V(X(3), 1.8, 0.3), "small red", win(r0 + 1.6, lt(2) + 0.2, u, 0.3));
    // t = 10: drop ts ≤ 0, allow
    fx("poof", V(X(0), 0.5, 0.2), u, lt(2) + 1.8, { size: 0.9 });
    label("drop ts ≤ 10 − 10 = 0", V(X(5), 3.0, 0), "tag violet", win(lt(2) + 1.2, lt(3), u, 0.3));
    label("t=10 allowed · remaining 0", V(X(10), 2.6, 0.3), "small teal", win(lt(2) + 3.4, lt(3) + 0.2, u, 0.3));
    fx("sparkle", V(X(10), 0.5, 0.3), u, lt(2) + 3.2, { pal: "teal", size: 1.0 });
    // line 4: per client, memory cost
    pop(bDot, S(lt(3) + 3.0, lt(3) + 3.4, u)); label("client b: its own log", V(X(3) + 2.2, 0.5, -2.2), "small blue", S(lt(3) + 3.2, lt(3) + 3.8, u));
    label("memory: 1 timestamp per request", V(X(6), 3.0, 0), "tag amber", S(lt(3) + 1.0, lt(3) + 1.6, u));
    keyTag("Retry-After = oldest + window − t", S(lt(1) + 3.6, lt(1) + 4.4, u), "violet");
  } };
})();

// 4 · Token bucket: capacity 10, refill 1/s
const B4 = (() => {
  const g = new THREE.Group();
  const bucket = glassBox(2.6, 3.0, 2.0, C.teal, 0.1); at(bucket, 0, 1.5, 0); g.add(bucket);
  const tok = Array.from({ length: 10 }, () => { const c = cell(C.amber, 0.5, 0.4, 0.5, 0.8); g.add(c); return c; });
  const drip = cell(C.amber, 0.5, 0.4, 0.5, 0.8); g.add(drip);
  const reqs = Array.from({ length: 14 }, () => { const p = packet(C.blue, 0.32); g.add(p); return p; });
  const sv = server(); at(sv, 6.0, 0, 0); g.add(sv);
  const slot = (i) => V(-0.75 + (i % 4) * 0.5, 0.3 + Math.floor(i / 4) * 0.45, 0);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 5.6, 15), V(0.4, 1.6, 0));
    setOpacity(bucket, S(lt(0) + 1.2, lt(0) + 1.8, u) + 0.001); pop(sv, S(0.3, 0.9, u));
    label("capacity b = 10", V(0, 3.5, 0), "tag teal", S(lt(0) + 3.4, lt(0) + 4.0, u));
    label("refill r = 1 token / s", V(-3.6, 4.2, 0), "small amber", S(lt(0) + 5.6, lt(0) + 6.2, u));
    // tokens fill during line 1; burst of 10 at line 2; then 1/s
    const fill = S(lt(0) + 3.0, lt(0) + 5.4, u) * 10;
    const b0 = lt(1) + 1.2;                            // the burst starts
    const spent = clamp(Math.floor((u - b0) / 0.18) + 1, 0, 10) * (u >= b0 ? 1 : 0);
    tok.forEach((c, i) => { at(c, slot(i).x, slot(i).y, slot(i).z); pop(c, (i < fill ? 1 : 0) * (i >= spent ? 1 : 0)); });
    // after the burst: a token drips in every 1.2 s of scene time (≈ 1 per second, sped up) and is spent at once
    const after = u - (b0 + 2.4); const ph = after > 0 ? (after % 1.2) / 1.2 : 0;
    at(drip, -0.75, lerp(4.2, 0.3, S(0, 0.5, ph)), 0); pop(drip, after > 0 && u < lt(2) + 4 ? (ph < 0.6 ? 1 : 0) : 0);
    reqs.forEach((p, j) => {
      let st, k;
      if (j < 10) st = b0 + j * 0.18; else st = b0 + 2.4 + (j - 10) * 1.2 + 0.6;
      k = (u - st) / 0.9; if (k < 0 || k > 1 || st > lt(2) + 4) { pop(p, 0); return; }
      p.position.copy(V(-4.0, 1.4, 0).lerp(V(5.4, 1.4, 0), k)); pop(p, S(0, 0.08, k) * (1 - S(0.92, 1, k)));
    });
    label("burst of 10 ✓", V(2.8, 3.2, 0), "tag teal", win(b0 + 0.6, lt(1) + 3.4, u, 0.3));
    label("then 1 per second", V(2.8, 3.2, 0), "tag amber", S(lt(1) + 3.6, lt(1) + 4.2, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    fx("zap", V(-1.0, 1.4, 0), u, b0, { to: V(5.4, 1.4, 0), pal: "elec" });
    label("b = burst  ·  r = average", V(2.8, 3.2, 0), "tag violet", S(lt(2) + 0.4, lt(2) + 1.0, u));
    label("client", V(-4.6, 0.6, 0), "small", S(0.5, 1.2, u)); label("api", V(6.0, -0.5, 0.6), "small", S(0.5, 1.2, u));
    keyTag("Burst b, average r", S(lt(2) + 1.0, lt(2) + 1.8, u), "teal");
  } };
})();

// 5 · Many servers (shared store), keys, headers, fail mode, jitter
const B5 = (() => {
  const g = new THREE.Group();
  const svs = Array.from({ length: 20 }, (_, i) => { const s = server(C.glass, 0.5, 0.8, 0.5); at(s, -2.2 + (i % 10) * 0.9, 0, -0.8 + Math.floor(i / 10) * 1.4); g.add(s); return s; });
  const redis = dbCyl(C.red, 0.8, 1.2); at(redis, 7.6, 0, -0.2); g.add(redis);
  const sync = (dx, n, jit) => Array.from({ length: n }, (_, i) => { const p = packet(C.amber, 0.24); g.add(p); return p; });
  const lockstep = sync(0, 8), jittered = sync(0, 8);
  return { group: g, update(u, lt) {
    CAM(u, V(1.6, 6.4, 15.5), V(1.6, 1.2, 0.6));
    const partA = 1 - S(lt(2) + 3.4, lt(2) + 3.9, u);
    svs.forEach((s, i) => { pop(s, S(lt(0) + 2.4 + i * 0.05, lt(0) + 2.8 + i * 0.05, u) * (0.2 + 0.8 * partA)); });
    label("each: 100/min in memory", V(1.85, 1.4, -0.1), "small", S(lt(0) + 4.0, lt(0) + 4.6, u) * partA * (1 - S(lt(1) - 0.3, lt(1), u)));
    label("20 × 100 = 2,000/min ✗", V(1.85, 2.4, -0.1), "tag red", S(lt(0) + 6.6, lt(0) + 7.2, u) * partA);
    // line 1: shared store with an atomic script
    pop(redis, S(lt(1) + 0.3, lt(1) + 0.9, u) * partA); label("Redis · shared counters", V(7.6, -0.6, 0.6), "small red", S(lt(1) + 0.5, lt(1) + 1.1, u) * partA);
    label("INCR + EXPIRE in one Lua script (atomic)", V(6.2, 3.2, -0.2), "code", S(lt(1) + 2.0, lt(1) + 2.6, u) * partA);
    fx("ring", V(7.6, 0.6, -0.2), u, lt(1) + 0.8, { flat: 0.4, size: 1.6, pal: "teal" });
    // line 2: keys and fail mode
    label("key: api_key · user · IP", V(-1.6, 4.5, 0), "tag", S(lt(2) + 0.3, lt(2) + 0.9, u) * partA);
    label("/search: 10/min  ·  /orders: 600/min", V(2.6, 4.5, 0), "tag amber", S(lt(2) + 2.0, lt(2) + 2.6, u) * partA);
    label("store down → fail open (serve) or closed (429)?", V(1.6, 4.5, 0), "tag violet", S(lt(1) + 5.4, lt(1) + 6.0, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    // line 3: headers
    panel("HTTP/1.1 429 Too Many Requests\nRetry-After: 30\nRateLimit-Limit: 100\nRateLimit-Remaining: 0\nRateLimit-Reset: 30", S(lt(2) + 3.6, lt(2) + 4.2, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)), "amber");
    // line 4: retries without and with jitter
    const j0 = lt(3) + 0.2;
    label("no jitter: everyone retries at 2 s", V(1.6, 3.8, 0), "small red", S(j0, j0 + 0.5, u));
    label("with jitter: spread out", V(1.6, 0.9, 0), "small teal", S(j0 + 2.6, j0 + 3.1, u));
    lockstep.forEach((p, i) => { const k = S(j0 + 0.6, j0 + 1.6, u); at(p, lerp(-3, 3.2, k), 3.0 - (i % 2) * 0.12, -0.4 + i * 0.12); pop(p, k > 0.01 && k < 0.99 ? 1 : 0); });
    fx("boom", V(3.4, 3.0, 0), u, j0 + 1.6, { size: 1.0 });
    jittered.forEach((p, i) => { const d = [0.0, 0.7, 0.3, 1.2, 0.5, 1.6, 0.9, 1.9][i]; const k = S(j0 + 3.0 + d, j0 + 4.0 + d, u); at(p, lerp(-3, 3.2, k), 0.2, -0.4 + i * 0.12); pop(p, k > 0.01 && k < 0.99 ? 1 : 0); });
    keyTag("Share the counter", S(lt(1) + 3.0, lt(1) + 3.8, u), "red");
  } };
})();

lessonRun({
  course: "APIs", n: 17, title: "Rate limiting and throttling", color: C.teal,
  takeaway: "Sliding windows or token buckets, shared counters, 429 + Retry-After, jittered backoff.",
  beats: [
    { t: "A budget per client", scene: FILM[17] },
    { t: "The fixed window's edge", scene: B2 },
    { t: "Sliding window log", scene: B3 },
    { t: "The token bucket", scene: B4 },
    { t: "Many servers", scene: B5 },
  ],
});
