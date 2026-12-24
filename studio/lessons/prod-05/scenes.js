// Lesson video prod-05 · Rate limiting in practice. Beat 1 reuses the film's rate-limiting scene; beats 2-4 cover the
// bucket arithmetic (the code problem), fixed windows and key choice, and shared atomic counters across instances.
import { THREE, C, S, win, V, clamp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, packet, pad, label,
  screenLabel, keyTag, camKeys, fx, rod, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, fly, orb, laptop } from "../../kits/prod/kit.js";

const CAM = (u, x = 5.2, y = 1.7) => camKeys(u, [[0, V(x, y + 4.7, 15.5), V(x, y, 0)]], 0.35);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · Bucket math: capacity 3, one token per 10 s; hits at 0, 0, 1, 2, 10; lazy refill; a full bucket stops earning
const B2 = (() => {
  const g = new THREE.Group();
  const BX = 8.2;
  const bucket = glassBox(1.6, 2.4, 1.4, C.glass, 0.12); at(bucket, BX, 1.2, 0); g.add(bucket);
  const tokens = [0, 1, 2, 3].map(() => { const o = orb(C.amber, 0.3); g.add(o); return o; });
  const axis = rod(C.grey, 0.025, 0.4); g.add(axis);
  const reqs = Array.from({ length: 5 }, () => { const p = packet(C.amber, 0.3); g.add(p); return p; });
  const ticks = Array.from({ length: 5 }, () => { const c = cell(C.teal, 0.18, 0.4, 0.18, 0.6); g.add(c); return c; });
  return { group: g, update(u, lt) {
    CAM(u, 5.6);
    // hits (scene time) mapped to the problem's seconds
    const H = [[0, lt(1) + 0.4, 200, 2], [0, lt(1) + 1.6, 200, 1], [1, lt(1) + 2.8, 200, 0], [2, lt(2) + 0.6, 429, 8], [10, lt(3) + 3.2, 200, 0]];
    // token count over time: 3 → 2 → 1 → 0, a refill at t=10 (+1) then spent, then (line 4) refilled to full
    let n = 3;
    H.forEach(([, t]) => { if (u > t + 0.5) n--; });
    const refill = S(lt(3) + 2.2, lt(3) + 2.6, u); if (refill > 0.5) n++;
    const full = S(lt(4) + 0.3, lt(4) + 1.4, u); const nf = Math.max(n, Math.round(full * 3));
    tokens.forEach((o, i) => { o.position.set(BX, 0.45 + i * 0.6, 0); pop(o, i < Math.min(3, nf) ? 1 : 0); });
    // the 4th token tries to enter a full bucket and is turned away (line 4)
    const x0 = lt(4) + 2.2; fly(tokens[3], [V(BX, 4.0, 0), V(BX, 2.6, 0), V(BX + 1.4, 3.6, 0)], (u - x0) / 1.4);
    fx("poof", V(BX + 1.4, 3.6, 0), u, x0 + 1.3, { size: 0.9 });
    // requests fly into the bucket's mouth; a 429 one bounces
    const T = (s) => 1.6 + s * 0.42;   // problem seconds → x on the time axis
    H.forEach(([s, t, code], i) => {
      const ok = code === 200; fly(reqs[i], ok ? [V(T(s), 0.6, 0.6), V(BX - 1.2, 2.8, 0.3), V(BX, 2.6, 0)] : [V(T(s), 0.6, 0.6), V(BX - 1.2, 2.8, 0.3), V(BX - 2.2, 3.6, 0.3)], (u - t) / 0.8);
      tint(reqs[i], ok ? C.amber : C.red, 1.1);
      ticks[i].position.set(T(s) + (i === 1 ? 0.22 : 0), 0.25, 0.6); pop(ticks[i], S(t - 0.2, t, u)); tint(ticks[i], ok ? C.teal : C.red, 0.6);
    });
    fx("spark", V(BX - 2.2, 3.6, 0.3), u, H[3][1] + 0.75, { pal: "fire", size: 0.8 });
    axis.userData.set(V(1.4, 0.05, 0.6), V(T(12), 0.05, 0.6)); setOpacity(axis, S(lt(1) - 0.2, lt(1) + 0.3, u));
    [0, 2, 10].forEach((s) => label(`t=${s}`, V(T(s), -0.4, 0.8), "small", S(lt(1), lt(1) + 0.5, u)));
    label("capacity 3", V(BX, 3.0, 0.2), "tag amber", S(0.8, 1.4, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.2, u)));
    label("+1 token / 10 s", V(BX + 1.9, 1.2, 0), "small amber", S(1.4, 2.0, u));
    label(`${Math.min(3, nf)} left`, V(BX, -0.5, 1.0), "num s", S(lt(1), lt(1) + 0.3, u));
    // results panel grows as the hits happen
    const rows = ["hit(k1, 0)  → [200, 2]", "hit(k1, 0)  → [200, 1]", "hit(k1, 1)  → [200, 0]", "hit(k1, 2)  → [429, 8]", "hit(k1, 10) → [200, 0]"];
    const shown = H.filter(([, t]) => u > t + 0.5).length;
    panel("RateLimiter(3, 10)\n" + rows.slice(0, Math.max(1, shown)).join("\n"), S(lt(1) - 0.2, lt(1) + 0.3, u) * (shown > 0 ? 1 : 0.4) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("next token at 10 → Retry-After 10 − 2 = 8", V(5.0, 4.2, 0), "tag red", S(lt(2) + 2.0, lt(2) + 2.5, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    // lazy refill formula (line 3)
    panel("on each hit:\n  k = floor((t − last) / interval)\n  tokens = min(capacity, tokens + k)\n  last += k × interval\n\nt=10: k = floor((10 − 0) / 10) = 1", S(lt(3) - 0.2, lt(3) + 0.4, u) * (1 - S(lt(4) - 0.4, lt(4), u)), "teal");
    fx("spawn", V(BX, 0.45, 0), u, lt(3) + 2.2, { pal: "holy", size: 0.9 });
    // full bucket (line 4)
    label("full: refill paused, last = now", V(BX, 4.3, 0), "tag teal", S(lt(4) + 1.4, lt(4) + 1.9, u));
    label("idle 1 h → still 3", V(5.0, 3.0, 0.3), "small", S(lt(4) + 1.0, lt(4) + 1.5, u));
    keyTag("Retry-After = last + interval − t", S(lt(2) + 3.4, lt(2) + 4.2, u), "amber");
  } };
})();

// 3 · Windows and keys: 100 at 0:59 + 100 at 1:00 = 200 in 2 s; sliding smooths it; which key; NAT shares an IP
const B3 = (() => {
  const g = new THREE.Group();
  const w1 = box(1, 0.08, 0.8, glow(C.blue, 0.6, 0.5), 0.02), w2 = box(1, 0.08, 0.8, glow(C.violet, 0.6, 0.5), 0.02), sl = box(1, 0.1, 0.9, glow(C.teal, 0.7, 0.5), 0.02); g.add(w1, w2, sl);
  const st1 = cell(C.amber, 0.5, 1, 0.5, 0.5), st2 = cell(C.amber, 0.5, 1, 0.5, 0.5); g.add(st1, st2);
  const axis = rod(C.grey, 0.025, 0.4); g.add(axis);
  const KX = [2.6, 5.8, 9.0], KC = [C.teal, C.violet, C.amber];
  const keys = KX.map((x, i) => { const b = glassBox(1.2, 1.5, 1.0, KC[i], 0.12); at(b, x, 0.75, 0); g.add(b); return b; });
  const laps = Array.from({ length: 12 }, () => { const c = cell(C.blue, 0.42, 0.3, 0.3, 0.4); g.add(c); return c; });
  const lp = Array.from({ length: 8 }, () => { const p = packet(C.amber, 0.2); g.add(p); return p; });
  return { group: g, update(u, lt) {
    CAM(u, 5.8);
    const A = 1 - S(lt(3) - 0.4, lt(3) + 0.2, u);
    const X = (s) => 1.0 + (s - 30) / 60 * 9.6;   // seconds since 0:00 → x (0:30 .. 1:30)
    axis.userData.set(V(X(30), 0.05, 0), V(X(90), 0.05, 0)); setOpacity(axis, S(0.6, 1.2, u) * A);
    w1.scale.x = X(60) - X(30) - 0.05; w1.position.set((X(30) + X(60)) / 2, 0.06, 0); w2.scale.x = X(90) - X(60) - 0.05; w2.position.set((X(60) + X(90)) / 2, 0.06, 0);
    setOpacity(w1, S(0.8, 1.4, u) * A); setOpacity(w2, S(0.8, 1.4, u) * A);
    label("window 0:00–1:00", V((X(30) + X(60)) / 2, -0.45, 0.4), "small blue", S(1.0, 1.6, u) * A);
    label("window 1:00–2:00", V((X(60) + X(90)) / 2, -0.45, 0.4), "small violet", S(1.0, 1.6, u) * A);
    label("0:59", V(X(59), -1.0, 0.4), "small", S(lt(1), lt(1) + 0.4, u) * A); label("1:00", V(X(60) + 0.5, -1.0, 0.4), "small", S(lt(1), lt(1) + 0.4, u) * A);
    const h1 = S(lt(1) + 0.6, lt(1) + 1.6, u) * 2.6, h2 = S(lt(1) + 2.6, lt(1) + 3.6, u) * 2.6;
    st1.scale.y = h1 + 0.001; st1.position.set(X(59), h1 / 2, 0); st2.scale.y = h2 + 0.001; st2.position.set(X(60) + 0.55, h2 / 2, 0);
    const smooth = S(lt(2) + 0.4, lt(2) + 1.4, u);
    tint(st2, colLerp(C.amber, C.red, smooth), 0.5); [st1, st2].forEach((s) => { setOpacity(s, A); s.visible = s.scale.y > 0.01 && A > 0.01; });
    label("100 ✓", V(X(59) - 0.2, h1 + 0.4, 0), "num s", S(lt(1) + 1.2, lt(1) + 1.6, u) * A);
    label(smooth > 0.5 ? "100 ✗ (429)" : "100 ✓", V(X(60) + 1.5, h2 + 0.4, 0), "num s " + (smooth > 0.5 ? "red" : ""), S(lt(1) + 3.2, lt(1) + 3.6, u) * A);
    label("200 in 2 s: double the limit", V(X(60), 3.9, 0), "tag red", S(lt(1) + 3.8, lt(1) + 4.3, u) * (1 - smooth) * A);
    fx("boom", V(X(60), 2.0, 0), u, lt(1) + 3.6, { pal: "fire", size: 1.0 });
    sl.scale.x = X(61) - X(30); sl.position.set((X(30) + X(61)) / 2, 0.18, 0.3);   // the 60 s ending at 1:01 (its start is off the left edge)
    setOpacity(sl, smooth * A);
    label("sliding: any 60 s holds ≤ 100", V(X(45), 1.0, 0.6), "tag teal", smooth * A);
    // keys (line 3): three bucket types; (line 4) one office behind NAT shares one IP bucket
    const k0 = lt(3), kA = S(k0 - 0.2, k0 + 0.4, u);
    keys.forEach((b, i) => { pop(b, S(k0 + 0.6 + i * 1.3, k0 + 1.0 + i * 1.3, u)); });
    [["API key sk_42", "customers"], ["user 1873", "abuse"], ["IP 203.0.113.7", "anonymous"]].forEach(([a, b], i) => {
      label(a, V(KX[i], 2.2, 0), "code", S(k0 + 0.8 + i * 1.3, k0 + 1.2 + i * 1.3, u)); label(b, V(KX[i], 2.85, 0), "small", S(k0 + 0.8 + i * 1.3, k0 + 1.2 + i * 1.3, u)); });
    const n0 = lt(4) + 0.2;
    laps.forEach((c, i) => { at(c, 6.4 + (i % 6) * 0.5, 0.15, 2.2 + Math.floor(i / 6) * 0.5); pop(c, S(n0 + i * 0.05, n0 + 0.3 + i * 0.05, u)); });
    lp.forEach((p, i) => { const dt = u - n0 - 1.0 - i * 0.22; fly(p, [V(7.6, 0.4, 2.4), V(9.0, 1.4, 0.2)], dt > 0 ? (dt % 1.76) / 0.8 : -1); });
    label("one office, one NAT → one IP", V(8.4, 3.2, 0.4), "tag red", S(n0 + 1.2, n0 + 1.7, u));
    fx("fire", V(9.0, 1.8, 0), u, n0 + 1.8, { until: lt(5), w: 1.0, size: 0.9 });
    keyTag("Fixed windows: up to 2× at the edge", S(lt(1) + 4.6, lt(1) + 5.4, u), "red");
  } };
})();

// 4 · Shared and atomic: 4 in-memory limiters = 400/min; one Redis counter; GET-then-SET race vs a Lua script; fail open/closed
const B4 = (() => {
  const g = new THREE.Group();
  const SX = [3.6, 5.4, 7.2, 9.0];
  const svs = SX.map((x) => { const s = server(C.glass, 1.0, 1.6, 1.0); at(s, x, 0, 0); g.add(s); return s; });
  const redis = dbCyl(C.red, 0.7, 1.2); at(redis, 7.6, 2.6, -1.6); g.add(redis);
  const pk = Array.from({ length: 8 }, () => { const p = packet(C.amber, 0.24); g.add(p); return p; });
  const ra = packet(C.amber, 0.3), rb = packet(C.amber, 0.3); g.add(ra, rb);
  return { group: g, update(u, lt) {
    CAM(u, 6.2, 1.8);
    const shared = S(lt(1) + 0.2, lt(1) + 1.0, u);
    setOpacity(redis, shared); pop(redis, shared);
    pk.forEach((p, i) => { const dt = u - 1.4 - i * 0.3; fly(p, [V(1.6, 1.0, 1.4), V(SX[i % 4], 1.0, 0.6)], dt > 0 && u < lt(1) ? (dt % 2.4) / 0.9 : -1); });
    SX.forEach((x, i) => label(shared > 0.5 ? "→ Redis" : "100/min", V(x, 2.2, 0), "small " + (shared > 0.5 ? "teal" : "amber"), S(0.8, 1.4, u) * (1 - S(lt(2) - 0.3, lt(2), u))));
    label("4 × 100 = 400 / min ✗", V(6.3, 3.6, 0), "tag red", S(lt(0) + 4.4, lt(0) + 5.0, u) * (1 - shared));
    label("user:42 → one counter", V(7.6, 4.2, -1.6), "tag teal", shared * (1 - S(lt(1) + 3.0, lt(1) + 3.5, u)));
    // the race (line 1, second half): two requests read tokens = 1, both write 0, both pass
    const r0 = lt(1) + 3.6, race = win(r0, lt(2) + 0.2, u, 0.3);
    const RP = V(7.6, 2.8, -1.0);
    fly(ra, [V(5.4, 1.4, 0.6), RP, V(5.4, 1.4, 0.6)], (u - r0) / 1.6); fly(rb, [V(9.0, 1.4, 0.6), RP, V(9.0, 1.4, 0.6)], (u - r0 - 0.15) / 1.6);
    label("A: GET tokens → 1", V(4.4, 3.2, 0), "code", race * S(r0 + 0.6, r0 + 0.9, u));
    label("B: GET tokens → 1", V(8.8, 3.2, 0), "code", race * S(r0 + 0.7, r0 + 1.0, u));
    label("both SET 0 · both pass ✗", V(7.6, 4.6, 0), "tag red", race * S(r0 + 1.8, r0 + 2.2, u));
    fx("boom", RP, u, r0 + 1.9, { pal: "fire", size: 0.9 });
    // atomic (line 2): one script does read-check-write; A passes, B gets 429
    const a0 = lt(2) + 0.2, aA = S(a0, a0 + 0.5, u) * (1 - S(lt(3) - 0.3, lt(3), u));
    panel("-- Lua: one atomic step\nlocal t = tonumber(redis.call('GET', K))\nif t > 0 then\n  redis.call('SET', K, t - 1)\n  return 1   -- 200\nend\nreturn 0     -- 429", aA, "teal");
    svs.forEach((s) => setOpacity(s, 1 - 0.85 * aA));
    label("A → 200 ✓", V(5.4, 3.2, 0), "tag teal", S(a0 + 2.0, a0 + 2.4, u) * aA);
    label("B → 429", V(9.0, 3.2, 0), "tag amber", S(a0 + 2.8, a0 + 3.2, u) * aA);
    // fail open / closed (line 3)
    const f0 = lt(3) + 0.2, down = S(f0 + 1.4, f0 + 1.8, u);
    tint(redis, colLerp(C.red, C.dim, down), 0.35);
    fx("boom", V(7.6, 3.2, -1.6), u, f0 + 1.4, { pal: "smoke", size: 1.0 });
    label("Redis down", V(7.6, 4.3, -1.6), "tag red", down * (1 - S(lt(4) - 0.3, lt(4), u)));
    label("fail open: allow all (risk: overload)", V(4.6, 3.6, 0.4), "small amber", S(f0 + 2.4, f0 + 2.9, u));
    label("fail closed: reject all (risk: outage)", V(9.8, 3.0, 0.4), "small red", S(f0 + 3.2, f0 + 3.7, u));
    label("/export: 5 / min   ·   /search: 100 / min", V(6.3, -0.6, 1.2), "code amber", S(f0 + 5.0, f0 + 5.5, u));
    keyTag("One counter, updated atomically", S(lt(2) + 3.4, lt(2) + 4.2, u), "teal");
  } };
})();

lessonRun({
  course: "Production", n: 5, title: "Rate limiting in practice", color: C.amber,
  takeaway: "A token bucket per key, 429 with Retry-After, and one shared atomic counter for the fleet.",
  beats: [
    { t: "The token bucket", scene: FILM[5] },
    { t: "Bucket math", scene: B2 },
    { t: "Windows and keys", scene: B3 },
    { t: "Shared and atomic", scene: B4 },
  ],
});
