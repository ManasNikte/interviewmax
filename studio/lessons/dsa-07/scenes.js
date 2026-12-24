// Lesson video dsa-07 · Merge intervals. Beat 1 reuses the film's merge scene; beats 2-5 cover the rest of what the
// quiz, exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, box, mat, rod, setOpacity, pop, at, tint, colLerp, cell, label, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM } from "../../kits/dsa/kit.js";

const DIM = 0x24384c;
// an interval bar on a number line X(v): set(s, e, z) re-spans it every frame
function bar(g, color, h = 0.5, d = 0.8) {
  const b = box(1, h, d, mat(color, { e: color, ei: 0.4 }), 0.06); g.add(b);
  b.userData.span = (X, s, e, z, y = h / 2) => { b.scale.set(Math.max(0.02, X(e) - X(s)), 1, 1); b.position.set((X(s) + X(e)) / 2, y, z); };
  return b;
}
const show = (b, k) => setOpacity(b, k);
function axis(g, X, a, b, z) { const r = rod(C.grey, 0.02, 0.3); r.userData.set(V(X(a), 0.02, z), V(X(b), 0.02, z)); g.add(r); return r; }

// 2 · Only the last one matters; the overlap test; touching intervals
const B2 = (() => {
  const g = new THREE.Group(); const X = (v) => (v - 10) * 0.62;
  const m1 = bar(g, C.teal), m2 = bar(g, C.teal), nw = bar(g, C.amber);
  const t1 = bar(g, C.blue), t2 = bar(g, C.violet), tm = bar(g, C.teal);
  const ax = axis(g, X, 0, 20, 2.2);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 9, 12), V(0, 0, 0.6)]], 0.5);
    const on = S(lt(0) + 1.5, lt(0) + 2.2, u), out = 1 - S(lt(2) - 0.4, lt(2) + 0.1, u);
    m1.userData.span(X, 1, 6, -0.8); m2.userData.span(X, 8, 12, -0.8);
    const nk = S(lt(1) + 3.0, lt(1) + 3.8, u); nw.userData.span(X, 14, 18, lerp(1.4, 0.4, nk));
    show(m1, on * out); show(m2, on * out); show(nw, S(lt(1) + 0.6, lt(1) + 1.2, u) * out);
    tint(m1, colLerp(C.teal, DIM, S(lt(1) + 0.4, lt(1) + 1.0, u)));
    label("[1, 6]", V(X(3.5), 0.9, -0.8), "small", on * out); label("[8, 12]  last", V(X(10), 0.9, -0.8), "small teal", on * out);
    label("[14, 18]  new", V(X(16), 0.9, lerp(1.4, 0.4, nk)), "small amber", S(lt(1) + 0.6, lt(1) + 1.2, u) * out);
    label("ends before 8 → can't reach", V(X(3.5), 0.4, 0.6), "tag dim", S(lt(1) + 0.8, lt(1) + 1.4, u) * out);
    label("14 > 12 → can't reach the last → start a new block", V(0, 0.4, 3.4), "tag amber", S(lt(1) + 4.0, lt(1) + 4.6, u) * out);
    [0, 5, 10, 15, 20].forEach((v) => label(String(v), V(X(v), 0, 2.7), "small dim", on));
    // the overlap test, then touching: [1, 3] + [3, 5] → [1, 5]
    label("a.start <= b.end  and  b.start <= a.end", V(0, 0.4, -2.6), "code", S(lt(2) + 0.4, lt(2) + 1.0, u));
    const tOn = S(lt(3) + 0.2, lt(3) + 0.8, u), mg = S(lt(3) + 3.4, lt(3) + 4.2, u);
    t1.userData.span(X, 1, 3, lerp(-0.8, 0.3, mg)); t2.userData.span(X, 3, 5, lerp(0.3, 0.3, mg)); tm.userData.span(X, 1, 5, 0.3, 0.3);
    show(t1, tOn * (1 - mg)); show(t2, tOn * (1 - mg)); show(tm, mg);
    label("[1, 3]", V(X(2), 0.9, -0.8), "small", tOn * (1 - mg)); label("[3, 5]", V(X(4), 0.9, 0.3), "small violet", tOn * (1 - mg));
    label("touch at 3 → [1, 5]", V(X(3), 1.0, 0.3), "tag teal", mg);
    label("<=  merges touching ·  <  keeps them apart", V(0, 0.4, 3.4), "code violet", S(lt(3) + 1.4, lt(3) + 2.0, u));
    fx("spark", V(X(3), 0.6, 0.3), u, lt(3) + 3.4, { size: 0.8 });   // the two ends meet at 3
    keyTag("Compare only with the last block", S(lt(1) + 5.0, lt(1) + 5.8, u), "teal");
  } };
})();

// 3 · Take the max end: [1, 10], [2, 3], [4, 5]
const B3 = (() => {
  const g = new THREE.Group(); const X = (v) => (v - 5.5) * 1.05;
  const I = [[1, 10], [2, 3], [4, 5]]; const bars = I.map(() => bar(g, C.blue));
  const res = bar(g, C.teal, 0.6, 0.9);
  axis(g, X, 0, 11, 3.4);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 9, 12), V(0, 0, 0.6)]], 0.5);
    const on = S(lt(0) + 1.2, lt(0) + 1.8, u);
    I.forEach(([s, e], j) => { bars[j].userData.span(X, s, e, -2.2 + j * 1.0); show(bars[j], on); label(`[${s}, ${e}]`, V(X(e) + 0.9, 0.3, -2.2 + j * 1.0), "small", on); });
    [0, 5, 10].forEach((v) => label(String(v), V(X(v), 0, 3.9), "small dim", on));
    // wrong (line 1): end overwritten 10 → 3 → 5; right (line 2): end = max → stays 10
    const w1 = S(lt(1) + 2.2, lt(1) + 2.8, u), w2 = S(lt(1) + 3.4, lt(1) + 4.0, u), right = S(lt(2) + 0.2, lt(2) + 1.2, u);
    const wrongEnd = lerp(lerp(10, 3, w1), 5, w2), end = lerp(wrongEnd, 10, right);
    res.userData.span(X, 1, end, 1.6, 0.3); show(res, S(lt(1) - 0.2, lt(1) + 0.4, u));
    const bad = S(lt(1) + 4.4, lt(1) + 5.0, u) * (1 - right);
    tint(res, colLerp(C.teal, C.red, bad + (w1 * (1 - right)) * 0.5));
    label(`[1, ${Math.round(end)}]`, V(X(end) + 1.0, 0.3, 1.6), "code " + (right > 0.5 ? "teal" : w1 > 0.5 ? "red" : ""), S(lt(1), lt(1) + 0.5, u));
    label("last.end = new.end → shrinks ✗", V(0, 0.3, 2.6), "tag red", bad);
    fx("boom", V(X(5), 0.6, 1.6), u, lt(1) + 4.4, { size: 0.9, pal: "smoke" });   // the block loses its true end
    label("last.end = max(last.end, new.end) ✓", V(0, 0.3, 2.6), "tag teal", S(lt(2) + 0.8, lt(2) + 1.4, u));
    keyTag("Extend with max(end)", S(lt(2) + 2.0, lt(2) + 2.8, u), "teal");
  } };
})();

// 4 · Meeting rooms: [0, 30], [5, 10], [15, 20] with a min-heap of end times
const B4 = (() => {
  const g = new THREE.Group(); const X = (v) => (v - 15) * 0.36 - 0.6;
  const M = [[0, 30], [5, 10], [15, 20]]; const ROOM = [0, 1, 1];
  const bars = M.map((m, j) => bar(g, [C.blue, C.violet, C.amber][j]));
  axis(g, X, 0, 30, 2.6);
  const heap = [0, 1].map(() => { const c = cell(C.violet, 1.3, 0.7, 1.0, 0.5); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 9, 12), V(0, 0, 0.6)]], 0.5);
    const T = [lt(1) + 2.4, lt(2) + 0.2, lt(2) + 4.8];   // meetings taken in start order
    M.forEach(([s, e], j) => { const k = S(T[j], T[j] + 0.6, u); bars[j].userData.span(X, s, e, -1.4 + ROOM[j] * 1.6); show(bars[j], k); label(`[${s}, ${e}]`, V(X((s + e) / 2), 0.9, -1.4 + ROOM[j] * 1.6), "small", k); });
    ["room 1", "room 2"].forEach((r, j) => label(r, V(X(0) - 1.3, 0.3, -1.4 + j * 1.6), "small dim", S(T[0], T[0] + 0.5, u) * (j ? S(T[1], T[1] + 0.5, u) : 1)));
    [0, 10, 20, 30].forEach((v) => label(String(v), V(X(v), 0, 3.1), "small dim", S(lt(1), lt(1) + 0.5, u)));
    // heap contents (sorted ends) over time: [30] → [10, 30] → pop 10 → [20, 30]
    const pop10 = S(lt(2) + 3.4, lt(2) + 3.9, u);
    const H = u < T[1] + 0.4 ? [30] : u < lt(2) + 3.4 ? [10, 30] : u < T[2] ? [30] : [20, 30];
    const hOn = S(T[0] + 0.3, T[0] + 0.8, u);
    heap.forEach((c, j) => { at(c, 6.6, 0.35 + j * 0.8, -0.4); pop(c, hOn * (j < H.length ? 1 : 0)); tint(c, j === 0 && H[0] !== 30 ? C.teal : C.violet); });
    H.forEach((v, j) => label(String(v), V(6.6, 0.35 + j * 0.8, 0.15), "num s", hOn));
    label("min-heap of ends", V(6.6, 2.4, -0.4), "tag violet", hOn);
    label("30 > 5: still busy → 2 rooms", V(0, 0.3, 3.9), "code amber", win(lt(2) + 0.6, lt(2) + 3.2, u));
    label("10 ≤ 15: ended → pop, push 20", V(0, 0.3, 3.9), "code teal", win(lt(2) + 3.4, lt(3), u));
    fx("poof", V(6.6, 0.35, -0.4), u, lt(2) + 3.4, { size: 0.8 });   // the finished meeting leaves the heap
    label("heap peaks at 2 → 2 rooms", V(0, 0.3, 3.9), "tag teal", S(lt(3) + 0.3, lt(3) + 0.9, u));
    keyTag("Pop ended meetings, then push", S(lt(2) + 5.4, lt(2) + 6.2, u), "violet");
  } };
})();

// 5 · Insert [4, 8] into a sorted list: copy before, merge the run, copy after
const B5 = (() => {
  const g = new THREE.Group(); const X = (v) => (v - 8.5) * 0.8;
  const L = [[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]]; const bars = L.map(() => bar(g, C.blue));
  const nw = bar(g, C.amber); const out = [[1, 2], [3, 10], [12, 16]].map((m, j) => bar(g, j === 1 ? C.teal : C.blue));
  axis(g, X, 0, 17, 3.2);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 9, 12), V(0, 0, 0.6)]], 0.5);
    const on = S(lt(0) + 1.0, lt(0) + 1.6, u), nOn = S(lt(0) + 2.6, lt(0) + 3.2, u);
    L.forEach(([s, e], j) => { bars[j].userData.span(X, s, e, -0.6); show(bars[j], on); label(`${s}–${e}`, V(X((s + e) / 2), 0.9, -0.6), "small", on); });
    nw.userData.span(X, 4, 8, -2.9); show(nw, nOn); label("insert 4–8", V(X(6), 0.9, -2.9), "small amber", nOn);
    const c1 = S(lt(1) + 0.4, lt(1) + 1.0, u), mg = S(lt(1) + 2.0, lt(1) + 3.0, u), c3 = S(lt(1) + 4.4, lt(1) + 5.0, u);
    const RUN = [1, 2, 3]; bars.forEach((b, j) => tint(b, colLerp(C.blue, RUN.includes(j) ? C.amber : C.blue, mg * 0.6)));
    out.forEach((b, j) => { const [s, e] = [[1, 2], [3, 10], [12, 16]][j]; b.userData.span(X, s, e, 1.5); show(b, [c1, mg, c3][j]); label(`[${s}, ${e}]`, V(X((s + e) / 2), 0.9, 1.5), "small " + (j === 1 ? "teal" : ""), [c1, mg, c3][j]); });
    label("copy", V(X(1.5), 0.3, 2.5), "small dim", c1); label("merge the run", V(X(6.5), 0.3, 2.5), "small teal", mg); label("copy", V(X(14), 0.3, 2.5), "small dim", c3);
    fx("spark", V(X(6.5), 0.6, 1.5), u, lt(1) + 2.6, { size: 0.9 });   // the overlapping run lands as one block
    [0, 5, 10, 15].forEach((v) => label(String(v), V(X(v), 0, 3.7), "small dim", on));
    label("sorted already: O(n) · unsorted: O(n log n) for the sort", V(0, 0.3, -3.4), "tag violet", S(lt(2) + 0.5, lt(2) + 1.1, u));
    keyTag("Insert: one O(n) pass", S(lt(1) + 5.4, lt(1) + 6.2, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 7, title: "Merge intervals", color: C.teal,
  takeaway: "Sort by start, compare with the last block, extend with the max end.",
  beats: [
    { t: "Sort, then sweep", scene: FILM[7] },
    { t: "Only the last one", scene: B2 },
    { t: "Take the max end", scene: B3 },
    { t: "Meeting rooms", scene: B4 },
    { t: "Insert an interval", scene: B5 },
  ],
});
