// Course kit for dsa: the helpers, dataset and the 20 concept scenes of the original film (SC[1..20], SC[0] intro,
// SC[21] recap), exported so each lesson video can reuse them. Generated from films/dsa/scenes.js; edit freely.
// Film 1 · DSA: 20 patterns. One scene per pattern; every scene is a pure function of (u = seconds into scene, lt = line starts).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, box, sph, at, glassBox, setOpacity, pop, tint, colLerp,
  rod, arrow, cell, label, screenLabel, keyTag, camKeys, orbit, cam, run, setSeed, rnd, fx } from "../../common/lib.js";

const SC = [];
const NAMES = ["Two pointers", "Sliding window", "Fast and slow pointers", "Prefix sums", "Hashing", "Binary search", "Merge intervals",
  "Cyclic sort", "Linked list reversal", "Monotonic stack", "Tree BFS", "Tree DFS", "Graph traversal", "Topological sort", "Union-Find",
  "Heap / top K", "K-way merge", "Backtracking", "Dynamic programming", "Greedy"];

// ---------- DSA helpers ----------
// an array of value cells along x, centred; returns { g, cells, pos(i), vals }
function makeArray(vals, o = {}) {
  const g = new THREE.Group(); const sp = o.sp ?? 1.3; const n = vals.length; const x0 = -(n - 1) * sp / 2;
  const cells = vals.map((v, i) => { const c = cell(o.color ?? C.blue, o.w ?? 1, o.h ?? 1, 1); at(c, x0 + i * sp, (o.h ?? 1) / 2, 0); g.add(c); return c; });
  const pos = (i) => V(x0 + i * sp, (o.h ?? 1) / 2, 0).add(g.position);
  return { g, cells, pos, vals, sp, x0 };
}
// a pointer: a cone pointing down, hovering above a cell
function pointer(color) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 16), glow(color, 1)); m.rotation.x = Math.PI; return m;
}
// which state is active at time u, and how far into the move to it: times[i] = when state i begins
function seq(u, times, dur = 0.7) {
  let i = 0; for (let j = 0; j < times.length; j++) if (u >= times[j]) i = j;
  return { i, k: u < times[0] ? 0 : S(times[i], times[i] + dur, u), prev: Math.max(0, i - 1) };
}
const evenly = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * (n === 1 ? 0 : i / (n - 1)));
function numLabel(arr, alpha = 1, cls = "num") { arr.vals.forEach((v, i) => label(String(v), arr.pos(i).add(V(0, 0, 0.52)), cls, alpha)); }
function idxLabel(arr, alpha = 1) { arr.vals.forEach((_, i) => label(String(i), arr.pos(i).add(V(0, -0.85, 0.5)), "small dim", alpha)); }
const BLUE = new THREE.Color(C.blue), DIMC = new THREE.Color(0x26323c);

// 0 · Intro: twenty blocks rise, one per pattern
SC[0] = (() => {
  const g = new THREE.Group(); const blocks = [];
  for (let i = 0; i < 20; i++) {
    const c = i % 5, r = Math.floor(i / 5);
    const b = cell([C.teal, C.violet, C.amber, C.blue][r], 1.5, 1.5, 1.5, 0.45); at(b, (c - 2) * 2.3, 0.75, (r - 1.5) * 2.3); g.add(b); blocks.push(b);
  }
  return { group: g, update(u, lt) {
    blocks.forEach((b, i) => { const k = S(0.4 + i * 0.18, 1.2 + i * 0.18, u); b.position.y = lerp(-1.2, 0.75, k) + Math.sin(u * 1.2 + i) * 0.06; pop(b, k); b.rotation.y = (1 - k) * 2; });
    camKeys(u, [[0, V(0, 9, 15), V(0, 0.5, 0)], [lt(1), V(9, 7, 12), V(0, 0.5, 0), 5], [lt(2), V(-6, 11, 11), V(0, 0, 0), 5]]);
    blocks.forEach((b, i) => label(String(i + 1), b.position.clone().add(V(0, 0.2, 0.8)), "num s", S(1 + i * 0.18, 1.6 + i * 0.18, u)));
    label("20 patterns", V(0, 3.6, -3.5), "big", S(lt(0) + 2, lt(0) + 3.5, u));
    label("cue  →  pattern  →  template", V(0, 2.6, -3.5), "tag teal", S(lt(1) + 1.5, lt(1) + 2.5, u));
  } };
})();

// 1 · Two pointers
SC[1] = (() => {
  const g = new THREE.Group(); const A = makeArray([1, 2, 4, 6, 8, 9, 11, 15]); g.add(A.g);
  const pl = pointer(C.teal), pr = pointer(C.amber); g.add(pl, pr);
  const ST = [[0, 7, "1 + 15 = 16  too big"], [0, 6, "1 + 11 = 12  too small"], [1, 6, "2 + 11 = 13  found"]];
  return { group: g, update(u, lt) {
    const T = [lt(1) + 2, lt(2) + 1.2, lt(2) + 3.8]; const { i, k, prev } = seq(u, T);
    const L = lerp(ST[prev][0], ST[i][0], k), R = lerp(ST[prev][1], ST[i][1], k);
    const vis = S(T[0] - 0.6, T[0], u);
    const pL = A.pos(0).lerp(A.pos(1), L), pR = A.pos(0).lerp(A.pos(1), R);
    at(pl, pL.x, 2.0 + Math.sin(u * 3) * 0.08, 0); at(pr, pR.x, 2.0 + Math.cos(u * 3) * 0.08, 0); pop(pl, vis); pop(pr, vis);
    const found = S(T[2] + 0.3, T[2] + 1, u);
    A.cells.forEach((c, j) => tint(c, colLerp(C.blue, C.teal, (j === 1 || j === 6) ? found : 0)));
    camKeys(u, [[0, V(0, 5.5, 13.5), V(0, 0.8, 0)], [lt(2), V(2, 6.5, 12), V(0, 1, 0), 3]]);
    numLabel(A, S(0.3, 1.2, u)); idxLabel(A, S(0.5, 1.4, u) * 0.8);
    label("sorted", V(0, -0.9, 1.6), "tag blue", S(lt(0) + 2.5, lt(0) + 3.5, u) * (1 - S(lt(1), lt(1) + 1, u)));
    label("target 13", V(0, 4.2, 0), "tag", S(lt(1), lt(1) + 1, u));
    label("L", V(pL.x, 2.9, 0), "teal", vis); label("R", V(pR.x, 2.9, 0), "amber", vis);
    label(ST[i][2], V(0, 3.3, 0), "code " + (i === 2 ? "teal" : i === 0 ? "red" : "amber"), vis);
    [1, 6].forEach((j) => fx("sparkle", A.pos(j).add(V(0, 0.7, 0)), u, T[2] + 0.4, { size: 0.8, seed: 11 + j }));   // 2 + 11 = 13: the pair is found
    keyTag("O(n) · one pass", S(lt(3) + 1.5, lt(3) + 2.5, u), "teal");
  } };
})();

// 2 · Sliding window
SC[2] = (() => {
  const g = new THREE.Group(); const word = "abcabcbb".split(""); const A = makeArray(word, { color: C.violet }); g.add(A.g);
  const wbox = glassBox(1, 1.5, 1.5, C.teal, 0.12); g.add(wbox);
  const WIN = [[0, 0], [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [5, 6], [7, 7]];
  return { group: g, update(u, lt) {
    const T = evenly(lt(1) + 0.8, lt(3) - 0.8, WIN.length); const { i, k, prev } = seq(u, T, 0.5);
    const L = lerp(WIN[prev][0], WIN[i][0], k), R = lerp(WIN[prev][1], WIN[i][1], k);
    const a = A.pos(0).lerp(A.pos(1), L).x - 0.65, b = A.pos(0).lerp(A.pos(1), R).x + 0.65;
    wbox.position.set((a + b) / 2, 0.5, 0); wbox.scale.set(b - a, 1, 1); setOpacity(wbox, S(T[0] - 0.5, T[0], u));
    const rep = i >= 3 && WIN[i][0] !== WIN[i - 1][0] ? 1 - S(T[i] + 0.6, T[i] + 1.2, u) : 0;
    A.cells.forEach((c, j) => { const inW = j >= WIN[i][0] && j <= WIN[i][1] && u >= T[0]; tint(c, j === WIN[i][1] && rep > 0.05 ? colLerp(C.violet, C.red, rep) : colLerp(C.violet, C.teal, inW ? 1 : 0)); });
    let best = 0; for (let j = 0; j <= i; j++) best = Math.max(best, WIN[j][1] - WIN[j][0] + 1);
    camKeys(u, [[0, V(0, 5.5, 13.5), V(0, 0.8, 0)], [lt(2), V(-2, 7, 12), V(0, 0.6, 0), 4]]);
    numLabel(A, S(0.3, 1.2, u));
    label(`window = ${WIN[i][1] - WIN[i][0] + 1}   best = ${best}`, V(0, 2.8, 0), "code", S(T[0], T[0] + 0.5, u));
    label("repeat! shrink left", V((a + b) / 2, -1.2, 1.4), "tag red", rep);
    label("grow →", V(b + 0.8, 1.7, 0), "small teal", win(lt(1) + 0.5, lt(2), u));
    keyTag("O(n)", S(lt(3) + 1, lt(3) + 2, u), "teal");
  } };
})();

// 3 · Fast and slow pointers
SC[3] = (() => {
  const g = new THREE.Group();
  const P = [V(-7, 0.6, 1.5), V(-4.3, 0.6, 1.5)];
  for (let j = 0; j < 4; j++) { const a = Math.PI + j * Math.PI / 2; P.push(V(0.8 + 2.6 + Math.cos(a) * 2.6, 0.6, Math.sin(a) * 2.6 + 1.5 - 0)); }
  const NXT = [1, 2, 3, 4, 5, 2];
  P.forEach((p, i) => { const n = sph(0.5, mat(C.blue, { e: C.blue, ei: 0.4 })); n.position.copy(p); g.add(n); });
  NXT.forEach((j, i) => { const a = arrow(C.grey, 0.04, 0.4); const d = P[j].clone().sub(P[i]).normalize(); a.userData.set(P[i].clone().add(d.clone().multiplyScalar(0.55)), P[j].clone().sub(d.multiplyScalar(0.55))); g.add(a); });
  const slow = sph(0.3, glow(C.teal, 1.2)), fast = sph(0.3, glow(C.amber, 1.2)); g.add(slow, fast);
  const SLOW = [0, 1, 2, 3, 4], FAST = [0, 1, 2, 3, 4, 5, 2, 3, 4];
  const along = (path, x) => { const i = Math.min(path.length - 2, Math.floor(x)); const k = ease(clamp(x - i)); return P[path[i]].clone().lerp(P[path[i + 1]], k); };
  return { group: g, update(u, lt) {
    const t0 = lt(1) + 1, dt = (lt(3) - 0.6 - t0) / 4; const x = clamp((u - t0) / dt, 0, 4);
    const ps = along(SLOW, x), pf = along(FAST, x * 2);
    slow.position.copy(ps).add(V(0, 0.85, 0)); fast.position.copy(pf).add(V(0, 0.85 + 0.35, 0));
    pop(slow, S(t0 - 0.6, t0, u)); pop(fast, S(t0 - 0.6, t0, u));
    const meet = S(t0 + 4 * dt, t0 + 4 * dt + 0.6, u);
    camKeys(u, [[0, V(-1.5, 10, 16), V(-1.5, 0.3, 1.2)], [lt(2), V(1.5, 11, 15), V(0.9, 0.3, 1.2), 4]]);
    P.forEach((p, i) => label(String(i + 1), p.clone().add(V(0, 0, 0.55)), "num s", S(0.3, 1.2, u)));
    label("slow · 1 step", slow.position.clone().add(V(0, 0.7, 0)), "small teal", S(t0, t0 + 0.6, u) * (1 - meet));
    label("fast · 2 steps", fast.position.clone().add(V(0, 0.7, 0)), "small amber", S(t0, t0 + 0.6, u) * (1 - meet));
    label("they meet: there's a loop", P[4].clone().add(V(0, 2.6, 0)), "tag teal", meet);
    fx("sparkle", P[4].clone().add(V(0, 1.1, 0)), u, t0 + 4 * dt, { size: 1.1 });   // fast laps slow: the loop is proven
    keyTag("O(n) time · O(1) space", S(lt(3) + 0.5, lt(3) + 1.5, u));
  } };
})();

// 4 · Prefix sums
SC[4] = (() => {
  const g = new THREE.Group(); const vals = [3, 1, 4, 1, 5, 9, 2]; const A = makeArray(vals, { sp: 1.5 }); A.g.position.z = 2.2; g.add(A.g);
  const Pf = [0]; vals.forEach((v) => Pf.push(Pf.at(-1) + v));
  const towers = Pf.map((p, i) => { const t = box(1, 1, 1, mat(C.violet, { e: C.violet, ei: 0.35 }), 0.06); g.add(t); return t; });
  const tx = (i) => -(Pf.length - 1) * 1.5 / 2 + i * 1.5 - 0.75;
  return { group: g, update(u, lt) {
    Pf.forEach((p, i) => { const k = S(lt(1) + 0.4 + i * 0.45, lt(1) + 1 + i * 0.45, u); const h = Math.max(0.06, p * 0.17 * k); const t = towers[i]; t.scale.set(1, h, 1); t.position.set(tx(i) + 0.75 - 0.75, h / 2, -1); });
    const q = S(lt(2), lt(2) + 1, u);
    towers.forEach((t, i) => tint(t, colLerp(C.violet, i === 6 ? C.teal : i === 2 ? C.amber : 0x2c3540, i === 6 || i === 2 ? q : q * 0.7)));
    A.cells.forEach((c, i) => tint(c, colLerp(C.blue, C.teal, i >= 2 && i <= 5 ? q : 0)));
    camKeys(u, [[0, V(0, 6, 15), V(0, 1, 0)], [lt(1), V(-3, 7.5, 14), V(0, 1.5, 0), 3], [lt(2), V(2, 6.5, 14), V(0, 1.5, 0), 3]]);
    numLabel(A, S(0.3, 1.2, u)); A.vals.forEach((_, i) => label(String(i), A.pos(i).add(V(0, -0.85, 0.5)), "small dim", S(0.5, 1.4, u)));
    Pf.forEach((p, i) => label(String(p), V(tx(i), p * 0.17 + 0.5, -1), "num s " + (q > 0.5 && (i === 6 || i === 2) ? "teal" : ""), S(lt(1) + 0.8 + i * 0.45, lt(1) + 1.3 + i * 0.45, u)));
    label("running total", V(-4.8, 2.3, -1), "tag violet", S(lt(1) + 1, lt(1) + 2, u));
    label("sum(2..5) = 23 − 4 = 19", V(0, 5.4, 0), "code teal", q);
    keyTag("O(n) build · O(1) per query", S(lt(3) + 0.8, lt(3) + 1.8, u));
  } };
})();

// 5 · Hashing (Two Sum)
SC[5] = (() => {
  const g = new THREE.Group(); const A = makeArray([2, 7, 11, 15], { sp: 1.5 }); A.g.position.set(-5.5, 0, 2.2); g.add(A.g);
  const slots = []; for (let i = 0; i < 8; i++) { const s = glassBox(1.1, 1.3, 1.1, C.glass, 0.08); at(s, 0.2 + i * 1.3, 0.65, -0.6); g.add(s); slots.push(s); }
  const sp = (i) => slots[i].position.clone();
  const item2 = cell(C.blue, 0.8, 0.8, 0.8); g.add(item2);
  const ray = rod(C.red, 0.05, 1); g.add(ray); const ray2 = rod(C.teal, 0.06, 1.2); g.add(ray2);
  return { group: g, update(u, lt) {
    slots.forEach((s, i) => setOpacity(s, S(lt(1) + i * 0.1, lt(1) + 0.6 + i * 0.1, u)));
    const ta = lt(2) + 1.4, tb = lt(3) + 0.2;
    // look for 7 at 2: miss, then insert 2 into slot 2
    const miss = win(ta, ta + 1.4, u); setOpacity(ray, miss); ray.userData.set(A.pos(0).add(V(0, 0.6, 0)), sp(7).add(V(0, 0.2, 0)));
    const fly = S(ta + 1.4, ta + 2.4, u); item2.position.copy(A.pos(0).add(V(0, 1.2 * Math.sin(fly * Math.PI), 0)).lerp(sp(2), fly)); pop(item2, S(ta + 1.3, ta + 1.5, u));
    const hit = S(tb + 0.4, tb + 1.2, u); setOpacity(ray2, hit); ray2.userData.set(A.pos(1).add(V(0, 0.6, 0)), sp(2).add(V(0, 0.3, 0)));
    tint(item2, colLerp(C.blue, C.teal, hit)); A.cells.forEach((c, i) => tint(c, colLerp(C.blue, C.teal, i < 2 ? hit : 0)));
    camKeys(u, [[0, V(0.5, 7.5, 17), V(0.6, 0.4, 0.5)], [lt(2), V(1.2, 8.5, 16.5), V(0.8, 0.3, 0.5), 3]]);
    numLabel(A, S(0.3, 1.2, u));
    slots.forEach((s, i) => label(String(i), s.position.clone().add(V(0, 1, 0)), "small dim", S(lt(1) + i * 0.1, lt(1) + 0.6 + i * 0.1, u)));
    label("hash(x) → slot · O(1) average", V(4.75, 2.6, -0.6), "tag violet", S(lt(1) + 0.8, lt(1) + 1.8, u));
    label("at 2: need 7?  no  → store 2", V(-5.5, 2.8, 2.2), "code red", win(ta, tb, u));
    label("2", item2.position.clone().add(V(0, 0, 0.45)), "num s", S(ta + 1.4, ta + 1.6, u));
    label("at 7: need 2?  yes  → pair found", V(-5.5, 2.8, 2.2), "code teal", S(tb, tb + 0.5, u));
    fx("spark", sp(2), u, ta + 2.35, { size: 0.8 });                                                    // 2 lands in its slot (a write)
    fx("zap", A.pos(1).add(V(0, 0.6, 0)), u, tb + 0.4, { to: sp(2).add(V(0, 0.3, 0)) });             // the O(1) lookup hits
    keyTag("O(n) time · O(n) space", S(lt(3) + 2.5, lt(3) + 3.5, u));
  } };
})();

// 6 · Binary search
SC[6] = (() => {
  const g = new THREE.Group(); const vals = [2, 5, 8, 12, 16, 23, 29, 33, 37, 41, 48, 55, 61, 70, 77, 90];
  const A = makeArray(vals, { sp: 1.05, w: 0.9 }); g.add(A.g);
  const ST = [[0, 15, 7], [8, 15, 11], [8, 10, 9], [8, 8, 8]];
  const mk = pointer(C.amber); g.add(mk);
  const lo = glassBox(1, 1.5, 1.4, C.teal, 0.06); g.add(lo);
  return { group: g, update(u, lt) {
    const T = [lt(1) + 0.8, lt(2) - 0.1, lt(2) + 1.3, lt(2) + 2.7]; const { i, k, prev } = seq(u, T, 0.6);
    const a = lerp(ST[prev][0], ST[i][0], k), b = lerp(ST[prev][1], ST[i][1], k), m = lerp(ST[prev][2], ST[i][2], k);
    const xa = A.pos(0).lerp(A.pos(1), a).x - 0.55, xb = A.pos(0).lerp(A.pos(1), b).x + 0.55;
    lo.position.set((xa + xb) / 2, 0.5, 0); lo.scale.set(xb - xa, 1, 1); setOpacity(lo, S(T[0] - 0.5, T[0], u));
    at(mk, A.pos(0).lerp(A.pos(1), m).x, 1.9 + Math.sin(u * 3) * 0.08, 0); pop(mk, S(T[0] - 0.5, T[0], u));
    const found = S(T[3] + 0.3, T[3] + 1, u);
    A.cells.forEach((c, j) => { const out = u >= T[0] && (j < ST[i][0] || j > ST[i][1]); tint(c, j === 8 ? colLerp(C.blue, C.teal, found) : colLerp(C.blue, 0x1e2830, out ? S(T[i], T[i] + 0.6, u) : 0)); });
    camKeys(u, [[0, V(0, 6, 15), V(0, 0.5, 0)], [lt(2), V(2.5, 5.5, 11.5), V(1.8, 0.8, 0), 3], [lt(3), V(0, 7, 15), V(0, 0.5, 0), 3]]);
    numLabel(A, S(0.3, 1.2, u), "num s");
    label("target 37", V(0, 3.8, 0), "tag", S(lt(1), lt(1) + 0.8, u));
    const mv = vals[ST[i][2]];
    label(i === 3 ? "37  found" : `mid ${mv} ${mv < 37 ? "< 37 → go right" : "> 37 → go left"}`, V(A.pos(0).lerp(A.pos(1), m).x, 2.9, 0), "code " + (i === 3 ? "teal" : "amber"), S(T[0], T[0] + 0.5, u));
    label(`looks: ${u >= T[0] ? i + 1 : 0}`, V(0, -1.1, 0.8), "code", S(T[0], T[0] + 0.5, u));
    keyTag("O(log n)", S(lt(3) + 1.5, lt(3) + 2.5, u), "teal");
    fx("sparkle", A.pos(8).add(V(0, 0.8, 0)), u, T[3] + 0.4);                                         // 37 found on the 4th look
  } };
})();

// 7 · Merge intervals
SC[7] = (() => {
  const g = new THREE.Group(); const IV = [[8, 10], [1, 3], [15, 18], [2, 6], [9, 12]];
  const sorted = IV.map((v, i) => i).sort((a, b) => IV[a][0] - IV[b][0]);
  const GROUP = { 1: 0, 3: 0, 0: 1, 4: 1, 2: 2 }; const MERGED = [[1, 6], [8, 12], [15, 18]];
  const X = (v) => (v - 9.5) * 0.8;
  const bars = IV.map(([s, e]) => { const b = box(1, 0.5, 0.8, mat(C.blue, { e: C.blue, ei: 0.4 }), 0.08); g.add(b); return b; });
  const mbars = MERGED.map(([s, e]) => { const b = box((e - s) * 0.8, 0.6, 0.9, mat(C.teal, { e: C.teal, ei: 0.55 }), 0.1); at(b, X((s + e) / 2), 0.3, 3.2); g.add(b); return b; });
  const axis = rod(C.grey, 0.02, 0.3); axis.userData.set(V(X(0), 0.02, 4.4), V(X(19), 0.02, 4.4)); g.add(axis);
  return { group: g, update(u, lt) {
    const so = S(lt(1) + 0.3, lt(1) + 1.6, u);
    IV.forEach(([s, e], i) => {
      const z0 = -3 + i * 1.2, z1 = -3 + sorted.indexOf(i) * 1.2;
      const tm = lt(2) + 0.6 + GROUP[i] * 1.3, mg = S(tm, tm + 0.8, u);
      const b = bars[i]; b.scale.set((e - s) * 0.8, 1, 1); b.position.set(X((s + e) / 2), 0.25 + mg * 0.4, lerp(lerp(z0, z1, so), 3.2, mg));
      setOpacity(b, 1 - S(tm + 0.7, tm + 1.1, u));
    });
    MERGED.forEach((m, j) => { const tm = lt(2) + 0.6 + j * 1.3; setOpacity(mbars[j], S(tm + 0.6, tm + 1.1, u)); });
    camKeys(u, [[0, V(0, 10, 14.5), V(0, 0, 0)], [lt(2), V(0, 9, 16), V(0, 0, 1.5), 3]]);
    IV.forEach(([s, e], i) => label(`[${s}, ${e}]`, bars[i].position.clone().add(V(0, 0.6, 0)), "small", S(0.4, 1.2, u) * (1 - S(lt(2) + 0.6 + GROUP[i] * 1.3, lt(2) + 1.3 + GROUP[i] * 1.3, u))));
    MERGED.forEach(([s, e], j) => label(`[${s}, ${e}]`, V(X((s + e) / 2), 1.1, 3.2), "code teal", S(lt(2) + 1.3 + j * 1.3, lt(2) + 1.8 + j * 1.3, u)));
    [0, 5, 10, 15].forEach((v) => label(String(v), V(X(v), 0, 4.9), "small dim", S(0.4, 1.2, u)));
    label("sorted by start", V(X(-2), 0.5, -1), "tag blue", win(lt(1) + 1, lt(2) + 0.5, u));
    keyTag("O(n log n)", S(lt(3) + 0.8, lt(3) + 1.8, u));
  } };
})();

// 8 · Cyclic sort
SC[8] = (() => {
  const g = new THREE.Group(); const sp = 1.7, x0 = -2 * sp;
  const homes = []; for (let i = 0; i < 5; i++) { const h = glassBox(1.3, 0.2, 1.3, C.glass, 0.1); at(h, x0 + i * sp, 0.05, 0); g.add(h); homes.push(h); }
  const vals = [3, 1, 5, 4, 2]; const cubes = vals.map((v) => { const c = cell(C.blue, 1, 1, 1); g.add(c); return c; });
  // the array after each swap; we track where each value sits
  const STATES = [[3, 1, 5, 4, 2], [5, 1, 3, 4, 2], [2, 1, 3, 4, 5], [1, 2, 3, 4, 5]];
  return { group: g, update(u, lt) {
    const T = [0, lt(2) + 0.3, lt(2) + 2, lt(2) + 3.7]; const { i, k, prev } = seq(u, T, 0.9);
    vals.forEach((v, j) => {
      const a = STATES[prev].indexOf(v), b = STATES[i].indexOf(v); const moving = a !== b;
      const x = lerp(x0 + a * sp, x0 + b * sp, k); const y = 0.65 + (moving ? Math.sin(k * Math.PI) * 1.6 : 0);
      cubes[j].position.set(x, y, moving ? Math.sin(k * Math.PI) * (a < b ? 1 : -1) : 0);
      tint(cubes[j], colLerp(C.blue, C.teal, STATES[i].indexOf(v) === v - 1 ? S(T[i] + 0.8, T[i] + 1.2, u) : 0));
    });
    camKeys(u, [[0, V(0, 6, 12), V(0, 0.6, 0)], [lt(2), V(1.5, 7, 11), V(0, 0.8, 0), 3]]);
    vals.forEach((v, j) => label(String(v), cubes[j].position.clone().add(V(0, 0, 0.52)), "num", S(0.3, 1.2, u)));
    homes.forEach((h, j) => label(`index ${j} · home of ${j + 1}`, h.position.clone().add(V(0, -0.6, 0.9)), "small dim", S(lt(1), lt(1) + 1, u)));
    label("value v lives at index v − 1", V(0, 3.4, 0), "tag violet", S(lt(1) + 1, lt(1) + 2, u));
    label("a seat without its number → missing or duplicate", V(0, 3.4, 0), "tag amber", 0);
    keyTag("O(n) · O(1) space", S(lt(3) + 1.5, lt(3) + 2.5, u), "teal");
  } };
})();

// 9 · Reverse a linked list
SC[9] = (() => {
  const g = new THREE.Group(); const N = 5, sp = 2.6, x0 = -2 * sp;
  const nodes = []; for (let i = 0; i < N; i++) { const n = sph(0.55, mat(C.blue, { e: C.blue, ei: 0.4 })); at(n, x0 + i * sp, 0.8, 0); g.add(n); nodes.push(n); }
  const fwd = [], back = [];
  for (let i = 0; i < N - 1; i++) { const a = arrow(C.grey, 0.05, 0.5); a.userData.set(V(x0 + i * sp + 0.65, 0.8, 0), V(x0 + (i + 1) * sp - 0.65, 0.8, 0)); g.add(a); fwd.push(a); }
  for (let i = 0; i < N; i++) { const a = arrow(C.teal, 0.055, 0.9); const from = V(x0 + i * sp - 0.3, 1.3, 0); const to = i === 0 ? V(x0 - 1.8, 1.3, 0) : V(x0 + (i - 1) * sp + 0.3, 1.3, 0); a.userData.set(from, to); g.add(a); back.push(a); }
  const pP = pointer(C.violet), pC = pointer(C.amber), pN = pointer(C.grey); g.add(pP, pC, pN);
  return { group: g, update(u, lt) {
    const t0 = lt(2) - 0.3, dt = (lt(3) - 0.4 - t0) / N; const x = clamp((u - t0) / dt, 0, N);
    const done = (i) => S(t0 + (i + 0.5) * dt, t0 + (i + 0.9) * dt, u);
    fwd.forEach((a, i) => setOpacity(a, 1 - done(i)));
    back.forEach((a, i) => setOpacity(a, done(i)));
    nodes.forEach((n, i) => tint(n, colLerp(C.blue, C.teal, done(i))));
    const vis = S(lt(1), lt(1) + 0.8, u); const cx = x0 + Math.min(x, N) * sp;
    at(pC, cx, 2.6, 0); at(pP, cx - sp, 2.6, 0); at(pN, cx + sp, 2.6, 0);
    pop(pC, vis * (x < N ? 1 : 0)); pop(pP, vis); pop(pN, vis * (x < N - 1 ? 1 : 0));
    camKeys(u, [[0, V(0, 6, 15), V(0, 0.8, 0)], [lt(2), V(-2, 7, 13), V(0, 1, 0), 3]]);
    nodes.forEach((n, i) => label(String(i + 1), n.position.clone().add(V(0, 0, 0.6)), "num s", S(0.3, 1.2, u)));
    label("null", V(x0 - 2.3, 1.3, 0), "small dim", S(t0, t0 + 0.5, u));
    label("prev", V(cx - sp, 3.4, 0), "small violet", vis); label("curr", V(cx, 3.4, 0), "small amber", vis * (x < N ? 1 : 0)); label("next", V(cx + sp, 3.4, 0), "small", vis * (x < N - 1 ? 1 : 0));
    label("next = curr.next · curr.next = prev · prev = curr · curr = next", V(0, -1.2, 2), "code", S(lt(2), lt(2) + 1, u));
    keyTag("O(n) time · O(1) space", S(lt(3) + 0.5, lt(3) + 1.5, u), "teal");
  } };
})();

// 10 · Monotonic stack (daily temperatures)
SC[10] = (() => {
  const g = new THREE.Group(); const T = [73, 74, 75, 71, 69, 72, 76, 73]; const sp = 1.35, x0 = -7.5;
  const bars = T.map((t, i) => { const h = (t - 66) * 0.38; const b = box(1, h, 1, mat(C.blue, { e: C.blue, ei: 0.35 }), 0.06); at(b, x0 + i * sp, h / 2, 0); g.add(b); return b; });
  const STK = [[0], [1], [2], [2, 3], [2, 3, 4], [2, 5], [6], [6, 7]];
  const ANS = [1, 1, 4, 2, 1, 1, null, null]; const RES = [1, 2, 5, 5, 5, 6, 6, 6]; // the day each is answered (index of i)
  const stackCubes = T.map(() => { const c = cell(C.violet, 1.2, 0.7, 1.2); g.add(c); return c; });
  const tube = glassBox(1.6, 3.3, 1.6, C.violet, 0.06); at(tube, 4.6, 1.65, 0); g.add(tube);
  const cur = pointer(C.amber); g.add(cur);
  return { group: g, update(u, lt) {
    const times = evenly(lt(1) + 0.6, lt(3) - 0.4, T.length); const { i, k } = seq(u, times, 0.5);
    const started = u >= times[0];
    T.forEach((t, j) => {
      const c = stackCubes[j]; const inNow = started && STK[i].includes(j); const pos = STK[i].indexOf(j);
      const resolved = started && ANS[j] !== null && RES[j] <= i;
      if (inNow) { at(c, 4.6, 0.45 + pos * 0.8, 0); pop(c, j === i ? k : 1); }
      else { pop(c, resolved && RES[j] === i ? 1 - k : 0); at(c, 4.6, 0.45 + 2 * 0.8, 0); }
      tint(bars[j], colLerp(C.blue, C.teal, resolved ? 1 : 0));
    });
    at(cur, x0 + i * sp, (T[i] - 66) * 0.38 + 0.9, 0); pop(cur, started ? 1 : 0);
    camKeys(u, [[0, V(-1, 6, 15), V(-1, 1.6, 0)], [lt(2), V(1, 6.5, 14), V(-0.5, 1.8, 0), 3]]);
    T.forEach((t, j) => label(String(t), V(x0 + j * sp, (t - 66) * 0.38 + 0.4, 0.55), "small", S(0.3, 1.2, u)));
    T.forEach((t, j) => { const resolved = started && ANS[j] !== null && RES[j] <= i; label(resolved ? `+${ANS[j]}` : "", V(x0 + j * sp, -0.5, 0.7), "num s teal", resolved ? 1 : 0); });
    T.forEach((t, j) => { if (started && STK[i].includes(j)) label(`day ${j}`, V(4.6, 0.45 + STK[i].indexOf(j) * 0.8, 0.7), "small", 1); });
    label("stack: days still waiting", V(4.6, 4.0, 0), "tag violet", S(lt(2), lt(2) + 1, u));
    keyTag("O(n): push once, pop once", S(lt(3) + 1, lt(3) + 2, u), "teal");
    fx("poof", V(4.6, 2.05, 0), u, times[6], { size: 1.2 });                                          // 76 arrives: days 2 and 5 pop off
  } };
})();

// shared tree layout for BFS and DFS
const TREE = [V(0, 5.2, 0), V(-3.2, 3.4, 0), V(3.2, 3.4, 0), V(-4.8, 1.5, 0), V(-1.6, 1.5, 0), V(1.6, 1.5, 0), V(4.8, 1.5, 0)];
const PARENT = [-1, 0, 0, 1, 1, 2, 2];
function makeTree(g) {
  const ns = TREE.map((p) => { const n = sph(0.55, mat(C.blue, { e: C.blue, ei: 0.4 })); n.position.copy(p); g.add(n); return n; });
  PARENT.forEach((p, i) => { if (p >= 0) { const r = rod(C.grey, 0.04, 0.3); r.userData.set(TREE[p], TREE[i]); g.add(r); } });
  return ns;
}

// 11 · Tree BFS
SC[11] = (() => {
  const g = new THREE.Group(); const ns = makeTree(g);
  const Q = [[0], [1, 2], [2, 3, 4], [3, 4, 5, 6], [4, 5, 6], [5, 6], [6], []];
  const qc = TREE.map(() => { const c = cell(C.amber, 0.9, 0.9, 0.9); g.add(c); return c; });
  const LVL = [0, 1, 1, 2, 2, 2, 2]; const LC = [C.teal, C.violet, C.amber];
  return { group: g, update(u, lt) {
    const times = evenly(lt(1) + 0.8, lt(3) - 0.3, Q.length); const { i, k } = seq(u, times, 0.5); const started = u >= times[0];
    TREE.forEach((p, j) => {
      const inQ = started && Q[i].includes(j); const pos = Q[i].indexOf(j);
      at(qc[j], -3 + pos * 1.2, 0.45, 4); pop(qc[j], inQ ? 1 : 0);
      const visited = started && i > 0 && j < i; tint(ns[j], colLerp(C.blue, LC[LVL[j]], visited ? 1 : 0));
    });
    camKeys(u, [[0, V(0, 6.5, 17.5), V(0, 2.2, 1.3)], [lt(2), V(4, 7.5, 17), V(0, 2.1, 1.3), 4]]);
    ns.forEach((n, j) => label(String(j + 1), n.position.clone().add(V(0, 0, 0.6)), "num s", S(0.3, 1.2, u)));
    TREE.forEach((p, j) => { if (started && Q[i].includes(j)) label(String(j + 1), V(-3 + Q[i].indexOf(j) * 1.2, 0.45, 4.5), "num s", 1); });
    label("queue  →", V(-5.2, 0.5, 4), "small amber", S(lt(1), lt(1) + 1, u));
    ["level 0", "level 1", "level 2"].forEach((s, j) => label(s, V(-6.9, [5.2, 3.4, 1.5][j], 0), "small " + ["teal", "violet", "amber"][j], S(lt(2) + j * 1.2, lt(2) + j * 1.2 + 0.8, u)));
    keyTag("O(n)", S(lt(3) + 0.8, lt(3) + 1.8, u), "teal");
  } };
})();

// 12 · Tree DFS
SC[12] = (() => {
  const g = new THREE.Group(); const ns = makeTree(g);
  const PATH = [0, 1, 3, 1, 4, 1, 0, 2, 5, 2, 6, 2, 0];
  const tok = sph(0.28, glow(C.amber, 1.3)); g.add(tok);
  return { group: g, update(u, lt) {
    const t0 = lt(1) + 0.2, t1 = lt(2) - 0.3; const x = clamp((u - t0) / (t1 - t0), 0, 1) * (PATH.length - 1);
    const a = Math.min(PATH.length - 2, Math.floor(x)); const k = ease(x - a);
    tok.position.copy(TREE[PATH[a]].clone().lerp(TREE[PATH[a + 1]], k)).add(V(0, 0.85, 0)); pop(tok, S(t0 - 0.5, t0, u));
    const seen = new Set(PATH.slice(0, Math.round(x) + 1)); if (u < t0) seen.clear();
    ns.forEach((n, j) => tint(n, colLerp(C.blue, C.teal, seen.has(j) ? 1 : 0)));
    camKeys(u, [[0, V(0, 6, 16), V(0, 2.8, 0)], [lt(2), V(-5, 5, 15), V(2.5, 2.8, 0), 4]]);
    ns.forEach((n, j) => label(String(j + 1), n.position.clone().add(V(0, 0, 0.6)), "num s", S(0.3, 1.2, u)));
    screenLabel("pre    1 2 4 5 3 6 7\nin     4 2 5 1 6 3 7\npost   4 5 2 6 7 3 1", 1380, 330, "panel", S(lt(2), lt(2) + 1, u));
    label("go deep, then backtrack", V(0, 7, 0), "tag amber", win(lt(1), lt(2), u));
    keyTag("O(n) time · O(height) stack", S(lt(3) + 1, lt(3) + 2, u), "teal");
  } };
})();

// 13 · Graph traversal: islands
SC[13] = (() => {
  const g = new THREE.Group();
  const M = ["110000", "110010", "000110", "000000", "011000", "001000"];
  const ISL = [[[0, 0], [0, 1], [1, 0], [1, 1]], [[1, 4], [2, 4], [2, 3]], [[4, 1], [4, 2], [5, 2]]]; // BFS order from the scan's first hit
  const D = [[0, 1, 1, 2], [0, 1, 2], [0, 1, 2]]; const IC = [C.teal, C.violet, C.amber];
  const tiles = {};
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const land = M[r][c] === "1"; const t = box(1.3, land ? 0.7 : 0.15, 1.3, mat(land ? 0x5c6a74 : 0x1d4f73, { e: land ? 0 : 0x1d4f73, ei: 0.3 }), 0.06);
    at(t, (c - 2.5) * 1.45, land ? 0.35 : 0.07, (r - 2.5) * 1.45); g.add(t); tiles[`${r},${c}`] = t;
  }
  const scan = glassBox(1.45, 1.3, 1.45, C.white, 0.08); g.add(scan);
  return { group: g, update(u, lt) {
    const starts = [lt(1) + 1.6, lt(2) + 0.4, lt(2) + 2.8];
    ISL.forEach((isl, j) => isl.forEach(([r, c], q) => { const k = S(starts[j] + D[j][q] * 0.5, starts[j] + D[j][q] * 0.5 + 0.4, u); tint(tiles[`${r},${c}`], colLerp(0x5c6a74, IC[j], k), 0.2 + 0.5 * k); tiles[`${r},${c}`].position.y = 0.35 + 0.25 * Math.sin(k * Math.PI); }));
    // the scanner walks row by row, pausing at each new island
    const firsts = [[0, 0], [1, 4], [4, 1]]; const sTimes = [lt(1) + 0.6, ...starts.slice(1).map((s) => s - 0.8), lt(3)];
    let sr = 0, sc = 0; const idx = (r, c) => r * 6 + c;
    for (let j = 0; j < 3; j++) { const a = idx(...firsts[j]), b = j < 2 ? idx(...firsts[j + 1]) : 35; const k = clamp((u - (starts[j] + 1.2)) / ((j < 2 ? starts[j + 1] : lt(3) + 1) - starts[j] - 1.4)); const cur = Math.round(lerp(a, b, k)); if (u >= sTimes[j]) { sr = Math.floor(cur / 6); sc = cur % 6; } }
    at(scan, (sc - 2.5) * 1.45, 0.65, (sr - 2.5) * 1.45); setOpacity(scan, S(lt(1) + 0.4, lt(1) + 1, u) * (1 - S(lt(3) + 1, lt(3) + 1.6, u)));
    const count = starts.filter((s) => u >= s).length;
    camKeys(u, [[0, V(0, 13, 10), V(0, 0, 0)], [lt(2), V(5, 12, 9), V(0, 0, 0), 4]]);
    screenLabel(`islands: ${count}`, 960, 150, "code cx", S(lt(1), lt(1) + 1, u));
    label("mark visited", V(-2.9, 1.6, -2.9), "small teal", win(starts[0] + 1, lt(2) + 2, u));
    keyTag("O(V + E)", S(lt(3) + 1.5, lt(3) + 2.5, u), "teal");
    fx("ring", V(-2.9, 0.75, -2.9), u, starts[0], { flat: 0.45, size: 1.1 });                       // the search floods the first island
  } };
})();

// 14 · Topological sort
SC[14] = (() => {
  const g = new THREE.Group(); const NM = ["A", "B", "C", "D", "E", "F"];
  const P = [V(-6, 0.7, -2), V(-6, 0.7, 2), V(-2, 0.7, -2), V(-2, 0.7, 2), V(2, 0.7, 0), V(6, 0.7, 0)];
  const E = [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5]];
  const ns = P.map((p) => { const n = cell(C.blue, 1.1, 1.1, 1.1); n.position.copy(p); g.add(n); return n; });
  const ar = E.map(([a, b]) => { const x = arrow(C.grey, 0.05, 0.5); const d = P[b].clone().sub(P[a]).normalize(); x.userData.set(P[a].clone().add(d.clone().multiplyScalar(0.75)), P[b].clone().sub(d.multiplyScalar(0.8))); g.add(x); return x; });
  return { group: g, update(u, lt) {
    const times = evenly(lt(2) + 0.2, lt(3) - 0.4, 6); // node j taken at times[j] (order A B C D E F)
    const taken = (j) => S(times[j], times[j] + 0.8, u);
    ns.forEach((n, j) => { const k = taken(j); n.position.copy(P[j].clone().lerp(V(-5 + j * 2, 0.7, 6), k)); n.position.y += Math.sin(k * Math.PI) * 1.5; tint(n, colLerp(C.blue, C.teal, k)); });
    ar.forEach((x, i) => setOpacity(x, 1 - taken(E[i][0])));
    camKeys(u, [[0, V(0, 11, 14), V(0, 0, 0.5)], [lt(2), V(0, 14, 18), V(0, 0, 2.2), 3]]);
    ns.forEach((n, j) => label(NM[j], n.position.clone().add(V(0, 0, 0.6)), "num s", S(0.3, 1.2, u)));
    const indeg = (j) => E.filter(([a, b]) => b === j && u < times[a] + 0.5).length;
    ns.forEach((n, j) => label(`in ${indeg(j)}`, n.position.clone().add(V(0, 1.1, 0)), "small " + (indeg(j) === 0 ? "teal" : "amber"), S(lt(1), lt(1) + 1, u) * (1 - taken(j))));
    label("order:", V(-7.2, 0.7, 6), "small", S(times[0], times[0] + 0.5, u));
    keyTag("O(V + E) · leftovers = cycle", S(lt(3) + 1.5, lt(3) + 2.5, u), "teal");
  } };
})();

// 15 · Union-Find
SC[15] = (() => {
  const g = new THREE.Group(); const COL = [C.teal, C.blue, C.violet, C.pink, C.amber, C.green];
  // node positions at each stage (x, y), and parent at each stage
  const POS = [
    [[-5, 2], [-3, 2], [-1, 2], [1, 2], [3, 2], [5, 2]],
    [[-4, 3.6], [-4, 1.6], [-1, 2], [1, 2], [3, 2], [5, 2]],
    [[-4, 3.6], [-4, 1.6], [0, 3.6], [0, 1.6], [3, 2], [5, 2]],
    [[-4, 3.6], [-4, 1.6], [0, 3.6], [0, 1.6], [4, 3.6], [4, 1.6]],
    [[-2, 5], [-3.5, 3.2], [-0.5, 3.2], [-0.5, 1.4], [4, 3.6], [4, 1.6]],
    [[-2, 5], [-3.5, 3.2], [-0.5, 3.2], [1, 3.2], [4, 3.6], [4, 1.6]],
  ];
  const PAR = [[0, 1, 2, 3, 4, 5], [0, 0, 2, 3, 4, 5], [0, 0, 2, 2, 4, 5], [0, 0, 2, 2, 4, 4], [0, 0, 0, 2, 4, 4], [0, 0, 0, 0, 4, 4]];
  const ROOT = [[0, 1, 2, 3, 4, 5], [0, 0, 2, 3, 4, 5], [0, 0, 2, 2, 4, 5], [0, 0, 2, 2, 4, 4], [0, 0, 0, 0, 4, 4], [0, 0, 0, 0, 4, 4]];
  const ns = POS[0].map(() => { const n = sph(0.5, mat(C.blue, { e: C.blue, ei: 0.5 })); g.add(n); return n; });
  const rods = ns.map(() => { const r = rod(C.grey, 0.045, 0.5); g.add(r); return r; });
  return { group: g, update(u, lt) {
    const T = [0, lt(1) + 1.2, lt(1) + 2.4, lt(1) + 3.6, lt(2) + 0.3, lt(2) + 2.6]; const { i, k, prev } = seq(u, T, 0.9);
    const p = (j) => V(lerp(POS[prev][j][0], POS[i][j][0], k), lerp(POS[prev][j][1], POS[i][j][1], k), 0);
    ns.forEach((n, j) => { n.position.copy(p(j)); tint(n, colLerp(COL[ROOT[prev][j]], COL[ROOT[i][j]], k)); });
    rods.forEach((r, j) => { const pa = PAR[i][j]; if (pa === j) { r.visible = false; return; } r.visible = true; r.userData.set(p(j), p(pa)); tint(r, i === 5 && j === 3 ? colLerp(C.grey, C.amber, 1) : new THREE.Color(C.grey)); });
    camKeys(u, [[0, V(0, 4, 15), V(0, 2.6, 0)], [lt(2), V(-2, 5, 13), V(-0.5, 3, 0), 3]]);
    ns.forEach((n, j) => label(String(j), n.position.clone().add(V(0, 0, 0.55)), "num s", S(0.3, 1.2, u)));
    const ev = ["", "union(0, 1)", "union(2, 3)", "union(4, 5)", "union(1, 3): roots 0 and 2 join", "find(3): path compressed"];
    label(ev[i], V(0, 6.6, 0), "code " + (i === 5 ? "amber" : ""), S(T[1], T[1] + 0.5, u));
    label("root = group's name", V(-4, 4.5, 0), "small teal", win(lt(1) + 0.5, lt(2), u));
    keyTag("≈ O(1) per operation", S(lt(3) + 0.8, lt(3) + 1.8, u), "teal");
  } };
})();

// 16 · Heap / top K
SC[16] = (() => {
  const g = new THREE.Group(); const STREAM = [5, 1, 9, 3, 7, 12, 6, 10];
  const HEAP = [[5], [1, 5], [1, 5, 9], [3, 5, 9], [5, 7, 9], [7, 9, 12], [7, 9, 12], [9, 10, 12]];
  const NOTE = ["", "", "", "3 > 1 → in, 1 out", "7 > 3 → in, 3 out", "12 > 5 → in, 5 out", "6 < 7 → skip", "10 > 7 → in, 7 out"];
  const HP = [V(4, 4.2, 0), V(2.4, 2.4, 0), V(5.6, 2.4, 0)];
  const hs = HP.map((p, j) => { const s = sph(0.62, mat(j ? C.violet : C.teal, { e: j ? C.violet : C.teal, ei: 0.5 })); s.position.copy(p); g.add(s); return s; });
  const hr = [1, 2].map((j) => { const r = rod(C.grey, 0.04, 0.3); r.userData.set(HP[0], HP[j]); g.add(r); return r; });
  const items = STREAM.map(() => { const c = cell(C.blue, 0.9, 0.9, 0.9); g.add(c); return c; });
  return { group: g, update(u, lt) {
    const times = [...evenly(lt(1) + 0.4, lt(1) + 2.4, 3), ...evenly(lt(2) + 0.2, lt(3) - 0.4, 5)];
    const { i } = seq(u, times); const started = u >= times[0]; const n = started ? i + 1 : 0;
    items.forEach((c, j) => {
      const k = S(times[j], times[j] + 0.7, u); const q = j - n; // position in the waiting line
      const wait = V(-2.5 - Math.max(0, q) * 1.15, 0.5, 2.5);
      const kept = HEAP[j].includes(STREAM[j]);
      const dest = kept ? HP[HEAP[j].indexOf(STREAM[j])] : V(0, -1.5, 2.5);
      c.position.copy(wait.clone().lerp(dest, k)); pop(c, 1 - S(times[j] + 0.6, times[j] + 0.8, u));
    });
    hs.forEach((s, j) => pop(s, started && HEAP[i][j] !== undefined ? 1 : 0));
    hr.forEach((r, j) => { r.visible = started && HEAP[i][j + 1] !== undefined; });
    camKeys(u, [[0, V(-3.2, 5.5, 17.5), V(-2.6, 2.1, 0)], [lt(2), V(-0.5, 6, 16.5), V(-0.8, 2.2, 0), 3]]);
    items.forEach((c, j) => label(String(STREAM[j]), c.position.clone().add(V(0, 0, 0.5)), "num s", (c.visible ? 1 : 0) * S(0.3, 1, u)));
    hs.forEach((s, j) => { if (started && HEAP[i][j] !== undefined) label(String(HEAP[i][j]), HP[j].clone().add(V(0, 0, 0.65)), "num s", 1); });
    label("root = smallest of the best 3", HP[0].clone().add(V(-3.3, 0.2, 0)), "small teal", S(lt(1) + 2, lt(1) + 3, u));
    label(NOTE[i] || "", V(4, 0.6, 1.5), "code " + (i === 6 ? "red" : "amber"), NOTE[i] ? S(times[i], times[i] + 0.4, u) : 0);
    label("stream →", V(-6, 1.5, 2.5), "small", S(0.5, 1.5, u));
    keyTag("O(n log k)", S(lt(3) + 0.3, lt(3) + 1.2, u), "teal");
    fx("poof", HP[0], u, times[3] + 0.1, { size: 1.7 });                                             // 3 beats the root: 1 is evicted
  } };
})();

// 17 · K-way merge
SC[17] = (() => {
  const g = new THREE.Group(); const LISTS = [[1, 4, 7], [2, 5, 8], [3, 6, 9]];
  const bowl = glassBox(4.2, 1.4, 1.8, C.violet, 0.08); at(bowl, 0, 0.7, 0); g.add(bowl);
  const cubes = {}; LISTS.flat().forEach((v) => { const c = cell(C.blue, 0.9, 0.9, 0.9); g.add(c); cubes[v] = c; });
  // where value v sits after `p` pops (output 1..p is done)
  const posAt = (v, p) => {
    const li = (v - 1) % 3, idx = Math.floor((v - 1) / 3);
    if (v <= p) return V(-4 + (v - 1) * 1.05, 0.5, 4);
    const head = LISTS[li].find((x) => x > p);
    if (v === head) return V(-1.3 + li * 1.3, 0.7, 0);
    return V(-1.3 + li * 1.3, 0.5 + (idx - LISTS[li].indexOf(head) - 1) * 1.0 + 0, -3);
  };
  return { group: g, update(u, lt) {
    const times = evenly(lt(2) + 0.1, lt(3) - 0.3, 9); const { i, k } = seq(u, times, 0.6); const p = u >= times[0] ? i + 1 : 0;
    const intro = S(lt(1) + 0.3, lt(1) + 1.5, u);
    LISTS.flat().forEach((v) => {
      const li = (v - 1) % 3, idx = Math.floor((v - 1) / 3);
      const pre = V(-1.3 + li * 1.3, 0.5 + idx * 1.0, -3);
      const before = p === 0 ? pre.clone().lerp(posAt(v, 0), intro) : posAt(v, p - 1);
      const now = p === 0 ? before : posAt(v, p);
      cubes[v].position.copy(before.clone().lerp(now, p ? k : 1));
      tint(cubes[v], colLerp(C.blue, C.teal, v <= p ? 1 : 0));
    });
    camKeys(u, [[0, V(0, 7, 13), V(0, 0.8, 0)], [lt(2), V(0, 8, 14), V(0, 0.6, 1), 3]]);
    LISTS.flat().forEach((v) => label(String(v), cubes[v].position.clone().add(V(0, 0, 0.5)), "num s", S(0.3, 1.2, u)));
    ["list 1", "list 2", "list 3"].forEach((s, li) => label(s, V(-1.3 + li * 1.3, 3.6, -3), "small", S(0.4, 1.2, u)));
    label("min-heap of the heads", V(4.1, 1.5, 0), "tag violet", S(lt(1) + 1, lt(1) + 2, u));
    label("output", V(-5.4, 0.5, 4), "small teal", S(lt(2), lt(2) + 0.8, u));
    keyTag("O(n log k)", S(lt(3) + 0.3, lt(3) + 1.2, u), "teal");
  } };
})();

// 18 · Backtracking: subsets of {1, 2, 3}
SC[18] = (() => {
  const g = new THREE.Group();
  // node id = path string of choices ("" root, "1" = took 1, "0" = skipped)
  const P = {}; const ids = [""];
  for (let d = 0; d < 3; d++) ids.filter((s) => s.length === d).forEach((s) => ids.push(s + "1", s + "0"));
  ids.forEach((s) => { let x = 0; for (let d = 0; d < s.length; d++) x += (s[d] === "1" ? -1 : 1) * [3.6, 1.8, 0.9][d]; P[s] = V(x, 6.2 - s.length * 1.8, 0); });
  const ns = {}; ids.forEach((s) => { const n = sph(s.length === 3 ? 0.42 : 0.36, mat(C.blue, { e: C.blue, ei: 0.4 })); n.position.copy(P[s]); g.add(n); ns[s] = n; });
  ids.forEach((s) => { if (s) { const r = rod(C.grey, 0.03, 0.3); r.userData.set(P[s.slice(0, -1)], P[s]); g.add(r); } });
  const walk = []; (function dfs(s) { walk.push(s); if (s.length < 3) { dfs(s + "1"); walk.push(s); dfs(s + "0"); walk.push(s); } })("");
  const tok = sph(0.22, glow(C.amber, 1.4)); g.add(tok);
  const sub = (s) => "{" + [...s].map((c, i) => (c === "1" ? i + 1 : null)).filter(Boolean).join(",") + "}";
  const sum = (s) => [...s].reduce((a, c, i) => a + (c === "1" ? i + 1 : 0), 0);
  return { group: g, update(u, lt) {
    const t0 = lt(1) + 0.2, t1 = lt(2) + 0.2; const x = clamp((u - t0) / (t1 - t0)) * (walk.length - 1);
    const a = Math.min(walk.length - 2, Math.floor(x)); tok.position.copy(P[walk[a]].clone().lerp(P[walk[a + 1]], ease(x - a))).add(V(0, 0.55, 0)); pop(tok, win(t0 - 0.3, t1 + 0.5, u));
    const seen = new Set(walk.slice(0, Math.round(x) + 1)); const pr = S(lt(2) + 0.3, lt(2) + 1, u);
    ids.forEach((s) => { const bad = s.length >= 2 && sum(s) > 4; tint(ns[s], bad && pr > 0 ? colLerp(C.teal, C.red, pr) : colLerp(C.blue, C.teal, u >= t0 && seen.has(s) ? 1 : 0)); });
    camKeys(u, [[0, V(0, 4.5, 17.5), V(0, 3.4, 0)], [lt(2), V(1.5, 4.5, 16.5), V(0.5, 3.2, 0), 3]]);
    ids.filter((s) => s.length === 3).forEach((s) => label(sub(s), P[s].clone().add(V(0, -0.8, 0)), "small " + (sum(s) > 4 ? "red" : ""), S(0.5, 1.5, u)));
    label("take 1", V(-2, 5.6, 0), "small dim", S(0.5, 1.5, u)); label("skip 1", V(2, 5.6, 0), "small dim", S(0.5, 1.5, u));
    label("rule: sum ≤ 4 → prune branches over it", V(0, 7.3, 0), "tag red", S(lt(2), lt(2) + 0.8, u));
    label("choose → explore → un-choose", V(0, 7.3, 0), "tag amber", win(lt(1), lt(2) - 0.2, u));
    keyTag("O(2ⁿ) worst case", S(lt(3) + 0.3, lt(3) + 1.2, u));
  } };
})();

// 19 · Dynamic programming: climbing stairs
SC[19] = (() => {
  const g = new THREE.Group(); const W = [1, 1, 2, 3, 5, 8, 13];
  const steps = W.map((_, i) => { const b = box(1.6, 0.6 + i * 0.6, 2, mat(0x2a3844, { r: 0.8 }), 0.05); at(b, -5 + i * 1.6, (0.6 + i * 0.6) / 2, 0); g.add(b); return b; });
  const arcs = []; for (let i = 2; i < 7; i++) for (const d of [1, 2]) { const a = arrow(d === 1 ? C.teal : C.violet, 0.04, 0.8); g.add(a); arcs.push({ a, i, d }); }
  return { group: g, update(u, lt) {
    const times = evenly(lt(2) + 0.2, lt(3) - 0.5, 5); // steps 2..6 computed
    const shownAt = (i) => (i < 2 ? lt(1) + 1 + i * 0.6 : times[i - 2]);
    steps.forEach((b, i) => tint(b, colLerp(0x2a3844, C.teal, S(shownAt(i), shownAt(i) + 0.6, u) * 0.6)));
    const top = (i) => V(-5 + i * 1.6, 0.6 + i * 0.6 + 0.9, 0.4);
    arcs.forEach(({ a, i, d }) => { a.userData.set(top(i - d).add(V(0.3, 0.3, 0)), top(i).add(V(-0.3, 0.2, 0))); setOpacity(a, win(times[i - 2] - 0.3, times[i - 2] + 1.6, u)); });
    camKeys(u, [[0, V(1, 6, 17), V(0, 2.4, 0)], [lt(2), V(3, 7, 17.5), V(0.5, 2.6, 0), 3]]);
    W.forEach((w, i) => label(String(w), top(i), "num", S(shownAt(i), shownAt(i) + 0.5, u)));
    W.forEach((w, i) => label(`step ${i}`, V(-5 + i * 1.6, -0.45, 1.3), "small dim", S(0.4, 1.4, u)));
    label("ways(i) = ways(i−1) + ways(i−2)", V(-3.4, 5.0, 0), "code teal", S(lt(2), lt(2) + 1, u));
    label("plain recursion: 25 calls   ·   table: 7 entries", V(1, -0.7, 2.2), "tag", S(lt(3) + 0.5, lt(3) + 1.5, u));
    label("13 ways", top(6).add(V(0, 1.1, 0)), "tag teal", S(times[4] + 0.6, times[4] + 1.2, u));
    fx("sparkle", top(6).add(V(0, 0.4, 0)), u, times[4] + 0.5, { size: 1.1 });                       // the answer: 13 ways
  } };
})();

// 20 · Greedy: interval scheduling
SC[20] = (() => {
  const g = new THREE.Group(); const IV = [[0, 6], [5, 7], [1, 4], [8, 11], [3, 5], [12, 14], [6, 10]];
  const byEnd = IV.map((_, i) => i).sort((a, b) => IV[a][1] - IV[b][1]);
  const PICK = new Set([2, 1, 3, 5]); const X = (v) => (v - 7) * 0.85;
  const bars = IV.map(([s, e]) => { const b = box((e - s) * 0.85, 0.5, 0.7, mat(C.blue, { e: C.blue, ei: 0.4 }), 0.08); g.add(b); return b; });
  const axis = rod(C.grey, 0.02, 0.3); axis.userData.set(V(X(0), 0.02, 4.6), V(X(15), 0.02, 4.6)); g.add(axis);
  return { group: g, update(u, lt) {
    const so = S(lt(1) + 0.8, lt(1) + 2, u); const times = evenly(lt(2) + 0.3, lt(3) - 0.5, 7);
    IV.forEach(([s, e], i) => {
      const r = byEnd.indexOf(i); const z = lerp(-3.3 + i * 1.1, -3.3 + r * 1.1, so);
      const k = S(times[r], times[r] + 0.6, u); const pk = PICK.has(i);
      bars[i].position.set(X((s + e) / 2), 0.25 + (pk ? k * 0.6 : 0), pk ? lerp(z, 4, k) : z);
      tint(bars[i], colLerp(C.blue, pk ? C.teal : 0x2a3540, k));
    });
    camKeys(u, [[0, V(0, 11.5, 14.5), V(0, 0, 0.6)], [lt(2), V(0, 9.5, 15.5), V(0, 0, 1.4), 3]]);
    IV.forEach(([s, e], i) => label(`${s}–${e}`, bars[i].position.clone().add(V(0, 0.55, 0)), "small", S(0.4, 1.2, u)));
    [0, 5, 10, 15].forEach((v) => label(String(v), V(X(v), 0, 5.1), "small dim", S(0.4, 1.2, u)));
    label("sorted by end time", V(X(7), 0.6, -4.8), "tag blue", win(lt(1) + 1.5, lt(2) + 1, u));
    const n = times.filter((t, r) => u > t + 0.3 && PICK.has(byEnd[r])).length;
    label(`chosen: ${n}`, V(X(-0.9), 0.7, 4), "code teal", S(lt(2), lt(2) + 0.6, u));
    keyTag("O(n log n)", S(lt(3) + 1.5, lt(3) + 2.5, u));
  } };
})();

// 21 · Close: all twenty, named
SC[21] = (() => {
  const g = new THREE.Group(); const blocks = [];
  for (let i = 0; i < 20; i++) { const c = i % 5, r = Math.floor(i / 5); const b = cell(C.teal, 1.5, 0.6, 1.5, 0.5); at(b, (c - 2) * 3.9, 0.3, (r - 1.5) * 2.5); g.add(b); blocks.push(b); }
  return { group: g, update(u, lt) {
    blocks.forEach((b, i) => { const k = S(0.2 + i * 0.12, 0.8 + i * 0.12, u); pop(b, k); b.position.y = 0.3 + Math.sin(u * 1.3 + i) * 0.05; });
    camKeys(u, [[0, V(0, 13, 16.5), V(0, 0, 0.2)], [lt(1), V(0, 14, 18), V(0, 0, 0.4), 5]], 0.5);
    blocks.forEach((b, i) => label(NAMES[i], b.position.clone().add(V(0, 0.75, 0.3)), "tag teal", S(0.3 + i * 0.12, 0.9 + i * 0.12, u)));
  } };
})();

export { SC, NAMES, makeArray, pointer, seq, evenly, numLabel, idxLabel, BLUE, DIMC, TREE, PARENT, makeTree };
// original film titles:
// const TITLES = [{ k: "Film 1 of 7 · DSA", t: "20 patterns" }, ...NAMES.map((t, i) => ({ k: `DSA · Pattern ${i + 1}`, t, i: i + 1 })), { k: "DSA", t: "Recap" }];
// run({ SC, TITLES, total: 20, endTitle: "20 DSA patterns", endSub: "Find the cue. Name the pattern. Write the template.", endFoot: "Study guide · Film 1 of 7 · DSA" });
