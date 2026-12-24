// Lesson video dsa-04 · Prefix sums. Beat 1 reuses the film's prefix-sum towers; beats 2-5 cover the rest of what the
// quiz, exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glassBox, box, mat, setOpacity, pop, at, tint, colLerp, cell, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeArray } from "../../kits/dsa/kit.js";

const DIM = 0x24384c;
const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);

// 2 · The leading zero: prefix has n + 1 entries; sum(l, r) = prefix[r + 1] − prefix[l]
const B2 = (() => {
  const g = new THREE.Group(); const a = [4, -1, 2, 6, 3], p = [0, 4, 3, 5, 11, 14];
  const A = makeArray(a, { sp: 1.7 }); A.g.position.z = 1.6; g.add(A.g);
  // prefix cells sit on the boundaries: p[i] at the left edge of a[i]
  const PC = p.map((v, i) => { const c = cell(C.violet, 1.0, 0.8, 0.8); at(c, (i - 2.5) * 1.7, 0.4, -1.2); g.add(c); return c; });
  const pp = (i) => PC[i].position.clone();
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 8, 12.5), V(0, 0.3, 0.2)]], 0.5);
    const aOn = S(lt(1) - 0.2, lt(1) + 0.5, u);
    A.cells.forEach((c) => pop(c, aOn)); a.forEach((v, j) => label(String(v), A.pos(j).add(V(0, 0, 0.52)), "num", aOn));
    a.forEach((v, j) => label(`a[${j}]`, A.pos(j).add(V(0, -0.85, 0.6)), "small dim", aOn));
    PC.forEach((c, i) => { const k = S(lt(1) + 2.4 + i * 0.45, lt(1) + 2.8 + i * 0.45, u); pop(c, k); });
    p.forEach((v, i) => label(String(v), pp(i).add(V(0, 0, 0.45)), "num s", S(lt(1) + 2.5 + i * 0.45, lt(1) + 2.9 + i * 0.45, u)));
    p.forEach((v, i) => label(`p[${i}]`, pp(i).add(V(0, 0.95, 0)), "small violet", S(lt(1) + 2.5 + i * 0.45, lt(1) + 2.9 + i * 0.45, u)));
    label("p[0] = 0", pp(0).add(V(-1.6, 0, 0.3)), "tag violet", S(lt(0) + 4.5, lt(0) + 5.2, u) * (1 - S(lt(1) + 2.0, lt(1) + 2.5, u)));
    label("n = 5 → 6 entries", V(0, 0.4, -4.4), "tag", S(lt(1) + 5.6, lt(1) + 6.2, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    // query 1: sum(1, 3) = p[4] − p[1] = 11 − 4 = 7; query 2: sum(0, 2) = p[3] − p[0] = 5 − 0 = 5
    const q1 = win(lt(2) + 0.5, lt(3), u), q2 = S(lt(3) + 0.2, lt(3) + 0.8, u) * (1 - S(lt(3) + 3.4, lt(3) + 3.9, u));
    A.cells.forEach((c, j) => tint(c, colLerp(C.blue, C.teal, Math.max(j >= 1 && j <= 3 ? q1 : 0, j <= 2 ? q2 : 0))));
    PC.forEach((c, i) => tint(c, i === 4 && q1 || i === 3 && q2 ? colLerp(C.violet, C.teal, Math.max(q1, q2)) : i === 1 && q1 || i === 0 && q2 ? colLerp(C.violet, C.amber, Math.max(q1, q2)) : C.violet));
    label("sum(l, r) = p[r + 1] − p[l]", V(0, 0.4, -4.4), "code", S(lt(2) + 0.3, lt(2) + 0.9, u));
    label("sum(1, 3) = p[4] − p[1] = 11 − 4 = 7", V(0, 0.4, 4.2), "code teal", S(lt(2) + 4.0, lt(2) + 4.6, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("sum(0, 2) = p[3] − p[0] = 5 − 0 = 5", V(0, 0.4, 4.2), "code teal", q2);
    label("O(n) build · O(1) query", V(0, 0.4, 4.2), "tag teal", S(lt(3) + 3.9, lt(3) + 4.5, u));
    keyTag("Pad with a leading 0", S(lt(3) + 2.4, lt(3) + 3.2, u), "violet");
  } };
})();

// 3 · Sums equal to k: a hash map of prefix counts. [2, −1, 1, 2], k = 2 → 4 subarrays
const B3 = (() => {
  const g = new THREE.Group(); const a = [2, -1, 1, 2], P = [2, 1, 2, 4];
  const A = makeArray(a, { sp: 1.6 }); A.g.position.set(-4.6, 0, 0); g.add(A.g);
  const KEYS = [0, 1, 2, 4]; const bx = (j) => 1.6 + j * 1.5;
  const buckets = KEYS.map((k, j) => { const b = glassBox(1.2, 2.6, 1.2, C.violet, 0.06); at(b, bx(j), 1.3, 0); g.add(b); return b; });
  const chips = []; for (let j = 0; j < 4; j++) for (let h = 0; h < 2; h++) { const c = cell(C.violet, 0.9, 0.45, 0.9, 0.5); g.add(c); chips.push({ c, j, h }); }
  // count of key KEYS[j] after step s (s = −1: the start {0: 1})
  const CNT = [[1, 0, 0, 0], [1, 0, 1, 0], [1, 1, 1, 0], [1, 1, 2, 0], [1, 1, 2, 1]];
  const TOT = [0, 1, 1, 2, 4];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6.5, 13.5), V(0, 1.0, 0)]], 0.5);
    const on = S(lt(1) - 0.2, lt(1) + 0.5, u);
    A.cells.forEach((c) => pop(c, on)); a.forEach((v, j) => label(String(v), A.pos(j).add(V(0, 0, 0.52)), "num", on));
    buckets.forEach((b) => setOpacity(b, on));
    KEYS.forEach((k, j) => label(`p ${k}`, V(bx(j), -0.6, 0.8), "small violet", on));
    label("hash map: prefix → count", V(bx(1.5), 3.3, 0), "tag violet", on);
    // steps through line 4
    const T = [lt(2) + 0.2, lt(2) + 2.7, lt(2) + 4.0, lt(2) + 5.4]; let s = -1; T.forEach((t, j) => { if (u >= t) s = j; });
    const land = s >= 0 ? S(T[s] + 1.0, T[s] + 1.4, u) : 0;   // the bucket for this prefix gets its new chip after the lookup
    const cnt = s < 0 ? CNT[0] : CNT[land > 0.5 ? s + 1 : s];
    chips.forEach(({ c, j, h }) => { const there = h < cnt[j]; pop(c, on * (there ? 1 : 0)); at(c, bx(j), 0.3 + h * 0.55, 0); });
    A.cells.forEach((c, j) => tint(c, colLerp(C.blue, C.teal, s >= j ? 1 : 0)));
    P.forEach((v, j) => label(`p = ${v}`, A.pos(j).add(V(0, 1.4, 0)), "code", S(T[j] - 0.1, T[j] + 0.3, u)));
    if (s >= 0) {
      const need = P[s] - 2, nj = KEYS.indexOf(need), look = win(T[s] + 0.2, T[s] + 1.6, u, 0.25);
      label(`need ${P[s]} − 2 = ${need}`, A.pos(s).add(V(0, 2.4, 0)), "tag " + (nj >= 0 && CNT[s][nj] ? "teal" : "dim"), look);
      if (nj >= 0 && CNT[s][nj]) fx("zap", A.pos(s).add(V(0, 1.0, 0)), u, T[s] + 0.3, { to: V(bx(nj), 1.4, 0), pal: "teal" });
    }
    label(`count = ${s < 0 ? 0 : u >= T[s] + 0.6 ? TOT[s + 1] : TOT[s]}`, V(-4.6, -1.3, 1.2), "code teal", S(lt(2), lt(2) + 0.5, u));
    label("earlier p = p − k", V(0, 4.3, 0), "code", S(lt(0) + 2.5, lt(0) + 3.1, u) * (1 - S(lt(1) - 0.3, lt(1), u)));
    keyTag("Count earlier p − k", S(lt(3) + 0.6, lt(3) + 1.4, u), "teal");
  } };
})();

// 4 · Difference arrays: +5 on [1, 3] → d[1] += 5, d[4] −= 5 → one prefix pass
const B4 = (() => {
  const g = new THREE.Group();
  const D = makeArray([0, 0, 0, 0, 0, 0], { sp: 1.5, color: C.violet }); D.g.position.z = -1.0; g.add(D.g);
  const R = makeArray([0, 0, 0, 0, 0, 0], { sp: 1.5 }); R.g.position.z = 2.0; g.add(R.g);
  const RES = [0, 5, 5, 5, 0, 0];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 8, 12.5), V(0, 0.3, 0.4)]], 0.5);
    const on = S(lt(1) - 0.2, lt(1) + 0.5, u);
    D.cells.forEach((c) => pop(c, on));
    const m1 = S(lt(1) + 2.6, lt(1) + 3.1, u), m2 = S(lt(1) + 3.9, lt(1) + 4.4, u);
    const dv = [0, m1 > 0.5 ? "+5" : 0, 0, 0, m2 > 0.5 ? "−5" : 0, 0];
    dv.forEach((v, j) => label(String(v), D.pos(j).add(V(0, 0, 0.52)), "num", on));
    dv.forEach((v, j) => label(`d[${j}]`, D.pos(j).add(V(0, 0.95, 0)), "small violet", on));
    tint(D.cells[1], colLerp(C.violet, C.teal, m1)); tint(D.cells[4], colLerp(C.violet, C.red, m2));
    fx("spark", D.pos(1).add(V(0, 0.6, 0)), u, lt(1) + 2.6, { size: 0.7 });   // the O(1) range update lands
    // the pass: a running total sweeps left to right
    const t0 = lt(2) + 0.3, dt = 0.55, x = (u - t0) / dt;
    R.cells.forEach((c, j) => { const k = S(j, j + 0.4, x); pop(c, S(lt(2) - 0.2, lt(2) + 0.3, u)); tint(c, colLerp(C.blue, RES[j] ? C.teal : C.blue, k)); });
    RES.forEach((v, j) => label(x >= j + 0.2 ? String(v) : "", R.pos(j).add(V(0, 0, 0.52)), "num", x >= j + 0.2 ? 1 : 0));
    label("running total →", R.pos(0).add(V(-2.3, 0, 0)), "small teal", S(lt(2), lt(2) + 0.5, u));
    label("add 5 to [1, 3]", V(-6.6, 0.4, -1.0), "tag", S(lt(1) + 0.3, lt(1) + 0.9, u));
    label("O(1) per range · one O(n) pass", V(0, 0.4, 4.6), "tag teal", S(lt(3) + 0.6, lt(3) + 1.2, u));
    keyTag("d[l] += v · d[r+1] −= v", S(lt(1) + 4.6, lt(1) + 5.4, u), "violet");
  } };
})();

// 5 · 2D prefix sums (inclusion-exclusion), then why updates break prefix arrays
const B5 = (() => {
  const g = new THREE.Group(); const R = 5, Cn = 6, gp = 1.0; const tiles = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) { const t = cell(C.blue, 0.86, 0.2, 0.86, 0.25); at(t, (c - 2.5) * gp, 0.1, (r - 2) * gp); g.add(t); tiles.push({ t, r, c }); }
  // the query rectangle rows 2..3, cols 3..4; regions as glass slabs
  const reg = (r0, r1, c0, c1, col, y) => { const b = glassBox((c1 - c0 + 1) * gp, 0.15, (r1 - r0 + 1) * gp, col, 0.22); at(b, ((c0 + c1) / 2 - 2.5) * gp, y, ((r0 + r1) / 2 - 2) * gp); g.add(b); return b; };
  const big = reg(0, 3, 0, 4, C.teal, 0.35), top = reg(0, 1, 0, 4, C.red, 0.55), left = reg(0, 3, 0, 2, C.red, 0.75), both = reg(0, 1, 0, 2, C.amber, 0.95);
  const A = makeArray([3, 1, 4, 1, 5, 9, 2, 6], { sp: 1.2 }); A.g.position.set(0, 0, 0); g.add(A.g);
  const PC = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const c = cell(C.violet, 0.9, 0.6, 0.7); at(c, (i - 3.5) * 1.2, 0.3, -3.2); g.add(c); return c; });
  return { group: g, update(u, lt) {
    const swap = S(lt(2) - 0.4, lt(2) + 0.2, u), on2 = 1 - swap;
    camKeys(u, [[0, V(0, 10, 8), V(0, 0, 0.2)], [lt(2) - 0.4, V(0, 7, 12), V(0, 0.4, 0), 1.2]], 0.5);
    tiles.forEach(({ t, r, c }) => { pop(t, on2 * S(0.3 + (r + c) * 0.05, 0.7 + (r + c) * 0.05, u)); const inQ = r >= 2 && r <= 3 && c >= 3 && c <= 4; tint(t, colLerp(C.blue, C.teal, inQ ? S(lt(1), lt(1) + 0.5, u) : 0)); });
    // the prefix cell P[r][c] covers the rectangle above-left: show one example in line 1
    const ex = win(lt(0) + 2.0, lt(1) - 0.2, u);
    tiles.forEach(({ t, r, c }) => { if (r <= 2 && c <= 3 && ex > 0) tint(t, colLerp(C.blue, C.violet, ex)); });
    const st = (a, b) => S(lt(1) + a, lt(1) + b, u);
    setOpacity(big, on2 * win(lt(1) + 2.0, lt(2), u)); setOpacity(top, on2 * win(lt(1) + 3.6, lt(2), u)); setOpacity(left, on2 * win(lt(1) + 5.0, lt(2), u)); setOpacity(both, on2 * win(lt(1) + 6.6, lt(2), u));
    label("P[3][4] = sum of everything above-left", V(0, 0, -3.4), "tag violet", ex);
    label("+ big corner", V(3.6, 0, 1.0), "code teal", on2 * st(2.0, 2.5));
    label("− strip above", V(-4.8, 0, -1.5), "code red", on2 * st(3.6, 4.1));
    label("− strip on the left", V(-4.8, 0, 1.0), "code red", on2 * st(5.0, 5.5));
    label("+ overlap (taken twice)", V(-4.8, 0, -0.4), "code amber", on2 * st(6.6, 7.1));
    label("4 lookups per rectangle", V(0, 0, 3.6), "tag teal", on2 * st(8.0, 8.6));
    // updates: change a[2] → every prefix after it changes
    const on3 = S(lt(2) + 0.1, lt(2) + 0.7, u);
    A.cells.forEach((c) => pop(c, on3)); A.vals.forEach((v, j) => label(j === 2 && u > lt(2) + 2.6 ? "7" : String(v), A.pos(j).add(V(0, 0, 0.52)), "num", on3));
    tint(A.cells[2], colLerp(C.blue, C.amber, S(lt(2) + 2.4, lt(2) + 2.8, u)));
    PC.forEach((c, i) => { pop(c, on3); tint(c, colLerp(C.violet, C.red, i >= 2 ? S(lt(2) + 3.4 + (i - 2) * 0.3, lt(2) + 3.7 + (i - 2) * 0.3, u) : 0)); });
    label("prefixes", V(-5.8, 0.3, -3.2), "small violet", on3);
    label("O(n) prefixes rewritten per update", V(0, 2.4, -3.2), "tag red", S(lt(2) + 5.4, lt(2) + 6.0, u) * (1 - S(lt(3) + 0.2, lt(3) + 0.6, u)));
    fx("boom", PC[5].position.clone().add(V(0, 0.6, 0)), u, lt(2) + 4.8, { size: 1.0, pal: "smoke" });   // the static table falls apart under updates
    label("Fenwick / segment tree: O(log n) update + query", V(0, 2.4, -3.2), "tag teal", S(lt(3) + 0.6, lt(3) + 1.2, u));
    keyTag("Static data → prefix sums", S(lt(2) + 1.0, lt(2) + 1.8, u), "amber");
  } };
})();

lessonRun({
  course: "DSA", n: 4, title: "Prefix sums", color: C.teal,
  takeaway: "Pad with a zero, subtract two prefixes, count p − k in a map, mark ranges with d[].",
  beats: [
    { t: "Running totals", scene: FILM[4] },
    { t: "The leading zero", scene: B2 },
    { t: "Sums equal to k", scene: B3 },
    { t: "Difference arrays", scene: B4 },
    { t: "2D tables and updates", scene: B5 },
  ],
});
