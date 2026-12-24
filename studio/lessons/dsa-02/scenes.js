// Lesson video dsa-02 · Sliding window. Beat 1 reuses the film's sliding-window scene; beats 2-5 cover the rest of what
// the quiz, exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glassBox, box, mat, setOpacity, pop, at, tint, colLerp, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeArray, seq, evenly } from "../../kits/dsa/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const DIM = 0x24384c;
// place a glass window box over cells [a, b] (fractional) of array A
function frame(wb, A, a, b, alpha, y = 0.5) {
  const xa = A.pos(0).lerp(A.pos(1), a).x - A.sp / 2 + 0.05, xb = A.pos(0).lerp(A.pos(1), b).x + A.sp / 2 - 0.05;
  wb.position.set((xa + xb) / 2, y, 0); wb.scale.set(Math.max(0.05, xb - xa), 1, 1); setOpacity(wb, alpha);
  return (xa + xb) / 2;
}

// 2 · Fixed-size window: add the newcomer, subtract the leaver
const B2 = (() => {
  const g = new THREE.Group(); const vals = [2, 1, 5, 1, 3, 2], K = 3, SUM = [8, 7, 9, 6];
  const A = makeArray(vals, { sp: 1.5 }); g.add(A.g);
  const wb = glassBox(1, 1.5, 1.6, C.teal, 0.1); g.add(wb);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5.8, 14.5), V(0, 0.9, 0)]], 0.6);
    const T = [lt(1) + 2.2, lt(2) + 3.6, lt(3) + 0.3, lt(3) + 1.6]; const { i, k, prev } = seq(u, T, 0.6);
    const lo = lerp(prev, i, k), on = S(T[0] - 0.6, T[0], u);
    const mx = frame(wb, A, lo, lo + K - 1, on);
    A.cells.forEach((c, j) => tint(c, colLerp(C.blue, C.teal, on * (j >= i && j < i + K ? 1 : 0))));
    vals.forEach((v, j) => label(String(v), A.pos(j).add(V(0, 0, 0.52)), "num", S(0.3, 1.2, u)));
    // the slide: +entering, −leaving (shown for the first slide while the narration explains it, then briefly for the others)
    const inOut = (t, a) => win(t - 0.2, t + (a ? 4.5 : 1.1), u, 0.3);
    [1, 2, 3].forEach((s) => {
      const t = T[s] - (s === 1 ? 2.6 : 0.1), a = inOut(t, s === 1);
      label(`+${vals[s + K - 1]}`, A.pos(s + K - 1).add(V(0, 1.55, 0)), "code teal", a);
      label(`−${vals[s - 1]}`, A.pos(s - 1).add(V(0, 1.55, 0)), "code red", a);
    });
    label(`sum = ${SUM[i]}`, V(mx, -1.05, 0.9), "code teal", S(lt(1) + 2.6, lt(1) + 3.2, u));
    // the list of window sums
    const got = T.filter((t) => u >= t + 0.6).length;
    const nk = S(lt(3) + 2.4, lt(3) + 3.0, u);
    label(`windows: ${SUM.slice(0, got).join(", ")}`, V(0, 3.9, 0), "tag", got ? 1 - nk : 0);
    label("8, 7, 9, 6: n − k + 1 = 4 windows", V(0, 3.9, 0), "tag violet", nk);
    keyTag("O(n): +1 in, −1 out", S(lt(3) + 1.8, lt(3) + 2.6, u), "teal");
  } };
})();

// 3 · Jump with last seen: "pwwkew", then the "abba" trap
const B3 = (() => {
  const g = new THREE.Group();
  const P = makeArray("pwwkew".split(""), { color: C.violet, sp: 1.4 }); g.add(P.g);
  const Q = makeArray("abba".split(""), { color: C.violet, sp: 1.6 }); g.add(Q.g);
  const wb = glassBox(1, 1.5, 1.6, C.teal, 0.1); g.add(wb);
  const wq = glassBox(1, 1.5, 1.6, C.teal, 0.1); g.add(wq);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5.8, 14), V(0, 0.9, 0)]], 0.5);
    const swap = S(lt(2) - 0.4, lt(2) + 0.3, u), pOn = S(0.3, 1.0, u) * (1 - swap), qOn = S(lt(2) + 0.1, lt(2) + 0.8, u);
    // pwwkew: i = 0, 1, 2 (the jump)
    const PT = [lt(1) + 0.2, lt(1) + 1.2, lt(1) + 2.2, lt(1) + 4.6]; const p = seq(u, PT, 0.5);
    const PW = [[0, 0], [0, 1], [0, 2], [2, 2]];   // window while i reaches 2, then lo jumps to 2
    const plo = lerp(PW[p.prev][0], PW[p.i][0], p.k), phi = lerp(PW[p.prev][1], PW[p.i][1], p.k);
    const pw = S(PT[0] - 0.4, PT[0], u) * pOn;
    frame(wb, P, plo, phi, pw);
    const rep = p.i === 2 ? 1 : 0;
    P.cells.forEach((c, j) => { pop(c, pOn); tint(c, colLerp(C.violet, j === 2 && rep ? C.red : j <= p.i && j >= PW[p.i][0] ? C.teal : C.violet, u >= PT[0] ? 1 : 0)); });
    P.vals.forEach((v, j) => label(v, P.pos(j).add(V(0, 0, 0.52)), "num", pOn));
    P.vals.forEach((v, j) => label(String(j), P.pos(j).add(V(0, -0.85, 0.5)), "small dim", pOn));
    const LASTP = ["last: p 0", "last: p 0 · w 1", "last: p 0 · w 1", "last: p 0 · w 2"];
    label(LASTP[p.i], V(0, 3.4, 0), "code violet", pw);
    label("w seen at 1 → lo = 2", V(P.pos(2).x, 2.2, 0), "tag red", win(PT[2], lt(2) - 0.4, u) * pOn);
    // abba: i = 0..3; at i = 3, a was last seen at 0 < lo = 2: keep lo. The wrong rule jumps back to 1.
    const QT = [lt(2) + 1.0, lt(2) + 1.8, lt(2) + 2.6, lt(2) + 3.4]; const q = seq(u, QT, 0.45);
    const QW = [[0, 0], [0, 1], [2, 2], [2, 3]];
    const wrong = S(lt(3) + 0.3, lt(3) + 1.0, u) * (1 - S(lt(3) + 5.2, lt(3) + 5.8, u));
    const right = S(lt(3) + 5.8, lt(3) + 6.6, u);
    const qlo = lerp(QW[q.prev][0], QW[q.i][0], q.k) - wrong, qhi = lerp(QW[q.prev][1], QW[q.i][1], q.k);
    const qw = S(QT[0] - 0.4, QT[0], u) * qOn;
    wq.children.forEach((m) => m.material && m.material.color.set(wrong > 0.5 ? C.red : C.teal));
    frame(wq, Q, qlo, qhi, qw);
    Q.cells.forEach((c, j) => { pop(c, qOn); tint(c, colLerp(C.violet, (j === 1 || j === 2) && wrong > 0.5 ? C.red : C.violet, 1)); });
    Q.vals.forEach((v, j) => label(v, Q.pos(j).add(V(0, 0, 0.52)), "num", qOn));
    Q.vals.forEach((v, j) => label(String(j), Q.pos(j).add(V(0, -0.85, 0.5)), "small dim", qOn));
    label(u < QT[2] ? "last: a 0 · b 1" : "last: a 0 · b 2", V(0, 3.4, 0), "code violet", qw * (1 - right));
    label("lo = 2 · a last seen at 0", V(0, 4.3, 0), "tag amber", win(lt(2) + 3.6, lt(3) + 0.3, u) * qOn);
    label("lo = 0 + 1 = 1 · \"bba\" repeats b · reports 3 ✗", V(0, 4.3, 0), "tag red", wrong);
    label("0 < lo: don't move · \"ba\" · length 2 ✓", V(0, 4.3, 0), "tag teal", right);
    label("lo = last[ch] + 1   only if last[ch] >= lo", V(0, 3.4, 0), "code teal", right);
    fx("boom", Q.pos(1).add(V(0, 0.8, 0)), u, lt(3) + 0.6, { size: 1.0, pal: "smoke" });   // lo went backwards: a repeat is counted
    fx("sparkle", Q.pos(2.5).add(V(0, 0.9, 0)), u, lt(3) + 6.4, { size: 1.0 });            // the guarded jump keeps "ba"
    keyTag("Never move lo backwards", S(lt(3) + 7.0, lt(3) + 7.8, u), "amber");
  } };
})();

// 4 · Shortest window with sum ≥ 7, and why the nested loop is still O(n)
const B4 = (() => {
  const g = new THREE.Group(); const vals = [2, 3, 1, 2, 4, 3];
  const A = makeArray(vals, { sp: 1.5 }); g.add(A.g);
  const wb = glassBox(1, 1.5, 1.6, C.amber, 0.1); g.add(wb);
  // [lo, hi, sum, best]
  const ST = [[0, 0, 2, 0], [0, 1, 5, 0], [0, 2, 6, 0], [0, 3, 8, 4], [1, 3, 6, 4], [1, 4, 10, 4], [2, 4, 7, 3], [3, 4, 6, 3], [3, 5, 9, 3], [4, 5, 7, 2], [5, 5, 3, 2]];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 5.8, 14.5), V(0, 0.9, 0)]], 0.5);
    const T = evenly(lt(1) + 4.5, lt(2) - 0.6, ST.length); const { i, k, prev } = seq(u, T, 0.45);
    const lo = lerp(ST[prev][0], ST[i][0], k), hi = lerp(ST[prev][1], ST[i][1], k);
    const on = S(T[0] - 0.5, T[0], u), st = ST[i], ok = st[2] >= 7;
    wb.children.forEach((m) => m.material && m.material.color.set(ok ? C.teal : C.amber));
    const mx = frame(wb, A, lo, hi, on);
    A.cells.forEach((c, j) => tint(c, colLerp(C.blue, ok ? C.teal : C.amber, on * (j >= st[0] && j <= st[1] ? 1 : 0))));
    vals.forEach((v, j) => label(String(v), A.pos(j).add(V(0, 0, 0.52)), "num", S(lt(1), lt(1) + 0.8, u)));
    label("target: sum ≥ 7", V(0, 4.2, 0), "tag", S(lt(1) + 0.4, lt(1) + 1, u) * (1 - S(lt(3) + 2.0, lt(3) + 2.4, u)));
    label(`sum ${st[2]} ${ok ? "≥ 7 → record, shrink" : i === ST.length - 1 ? "< 7 · end" : "< 7 → grow"}`, V(mx, 2.2, 0), "code " + (ok ? "teal" : "amber"), on * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)));
    label(`best = ${st[3] || "–"}`, V(0, 3.3, 0), "code teal", on);
    fx("sparkle", A.pos(4.5).add(V(0, 0.9, 0)), u, T[9] + 0.3, { size: 1.0 });   // 4 + 3: the shortest window, length 2
    // the move counters: hi moves n times, lo at most n
    const hiMoves = Math.min(5, ST.slice(1, i + 1).filter((s, j) => s[1] !== ST[j][1]).length), loMoves = ST.slice(1, i + 1).filter((s, j) => s[0] !== ST[j][0]).length;
    label(`hi moved ${u >= T[0] ? hiMoves : 0}  ·  lo moved ${u >= T[0] ? loMoves : 0}`, V(0, -1.2, 1.4), "code", on);
    label("each ≤ n  →  O(2n) = O(n)", V(0, 4.2, 0), "tag violet", S(lt(3) + 2.4, lt(3) + 3.0, u));
    keyTag("lo only moves forward", S(lt(3) + 1.5, lt(3) + 2.3, u), "violet");
  } };
})();

// 5 · When windows break: a counts map (monotonic), negatives (not), and the prefix-sum fix
const B5 = (() => {
  const g = new THREE.Group();
  const A = makeArray("aabc".split(""), { color: C.violet, sp: 1.4 }); A.g.position.set(-1.5, 0, 0); g.add(A.g);
  const wb = glassBox(1, 1.5, 1.6, C.teal, 0.1); g.add(wb);
  // count towers for a, b, c
  const towers = [0, 1, 2].map((j) => { const t = box(0.9, 1, 0.9, mat(C.violet, { e: C.violet, ei: 0.4 }), 0.05); g.add(t); return t; });
  const N = makeArray([3, -2, 4], { sp: 1.6 }); N.g.position.set(4.2, 0, 0); g.add(N.g);
  const nb = glassBox(1, 1.5, 1.6, C.amber, 0.1); g.add(nb);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6, 15), V(0, 1.1, 0)], [lt(2) - 0.4, V(2.6, 6, 14), V(2.6, 1.1, 0), 1.5]], 0.5);
    const c1 = S(lt(1) - 0.3, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.4, lt(2) + 0.2, u));
    // window steps: [0,1] {a2} → [0,2] {a2,b1} → [0,3] {a2,b1,c1} invalid → [1,3] → [2,3] {b1,c1} valid
    const WS = [[0, 1, [2, 0, 0]], [0, 2, [2, 1, 0]], [0, 3, [2, 1, 1]], [1, 3, [1, 1, 1]], [2, 3, [0, 1, 1]]];
    const T = [lt(1) + 0.2, lt(1) + 1.2, lt(1) + 2.4, lt(1) + 4.4, lt(1) + 5.4]; const { i, k, prev } = seq(u, T, 0.5);
    const lo = lerp(WS[prev][0], WS[i][0], k), hi = lerp(WS[prev][1], WS[i][1], k);
    const kinds = WS[i][2].filter((x) => x > 0).length, bad = kinds > 2 && u >= T[2] + 0.3;
    wb.children.forEach((m) => m.material && m.material.color.set(bad ? C.red : C.teal));
    A.g.position.x = -4.2; frame(wb, A, lo, hi, c1 * S(T[0] - 0.3, T[0], u));
    A.cells.forEach((c, j) => pop(c, c1)); A.vals.forEach((v, j) => label(v, A.pos(j).add(V(0, 0, 0.52)), "num", c1));
    towers.forEach((t, j) => { const h = Math.max(0.04, lerp(WS[prev][2][j], WS[i][2][j], k) * 0.9); t.scale.set(1, h, 1); at(t, 1.2 + j * 1.4, h / 2, 0); pop(t, c1); t.scale.y = h; tint(t, bad && WS[i][2][j] ? C.red : C.violet); });
    ["a", "b", "c"].forEach((ch, j) => label(ch, V(1.2 + j * 1.4, -0.6, 0.6), "num s", c1));
    label("counts map", V(2.6, 3.0, 0), "tag violet", c1);
    label(bad ? "3 keys > 2 → shrink" : `${kinds} kinds · valid`, V(-4.2, 2.4, 0), "code " + (bad ? "red" : "teal"), c1 * S(T[0], T[0] + 0.4, u));
    // negatives: sum after each element 3 → 1 → 5
    const n1 = S(lt(2) + 0.2, lt(2) + 0.8, u);
    N.cells.forEach((c, j) => pop(c, n1)); N.vals.forEach((v, j) => label(String(v), N.pos(j).add(V(0, 0, 0.52)), "num", n1));
    const ng = S(lt(2) + 3.0, lt(2) + 3.6, u);
    frame(nb, N, 0, ng, n1 * S(lt(2) + 1.2, lt(2) + 1.8, u));
    label(ng > 0.5 ? "grew → sum 3 → 1 ✗" : "sum 3", V(4.2, 2.4, 0), "code " + (ng > 0.5 ? "red" : "amber"), n1 * S(lt(2) + 1.4, lt(2) + 2, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.3, u)));
    tint(N.cells[1], colLerp(C.blue, C.red, ng));
    fx("boom", N.pos(1).add(V(0, 0.8, 0)), u, lt(2) + 3.4, { size: 0.9, pal: "smoke" });   // the rule stops being monotonic
    // the fix: running totals and a hash map of earlier totals (k = 2: totals 0, 3, 1, 5 → 3 − 2 = 1? no; 5 − 2 = 3 yes)
    const fx1 = S(lt(3) + 0.2, lt(3) + 0.8, u);
    ["p = 0", "p = 3", "p = 1", "p = 5"].forEach((s, j) => label(s, V(4.2 + (j - 1.5) * 1.6, -1.1, 1.0), "small teal", fx1 * S(lt(3) + 1.6 + j * 0.4, lt(3) + 2.0 + j * 0.4, u)));
    label("k = 2: at p = 5, an earlier p = 3 → [−2, 4]", V(4.2, 3.3, 0), "code teal", S(lt(3) + 3.8, lt(3) + 4.4, u));
    panel("p = 0; seen = {0: 1}\nfor x in a:\n    p += x\n    count += seen[p - k]\n    seen[p] += 1", fx1, "teal");
    keyTag("Negatives: prefix sums + map", S(lt(3) + 5.0, lt(3) + 5.8, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 2, title: "Sliding window", color: C.teal,
  takeaway: "Grow right, shrink left; each index in and out once. Negatives need prefix sums.",
  beats: [
    { t: "Grow, then shrink", scene: FILM[2] },
    { t: "Fixed-size window", scene: B2 },
    { t: "Jump with last seen", scene: B3 },
    { t: "Shortest, and the cost", scene: B4 },
    { t: "When windows break", scene: B5 },
  ],
});
