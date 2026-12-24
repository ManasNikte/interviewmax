// Lesson video dsa-16 · Heap / top K. Beat 1 reuses the film's top-K heap scene; beats 2-5 cover the cut-off trace and
// array layout with costs, top-K frequent (the code problem), the two-heap running median, heapify O(n) / quickselect.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, sph, at, setOpacity, pop, tint, colLerp, rod, arrow, cell,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, seq } from "../../kits/dsa/kit.js";

const PANEL = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const RCAM = (u, x = 2.6) => camKeys(u, [[0, V(x, 4.4, 16), V(x, 2.8, 0)]], 0.5);
const ball = (g, c = C.blue, r = 0.6) => { const n = sph(r, mat(c, { e: c, ei: 0.45 })); g.add(n); return n; };

// 2 · The top is the cut-off: stream 5 1 9 3 7 8 2 6, k = 3 → [7, 8, 9]; array layout; costs
const B2 = (() => {
  const g = new THREE.Group();
  const HP = [V(5.8, 5.6, 0), V(4.2, 3.9, 0), V(7.4, 3.9, 0)];
  const hs = HP.map((p, j) => { const s = ball(g, j ? C.violet : C.teal); s.position.copy(p); return s; });
  [1, 2].forEach((j) => { const r = rod(C.grey, 0.045, 0.3); r.userData.set(HP[0], HP[j]); g.add(r); });
  const arr = [0, 1, 2].map((j) => { const c = cell(C.violet, 1.0, 0.8, 0.6); at(c, 4.6 + j * 1.2, 1.4, 0); g.add(c); return c; });
  const inc = cell(C.blue, 0.85, 0.85, 0.85); g.add(inc);
  const STR = [5, 1, 9, 3, 7, 8, 2, 6];
  const HEAP = [[5], [1, 5], [1, 5, 9], [3, 5, 9], [5, 7, 9], [7, 8, 9], [7, 8, 9], [7, 8, 9]];
  const IN = [true, true, true, true, true, true, false, false];
  return { group: g, update(u, lt) {
    RCAM(u);
    const T = [lt(1) + 1.0, lt(1) + 1.6, lt(1) + 2.2, lt(2) + 0.4, lt(2) + 1.5, lt(2) + 2.6, lt(2) + 4.2, lt(2) + 5.4];
    const started = u >= T[0]; const { i } = seq(u, T, 0.5); const H = started ? HEAP[i] : [];
    // the newcomer flies in from the left: into the root (or a free slot), or down and out
    let j = T.findIndex((t) => u >= t - 0.7 && u < t + 0.25); const fly = j >= 0; if (j < 0) j = 0;
    const k = S(T[j] - 0.7, T[j], u), dest = IN[j] ? HP[Math.max(0, Math.min(2, HEAP[j].indexOf(STR[j])))] : V(3.2, 2.2, 0);
    inc.position.copy(V(1.8, 5.6, 0).lerp(dest, k)); pop(inc, fly ? 1 - S(T[j] + 0.05, T[j] + 0.25, u) : 0);
    tint(inc, IN[j] ? C.blue : C.red);
    if (inc.visible) label(String(STR[j]), inc.position.clone().add(V(0, 0, 0.5)), "num s", 1);
    hs.forEach((s, q) => pop(s, H[q] !== undefined ? 1 : 0));
    hs.forEach((s, q) => { if (H[q] !== undefined) label(String(H[q]), HP[q].clone().add(V(0, 0, 0.65)), "num s", 1); });
    arr.forEach((c, q) => { pop(c, H[q] !== undefined ? S(lt(1) + 0.4, lt(1) + 0.9, u) : 0); if (H[q] !== undefined) label(String(H[q]), V(4.6 + q * 1.2, 1.4, 0.4), "num s", S(lt(1) + 0.4, lt(1) + 0.9, u)); });
    [0, 1, 2].forEach((q) => label(`[${q}]`, V(4.6 + q * 1.2, 0.6, 0), "small dim", S(lt(1) + 0.4, lt(1) + 0.9, u)));
    label("top = cut-off", HP[0].clone().add(V(-2.4, 0.3, 0)), "small teal", S(lt(0) + 2.6, lt(0) + 3.2, u));
    const NOTE = { 3: "3 > 1 → replace", 4: "7 > 3 → replace", 5: "8 > 5 → replace", 6: "2 < 7 → thrown away", 7: "6 < 7 → thrown away" };
    if (NOTE[i]) label(NOTE[i], V(5.8, 7.0, 0), "code " + (IN[i] ? "amber" : "red"), S(T[i], T[i] + 0.3, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("i → 2i + 1, 2i + 2", V(5.8, 0.0, 0), "code violet", S(lt(3) + 2.6, lt(3) + 3.2, u));
    PANEL("n = 10,000,000    k = 10\n\nheap:  n log k ≈ 10⁷ × 3.3\n             ≈ 3.3 × 10⁷\nsort:  n log n ≈ 10⁷ × 23.3\n             ≈ 2.3 × 10⁸", S(lt(4) - 0.2, lt(4) + 0.4, u));
    fx("poof", V(3.2, 2.2, 0), u, T[6] + 0.05, { size: 0.9 });                                        // 2 is thrown away
    keyTag("push / pop O(log k) · peek O(1)", S(lt(0) + 4.0, lt(0) + 4.8, u), "teal");
  } };
})();

// 3 · Top K frequent: count, keep a size-k min-heap of (count, −value), pop and reverse
const B3 = (() => {
  const g = new THREE.Group(); const NUMS = [1, 1, 1, 2, 2, 3];
  const row = NUMS.map((v, i) => { const c = cell(C.blue, 0.8, 0.8, 0.6); at(c, 3.6 + i * 0.85, 5.1, 0); g.add(c); return c; });
  const towers = [[1, 3], [2, 2], [3, 1]].map(([v, n], t) => Array.from({ length: n }, (_, q) => { const c = cell([C.teal, C.violet, C.amber][t], 0.85, 0.55, 0.6); at(c, 4.0 + t * 1.3, 0.5 + q * 0.62, 0); g.add(c); return c; }));
  const HP = [V(8.6, 3.9, 0), V(7.8, 2.5, 0), V(9.4, 2.5, 0)];
  const hs = HP.map((p) => { const b = ball(g, C.violet, 0.5); b.position.copy(p); return b; });
  const hr = [1, 2].map((j) => { const r = rod(C.grey, 0.04, 0.3); r.userData.set(HP[0], HP[j]); g.add(r); return r; });
  return { group: g, update(u, lt) {
    RCAM(u);
    row.forEach((c, i) => { pop(c, S(lt(1) - 0.4, lt(1), u)); label(String(NUMS[i]), c.position.clone().add(V(0, 0, 0.45)), "num s", S(lt(1) - 0.4, lt(1), u)); });
    const ct = [lt(1) + 0.8, lt(1) + 1.6, lt(1) + 2.4];
    towers.forEach((tw, t) => tw.forEach((c) => pop(c, S(ct[t], ct[t] + 0.4, u))));
    ["1: 3", "2: 2", "3: 1"].forEach((s, t) => label(s, V(4.0 + t * 1.3, 0.5 + [3, 2, 1][t] * 0.62 + 0.15, 0), "small", S(ct[t], ct[t] + 0.4, u)));
    // heap states: (count, −value); top = worst
    const P1 = lt(2) + 1.4, P2 = lt(2) + 2.4, P3 = lt(4) + 0.5, POP = lt(4) + 1.4;
    const H = u < P1 ? [] : u < P2 ? ["(3, −1)"] : u < P3 ? ["(2, −2)", "(3, −1)"] : u < POP ? ["(1, −3)", "(3, −1)", "(2, −2)"] : ["(2, −2)", "(3, −1)"];
    hs.forEach((s, q) => { pop(s, H[q] ? 1 : 0); tint(s, q === 0 ? C.amber : C.violet); if (H[q]) label(H[q], HP[q].clone().add(V(0, 0, 0.6)), "small", 1); });
    hr.forEach((r, q) => { r.visible = !!H[q + 1]; });
    label("top = worst", HP[0].clone().add(V(1.35, 0.2, 0)), "small amber", S(P2, P2 + 0.5, u));
    label("size 3 > k → pop (1, −3)", V(8.6, 1.2, 0), "tag red", win(P3 + 0.3, POP + 1.2, u, 0.3));
    label("→ [1, 2]", V(8.6, 1.2, 0), "code teal", S(lt(4) + 3.4, lt(4) + 4.0, u));
    PANEL("counts = Counter(nums)\nheap = []            # top = worst\nfor value, cnt in counts.items():\n    heappush(heap, (cnt, -value))\n    if len(heap) > k:\n        heappop(heap)    # drop the weakest\nout = []\nwhile heap:\n    out.append(-heappop(heap)[1])\nreturn out[::-1]        # best first",
      S(lt(2) - 0.2, lt(2) + 0.4, u));
    fx("poof", HP[0], u, POP - 0.1, { size: 1.1 });                                                   // 3 (count 1) leaves the heap
    keyTag("max-heap in Python: negate", S(lt(3) + 3.6, lt(3) + 4.4, u), "amber");
  } };
})();

// 4 · Running median: lo = max-heap (lower half), hi = min-heap (upper half)
const B4 = (() => {
  const g = new THREE.Group(); const VALS = [5, 15, 1, 3];
  const cs = VALS.map(() => { const c = cell(C.blue, 1.1, 0.8, 0.7); g.add(c); return c; });
  const LOX = 4.6, HIX = 7.6, TOPY = 4.6;
  return { group: g, update(u, lt) {
    RCAM(u);
    const T = [lt(2) + 1.0, lt(2) + 1.7, lt(2) + 2.4, lt(2) + 3.1, lt(2) + 5.4];
    const ST = [
      { lo: [5], hi: [], m: "5" }, { lo: [5], hi: [15], m: "(5 + 15) / 2 = 10" }, { lo: [5, 1], hi: [15], m: "5" },
      { lo: [5, 3, 1], hi: [15], m: "" }, { lo: [3, 1], hi: [5, 15], m: "(3 + 5) / 2 = 4" },
    ];
    const started = u >= T[0] - 0.5; const { i, k, prev } = seq(u, T, 0.6);
    const posIn = (s, v) => { const a = s.lo.indexOf(v), b = s.hi.indexOf(v); return a >= 0 ? V(LOX, TOPY - a * 0.95, 0) : b >= 0 ? V(HIX, TOPY - b * 0.95, 0) : null; };
    VALS.forEach((v, j) => {
      const now = posIn(ST[i], v), was = posIn(ST[prev], v) || V(6.1, 7.0, 0);
      if (!now || !started || u < T[j] - 0.5) { pop(cs[j], 0); return; }
      const kk = i === j ? S(T[j] - 0.5, T[j], u) : k; const p = (i === j ? V(6.1, 7.0, 0) : was).clone().lerp(now, kk);
      cs[j].position.copy(p); pop(cs[j], 1);
      const top = ST[i].lo[0] === v || ST[i].hi[0] === v; tint(cs[j], top ? (ST[i].lo[0] === v ? C.teal : C.violet) : C.blue);
      label(String(v), p.clone().add(V(0, 0, 0.45)), "num s", 1);
    });
    label("lower half · max-heap", V(LOX - 0.4, TOPY + 1.0, 0), "small teal", S(lt(0) + 2.4, lt(0) + 3.0, u));
    label("upper half · min-heap", V(HIX + 0.4, TOPY + 1.0, 0), "small violet", S(lt(0) + 3.4, lt(0) + 4.0, u));
    label("sizes 3 vs 1 → move 5 up", V(6.1, 1.2, 0), "tag amber", win(T[3] + 0.6, T[4] + 0.8, u, 0.3));
    if (started && ST[i].m) label(`median ${ST[i].m}`, V(6.1, 6.1, 0), "code " + (i === 4 ? "teal" : "amber"), S(T[i] + 0.2, T[i] + 0.6, u));
    PANEL("if not lo or x <= -lo[0]:\n    heappush(lo, -x)      # max-heap\nelse:\n    heappush(hi, x)       # min-heap\nif len(lo) > len(hi) + 1:\n    heappush(hi, -heappop(lo))\nelif len(hi) > len(lo):\n    heappush(lo, -heappop(hi))",
      S(lt(1) - 0.2, lt(1) + 0.4, u));
    fx("sparkle", V(6.1, 6.1, 0.3), u, T[4] + 0.5, { size: 1.0 });                                   // median 4
    keyTag("insert O(log n) · median O(1)", S(lt(3) + 3.0, lt(3) + 3.8, u), "teal");
  } };
})();

// 5 · heapify in O(n) (bottom-up sift-down), and when to skip the heap
const B5 = (() => {
  const g = new THREE.Group();
  const SP = [V(5.6, 6.0, 0), V(4.0, 4.6, 0), V(7.2, 4.6, 0), V(3.2, 3.2, 0), V(4.8, 3.2, 0), V(6.4, 3.2, 0), V(8.0, 3.2, 0)];
  [1, 2, 3, 4, 5, 6].forEach((j) => { const r = rod(C.grey, 0.04, 0.3); r.userData.set(SP[(j - 1) >> 1], SP[j]); g.add(r); });
  const VALS = [9, 4, 7, 1, 8, 2, 6];
  const ns = VALS.map(() => ball(g, C.blue, 0.42));
  const ac = VALS.map(() => { const c = cell(C.blue, 0.7, 0.7, 0.5); g.add(c); return c; });
  const STEPS = [[9, 4, 7, 1, 8, 2, 6], [9, 4, 2, 1, 8, 7, 6], [9, 1, 2, 4, 8, 7, 6], [1, 9, 2, 4, 8, 7, 6], [1, 4, 2, 9, 8, 7, 6]];
  return { group: g, update(u, lt) {
    RCAM(u);
    const T = [0, lt(1) + 0.6, lt(1) + 1.8, lt(1) + 3.0, lt(1) + 4.0];
    const { i, k, prev } = seq(u, T, 0.6);
    VALS.forEach((v, j) => {
      const a = STEPS[prev].indexOf(v), b = STEPS[i].indexOf(v);
      const p = SP[a].clone().lerp(SP[b], k); ns[j].position.copy(p);
      const moved = STEPS[0].indexOf(v) !== b && u > T[1];
      tint(ns[j], colLerp(C.blue, moved ? C.amber : C.blue, 1));
      label(String(v), p.clone().add(V(0, 0, 0.5)), "num s", S(0.3, 0.9, u));
      const ax = V(3.2 + lerp(a, b, k) * 0.8, 1.2, 0); ac[j].position.copy(ax);
      label(String(v), ax.clone().add(V(0, 0, 0.4)), "small", S(0.3, 0.9, u));
    });
    const leaf = S(lt(1) + 4.6, lt(1) + 5.2, u);
    [3, 4, 5, 6].forEach((s) => label("leaf", SP[s].clone().add(V(0, -0.75, 0)), "small dim", leaf));
    label("leaves: no work · total O(n)", V(5.6, 7.2, 0), "tag teal", leaf);
    PANEL("heapq.heapify(arr)        # O(n)\n\nk close to n:\n    sorted(arr)[-k:]      # O(n log n)\n    quickselect           # O(n) average", S(lt(2) - 0.2, lt(2) + 0.4, u));
    keyTag("heapify O(n) < n pushes", S(lt(0) + 5.0, lt(0) + 5.8, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 16, title: "Heap / top K", color: C.teal,
  takeaway: "A size-k min-heap keeps the best k; its top is the cut-off: O(n log k).",
  beats: [
    { t: "Min-heap of size k", scene: FILM[16] },
    { t: "The top is the cut-off", scene: B2 },
    { t: "Top K frequent", scene: B3 },
    { t: "Running median", scene: B4 },
    { t: "Heapify, or skip it", scene: B5 },
  ],
});
