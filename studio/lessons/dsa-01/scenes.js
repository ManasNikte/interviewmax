// Lesson video dsa-01 · Two pointers. Beat 1 reuses the film's two-pointer scene; beats 2-4 cover the rest of what the
// quiz, exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glassBox, setOpacity, pop, at, tint, colLerp, cell, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeArray, pointer, seq, evenly } from "../../kits/dsa/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const DIM = 0x24384c;
// a pointer that points up (sits under a cell)
const upPointer = (color) => { const m = pointer(color); m.rotation.x = 0; return m; };

// 2 · Why skipping is safe: each move proves a whole number impossible; the proof needs sorted order
const B2 = (() => {
  const g = new THREE.Group(); const vals = [1, 3, 4, 6, 9, 12];
  const A = makeArray(vals, { sp: 1.5 }); g.add(A.g);
  const pl = pointer(C.teal), pr = pointer(C.amber); g.add(pl, pr);
  const live = glassBox(1, 1.5, 1.6, C.teal, 0.08); g.add(live);
  // the shuffle: sorted index → slot, so the row reads 4 12 6 1 9 3
  const SH = [3, 5, 0, 2, 4, 1];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5.6, 14.5), V(0, 0.9, 0)]], 0.6);
    // pointer states [lo, hi] and when each begins
    const ST = [[0, 5], [1, 5], [1, 4], [2, 4], [3, 4], [3, 3]];
    const T = [lt(1) + 0.2, lt(2) - 0.9, lt(3) - 0.9, lt(3) + 3.6, lt(3) + 5.0, lt(3) + 6.4];
    const { i, k, prev } = seq(u, T, 0.6);
    const L = lerp(ST[prev][0], ST[i][0], k), R = lerp(ST[prev][1], ST[i][1], k);
    const sh = S(lt(4) + 0.3, lt(4) + 1.4, u);            // the shuffle (line 5)
    const pvis = S(T[0] - 0.5, T[0], u) * (1 - S(lt(4) - 0.4, lt(4), u));
    const px = (x) => A.pos(0).lerp(A.pos(1), x).x;
    const meet = i === 5 ? 0.35 * k : 0;   // when they meet, stand side by side over the same cell
    at(pl, px(L) - meet, 2.0 + Math.sin(u * 3) * 0.07, 0); at(pr, px(R) + meet, 2.0 + Math.cos(u * 3) * 0.07, 0); pop(pl, pvis); pop(pr, pvis);
    // drop times for each value (sorted index): 1 at T1, 12 at T2, 3 at T3, 4 at T4, 9 at T5
    const DROP = [T[1] - 0.5, T[3] - 0.5, T[4] - 0.5, null, T[5] - 0.5, T[2] - 0.5];
    const back = S(lt(4) - 0.4, lt(4) + 0.2, u);
    A.cells.forEach((c, j) => {
      const d = DROP[j] === null ? 0 : S(DROP[j], DROP[j] + 0.5, u) * (1 - back);
      tint(c, colLerp(C.blue, DIM, d)); setOpacity(c, 1 - 0.55 * d);
      c.position.x = lerp(A.x0 + j * A.sp, A.x0 + SH[j] * A.sp, sh); c.position.z = Math.sin(sh * Math.PI) * (j % 2 ? 1.3 : -1.3);
    });
    const cx = (j) => A.cells[j].position.x;
    vals.forEach((v, j) => label(String(v), V(cx(j), A.cells[j].position.y, 0.52), "num", S(0.3, 1.2, u)));
    // the live range [lo, hi]
    const lx = px(L) - 0.7, rx = px(R) + 0.7;
    live.position.set((lx + rx) / 2, 0.5, 0); live.scale.set(Math.max(0.1, rx - lx), 1, 1);
    setOpacity(live, win(lt(3) + 0.3, lt(4) - 0.3, u));
    label("pairs still possible", V((lx + rx) / 2, -1.0, 0.9), "small teal", win(lt(3) + 0.8, T[3], u));
    // partner sums under the cells: every partner of 1 gives less than 14; every partner of 12 gives more
    const s1 = win(lt(1) + 4.2, T[1] - 0.3, u), s2 = win(lt(2) + 3.0, T[2] - 0.3, u, 0.4);
    [1, 2, 3, 4, 5].forEach((j, q) => label(`1+${vals[j]}=${1 + vals[j]}`, A.pos(j).add(V(0, -0.95, 0.5)), "small red", s1 * S(lt(1) + 4.2 + q * 0.25, lt(1) + 4.6 + q * 0.25, u)));
    [1, 2, 3, 4].forEach((j, q) => label(`${vals[j]}+12=${vals[j] + 12}`, A.pos(j).add(V(0, -0.95, 0.5)), "small amber", s2 * S(lt(2) + 3.0 + q * 0.25, lt(2) + 3.4 + q * 0.25, u)));
    label("all < 14", A.pos(5).add(V(1.6, -0.95, 0.5)), "tag red", s1 * S(lt(1) + 5.6, lt(1) + 6.1, u));
    label("all > 14", A.pos(5).add(V(0.2, -0.95, 0.5)), "tag amber", s2 * S(lt(2) + 4.0, lt(2) + 4.5, u));
    // the current sum
    const SUMS = ["1 + 12 = 13  < 14  too small", "3 + 12 = 15  > 14  too big", "3 + 9 = 12  too small", "4 + 9 = 13  too small", "6 + 9 = 15  too big", "lo = hi  →  return []"];
    const sk = i === 0 ? S(lt(1) + 1.4, lt(1) + 2.0, u) : S(T[i] + 0.3, T[i] + 0.7, u);   // the sum checked from state i
    label(SUMS[i], V(0, 3.4, 0), "code " + (i === 5 ? "teal" : "amber"), sk * pvis);
    label("target 14", V(0, 4.3, 0), "tag", S(lt(1), lt(1) + 0.6, u) * (1 - S(lt(4) + 0.2, lt(4) + 0.7, u)));
    label("L", V(pl.position.x, 2.85, 0), "teal", pvis); label("R", V(pr.position.x, 2.85, 0), "amber", pvis);
    fx("poof", A.pos(0).add(V(0, 0.3, 0)), u, T[1] - 0.5, { size: 1.0 });   // 1 is dropped for good
    fx("poof", A.pos(5).add(V(0, 0.3, 0)), u, T[2] - 0.5, { size: 1.0 });   // 12 is dropped for good
    // unsorted: 4 + 3 = 7 too small, drop 4, but 4 + 9 = 13 was the answer
    const us = S(lt(4) + 1.6, lt(4) + 2.2, u), lost = S(lt(4) + 5.2, lt(4) + 5.8, u);
    label("shuffled · target 13", V(0, 4.3, 0), "tag", S(lt(4) + 0.6, lt(4) + 1.2, u));
    label("4 + 3 = 7  too small → drop 4", V(0, 3.4, 0), "code amber", us * (1 - lost));
    label("but 4 + 9 = 13 was the answer", V(0, 3.4, 0), "code red", lost);
    if (lost > 0) { tint(A.cells[2], colLerp(C.blue, C.red, lost)); tint(A.cells[4], colLerp(C.blue, C.red, lost)); }
    label("L", V(cx(2), 2.1, 0), "teal", us); label("R", V(cx(1), 2.1, 0), "amber", us);
    fx("boom", V(cx(2), 1.0, 0.3), u, lt(4) + 5.2, { size: 0.9, pal: "smoke" });   // a real answer is skipped
    keyTag("Each skip is proven impossible", S(lt(3) + 1.5, lt(3) + 2.3, u), "teal");
  } };
})();

// 3 · Read and write pointers: remove duplicates in place, then move zeroes
const B3 = (() => {
  const g = new THREE.Group(); const vals = [1, 1, 2, 2, 2, 3, 5];
  const A = makeArray(vals, { sp: 1.15, w: 0.95 }); A.g.position.x = 4.2; g.add(A.g);
  const rp = pointer(C.amber), wp = upPointer(C.violet); g.add(rp, wp);
  const fly = cell(C.teal, 0.6, 0.6, 0.6, 0.8); g.add(fly);
  // after read index r (1..6): the array and the write index
  const ARR = [[1, 1, 2, 2, 2, 3, 5], [1, 1, 2, 2, 2, 3, 5], [1, 2, 2, 2, 2, 3, 5], [1, 2, 2, 2, 2, 3, 5], [1, 2, 2, 2, 2, 3, 5], [1, 2, 3, 2, 2, 3, 5], [1, 2, 3, 5, 2, 3, 5]];
  const WR = [1, 1, 2, 2, 2, 3, 4]; const COPY = { 2: 1, 5: 2, 6: 3 };   // read index → write slot it copies into
  // move zeroes: [0, 1, 0, 3, 12] → [1, 3, 12, 0, 0]
  const zv = [0, 1, 0, 3, 12], zTo = [3, 0, 4, 1, 2];
  const Z = makeArray(zv, { sp: 1.3, color: C.violet }); Z.g.position.x = 4.2; g.add(Z.g);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5.6, 14.5), V(0, 0.9, 0)]], 0.5);
    const t0 = lt(2) + 0.4, t1 = lt(3) - 0.6, dt = (t1 - t0) / 6;
    const r = clamp(Math.floor((u - t0) / dt) + 1, 0, 6), rk = clamp((u - t0) / dt - (r - 1));   // read index, progress inside its step
    const started = u >= t0;
    const fadeA = 1 - S(lt(4) - 0.4, lt(4) + 0.3, u), showZ = S(lt(4) + 0.1, lt(4) + 0.7, u);
    const arr = started ? ARR[r] : ARR[0], w = started ? WR[r] : 1;
    // the value at slot w-1 changes when the copy lands (rk > 0.6)
    const shown = arr.slice(); const cs = COPY[r]; if (cs !== undefined && rk < 0.62) shown[cs] = ARR[r - 1][cs];
    const wShown = cs !== undefined && rk < 0.62 ? WR[r - 1] : w;
    const done = S(lt(3) + 0.2, lt(3) + 0.9, u);
    A.cells.forEach((c, j) => { tint(c, colLerp(C.blue, j < wShown && started ? C.teal : done > 0 && j >= 4 ? DIM : C.blue, j < wShown && started ? 1 : done)); setOpacity(c, fadeA * (j >= 4 ? 1 - 0.5 * done : 1)); });
    shown.forEach((v, j) => label(String(v), A.pos(j).add(V(0, 0, 0.52)), "num", S(lt(1) + 0.2, lt(1) + 1, u) * fadeA));
    // pointers
    const vis = S(t0 - 0.6, t0, u) * fadeA;
    const rx = A.pos(0).lerp(A.pos(1), started ? lerp(r - 1, r, S(0, 0.25, rk)) : 1).x;
    const wx = A.pos(0).lerp(A.pos(1), started ? lerp(WR[Math.max(0, r - 1)], w, S(0.62, 0.9, rk)) : 1).x;
    at(rp, rx, 1.95, 0); at(wp, wx, -0.75, 0.4); pop(rp, vis); pop(wp, vis);
    label("read", V(rx, 2.75, 0), "small amber", vis); label("write", V(wx, -1.45, 0.4), "small violet", vis);
    // the copy flies from read to write
    if (cs !== undefined && started) {
      const f = S(0.25, 0.62, rk); fly.position.copy(A.pos(r).lerp(A.pos(cs), f).add(V(0, 1.3 * Math.sin(f * Math.PI) + 0.4, 0.6)));
      pop(fly, win(0.22, 0.66, rk, 0.05));
    } else pop(fly, 0);
    fx("spark", A.pos(1).add(V(0, 0.6, 0.4)), u, t0 + 1.62 * dt, { size: 0.7 });   // the first copy lands in the write slot
    const same = started && cs === undefined && r >= 1;
    if (started) label(same ? `${arr[r]} = ${arr[w - 1]} · skip` : `${ARR[r][cs]} is new · copy`, V(4.2, 3.5, 0), "code " + (same ? "dim" : "teal"), S(0.1, 0.3, rk) * (1 - done) * fadeA);
    label("answer: [1, 2, 3, 5]  · return 4", V(4.2, 3.5, 0), "code teal", done * fadeA);
    panel("w = 1\nfor r in 1 .. n-1:\n    if a[r] != a[w-1]:\n        a[w] = a[r]\n        w += 1\nreturn w", S(lt(1) - 0.2, lt(1) + 0.5, u) * fadeA);
    // move zeroes
    const zm = S(lt(4) + 2.2, lt(4) + 3.6, u);
    Z.cells.forEach((c, j) => { pop(c, showZ); c.position.x = lerp(Z.x0 + j * Z.sp, Z.x0 + zTo[j] * Z.sp, zm); c.position.y = 0.5 + Math.sin(zm * Math.PI) * (zv[j] === 0 ? 1.1 : 0); tint(c, colLerp(C.violet, zv[j] ? C.teal : DIM, zm)); });
    zv.forEach((v, j) => label(String(v), V(Z.cells[j].position.x + 4.2, Z.cells[j].position.y, 0.52), "num", showZ));
    label("move zeroes: same read / write shape", V(4.2, 3.5, 0), "tag violet", S(lt(4) + 0.6, lt(4) + 1.2, u));
    panel("w = 0\nfor r in 0 .. n-1:\n    if a[r] != 0:\n        swap(a[w], a[r])\n        w += 1", S(lt(4) + 0.1, lt(4) + 0.7, u), "violet");
    keyTag("Read scans · write keeps", S(lt(2) + 1.5, lt(2) + 2.3, u), "violet");
  } };
})();

// 4 · Cost: the pair grid. Brute force checks all 21 pairs; two pointers cross out a row or a column per step. Then 3-sum.
const B4 = (() => {
  const g = new THREE.Group(); const n = 7, gp = 0.95; const tiles = {};
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const t = cell(C.blue, 0.8, 0.25, 0.8, 0.3); at(t, (j - 3) * gp, 0.12, (i - 3) * gp); g.add(t); tiles[`${i},${j}`] = t; }
  const ORDER = Object.keys(tiles);
  const PATH = [[0, 6], [1, 6], [1, 5], [2, 5], [2, 4], [3, 4]];   // a walk of at most n - 1 steps
  const tok = cell(C.amber, 0.5, 0.5, 0.5, 0.9); g.add(tok);
  // 3-sum: fix i, two pointers on the rest
  const T3 = makeArray([-4, -1, 0, 1, 2, 3], { sp: 1.3 }); T3.g.position.set(0, 0, 0.5); g.add(T3.g);
  const pi = pointer(C.violet), pl = pointer(C.teal), pr = pointer(C.amber); g.add(pi, pl, pr);
  return { group: g, update(u, lt) {
    const gridOn = 1 - S(lt(4) - 0.3, lt(4) + 0.3, u);
    camKeys(u, [[0, V(0, 10.5, 8.5), V(0, 0, 0.3)], [lt(4) - 0.3, V(0, 5.5, 13.5), V(0, 0.9, 0.5), 1.2]], 0.5);
    // brute force: 21 tiles light up one after another (line 2)
    const b0 = lt(1) + 0.3, bd = 2.8 / 21;
    const bf = Math.round(clamp((u - b0) / bd, 0, 21));
    // two pointers: the token walks the path; each step crosses out the row (lo++) or the column (hi--)
    const p0 = lt(1) + 4.6, pd = 0.75; const ps = clamp((u - p0) / pd, 0, PATH.length - 1);
    const pa = Math.floor(ps), pk = S(0, 1, ps - pa);
    const cur = PATH[Math.min(PATH.length - 1, pa)], nxt = PATH[Math.min(PATH.length - 1, pa + 1)];
    const twoOn = u >= p0 - 0.4;
    ORDER.forEach((key, q) => {
      const [i, j] = key.split(",").map(Number); const t = tiles[key];
      const lit = !twoOn && q < bf ? 1 : 0;
      // ruled out: row i < lo or column j > hi of the current state
      const lo = lerp(cur[0], nxt[0], pk), hi = lerp(cur[1], nxt[1], pk);
      const out = twoOn ? clamp(Math.max(lo - i, j - hi)) : 0;
      tint(t, colLerp(colLerp(C.blue, C.amber, lit), DIM, out)); setOpacity(t, gridOn * (1 - 0.6 * out)); pop(t, S(0.2 + q * 0.03, 0.6 + q * 0.03, u));
    });
    tok.position.set((lerp(cur[1], nxt[1], pk) - 3) * gp, 0.55, (lerp(cur[0], nxt[0], pk) - 3) * gp); pop(tok, S(p0 - 0.4, p0, u) * gridOn);
    for (let j = 1; j < n; j++) label(`hi ${j}`, V((j - 3) * gp, 0, -3.9 * gp - 0.3), "small dim", S(0.5, 1.2, u) * gridOn);
    for (let i = 0; i < n - 1; i++) label(`lo ${i}`, V(-3.6 * gp - 0.9, 0, (i - 3) * gp), "small dim", S(0.5, 1.2, u) * gridOn);
    label("each tile = one pair (lo, hi)", V(0, 0, 3.5 * gp + 0.4), "tag", S(lt(0) + 1, lt(0) + 1.8, u) * (1 - S(lt(1), lt(1) + 0.4, u)) * gridOn);
    label(`brute force: ${bf} pairs`, V(-5.0, 0, 3.0), "code amber", S(b0, b0 + 0.4, u) * gridOn);
    label(`two pointers: ${twoOn ? Math.min(PATH.length, pa + 1) : 0} steps`, V(5.0, 0, 3.0), "code teal", S(p0 - 0.4, p0, u) * gridOn);
    label("lo++ crosses out a row · hi-- a column", V(0, 0, -3.9 * gp - 1.2), "tag teal", win(p0, lt(2) + 0.5, u) * gridOn);
    label("hash map: O(n) time, O(n) space", V(0, 0, -3.9 * gp - 1.2), "tag violet", win(lt(2) + 0.6, lt(3), u) * gridOn);
    label("unsorted? sort first: O(n log n)", V(0, 0, -3.9 * gp - 1.2), "tag amber", S(lt(3) + 0.3, lt(3) + 0.9, u) * gridOn);
    // 3-sum
    const on3 = S(lt(4) + 0.1, lt(4) + 0.7, u);
    T3.cells.forEach((c) => pop(c, on3));
    T3.vals.forEach((v, j) => label(String(v), T3.pos(j).add(V(0, 0, 0.52)), "num", on3));
    const s0 = lt(4) + 2.2, sd = 2.4; const fi = clamp(Math.floor((u - s0) / sd), 0, 3), fk = clamp((u - s0) / sd - fi);
    const ipos = T3.pos(fi).x, lpos = T3.pos(0).lerp(T3.pos(1), lerp(fi + 1, (fi + 6) / 2 - 0.2, fk)).x, rpos = T3.pos(0).lerp(T3.pos(1), lerp(5, (fi + 6) / 2 + 0.2, fk)).x;
    const v3 = S(s0 - 0.5, s0, u) * on3;
    at(pi, ipos, 1.95, 0.5); at(pl, lpos, 1.95, 0.5); at(pr, rpos, 1.95, 0.5); pop(pi, v3); pop(pl, v3); pop(pr, v3);
    T3.cells.forEach((c, j) => tint(c, colLerp(C.blue, C.violet, j === fi && u >= s0 - 0.5 ? 1 : 0)));
    label("i", V(ipos, 2.8, 0.5), "violet", v3); label("L", V(lpos, 2.8, 0.5), "teal", v3); label("R", V(rpos, 2.8, 0.5), "amber", v3);
    label(`fix ${T3.vals[fi]} · find a pair summing to ${-T3.vals[fi]}`, V(0, 3.7, 0.5), "code violet", v3);
    label("n fixes × O(n) scan = O(n²)", V(0, -1.2, 1.6), "tag teal", S(lt(4) + 6.5, lt(4) + 7.2, u));
    keyTag("3-sum: O(n²), not O(n³)", S(lt(4) + 7.4, lt(4) + 8.2, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 1, title: "Two pointers", color: C.teal,
  takeaway: "Sorted plus a pair: move inward, every skip is proven safe. O(n) time, O(1) space.",
  beats: [
    { t: "Pair sum from both ends", scene: FILM[1] },
    { t: "Why skipping is safe", scene: B2 },
    { t: "Read and write pointers", scene: B3 },
    { t: "Cost, and 3-sum", scene: B4 },
  ],
});
