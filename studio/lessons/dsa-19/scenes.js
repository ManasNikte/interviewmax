// Lesson video dsa-19 · Dynamic programming. Beat 1 reuses the film's climbing-stairs scene; beats 2-5 cover recursion →
// memoisation and the state in words, the edit distance table (code problem) with rolling rows and LCS, coin change where
// greedy fails, and the 0/1 knapsack downward loop. Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, sph, at, setOpacity, pop, tint, colLerp, rod, arrow, cell,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM } from "../../kits/dsa/kit.js";

const PANEL = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const RCAM = (u, x = 2.6) => camKeys(u, [[0, V(x, 4.4, 16), V(x, 2.8, 0)]], 0.5);
const ball = (g, c = C.blue, r = 0.42) => { const n = sph(r, mat(c, { e: c, ei: 0.45 })); g.add(n); return n; };

// 2 · From recursion to a cache: ways(3) is asked twice
const B2 = (() => {
  const g = new THREE.Group();
  const N = [[5, 5.8, 6.0, -1], [4, 4.0, 4.6, 0], [3, 7.6, 4.6, 0], [3, 3.0, 3.2, 1], [2, 5.0, 3.2, 1], [2, 6.8, 3.2, 2], [1, 8.4, 3.2, 2], [2, 2.4, 1.8, 3], [1, 3.6, 1.8, 3]];
  const ns = N.map(([v, x, y]) => { const n = ball(g); at(n, x, y, 0); return n; });
  const rs = N.map(([v, x, y, p]) => { if (p < 0) return null; const r = rod(C.grey, 0.035, 0.3); r.userData.set(V(N[p][1], N[p][2], 0), V(x, y, 0)); g.add(r); return r; });
  const memo = [1, 1, 2, 3, 5, 8].map((v, i) => { const c = cell(C.teal, 0.8, 0.7, 0.5); at(c, 4.6 + i * 0.95, 0.55, 0); g.add(c); return c; });
  return { group: g, update(u, lt) {
    RCAM(u);
    const T = [0.5, lt(0) + 2.6, lt(0) + 3.2, lt(1) + 0.6, lt(1) + 1.0, lt(1) + 1.6, lt(1) + 2.0, lt(1) + 2.6, lt(1) + 3.0];
    const cached = S(lt(2) + 2.0, lt(2) + 2.8, u);
    ns.forEach((n, j) => { const k = S(T[j], T[j] + 0.4, u); const sub2 = j === 5 || j === 6; pop(n, Math.max(0.001, k * (sub2 ? 1 - 0.8 * cached : 1)));
      const rep = N[j][0] === 3 ? S(lt(1) + 1.0, lt(1) + 1.6, u) : 0; tint(n, j === 2 ? colLerp(colLerp(C.blue, C.amber, rep), C.teal, cached) : colLerp(C.blue, C.amber, rep)); });
    rs.forEach((r, j) => { if (r) setOpacity(r, S(T[j], T[j] + 0.4, u) * (j === 5 || j === 6 ? 1 - 0.8 * cached : 1)); });
    N.forEach(([v, x, y], j) => label(`ways(${v})`, V(x, y + 0.7, 0), "small" + (v === 3 ? " amber" : ""), S(T[j], T[j] + 0.4, u) * (j === 5 || j === 6 ? 1 - 0.8 * cached : 1)));
    label("asked twice", V(5.3, 3.9, 0), "tag amber", S(lt(1) + 1.4, lt(1) + 2.0, u) * (1 - cached));
    label("cache hit", V(7.6, 3.7, 0), "tag teal", cached);
    memo.forEach((c, i) => pop(c, S(lt(2) + 0.6 + i * 0.2, lt(2) + 0.9 + i * 0.2, u)));
    [1, 1, 2, 3, 5, 8].forEach((v, i) => { label(String(v), V(4.6 + i * 0.95, 0.55, 0.4), "num s", S(lt(2) + 0.6 + i * 0.2, lt(2) + 0.9 + i * 0.2, u)); label(`[${i}]`, V(4.6 + i * 0.95, -0.1, 0), "small dim", S(lt(2) + 0.6 + i * 0.2, lt(2) + 0.9 + i * 0.2, u)); });
    label("memo", V(3.5, 0.55, 0), "small teal", S(lt(2) + 0.6, lt(2) + 1.0, u));
    label("best = built from best sub-answers", V(2.8, 6.5, 0), "tag violet", win(lt(2) + 3.0, lt(3) - 0.2, u, 0.3));
    const words = u >= lt(3) + 0.2;
    PANEL((words ? "# state: ways(i) = ways to reach step i\n# transition: ways(i-1) + ways(i-2)\n# base: ways(0) = ways(1) = 1\n# order: i = 2, 3, …, n\n" : "") + "@cache\ndef ways(i):\n    if i <= 1: return 1\n    return ways(i - 1) + ways(i - 2)",
      S(lt(2) - 0.2, lt(2) + 0.4, u));
    keyTag("overlap + optimal substructure", S(lt(2) + 3.6, lt(2) + 4.4, u), "teal");
  } };
})();

// 3 · Edit distance: horse → ros = 3
const B3 = (() => {
  const g = new THREE.Group(); const A = "horse", B = "ros"; const R = A.length + 1, Cn = B.length + 1;
  const dp = Array.from({ length: R }, (_, i) => Array.from({ length: Cn }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i < R; i++) for (let j = 1; j < Cn; j++) dp[i][j] = A[i - 1] === B[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
  const X = (j) => 5.0 + j * 1.0, Y = (i) => 5.0 - i * 0.88;
  const cs = []; for (let i = 0; i < R; i++) for (let j = 0; j < Cn; j++) { const c = cell(C.blue, 0.85, 0.75, 0.4); at(c, X(j), Y(i), 0); g.add(c); cs.push(c); }
  const band = cell(C.violet, 4.1, 1.7, 0.2); g.add(band);
  return { group: g, update(u, lt) {
    RCAM(u);
    const base = (i, j) => lt(1) + 0.4 + (i + j) * 0.2;
    const inner = []; for (let i = 1; i < R; i++) for (let j = 1; j < Cn; j++) inner.push([i, j]);
    const ti = (q) => lt(2) + 0.6 + q * ((lt(3) - lt(2) - 1.2) / inner.length);
    let cur = -1; inner.forEach((_, q) => { if (u >= ti(q)) cur = q; });
    for (let i = 0; i < R; i++) for (let j = 0; j < Cn; j++) {
      const c = cs[i * Cn + j]; const q = inner.findIndex(([a, b]) => a === i && b === j);
      const t = i === 0 || j === 0 ? base(i, j) : ti(q); const on = S(t, t + 0.25, u);
      pop(c, S(lt(0) + 2.0, lt(0) + 2.6, u));
      const isCur = q === cur && u < lt(3) - 0.2, dep = cur >= 0 && u < lt(3) - 0.2 && ((i === inner[cur][0] - 1 && (j === inner[cur][1] || j === inner[cur][1] - 1)) || (i === inner[cur][0] && j === inner[cur][1] - 1));
      const match = i > 0 && j > 0 && A[i - 1] === B[j - 1];
      tint(c, (i === R - 1 && j === Cn - 1 && u > lt(3)) ? C.teal : isCur ? C.amber : dep ? C.violet : (i === 0 || j === 0) && on > 0.5 ? 0x3d6a8a : match ? 0x2f6f66 : C.blue);
      label(String(dp[i][j]), V(X(j), Y(i), 0.35), "num s", on);
    }
    [...B].forEach((ch, j) => label(ch, V(X(j + 1), Y(0) + 0.85, 0), "small amber", S(lt(0) + 2.4, lt(0) + 3.0, u)));
    [...A].forEach((ch, i) => label(ch, V(X(0) - 0.9, Y(i + 1), 0), "small amber", S(lt(0) + 2.4, lt(0) + 3.0, u)));
    label("\"\"", V(X(0), Y(0) + 0.85, 0), "small dim", S(lt(0) + 2.4, lt(0) + 3.0, u));
    label("o = o: copy ↖", V(X(3) + 2.1, Y(2), 0), "tag teal", win(ti(4), ti(6), u, 0.3));
    label("= 3 edits", V(X(3) + 1.9, Y(5), 0), "tag teal", S(lt(3) + 0.4, lt(3) + 1.0, u));
    const rb = win(lt(3) + 2.6, lt(4) - 0.2, u, 0.4); at(band, X(1.5), (Y(4) + Y(5)) / 2, -0.25); setOpacity(band, rb * 0.6); band.visible = rb > 0.01;
    label("only 2 rows live", V(X(3) + 2.1, (Y(4) + Y(5)) / 2, 0), "tag violet", rb);
    screenLabel("LCS(ABCBDAB, BDCABA) = 4, e.g. BCBA", 110, 790, "code violet", S(lt(4) + 1.4, lt(4) + 2.0, u));
    PANEL("prev = list(range(len(b) + 1))   # row 0\nfor i in range(1, len(a) + 1):\n    cur = [i] + [0] * len(b)     # col 0\n    for j in range(1, len(b) + 1):\n        if a[i-1] == b[j-1]:\n            cur[j] = prev[j-1]   # match\n        else:\n            cur[j] = 1 + min(prev[j],    # delete\n                             cur[j-1],   # insert\n                             prev[j-1])  # replace\n    prev = cur\nreturn prev[-1]",
      S(lt(1) - 0.2, lt(1) + 0.4, u));
    fx("sparkle", V(X(3), Y(5), 0.4), u, lt(3) + 0.3, { size: 1.0 });                                 // dp[5][3] = 3
    keyTag("O(m·n) time · 2 rows of space", S(lt(3) + 3.4, lt(3) + 4.2, u), "teal");
  } };
})();

// 4 · Coin change [1, 3, 4] → 6: greedy 3 coins, DP 2
const B4 = (() => {
  const g = new THREE.Group(); const DP = [0, 1, 2, 1, 1, 2, 2]; const X = (i) => 3.8 + i * 1.0, Y = 2.6;
  const cs = DP.map((_, i) => { const c = cell(C.blue, 0.85, 0.8, 0.5); at(c, X(i), Y, 0); g.add(c); return c; });
  const greedy = [4, 1, 1].map((v, i) => { const c = sph(0.38 + v * 0.05, mat(C.amber, { e: C.amber, ei: 0.5 })); at(c, 4.2 + i * 1.2, 4.7, 0); g.add(c); return c; });
  const best = [3, 3].map((v, i) => { const c = sph(0.5, mat(C.teal, { e: C.teal, ei: 0.5 })); at(c, 7.6 + i * 1.3, 4.7, 0); g.add(c); return c; });
  const deps = [5, 3, 2].map(() => { const a = arrow(C.violet, 0.045, 0.9); g.add(a); return a; });
  return { group: g, update(u, lt) {
    RCAM(u);
    greedy.forEach((c, i) => pop(c, S(lt(1) + 0.5 + i * 0.6, lt(1) + 0.9 + i * 0.6, u)));
    [4, 1, 1].forEach((v, i) => label(String(v), V(4.2 + i * 1.2, 4.7, 0.6), "num s", S(lt(1) + 0.5 + i * 0.6, lt(1) + 0.9 + i * 0.6, u)));
    label("greedy: 3 coins", V(5.4, 5.75, 0), "tag red", S(lt(1) + 2.2, lt(1) + 2.8, u));
    const tf = (i) => lt(2) + 0.4 + i * 0.35;
    cs.forEach((c, i) => { pop(c, S(lt(1) + 2.4, lt(1) + 2.8, u)); const on = S(tf(i), tf(i) + 0.3, u);
      tint(c, i === 6 && u > lt(3) ? C.teal : i === 3 && u > lt(3) - 0.4 ? C.violet : C.blue); label(on > 0.5 ? String(DP[i]) : "∞", V(X(i), Y, 0.35), "num s", S(lt(1) + 2.4, lt(1) + 2.8, u)); label(`dp[${i}]`, V(X(i), Y - 0.8, 0), "small dim", S(lt(1) + 2.4, lt(1) + 2.8, u)); });
    const dk = win(lt(2) + 2.8, lt(3) + 3.0, u, 0.4);
    [5, 3, 2].forEach((s, q) => { deps[q].userData.set(V(X(s), Y + 0.55, 0), V(X(6) - 0.15, Y + 0.6, 0).lerp(V(X(s), Y + 1.6 + q * 0.4, 0), 0)); setOpacity(deps[q], 0); });
    [5, 3, 2].forEach((s, q) => { const from = V(X(s), Y + 0.5, 0), to = V(X(6) - 0.1, Y + 0.5, 0); const mid = V((X(s) + X(6)) / 2, Y + 1.0 + q * 0.45, 0);
      deps[q].userData.set(from.clone().lerp(mid, 0.0).add(V(0, 0.4 + q * 0.4, 0)), to.clone().add(V(0, 0.4 + q * 0.4, 0))); setOpacity(deps[q], dk); tint(deps[q], s === 3 ? C.teal : C.violet); });
    label("1 + min(dp[5], dp[3], dp[2]) = 1 + 1", V(X(3), 0.9, 0), "code violet", S(lt(2) + 3.0, lt(2) + 3.6, u));
    best.forEach((c, i) => pop(c, S(lt(3) + 1.4 + i * 0.4, lt(3) + 1.8 + i * 0.4, u)));
    [3, 3].forEach((v, i) => label(String(v), V(7.6 + i * 1.3, 4.7, 0.6), "num s", S(lt(3) + 1.4 + i * 0.4, lt(3) + 1.8 + i * 0.4, u)));
    label("DP: 2 coins", V(8.25, 5.75, 0), "tag teal", S(lt(3) + 2.2, lt(3) + 2.8, u));
    PANEL("dp = [0] + [inf] * amount\nfor x in range(1, amount + 1):\n    for c in coins:\n        if c <= x:\n            dp[x] = min(dp[x], dp[x - c] + 1)", S(lt(2) - 0.2, lt(2) + 0.4, u));
    fx("sparkle", V(X(6), Y + 0.5, 0.3), u, lt(3) + 0.8, { size: 1.0 });
    keyTag("greedy needs a proof", S(lt(3) + 3.6, lt(3) + 4.4, u), "amber");
  } };
})();

// 5 · 0/1 knapsack in one array: upward reuses the item (6 ✗), downward uses it once (3 ✓)
const B5 = (() => {
  const g = new THREE.Group(); const X = (w) => 4.4 + w * 1.15, YU = 4.6, YD = 1.9;
  const up = [0, 1, 2, 3, 4].map((w) => { const c = cell(C.blue, 0.9, 0.8, 0.5); at(c, X(w), YU, 0); g.add(c); return c; });
  const dn = [0, 1, 2, 3, 4].map((w) => { const c = cell(C.blue, 0.9, 0.8, 0.5); at(c, X(w), YD, 0); g.add(c); return c; });
  const aU = arrow(C.red, 0.05, 1.0), aD = arrow(C.teal, 0.05, 1.0); g.add(aU, aD);
  const item = cell(C.amber, 1.4, 0.9, 0.7); at(item, 4.6, 6.0, 0); g.add(item);
  return { group: g, update(u, lt) {
    RCAM(u);
    pop(item, S(lt(1) + 0.2, lt(1) + 0.7, u)); label("w 2 · v 3", V(4.6, 6.0, 0.5), "small", S(lt(1) + 0.2, lt(1) + 0.7, u));
    label("capacity 4", V(7.2, 6.0, 0), "tag", S(lt(1) + 1.4, lt(1) + 2.0, u));
    // upward: w = 2, 3, 4
    const tu = [lt(2) + 0.6, lt(2) + 1.4, lt(2) + 2.6], vu = [3, 3, 6];
    const valU = (w) => (w < 2 ? 0 : u >= tu[w - 2] ? vu[w - 2] : 0);
    up.forEach((c, w) => { pop(c, S(lt(0) + 2.8, lt(0) + 3.3, u)); tint(c, w === 4 && u >= tu[2] ? C.red : w >= 2 && u >= tu[w - 2] ? C.amber : C.blue);
      label(String(valU(w)), V(X(w), YU, 0.35), "num s", S(lt(0) + 2.8, lt(0) + 3.3, u)); label(`[${w}]`, V(X(w), YU - 0.75, 0), "small dim", S(lt(0) + 2.8, lt(0) + 3.3, u)); });
    aU.userData.set(V(X(2), YU + 0.55, 0), V(X(4), YU + 0.55, 0)); setOpacity(aU, S(tu[2] - 0.4, tu[2], u));
    label("upward", V(X(0) - 1.3, YU, 0), "small red", S(lt(2), lt(2) + 0.4, u));
    label("dp[4] = dp[2] + 3 = 6 ✗ taken twice", V(X(2), YU - 1.25, 0), "code red", S(tu[2] + 0.2, tu[2] + 0.8, u));
    // downward: w = 4, 3, 2
    const td = [lt(3) + 0.6, lt(3) + 1.4, lt(3) + 2.2];          // w = 4, 3, 2
    const valD = (w) => (w < 2 ? 0 : u >= td[4 - w] ? 3 : 0);
    dn.forEach((c, w) => { pop(c, S(lt(3) - 0.2, lt(3) + 0.3, u)); tint(c, w >= 2 && u >= td[4 - w] ? C.teal : C.blue);
      label(String(valD(w)), V(X(w), YD, 0.35), "num s", S(lt(3) - 0.2, lt(3) + 0.3, u)); label(`[${w}]`, V(X(w), YD - 0.75, 0), "small dim", S(lt(3) - 0.2, lt(3) + 0.3, u)); });
    aD.userData.set(V(X(2), YD + 0.55, 0), V(X(4), YD + 0.55, 0)); setOpacity(aD, win(td[0] - 0.4, td[0] + 1.6, u, 0.3));
    label("downward", V(X(0) - 1.4, YD, 0), "small teal", S(lt(3), lt(3) + 0.4, u));
    label("dp[4] = old dp[2] + 3 = 3 ✓", V(X(2), YD - 1.25, 0), "code teal", S(td[0] + 0.2, td[0] + 0.8, u));
    PANEL("dp = [0] * (cap + 1)\nfor wt, val in items:\n    for w in range(cap, wt - 1, -1):  # down\n        dp[w] = max(dp[w], dp[w - wt] + val)", S(lt(0) - 0.2, lt(0) + 0.4, u));
    keyTag("0/1 knapsack: loop w downward", S(lt(3) + 3.4, lt(3) + 4.2, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 19, title: "Dynamic programming", color: C.teal,
  takeaway: "State in words, transition, base cases, order: then cache or fill a table.",
  beats: [
    { t: "Store, don't recompute", scene: FILM[19] },
    { t: "Recursion to a cache", scene: B2 },
    { t: "Edit distance table", scene: B3 },
    { t: "When greedy fails", scene: B4 },
    { t: "The knapsack loop", scene: B5 },
  ],
});
