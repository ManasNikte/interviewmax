// Lesson video micro-10 · Retries, timeouts, backoff. Beat 1 reuses the film's scene 10; beats 2-4 cover the capped
// full-jitter schedule with a budget (the code problem), retry storms + Retry-After, and idempotency keys + deadlines.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, clamp, glassBox, cell, box, mat, glow, at, pop, tint, colLerp, setOpacity, arrow, dbCyl, server, cyl,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, paint, fly, stream, pool, orb, link, gate, arc } from "../../kits/micro/kit.js";

// 2 · Capped exponential backoff with full jitter, and a retry budget
const B2 = (() => {
  const g = new THREE.Group();
  const RAW = [100, 200, 400, 800, 1600], CEIL = RAW.map((x) => Math.min(1000, x)), J = [0.5, 0.25, 1, 0.1, 0.9], WAIT = CEIL.map((c, i) => Math.floor(c * J[i]));
  const HX = (i) => 1.2 + i * 1.6, HK = 0.0032;                  // bar height per ms
  const ghost = RAW.map((r, i) => { const b = box(0.9, 1, 0.9, mat(C.glass, { op: 0.25 }), 0.03); g.add(b); return b; });
  const solid = WAIT.map((w, i) => { const b = box(0.7, 1, 0.7, mat(C.amber, { e: C.amber, ei: 0.6 }), 0.03); g.add(b); return b; });
  const capLine = box(8.4, 0.04, 1.2, glow(C.red, 0.9), 0); at(capLine, HX(2), 1000 * HK, 0); g.add(capLine);
  // budget strip: 1000 ms = 6 units
  const BK = 0.006, BX = 0.6;
  const segs = WAIT.map((w, i) => { const b = box(Math.max(0.02, w * BK) - 0.04, 0.3, 0.6, mat(i === 4 ? C.red : C.amber, { e: i === 4 ? C.red : C.amber, ei: 0.5 }), 0.03); g.add(b); return b; });
  const wall = box(0.08, 1.0, 1.0, glow(C.red, 0.9), 0); at(wall, BX + 1000 * BK, 0.5, 3.0); g.add(wall);
  return { group: g, update(u, lt) {
    const tc = lt(1) + 0.4, tj = lt(2) + 1.2, tb = lt(4) + 0.4;
    ghost.forEach((b, i) => { const k = S(tc + i * 0.8, tc + i * 0.8 + 0.5, u); const capk = i === 4 ? S(tc + 4.6, tc + 5.2, u) : 0;
      const h = Math.max(0.01, lerp(RAW[i], CEIL[i], capk) * HK * k); b.scale.set(1, h, 1); b.position.set(HX(i), h / 2, 0); b.visible = k > 0.01; });
    pop(capLine, S(tc + 3.8, tc + 4.4, u));
    solid.forEach((b, i) => { const k = S(tj + i * 0.9, tj + i * 0.9 + 0.6, u); const h = Math.max(0.01, WAIT[i] * HK * k); b.scale.set(1, h, 1); b.position.set(HX(i), h / 2, 0); b.visible = k > 0.01; });
    let x = BX; segs.forEach((b, i) => { const k = S(tb + 1.0 + i * 0.7, tb + 1.4 + i * 0.7, u); const L = WAIT[i] * BK; b.visible = k > 0.01 && !(i === 4 && u > tb + 5.0);
      b.scale.set(Math.max(0.01, k), 1, 1); b.position.set(x + (L * k) / 2, 0.15, 3.0); x += L; });
    pop(wall, S(tb, tb + 0.5, u));
    camKeys(u, [[0, V(4.4, 6.5, 13), V(4.4, 1.6, 0.6)], [lt(4), V(4.4, 7.5, 13.5), V(4.0, 1.0, 1.2), 2]], 0.5);
    label("base 100 · factor 2 · cap 1000", V(4.4, 5.4, 0), "code", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    RAW.forEach((r, i) => label(i === 4 && u > tc + 5.0 ? "1600 → 1000" : String(r), V(HX(i), Math.min(r, i === 4 && u > tc + 5.0 ? 1000 : r) * HK + 0.45, 0), "small", S(tc + i * 0.8 + 0.3, tc + i * 0.8 + 0.8, u) * (1 - S(tj - 0.4, tj, u))));
    label("cap 1000", V(HX(4) + 1.4, 1000 * HK + 0.2, 0), "small red", S(tc + 3.8, tc + 4.4, u));
    WAIT.forEach((w, i) => label(`×${J[i]} → ${w}`, V(HX(i), Math.max(w * HK, 0.2) + 0.45, 0.8), "code amber", S(tj + i * 0.9 + 0.4, tj + i * 0.9 + 0.9, u)));
    label("wait = floor(min(cap, base·2ⁱ) × jitter)", V(4.4, 5.4, 0), "code amber", S(lt(2) + 0.4, lt(2) + 1.0, u));
    label("cap first: 1000 × 0.9 = 900, not 1600 × 0.9 = 1440", V(4.4, 4.7, 0), "code teal", S(lt(3) + 0.2, lt(3) + 0.8, u));
    label("budget 1000 ms", V(BX + 1000 * BK, 1.3, 3.0), "tag red", S(tb, tb + 0.5, u));
    label("50 + 50 + 400 + 80 = 580 · +900 > 1000 → stop", V(4.0, -0.6, 4.2), "code teal", S(tb + 5.0, tb + 5.6, u));
    fx("poof", V(BX + 580 * BK + 450 * BK, 0.3, 3.0), u, tb + 4.9, { pal: "smoke", size: 1.0 });
    keyTag("Cap, then jitter, then check budget", S(tb + 5.8, tb + 6.6, u), "amber");
  } };
})();

// 3 · Retry storms: attempts multiply per layer (4 × 4 × 4 = 64); retry at one layer, under a budget; honour Retry-After
const B3 = (() => {
  const g = new THREE.Group();
  const X = [0.4, 3.2, 6.0, 8.8], NM = ["A", "B", "C", "D"];
  const sv = X.map((x, i) => { const s = service([C.teal, C.violet, C.amber, C.blue][i], { w: 1.0, h: 1.3, db: false }); at(s, x, 0, -1.4); g.add(s); return s; });
  const grids = [4, 16, 64].map((n, j) => { const side = Math.ceil(Math.sqrt(n)); const sz = j === 2 ? 0.17 : 0.22;
    return Array.from({ length: n }, (_, k) => { const c = cell(C.red, sz, sz, sz, 0.6); at(c, X[j + 1] - (side - 1) * sz * 0.6 + (k % side) * sz * 1.2, sz / 2, 0.8 + Math.floor(k / side) * sz * 1.2); g.add(c); return c; }); });
  const lim = server(C.glass, 1.0, 1.4, 1.0); at(lim, 8.8, 0, -1.4); g.add(lim);
  return { group: g, update(u, lt) {
    const A = 1 - S(lt(3) - 0.4, lt(3), u);
    sv.forEach((s, i) => pop(s, S(0.3 + i * 0.15, 0.8 + i * 0.15, u) * (i === 3 ? A : 1)));
    const t1 = lt(1) + 0.6, one = S(lt(2) + 0.4, lt(2) + 1.2, u);
    grids.forEach((gr, j) => gr.forEach((c, k) => { const show = S(t1 + j * 1.6 + k * 0.012, t1 + j * 1.6 + 0.3 + k * 0.012, u);
      const keep = j === 2 ? (k < 4 ? 1 : 1 - one) : j === 1 ? (k < 4 ? 1 : 1 - one) : 1;
      pop(c, show * keep * A); tint(c, colLerp(C.red, C.teal, one), 0.6); }));
    pop(lim, S(lt(3), lt(3) + 0.5, u));
    camKeys(u, [[0, V(4.6, 8.5, 12.5), V(4.6, 0.4, 0.2)]], 0.5);
    NM.forEach((n, i) => label(n, topOf(sv[i], 0.3), "tag", S(0.4 + i * 0.15, 0.9 + i * 0.15, u) * (i === 3 ? A : 1)));
    label("each caller: up to 4 attempts", V(4.6, 3.2, -1.4), "code", S(lt(0) + 2.6, lt(0) + 3.2, u) * (1 - S(lt(1) + 0.2, lt(1) + 0.6, u)));
    ["4", "4 × 4 = 16", "4 × 4 × 4 = 64"].forEach((s, j) => label(s, V(X[j + 1], 1.6, 3.0), "code red", S(t1 + j * 1.6 + 0.4, t1 + j * 1.6 + 0.9, u) * A * (1 - one)));
    label("retry only at A → D sees at most 4", V(4.6, 3.2, -1.4), "code teal", A * S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("retry budget: ≤ 10% of requests", V(4.6, -0.6, 2.8), "code teal", A * S(lt(2) + 3.0, lt(2) + 3.6, u));
    label("payment provider", topOf(lim, 0.3), "tag", S(lt(3), lt(3) + 0.5, u));
    const cd = Math.max(0, 30 - Math.floor((u - lt(3) - 2.4) * 5));
    label(u < lt(3) + 2.4 ? "429 · Retry-After: 30" : cd > 0 ? `waiting… ${cd} s` : "retry ✓", V(6.0, 3.0, -1.4), "code " + (cd > 0 ? "amber" : "teal"), S(lt(3) + 0.6, lt(3) + 1.2, u));
    fx("boom", V(8.8, 0.6, 1.4), u, t1 + 3.4, { size: 1.0 });
    keyTag("Attempts multiply per layer", S(t1 + 4.0, t1 + 4.8, u) * (1 - S(lt(3), lt(3) + 0.4, u)), "red");
    keyTag("Honour Retry-After", S(lt(3) + 4.0, lt(3) + 4.8, u), "amber");
  } };
})();

// 4 · Safe to retry: GET is idempotent; POST /charge needs an idempotency key; per-attempt timeouts inside one deadline
const B4 = (() => {
  const g = new THREE.Group();
  const cl = service(C.teal, { w: 1.1, h: 1.5, db: false }); at(cl, 0.6, 0, 0); g.add(cl);
  const prov = service(C.violet, { w: 1.4, h: 1.9 }); at(prov, 7.8, 0, 0); g.add(prov);
  const coins = [0, 1, 2].map(() => { const c = cyl(0.36, 0.1, glow(C.amber, 0.8)); g.add(c); return c; });
  const msgs = [0, 1, 2, 3, 4, 5].map(() => { const o = box(0.34, 0.24, 0.34, glow(C.amber, 1.0), 0.04); g.add(o); return o; });
  const keys = box(1.6, 0.5, 1.0, mat(C.violet, { e: C.violet, ei: 0.4 }), 0.04); at(keys, 7.8, 0.25, 2.0); g.add(keys);
  const bars = [0, 1, 2].map(() => { const b = box(1, 0.16, 0.3, glow(C.amber, 0.8), 0.02); g.add(b); return b; });
  const dl = box(1, 0.08, 0.5, glow(C.red, 0.7, 0.5), 0); g.add(dl);
  return { group: g, update(u, lt) {
    pop(cl, S(0.3, 0.8, u)); pop(prov, S(0.4, 0.9, u));
    const CP = mid(cl, 0.1), PP = mid(prov, 0.1);
    // GET twice: same answer
    const tg = lt(0) + 2.6; fly(msgs[0], [CP, PP, CP], (u - tg) / 1.6); fly(msgs[1], [CP, PP, CP], (u - tg - 1.8) / 1.6);
    // POST without key: charge, response lost, retry → second charge
    const tp = lt(1) + 0.6; fly(msgs[2], [CP, PP], (u - tp) / 0.9); fly(msgs[3], [PP, V(4.2, 1.0, 0)], (u - tp - 1.0) / 0.7); fly(msgs[4], [CP, PP], (u - tp - 2.4) / 0.9);
    // with key: retry hits the stored result
    const tk = lt(2) + 0.8; fly(msgs[5], [CP, PP, CP], (u - tk - 2.2) / 1.8);
    pop(keys, S(lt(2) + 0.4, lt(2) + 1.0, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    coins.forEach((c, i) => { const t = [tp + 0.9, tp + 3.3, tk + 1.0][i]; const end = i < 2 ? lt(2) - 0.2 : lt(3) - 0.2; at(c, 7.8 + (i === 1 ? 0.9 : 0) - (i === 2 ? 0 : 0), 0.05 + (i === 1 ? 0.12 : 0), -1.8); pop(c, S(t, t + 0.3, u) * (1 - S(end, end + 0.3, u))); tint(c, i === 1 ? C.red : C.amber, 0.8); });
    // deadline: three attempt timeouts with waits, inside one overall deadline
    const td = lt(3) + 0.4, BX = 0.4, K = 1.6;
    [[0, 1], [1.6, 1], [3.6, 1]].forEach(([s, w], i) => { const b = bars[i]; const k = S(td + i * 0.8, td + i * 0.8 + 0.4, u); b.scale.set(Math.max(0.01, w * K * k), 1, 1); b.position.set(BX + s * K + (w * K * k) / 2, 3.5, 0); b.visible = k > 0.01; });
    const kd = S(td + 2.6, td + 3.2, u); dl.scale.set(Math.max(0.01, 5.0 * K * kd), 1, 1); dl.position.set(BX + (5.0 * K * kd) / 2, 3.2, 0); dl.visible = kd > 0.01;
    camKeys(u, [[0, V(4.2, 8, 13), V(4.2, 0.8, 0.4)]], 0.5);
    label("client", topOf(cl, 0.3), "tag teal", S(0.4, 1.0, u));
    label("orders / payment provider", topOf(prov, 0.3), "tag violet", S(0.5, 1.0, u));
    label("GET /orders/42 ×2 → same result ✓", V(4.2, 3.4, 0), "code teal", win(tg + 0.4, lt(1) + 0.2, u, 0.3));
    label("POST /charge → charged · response lost", V(4.2, 3.4, 0), "code amber", win(tp + 0.6, tp + 2.4, u, 0.3));
    label("retry → charged twice ✗", V(4.2, 3.4, 0), "code red", win(tp + 2.4, lt(2) + 0.2, u, 0.3));
    label("Idempotency-Key: k-81", V(4.2, 3.4, 0), "code violet", win(lt(2) + 0.4, lt(3), u, 0.3));
    label("k-81 → charge #1 (stored)", V(9.8, 0.9, 2.0), "small violet", S(lt(2) + 0.8, lt(2) + 1.4, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("retry with k-81 → same answer, no new charge", V(4.2, -0.6, 2.4), "code teal", S(tk + 3.6, tk + 4.2, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    ["try 1", "try 2", "try 3"].forEach((s, i) => label(s + " · timeout", V(BX + [0.5, 2.1, 4.1][i] * K, 3.95, 0), "small amber", S(td + i * 0.8 + 0.3, td + i * 0.8 + 0.7, u)));
    label("overall deadline bounds attempts + waits", V(BX + 2.5 * K, 2.8, 0), "small red", S(td + 2.8, td + 3.4, u));
    fx("poof", V(4.2, 1.0, 0), u, tp + 1.6, { pal: "smoke", size: 0.9 });
    fx("boom", V(8.7, 0.6, -1.8), u, tp + 3.3, { size: 0.8 });
    keyTag("No key, no retry for POST", S(lt(2) + 5.2, lt(2) + 6.0, u), "violet");
  } };
})();

lessonRun({
  course: "Microservices", n: 10, title: "Retries, timeouts, backoff", color: C.amber,
  takeaway: "Timeout every call; cap, jitter and budget the waits; retry once per chain, with keys.",
  beats: [
    { t: "Retry, carefully", scene: FILM[10] },
    { t: "Backoff with full jitter", scene: B2 },
    { t: "Retry storms", scene: B3 },
    { t: "Safe to retry", scene: B4 },
  ],
});
