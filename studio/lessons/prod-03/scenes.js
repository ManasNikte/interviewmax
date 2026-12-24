// Lesson video prod-03 · API integration. Beat 1 reuses the film's API-integration scene; beats 2-4 cover which failures
// to retry and when repeating is safe (the code problem), capped backoff with full jitter, and retry amplification.
import { THREE, C, S, win, V, clamp, mat, glow, box, at, setOpacity, pop, tint, colLerp, cell, server, packet, pad, label,
  screenLabel, keyTag, camKeys, fx, rod, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, paint, fly, arc } from "../../kits/prod/kit.js";

const CAM = (u, x = 4.6, y = 1.7) => camKeys(u, [[0, V(x, y + 4.7, 15.5), V(x, y, 0)]], 0.35);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · What to retry: transient vs permanent failures; safe methods and keys; Retry-After
const B2 = (() => {
  const g = new THREE.Group();
  const pv = server(C.amber, 1.3, 2.1, 1.3); at(pv, 9.6, 0, 0); g.add(pv); g.add(at(pad(2.2, 2.2), 9.6, 0, 0));
  const binR = cell(C.amber, 2.2, 0.35, 1.2, 0.4), binS = cell(C.red, 2.2, 0.35, 1.2, 0.4); at(binR, 2.6, 2.6, 0); at(binS, 2.6, 0.4, 0); g.add(binR, binS);
  const sorter = cell(C.violet, 0.5, 2.8, 0.5, 0.5); at(sorter, 6.0, 1.5, 0); g.add(sorter);
  const T = ["timeout", "408", "429", "500", "502", "503", "504"], P = ["400", "401", "404", "422"];
  const chips = [...T, ...P].map(() => { const p = packet(C.amber, 0.3); g.add(p); return p; });
  const charge = dbCyl(C.blue, 0.5, 0.9); at(charge, 9.6, 2.6, -0.6); g.add(charge);
  const post1 = packet(C.red, 0.34), post2 = packet(C.amber, 0.34), post3 = packet(C.amber, 0.34); g.add(post1, post2, post3);
  return { group: g, update(u, lt) {
    CAM(u, 5.6);
    const A01 = 1 - S(lt(2) - 0.4, lt(2) + 0.2, u);
    [binR, binS, sorter].forEach((o) => setOpacity(o, S(0.6, 1.2, u) * A01));
    const SRC = V(9.0, 1.2, 0.4), MID = V(6.0, 1.5, 0.5);
    const chip = (p, i, t0, good) => { fly(p, [SRC, MID, good ? V(2.6, 2.95, 0.2) : V(2.6, 0.75, 0.2)], (u - t0) / 1.2); tint(p, good ? C.amber : C.red, 1.1); };
    T.forEach((s, i) => { const t = lt(0) + 2.2 + i * 0.6; chip(chips[i], i, t, true); if (chips[i].visible) label(s, chips[i].position.clone().add(V(0, 0.45, 0)), "code amber", 1); });
    P.forEach((s, i) => { const t = lt(1) + 0.4 + i * 0.6; chip(chips[T.length + i], i, t, false); if (chips[T.length + i].visible) label(s, chips[T.length + i].position.clone().add(V(0, 0.45, 0)), "code red", 1); });
    label("retry ↻ (transient)", V(2.6, 3.4, 0), "tag amber", S(0.8, 1.4, u) * A01);
    label("stop ✗ (permanent)", V(2.6, -0.4, 0.6), "tag red", S(0.8, 1.4, u) * A01);
    label("same request → same answer", V(6.0, 3.6, 0), "small red", S(lt(1) + 2.6, lt(1) + 3.2, u) * A01);
    // safe methods (line 2)
    const m0 = lt(2), mA = S(m0, m0 + 0.6, u);
    panel("safe to repeat:\n  GET  HEAD  PUT  DELETE  OPTIONS\n  any request with an Idempotency-Key\n\nnot safe:\n  POST without a key", mA * (1 - S(lt(4) - 0.4, lt(4), u)), "teal");
    // keyless POST: a timeout after the charge (line 3) → stop; a 429 → nothing done → retry
    const CP = V(4.2, 1.2, 0.4), PP = V(9.0, 1.2, 0.4);
    const p0 = lt(3) + 0.2; fly(post1, [CP, PP], (u - p0) / 0.9);
    const charged = S(p0 + 0.9, p0 + 1.2, u); tint(charge, colLerp(C.blue, C.amber, charged), 0.5); setOpacity(charge, mA);
    label("POST /charge  (no key)", V(5.8, 2.4, 0.4), "code red", win(p0 - 0.3, p0 + 3.4, u, 0.3) * (1 - S(lt(4) - 0.4, lt(4), u)));
    label("card charged $20", V(9.6, 3.9, -0.6), "small amber", charged * (1 - S(lt(4) - 0.4, lt(4), u)));
    label("…timeout: did it go through? → stop", V(6.6, 0.1, 0.6), "tag red", S(p0 + 1.8, p0 + 2.3, u) * (1 - S(p0 + 4.6, p0 + 5.0, u)));
    const q0 = p0 + 5.0; fly(post2, [CP, PP.clone().add(V(-0.8, 0, 0))], (u - q0) / 0.7); fly(post3, [CP, PP], (u - q0 - 2.2) / 0.8);
    label("429 · rejected before any work", V(6.6, 0.1, 0.6), "tag amber", win(q0 + 0.6, lt(4) - 0.2, u, 0.3));
    fx("spark", PP.clone().add(V(-0.8, 0, 0)), u, q0 + 0.65, { pal: "fire", size: 0.8 });
    // Retry-After (line 4): wait 3 s, then the retry lands
    const r0 = lt(4) + 0.3, rA = S(r0 - 0.4, r0 + 0.2, u);
    label("429 · Retry-After: 3", V(6.6, 3.4, 0.2), "code amber", rA);
    const left = Math.max(0, 3 - Math.floor(clamp((u - r0 - 0.6) / 2.4) * 3));
    label(left > 0 ? `waiting… ${left}` : "retry now ✓", V(6.6, 2.6, 0.2), "num s " + (left > 0 ? "amber" : "teal"), rA);
    keyTag("Transient + safe (or keyed) → retry", S(lt(3) + 6.4, lt(3) + 7.2, u), "amber");
  } };
})();

// 3 · Backoff with jitter: ceilings min(cap, base·2^r), full jitter below them, waves vs spread
const B3 = (() => {
  const g = new THREE.Group();
  const H = 0.0016; // world units per ms of wait (2000 ms → 3.2)
  const CEIL = [100, 200, 400, 800, 1600, 2000];
  const bars = CEIL.map((c, i) => { const b = cell(C.blue, 0.7, 1, 0.5, 0.35); g.add(b); return b; });
  const ghost = cell(C.red, 0.7, 1, 0.5, 0.3); g.add(ghost);
  const capL = rod(C.red, 0.03, 0.9); g.add(capL);
  const mark = box(0.95, 0.08, 0.6, glow(C.teal, 1.2), 0.02); g.add(mark);
  const dots = Array.from({ length: 24 }, () => { const d = cell(C.amber, 0.22, 0.22, 0.22, 0.6); g.add(d); return d; });
  const axis = rod(C.grey, 0.02, 0.4); g.add(axis);
  return { group: g, update(u, lt) {
    CAM(u, 6.0, 1.9);
    const X = (i) => 3.6 + i * 1.05, A = 1 - S(lt(3) - 0.4, lt(3) + 0.2, u);
    bars.forEach((b, i) => { const k = S(lt(1) + 0.4 + i * 0.55, lt(1) + 0.8 + i * 0.55, u); const h = CEIL[i] * H * k + 0.001; b.scale.y = h; b.position.set(X(i), h / 2, 0); setOpacity(b, A); b.visible = k > 0.01 && A > 0.01; });
    // the uncapped 3200 would overshoot: shown as a ghost cut at the cap
    const gk = S(lt(1) + 3.6, lt(1) + 4.2, u); ghost.scale.y = 3200 * H * gk + 0.001; ghost.position.set(X(5), 3200 * H * gk / 2, -0.3); setOpacity(ghost, 0.35 * A * (1 - S(lt(1) + 4.8, lt(1) + 5.4, u))); ghost.visible = gk > 0.01;
    capL.userData.set(V(3.0, 2000 * H, 0.3), V(9.6, 2000 * H, 0.3)); setOpacity(capL, S(lt(0) + 2.0, lt(0) + 2.6, u) * A);
    CEIL.forEach((c, i) => label(String(c), V(X(i), c * H + 0.35, 0.3), "num s", S(lt(1) + 0.6 + i * 0.55, lt(1) + 1.0 + i * 0.55, u) * A));
    CEIL.forEach((c, i) => label(`r=${i}`, V(X(i), -0.35, 0.6), "small", S(lt(1) + 0.4, lt(1) + 1.0, u) * A));
    label("cap 2000 ms", V(10.4, 2000 * H, 0.3), "small red", S(lt(0) + 2.0, lt(0) + 2.6, u) * A);
    label("2^5 · 100 = 3200 → capped", V(X(5), 3200 * H * 0.9 + 0.5, -0.3), "small red", S(lt(1) + 4.0, lt(1) + 4.5, u) * (1 - S(lt(1) + 5.2, lt(1) + 5.8, u)) * A);
    panel("wait = floor(jitter × min(cap, base × 2^r))\nbase = 100 ms, cap = 2000 ms", S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - S(lt(2) - 0.4, lt(2), u)));
    // full jitter (line 2): a marker slides on the r=1 bar and lands at half its ceiling
    const j0 = lt(2) + 0.4, jk = clamp((u - j0) / 2.6);
    const y = 200 * H * (jk < 1 ? 0.5 + 0.45 * Math.sin(jk * 17) * (1 - jk) : 0.5);
    mark.position.set(X(1), y, 0.35); setOpacity(mark, win(j0 - 0.2, lt(3) - 0.2, u, 0.3) * A);
    panel("GET · outcomes [503, timeout, 200]\njitters [1, 0.5]\nretry 0: floor(1 × 100)   = 100\nretry 1: floor(0.5 × 200) = 100\n→ attempts 3, delays [100, 100]", S(lt(2), lt(2) + 0.6, u) * (1 - S(lt(3) - 0.4, lt(3), u)), "teal");
    label("anywhere in [0, ceiling]", V(X(1) + 1.6, -0.95, 0.6), "tag teal", S(j0 + 0.4, j0 + 0.9, u) * win(j0, lt(3) - 0.2, u, 0.3));
    fx("spark", V(X(1), 200 * H * 0.5, 0.4), u, j0 + 2.6, { pal: "teal", size: 0.8 });
    // waves (line 3): 24 retries on a time axis, first stacked (no jitter), then spread
    const w0 = lt(3) + 0.2, wA = S(w0, w0 + 0.5, u), spread = S(lt(3) + 4.6, lt(3) + 5.8, u);
    axis.userData.set(V(1.0, 0.2, 0.5), V(11.0, 0.2, 0.5)); setOpacity(axis, wA);
    dots.forEach((d, i) => { const wave = i % 3, row = Math.floor(i / 3);
      const x0 = 2.4 + wave * 3.0, y0 = 0.45 + row * 0.32;
      const h = (k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; const x1 = 1.6 + h(1) * 9.0, y1 = 0.45 + Math.floor(h(2) * 4) * 0.32;
      d.position.set(x0 + (x1 - x0) * spread, y0 + (y1 - y0) * spread, 0.5); pop(d, S(w0 + 0.3 + row * 0.1, w0 + 0.6 + row * 0.1, u)); tint(d, colLerp(C.red, C.teal, spread), 0.6); });
    label("no jitter: everyone retries at once", V(6.0, 3.6, 0.5), "tag red", wA * (1 - spread));
    label("full jitter: spread out ✓", V(6.0, 3.6, 0.5), "tag teal", spread);
    label("time →", V(10.6, -0.2, 0.5), "small", wA);
    [0, 1, 2].forEach((w) => fx("boom", V(2.4 + w * 3.0, 2.0, 0.5), u, w0 + 1.4 + w * 0.5, { pal: "fire", size: 0.8 }));
    keyTag("Cap first, then jitter", S(lt(2) + 3.6, lt(2) + 4.4, u), "teal");
  } };
})();

// 4 · Retries multiply: 3 × 3 = 9 calls at C; retry at one layer; deadline; circuit breaker
const B4 = (() => {
  const g = new THREE.Group();
  const S3 = [V(1.4, 0, 0), V(5.2, 0, 0), V(9.0, 0, 0)];
  const sv = S3.map((p, i) => { const s = service([C.teal, C.blue, C.red][i], { w: 1.3, h: 1.8, db: false }); s.position.copy(p); g.add(s); return s; });
  const pk = Array.from({ length: 12 }, () => { const p = packet(C.amber, 0.26); g.add(p); return p; });
  const brk = cell(C.teal, 0.5, 0.9, 0.5, 0.6); at(brk, 7.1, 1.0, 0); g.add(brk);
  const ff = Array.from({ length: 4 }, () => { const p = packet(C.amber, 0.26); g.add(p); return p; });
  const probe = packet(C.violet, 0.3); g.add(probe);
  return { group: g, update(u, lt) {
    CAM(u, 5.2);
    const heal = S(lt(3) + 6.0, lt(3) + 6.4, u); paint(sv[2], colLerp(C.red, C.teal, heal), 0.5);
    const P = (i, dy = 0) => V(S3[i].x, 1.0 + dy, 0.6);
    // line 0/1: you → B three times; each B attempt → C three times (9)
    const t0 = lt(0) + 2.0, A = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    let atC = 0;
    for (let a = 0; a < 3; a++) {
      const ta = t0 + a * 2.4; fly(pk[a], [P(0), P(1)], (u - ta) / 0.6); if (u > ta + 0.6) { /* reached B */ }
      for (let b = 0; b < 3; b++) { const tb = ta + 0.6 + b * 0.55; fly(pk[3 + a * 3 + b], [P(1), P(2)], (u - tb) / 0.45); if (u > tb + 0.45) atC++; }
    }
    pk.forEach((p) => { if (p.visible && A < 0.99) setOpacity(p, A); });
    label(`calls at C: ${atC}`, V(9.0, 3.1, 0), "num " + (atC >= 9 ? "red" : ""), S(t0, t0 + 0.4, u) * A);
    label("× 3", V(3.3, 1.9, 0.6), "tag amber", S(t0 + 0.2, t0 + 0.6, u) * A); label("× 3", V(7.1, 1.9, 0.6), "tag amber", S(t0 + 0.8, t0 + 1.2, u) * A);
    label("you", V(1.4, -0.5, 1.2), "small", S(0.6, 1.2, u)); label("B", V(5.2, -0.5, 1.2), "small", S(0.6, 1.2, u)); label(heal > 0.5 ? "C (back ✓)" : "C (down)", V(9.0, -0.5, 1.2), "small " + (heal > 0.5 ? "teal" : "red"), S(0.6, 1.2, u));
    label("3 layers × 3 tries = 27", V(5.2, 3.6, 0), "tag red", S(lt(1) + 4.4, lt(1) + 5.0, u) * A);
    fx("fire", V(9.0, 1.9, 0.6), u, t0 + 1.2, { until: lt(2), w: 1.2, size: 1.0 });
    // line 2: retry only at the edge; B fails fast; a deadline caps the whole call
    const f0 = lt(2) + 0.2, fA = S(f0, f0 + 0.5, u) * (1 - S(lt(3) - 0.3, lt(3), u));
    label("retry here only · max 3 · deadline 5 s", V(1.6, 3.1, 0), "tag teal", fA);
    label("B: no retries, fail fast", V(5.2, 3.1, 0), "small", fA);
    // line 3: circuit breaker between B and C: opens after failures, calls fail fast, a probe later closes it
    const c0 = lt(3) + 0.2, open = S(c0 + 1.0, c0 + 1.4, u) * (1 - S(c0 + 6.0, c0 + 6.4, u)), half = win(c0 + 4.6, c0 + 6.2, u, 0.2);
    pop(brk, S(c0 - 0.4, c0, u)); tint(brk, open > 0.5 ? (half > 0.5 ? C.amber : C.red) : C.teal, 0.7);
    ff.forEach((p, i) => { const t = c0 + 1.6 + i * 0.6; fly(p, [P(1), V(6.8, 1.0, 0.6)], (u - t) / 0.4); });
    fly(probe, [P(1), P(2)], (u - c0 - 5.0) / 0.8);
    label(open > 0.5 ? (half > 0.5 ? "half-open: one test call" : "breaker OPEN: fail fast") : "breaker closed", V(7.1, 2.4, 0.4), "tag " + (open > 0.5 ? (half > 0.5 ? "amber" : "red") : "teal"), S(c0, c0 + 0.4, u));
    [0, 1, 2, 3].forEach((i) => fx("spark", V(6.8, 1.0, 0.6), u, c0 + 2.0 + i * 0.6, { pal: "fire", size: 0.6, seed: i + 3 }));
    keyTag("Retry in one layer only", S(lt(2) + 3.6, lt(2) + 4.4, u), "red");
  } };
})();

lessonRun({
  course: "Production", n: 3, title: "API integration", color: C.amber,
  takeaway: "Timeouts always; retry only transient, safe or keyed calls, with capped jittered backoff.",
  beats: [
    { t: "Timeouts, retries, keys", scene: FILM[3] },
    { t: "What to retry", scene: B2 },
    { t: "Backoff with jitter", scene: B3 },
    { t: "Retries multiply", scene: B4 },
  ],
});
