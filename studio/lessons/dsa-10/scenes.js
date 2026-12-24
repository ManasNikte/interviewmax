// Lesson video dsa-10 · Monotonic stack. Beat 1 reuses the film's daily-temperatures scene; beats 2-4 cover the rest
// of what the quiz, exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, box, mat, glassBox, setOpacity, pop, at, tint, colLerp, cell, label, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, pointer } from "../../kits/dsa/kit.js";

const DIM = 0x24384c;
// bars of heights h (scaled by k) along x from x0 with spacing sp
function makeBars(g, hs, x0, sp, k, color = C.blue) {
  const bars = hs.map((h, j) => { const b = box(1.0, Math.max(0.05, h * k), 1.0, mat(color, { e: color, ei: 0.35 }), 0.06); at(b, x0 + j * sp, Math.max(0.05, h * k) / 2, 0); g.add(b); return b; });
  return { bars, X: (j) => x0 + j * sp, top: (j) => hs[j] * k };
}
// the stack: a column of cells (bottom to top) at x; items = list of labels
function drawStack(cells, x, items, alpha, cls = "small") {
  cells.forEach((c, j) => { at(c, x, 0.4 + j * 0.85, 0); pop(c, alpha * (j < items.length ? 1 : 0)); });
  items.forEach((t, j) => label(t, V(x, 0.4 + j * 0.85, 0.65), cls, alpha));
}
// the state active at time u: times[i] = when state i begins (state −1 before the first)
const at_ = (u, times) => { let s = -1; times.forEach((t, j) => { if (u >= t) s = j; }); return s; };

// 2 · Indices, not values; decreasing vs increasing; O(n)
const B2 = (() => {
  const g = new THREE.Group();
  const T1 = [73, 74, 75, 71, 69, 72, 76, 73]; const A = makeBars(g, T1.map((t) => t - 66), -7.2, 1.35, 0.38);
  const T2 = [5, 7, 6, 3]; const B = makeBars(g, T2, -3.6, 1.8, 0.55, C.violet);
  const cells = [0, 1, 2].map(() => { const c = cell(C.violet, 1.9, 0.7, 1.2); g.add(c); return c; });
  const cur = pointer(C.amber); g.add(cur);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.6, 6, 15), V(-0.6, 1.6, 0)]], 0.5);
    const swap = S(lt(2) - 0.4, lt(2) + 0.2, u), aOn = 1 - swap, bOn = S(lt(2) + 0.1, lt(2) + 0.7, u) * (1 - S(lt(3) + 0.4, lt(3) + 0.9, u) * 0);
    A.bars.forEach((b) => pop(b, aOn)); T1.forEach((t, j) => label(String(t), V(A.X(j), A.top(j) + 0.4, 0.55), "small", aOn));
    T1.forEach((t, j) => label(`day ${j}`, V(A.X(j), -0.5, 0.7), "small dim", aOn));
    // part A: stack [2, 5] waiting; day 6 (76) pops 5 (+1) then 2 (+4)
    const p1 = lt(1) + 3.4, p2 = lt(1) + 4.6;
    const stA = u < p1 ? ["day 2 · 75", "day 5 · 72"] : u < p2 ? ["day 2 · 75"] : ["day 6 · 76"];
    const sAOn = S(lt(0) + 2.0, lt(0) + 2.6, u) * aOn;
    at(cur, A.X(6), A.top(6) + 1.2, 0); pop(cur, S(p1 - 0.8, p1 - 0.3, u) * aOn);
    A.bars.forEach((b, j) => tint(b, colLerp(C.blue, C.teal, (j === 5 ? S(p1, p1 + 0.4, u) : j === 2 ? S(p2, p2 + 0.4, u) : 0))));
    label("+1", V(A.X(5), -1.2, 0.9), "num s teal", S(p1, p1 + 0.4, u) * aOn); label("+4", V(A.X(2), -1.2, 0.9), "num s teal", S(p2, p2 + 0.4, u) * aOn);
    label("6 − 2 = 4: needs the index", V(-0.6, 4.6, 0), "code teal", S(p2 + 0.3, p2 + 0.8, u) * aOn);
    label("stack holds indices · value = temps[i]", V(-0.6, 4.6, 0), "tag violet", win(lt(0) + 2.4, p2 + 0.3, u) * aOn);
    fx("poof", V(5.6, 1.25, 0), u, p1, { size: 0.9 });   // day 5 leaves the stack with its answer
    // part B: increasing stack for next smaller on [5, 7, 6, 3]
    B.bars.forEach((b) => pop(b, bOn)); T2.forEach((t, j) => label(String(t), V(B.X(j), B.top(j) + 0.4, 0.55), "small", bOn));
    const TB = [lt(2) + 2.4, lt(2) + 3.2, lt(2) + 5.4, lt(2) + 7.0];
    const sb = at_(u, TB); const STB = [["5"], ["5", "7"], ["5", "6"], ["3"]];
    const NS = { 1: [2, "6"], 0: [3, "3"], 2: [3, "3"] };   // index → [state when answered, next smaller]
    Object.entries(NS).forEach(([j, [s, v]]) => label(`→ ${v}`, V(B.X(+j), -0.6, 0.8), "num s teal", sb >= s ? bOn : 0));
    B.bars.forEach((b, j) => tint(b, colLerp(C.violet, C.teal, NS[j] && sb >= NS[j][0] ? 1 : 0)));
    label("decreasing → next greater · increasing → next smaller", V(-0.6, 4.6, 0), "tag", bOn * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)));
    label("each index: 1 push, ≤ 1 pop → O(n)", V(-0.6, 4.6, 0), "tag teal", S(lt(3) + 0.4, lt(3) + 1.0, u));
    drawStack(cells, 5.6, aOn > 0.5 ? stA : sb >= 0 ? STB[sb] : [], aOn > 0.5 ? sAOn : bOn * (sb >= 0 ? 1 : 0));
    label("stack", V(5.6, 3.3, 0), "small violet", Math.max(sAOn, bOn));
    keyTag("Store indices, not values", S(lt(1) + 5.4, lt(1) + 6.2, u), "violet");
  } };
})();

// 3 · Largest rectangle in a histogram: [3, 1, 4, 5, 2] + sentinel 0
const B3 = (() => {
  const g = new THREE.Group(); const H = [3, 1, 4, 5, 2, 0]; const K = 0.7;
  const R = makeBars(g, H.map((h) => h || 0.08), -5.2, 1.5, K);
  const rect = glassBox(1, 1, 1.3, C.teal, 0.25); g.add(rect);
  const cells = [0, 1, 2].map(() => { const c = cell(C.violet, 1.6, 0.7, 1.2); g.add(c); return c; });
  const cur = pointer(C.amber); g.add(cur);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6, 14), V(0, 1.7, 0)]], 0.5);
    const T = [lt(1) + 0.4, lt(1) + 1.6, lt(1) + 4.2, lt(1) + 5.4, lt(2) + 1.0, lt(2) + 2.4, lt(2) + 3.4, lt(3) + 1.6, lt(3) + 2.6, lt(3) + 3.4];
    const ST = [[0], [1], [1, 2], [1, 2, 3], [1, 2], [1], [1, 4], [1, 4], [1], []];
    const CI = [0, 1, 2, 3, 4, 4, 4, 5, 5, 5];   // current index for each state
    const s = at_(u, T), st = s >= 0 ? ST[s] : [];
    const sen = S(lt(3) + 0.6, lt(3) + 1.2, u);
    R.bars.forEach((b, j) => { pop(b, j < 5 ? S(0.3, 1, u) : sen); tint(b, colLerp(C.blue, j === 5 ? C.amber : DIM, j < 5 && s >= 0 && !st.includes(j) && j <= CI[s] && !(s >= 6 && j === 4) ? 0.6 : 0)); });
    H.forEach((h, j) => label(String(h), V(R.X(j), R.top(j) + 0.4, 0.55), "small", j < 5 ? S(0.3, 1, u) : sen));
    H.forEach((h, j) => label(`i ${j}`, V(R.X(j), -0.5, 0.7), "small dim", j < 5 ? S(0.3, 1, u) : sen));
    at(cur, R.X(s >= 0 ? CI[s] : 0), (H[s >= 0 ? CI[s] : 0] || 0.1) * K + 1.2, 0); pop(cur, s >= 0 ? 1 : 0);
    drawStack(cells, 5.4, st.map((j) => `i ${j} · h ${H[j]}`), S(T[0] - 0.4, T[0], u));
    label("stack", V(5.4, 3.3, 0), "small violet", S(T[0] - 0.4, T[0], u));
    // the area-8 rectangle: bars 2..3 at height 4 (popped at state 5: i = 4, s = 1)
    const r8 = S(T[5] + 0.3, T[5] + 0.9, u);
    rect.scale.set(2 * 1.5 - 0.1, 4 * K, 1); rect.position.set((R.X(2) + R.X(3)) / 2, 2 * K, 0); setOpacity(rect, r8);
    const MSG = { 0: "area 3 · width 1", 4: "pop 5: s = 2 → width 4 − 2 − 1 = 1 · area 5", 5: "pop 4: s = 1 → width 4 − 1 − 1 = 2 · area 8", 8: "sentinel pops 2: width 3 · area 6", 9: "pops 1: stack empty → width 5 · area 5" };
    const msgS = s === 1 ? 0 : s;
    if (MSG[msgS] !== undefined) label(MSG[msgS], V(0, 4.9, 0), "code " + (msgS === 5 ? "teal" : "amber"), win(T[s], (T[s + 1] ?? lt(4)) - 0.1, u, 0.25));
    label("width = i − s − 1", V(-3.0, 4.0, 0), "tag violet", S(lt(1) + 7.0, lt(1) + 7.6, u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("best: 8", V((R.X(2) + R.X(3)) / 2, 4 * K + 0.6, 0.7), "tag teal", r8);
    fx("sparkle", V((R.X(2) + R.X(3)) / 2, 2 * K, 0.8), u, T[5] + 0.3, { size: 1.2 });   // the largest rectangle is found
    label("sentinel 0", V(R.X(5), -1.2, 0.9), "small amber", sen);
    keyTag("Width = i − s − 1", S(lt(2) + 4.0, lt(2) + 4.8, u), "teal");
  } };
})();

// 4 · Circular next greater: [3, 1, 2], 2n steps with i % n, push only in the first pass
const B4 = (() => {
  const g = new THREE.Group(); const H = [3, 1, 2]; const K = 0.8;
  const R = makeBars(g, [...H, ...H], -5.6, 1.6, K);
  const cells = [0, 1, 2].map(() => { const c = cell(C.violet, 1.6, 0.7, 1.2); g.add(c); return c; });
  const cur = pointer(C.amber); g.add(cur);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6, 14), V(0, 1.5, 0)]], 0.5);
    const T = [lt(1) + 2.8, lt(1) + 3.8, lt(1) + 4.8, lt(2) + 0.8, lt(2) + 2.6, lt(2) + 3.4];
    const ST = [[0], [0, 1], [0, 2], [0], [0], [0]];
    const s = at_(u, T), st = s >= 0 ? ST[s] : [];
    R.bars.forEach((b, j) => { pop(b, j < 3 ? S(0.3, 1, u) : S(lt(1) + 1.4, lt(1) + 2.0, u)); tint(b, j >= 3 ? DIM : colLerp(C.blue, C.teal, (j === 1 && s >= 2) || (j === 2 && s >= 3) ? 1 : 0)); setOpacity(b, j >= 3 ? 0.7 : 1); });
    [...H, ...H].forEach((h, j) => label(String(h), V(R.X(j), h * K + 0.4, 0.55), j < 3 ? "small" : "small dim", j < 3 ? S(0.3, 1, u) : S(lt(1) + 1.4, lt(1) + 2.0, u)));
    [0, 1, 2, 3, 4, 5].forEach((i) => label(i < 3 ? `i ${i}` : `i ${i} → ${i % 3}`, V(R.X(i), -0.5, 0.7), "small dim", i < 3 ? S(0.3, 1, u) : S(lt(1) + 1.4, lt(1) + 2.0, u)));
    label("second pass (no pushes)", V((R.X(3) + R.X(5)) / 2, 3.4, 0), "tag", S(lt(1) + 1.6, lt(1) + 2.2, u));
    at(cur, R.X(Math.max(0, s)), (H[Math.max(0, s) % 3]) * K + 1.2, 0); pop(cur, s >= 0 ? 1 : 0);
    drawStack(cells, 5.0, st.map((j) => `i ${j} · ${H[j]}`), S(T[0] - 0.4, T[0], u));
    label("stack", V(5.0, 3.3, 0), "small violet", S(T[0] - 0.4, T[0], u));
    label("→ 2", V(R.X(1), -1.2, 0.9), "num s teal", s >= 2 ? 1 : 0);
    label("→ 3", V(R.X(2), -1.2, 0.9), "num s teal", s >= 3 ? 1 : 0);
    label("→ −1", V(R.X(0), -1.2, 0.9), "num s dim", S(lt(2) + 3.8, lt(2) + 4.3, u));
    fx("zap", V(R.X(3), H[0] * K + 0.3, 0.3), u, T[3], { to: V(R.X(2), H[2] * K + 0.3, 0.3), pal: "teal" });   // the wrapped 3 answers index 2
    keyTag("2n steps · i % n", S(lt(1) + 4.6, lt(1) + 5.4, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 10, title: "Monotonic stack", color: C.teal,
  takeaway: "Keep indices in order; the element that pops you is your answer. O(n).",
  beats: [
    { t: "Days still waiting", scene: FILM[10] },
    { t: "Indices and direction", scene: B2 },
    { t: "Largest rectangle", scene: B3 },
    { t: "Circular arrays", scene: B4 },
  ],
});
