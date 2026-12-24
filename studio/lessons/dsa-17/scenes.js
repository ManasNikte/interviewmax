// Lesson video dsa-17 · K-way merge. Beat 1 reuses the film's K-way merge scene; beats 2-5 cover (value, list, position)
// triples on the code problem, sequential vs pairwise merging, the smallest range (assignment), and external sort.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, sph, at, setOpacity, pop, tint, colLerp, rod, arrow, cell, box, glassBox,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM } from "../../kits/dsa/kit.js";

const PANEL = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const RCAM = (u, x = 2.6) => camKeys(u, [[0, V(x, 4.4, 16), V(x, 2.8, 0)]], 0.5);

// the code problem, simulated once: heap states and the output after each pop
const LISTS = [[1, 4, 5], [1, 3, 4], [2, 6]];
const SIM = (() => {
  let heap = LISTS.map((l, i) => [l[0], i, 0]); const st = [{ heap: heap.slice(), out: [] }]; const out = [];
  const cmp = (a, b) => a[0] - b[0] || a[1] - b[1];
  while (heap.length) { heap.sort(cmp); const [v, i, j] = heap.shift(); out.push([v, i, j]); if (j + 1 < LISTS[i].length) heap.push([LISTS[i][j + 1], i, j + 1]); heap.sort(cmp); st.push({ heap: heap.slice(), out: out.slice() }); }
  return st;
})();

// 2 · Remember where each value came from: (value, list, position)
const B2 = (() => {
  const g = new THREE.Group();
  const cs = LISTS.map((l, i) => l.map((v, j) => { const c = cell(C.blue, 0.8, 0.8, 0.6); g.add(c); return c; }));
  return { group: g, update(u, lt) {
    RCAM(u);
    const T = [lt(1) + 1.2, lt(2) + 0.8, lt(3) + 0.6, ...[0, 1, 2, 3, 4, 5].map((q) => lt(4) + 0.4 + q * 0.6)];
    let s = 0; T.forEach((t, q) => { if (u >= t) s = q + 1; }); s = Math.min(s, SIM.length) ; const st = s === 0 ? null : SIM[s - 1];
    const prevSt = s <= 1 ? null : SIM[s - 2]; const t0 = s ? T[s - 1] : 0; const k = S(t0, t0 + 0.5, u);
    const where = (state, i, j) => { if (!state) return V(4.4 + j * 1.0, 6.2 - i * 1.1, 0);
      const o = state.out.findIndex(([v, a, b]) => a === i && b === j); if (o >= 0) return V(3.8 + o * 0.85, 0.8, 0);
      const h = state.heap.findIndex(([v, a, b]) => a === i && b === j); if (h >= 0) return V(4.8 + h * 1.9, 2.7, 0);
      return V(4.4 + j * 1.0, 6.2 - i * 1.1, 0); };
    LISTS.forEach((l, i) => l.forEach((v, j) => {
      const p = where(prevSt ?? (s ? null : null), i, j).lerp(where(st, i, j), s ? k : 1); const c = cs[i][j];
      c.position.copy(p); pop(c, S(0.3, 0.9, u));
      const inH = st && st.heap.some(([x, a, b]) => a === i && b === j), out = st && st.out.some(([x, a, b]) => a === i && b === j);
      tint(c, out ? C.teal : inH ? C.amber : C.blue);
      label(String(v), p.clone().add(V(0, 0, 0.45)), "num s", S(0.3, 0.9, u));
      if (inH) label(`(${v}, ${i}, ${j})`, p.clone().add(V(0, 0.8, 0)), "small amber", k > 0.9 || st === prevSt ? 1 : S(t0 + 0.3, t0 + 0.6, u));
    }));
    [0, 1, 2].forEach((i) => label(`list ${i}`, V(3.0, 6.2 - i * 1.1, 0), "small", S(0.4, 1.0, u)));
    label("heap", V(3.0, 2.7, 0), "small amber", S(T[0], T[0] + 0.5, u));
    label("output", V(2.7, 0.8, 0), "small teal", S(T[1], T[1] + 0.5, u));
    label("tie: 1 = 1 → list 0 before list 1", V(6.6, 7.4, 0), "code amber", win(lt(3) + 0.2, lt(4) + 0.2, u, 0.3));
    label("heap size ≤ k = 3", V(6.6, 7.4, 0), "code teal", S(lt(4) + 0.4, lt(4) + 0.9, u));
    PANEL("heap = [(lst[0], i, 0)\n        for i, lst in enumerate(lists) if lst]\nheapify(heap)\nwhile heap:\n    value, i, j = heappop(heap)\n    out.append(value)\n    if j + 1 < len(lists[i]):\n        heappush(heap, (lists[i][j + 1], i, j + 1))",
      S(lt(1) - 0.2, lt(1) + 0.4, u));
    fx("sparkle", V(6.8, 0.8, 0.4), u, T[8] + 0.3, { size: 1.0 });                                   // merged: 1 1 2 3 4 4 5 6
    keyTag("O(N log k) · O(k) space", S(lt(4) + 4.4, lt(4) + 5.2, u), "teal");
  } };
})();

// 3 · One at a time (first list re-copied up to k times) vs pairs (log k levels)
const B3 = (() => {
  const g = new THREE.Group(); const K = 8; const X = (i) => -0.4 + i * 1.15;
  const blocks = Array.from({ length: K }, (_, i) => { const c = cell(i === 0 ? C.red : C.blue, 0.9, 0.6, 0.6); at(c, X(i), 6.2, 0); g.add(c); return c; });
  const seqB = Array.from({ length: K - 1 }, () => { const c = cell(C.amber, 1, 0.6, 0.6); g.add(c); return c; });
  const lv = [4, 2, 1].map((n, l) => Array.from({ length: n }, (_, q) => { const w = 1.15 * (K / n) - 0.25; const c = cell(C.teal, w, 0.6, 0.6);
    at(c, X(q * (K / n)) + (K / n - 1) * 1.15 / 2, 4.6 - l * 1.4, 0); g.add(c); return c; }));
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(3.6, 4.6, 15), V(3.6, 3.4, 0)]], 0.4);
    const sOn = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    blocks.forEach((b, i) => { pop(b, S(0.4 + i * 0.08, 0.8 + i * 0.08, u)); label(`L${i + 1}`, b.position.clone().add(V(0, 0, 0.4)), "small", S(0.6, 1.2, u)); });
    const st = (m) => lt(0) + 3.6 + m * ((lt(2) - lt(0) - 5.0) / (K - 1));
    let merged = 0; for (let m = 0; m < K - 1; m++) if (u >= st(m)) merged = m + 1;
    seqB.forEach((c, m) => { const on = m < merged; const w = 1.15 * (m + 2) - 0.25; c.scale.set(w, 1, 1); c.position.set(X(0) + (m + 1) * 1.15 / 2, 4.2 - m * 0.55 * 0, 0);
      pop(c, 0); });
    // the growing result: one bar whose left part (list 1) is re-copied each merge
    const bar = seqB[0]; const w = 1.15 * (merged + 1) - 0.25; bar.visible = merged > 0 && sOn > 0.01; bar.scale.set(Math.max(0.01, w), 1, 1); bar.position.set(X(0) + merged * 1.15 / 2, 4.4, 0); setOpacity(bar, sOn);
    label(`merges: ${merged} · L1 copied ${merged}×`, V(3.6, 3.3, 0), "code red", S(st(0), st(0) + 0.4, u) * sOn);
    label("O(N · k)", V(3.6, 2.4, 0), "tag red", S(lt(1) + 1.0, lt(1) + 1.6, u) * sOn);
    const pOn = S(lt(2) - 0.1, lt(2) + 0.4, u);
    lv.forEach((row, l) => row.forEach((c) => pop(c, pOn * S(lt(2) + 1.2 + l * 1.0, lt(2) + 1.6 + l * 1.0, u))));
    ["pairs", "pairs of pairs", "done"].forEach((s, l) => label(s, V(X(K - 1) + 1.6, 4.6 - l * 1.4, 0), "small teal", pOn * S(lt(2) + 1.4 + l * 1.0, lt(2) + 1.8 + l * 1.0, u)));
    label("each value moves log₂ 8 = 3 times → O(N log k)", V(3.6, 0.6, 0), "tag teal", S(lt(2) + 4.6, lt(2) + 5.2, u));
    keyTag("one by one O(Nk) · pairs O(N log k)", S(lt(2) + 5.4, lt(2) + 6.2, u), "teal");
  } };
})();

// 4 · Smallest range: heads in a min-heap, running max, advance the min, stop when a list runs out → [20, 24]
const B4 = (() => {
  const g = new THREE.Group(); const LS = [[4, 10, 15, 24, 26], [0, 9, 12, 20], [5, 18, 22, 30]];
  const cs = LS.map((l, i) => l.map((v, j) => { const c = cell(C.blue, 0.8, 0.75, 0.5); at(c, 4.2 + j * 1.0, 5.4 - i * 1.0, 0); g.add(c); return c; }));
  const NX = (v) => 3.6 + v * 0.19, NY = 1.3;
  const axis = rod(C.grey, 0.025, 0.3); axis.userData.set(V(NX(0), NY, 0), V(NX(30), NY, 0)); g.add(axis);
  const band = cell(C.amber, 1, 0.35, 0.3); g.add(band);
  const IDX = [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 1, 1], [1, 2, 1], [2, 2, 1], [2, 3, 1], [3, 3, 1], [3, 3, 2]];
  return { group: g, update(u, lt) {
    RCAM(u);
    const T = [lt(1) + 1.2, lt(3) + 1.3, ...[0, 1, 2, 3, 4, 5].map((q) => lt(3) + 2.2 + q * 0.4), lt(3) + 5.0];
    let s = -1; T.forEach((t, q) => { if (u >= t) s = q; });
    const stop = u >= lt(4) + 0.8;
    const id = s >= 0 ? IDX[s] : null;
    LS.forEach((l, i) => l.forEach((v, j) => { const c = cs[i][j]; pop(c, S(lt(0) + 2.0 + i * 0.3, lt(0) + 2.4 + i * 0.3, u));
      const head = id && id[i] === j, gone = id && j < id[i]; tint(c, head ? C.amber : gone ? 0x26323c : C.blue);
      label(String(v), c.position.clone().add(V(0, 0, 0.4)), "num s" + (gone ? " dim" : ""), S(lt(0) + 2.0 + i * 0.3, lt(0) + 2.4 + i * 0.3, u)); }));
    if (stop) { tint(cs[1][3], C.red); }
    [0, 5, 10, 15, 20, 25, 30].forEach((v) => label(String(v), V(NX(v), NY - 0.55, 0), "small dim", S(lt(1), lt(1) + 0.6, u)));
    if (id) {
      const hv = id.map((j, i) => LS[i][j]); const lo = Math.min(...hv), hi = Math.max(...hv);
      band.scale.set(Math.max(0.05, NX(hi) - NX(lo)), 1, 1); band.position.set((NX(lo) + NX(hi)) / 2, NY + 0.35, 0); pop(band, 1);
      tint(band, s === 8 ? C.teal : C.amber); band.scale.set(Math.max(0.05, NX(hi) - NX(lo)), 1, 1);
      label(`[${lo}, ${hi}] width ${hi - lo}`, V((NX(lo) + NX(hi)) / 2, NY + 1.05, 0), "code " + (s === 8 ? "teal" : "amber"), 1);
      label(`min ${lo} · max ${hi}`, V(6.2, 6.3, 0), "small amber", 1 - S(lt(4) - 0.2, lt(4) + 0.2, u));
    } else pop(band, 0);
    label("best [20, 24]", V(9.6, 0.6, 0), "tag teal", S(T[8] + 0.5, T[8] + 1.0, u));
    label("list empty → stop", V(9.4, 4.4, 0), "tag red", S(lt(4) + 0.8, lt(4) + 1.4, u));
    PANEL("heap = heads of all lists; hi = max(heads)\nwhile True:\n    lo, i, j = heappop(heap)\n    best = min(best, (hi - lo, lo, hi))\n    if j + 1 == len(lists[i]): break\n    nxt = lists[i][j + 1]\n    hi = max(hi, nxt)\n    heappush(heap, (nxt, i, j + 1))",
      S(lt(1) - 0.2, lt(1) + 0.4, u));
    fx("sparkle", V((NX(20) + NX(24)) / 2, NY + 0.4, 0.3), u, T[8] + 0.3, { size: 1.0 });            // the best window
    keyTag("advance the minimum", S(lt(2) + 1.6, lt(2) + 2.4, u), "amber");
  } };
})();

// 5 · External merge sort: 200 GB, 16 GB RAM → 13 sorted chunks → 13-way merge
const B5 = (() => {
  const g = new THREE.Group(); const N = 13; const X0 = -2.6, W = 0.78;
  const chunks = Array.from({ length: N }, (_, i) => { const c = cell(C.blue, W - 0.08, 0.7, 0.5); at(c, X0 + i * W, 6.4, 0); g.add(c); return c; });
  const ram = new THREE.Group(); const rb = glassBox(2.2, 1.4, 0.8, C.violet, 0.2); ram.add(rb); at(ram, 3.6, 4.2, 0); g.add(ram);
  const heads = Array.from({ length: N }, () => { const c = cell(C.amber, 0.32, 0.32, 0.32); g.add(c); return c; });
  const outBar = cell(C.teal, 1, 0.5, 0.5); g.add(outBar);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(2.4, 4.4, 15.5), V(2.4, 3.2, 0)]], 0.4);
    const t0 = lt(1) + 1.0, dt = (lt(2) - t0 - 0.8) / N;
    chunks.forEach((c, i) => {
      const a = t0 + i * dt, k1 = S(a, a + dt * 0.45, u), k2 = S(a + dt * 0.55, a + dt, u);
      const top = V(X0 + i * W, 6.4, 0), mid = V(3.6, 4.2, 0), bot = V(X0 + i * W, 1.6, 0);
      c.position.copy(u < a + dt * 0.5 ? top.clone().lerp(mid, k1) : mid.clone().lerp(bot, k2)); pop(c, S(0.4, 1.0, u));
      tint(c, k2 > 0 ? C.teal : C.blue);
    });
    pop(ram, S(lt(0) + 2.6, lt(0) + 3.2, u));
    label("RAM 16 GB", V(3.6, 5.25, 0), "small violet", S(lt(0) + 2.8, lt(0) + 3.4, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("200 GB log file", V(X0 - 1.6, 6.4, 0), "small", S(0.6, 1.2, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.2, u)));
    const done = chunks.filter((_, i) => u >= t0 + (i + 1) * dt).length;
    label(`sorted files: ${done}`, V(X0 - 1.6, 1.6, 0), "small teal", S(t0, t0 + 0.4, u));
    // merge: one head per file rises into the heap, the output grows
    const m0 = lt(2) + 0.6, mk = S(m0, m0 + 1.0, u);
    heads.forEach((h, i) => { at(h, lerp(X0 + i * W, 2.0 + (i % 7) * 0.45, mk), lerp(2.2, 3.9 + Math.floor(i / 7) * 0.45, mk), 0); pop(h, S(m0 - 0.2, m0 + 0.2, u)); });
    const grow = clamp((u - (m0 + 1.2)) / (lt(3) - m0 - 1.6));
    outBar.scale.set(Math.max(0.01, 6.0 * grow), 1, 1); outBar.position.set(5.6 + 3.0 * grow, 3.0, 0); pop(outBar, grow > 0 ? 1 : 0);
    label("min-heap: 1 line per file", V(3.4, 5.4, 0), "tag amber", S(m0 + 1.0, m0 + 1.6, u));
    label("sorted output →", V(7.2, 3.8, 0), "small teal", S(m0 + 1.6, m0 + 2.2, u));
    setOpacity(ram, 1 - S(lt(2) - 0.2, lt(2) + 0.3, u));
    keyTag("external merge sort", S(lt(2) + 4.0, lt(2) + 4.8, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 17, title: "K-way merge", color: C.teal,
  takeaway: "One head per list in a min-heap: pop the smallest, push its successor. O(N log k).",
  beats: [
    { t: "Heads in a min-heap", scene: FILM[17] },
    { t: "Where it came from", scene: B2 },
    { t: "Merge in pairs", scene: B3 },
    { t: "The smallest range", scene: B4 },
    { t: "Bigger than memory", scene: B5 },
  ],
});
