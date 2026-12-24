// Lesson video dsa-06 · Binary search. Beat 1 reuses the film's binary-search scene; beats 2-5 cover the rest of what
// the quiz, exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glassBox, box, mat, setOpacity, pop, at, tint, colLerp, cell, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeArray, pointer, seq } from "../../kits/dsa/kit.js";

const DIM = 0x24384c;
const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
// a glass bracket over cells [a, b] (fractional, inclusive) of array A
function frame(wb, A, a, b, alpha, y = 0.5) {
  const xa = A.pos(0).lerp(A.pos(1), a).x - A.sp / 2 + 0.05, xb = A.pos(0).lerp(A.pos(1), b).x + A.sp / 2 - 0.05;
  wb.position.set((xa + xb) / 2, y, A.g.position.z); wb.scale.set(Math.max(0.05, xb - xa), 1, 1); setOpacity(wb, alpha);
}

// 2 · The first true index: [1, 3, 3, 5, 8, 9], predicate "≥ 4", half-open [lo, hi)
const B2 = (() => {
  const g = new THREE.Group(); const a = [1, 3, 3, 5, 8, 9];
  const A = makeArray(a, { sp: 1.5 }); g.add(A.g);
  const P = a.map((v, j) => { const c = cell(v >= 4 ? C.teal : C.red, 1.0, 0.35, 0.8, 0.5); at(c, A.pos(j).x, 0.18, 1.5); g.add(c); return c; });
  const wb = glassBox(1, 1.5, 1.6, C.violet, 0.08); g.add(wb);
  const mk = pointer(C.amber); g.add(mk);
  // [lo, hi) and mid per step
  const ST = [[0, 6, 3], [0, 3, 1], [2, 3, 2], [3, 3, 3]];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6.5, 13.5), V(0, 0.8, 0.4)]], 0.5);
    a.forEach((v, j) => label(String(v), A.pos(j).add(V(0, 0, 0.52)), "num", S(0.3, 1.0, u)));
    a.forEach((v, j) => label(String(j), A.pos(j).add(V(0, -0.2, -0.9)), "small dim", S(0.3, 1.0, u)));
    P.forEach((c, j) => { const k = S(lt(1) + 3.6 + j * 0.3, lt(1) + 3.9 + j * 0.3, u); pop(c, k); });
    a.forEach((v, j) => label(v >= 4 ? "T" : "F", V(A.pos(j).x, 0.2, 1.95), "small " + (v >= 4 ? "teal" : "red"), S(lt(1) + 3.6 + j * 0.3, lt(1) + 3.9 + j * 0.3, u)));
    label("value ≥ 4 ?", V(-5.7, 0.2, 1.5), "tag", S(lt(1) + 1.6, lt(1) + 2.2, u));
    const T = [lt(2) + 0.2, lt(2) + 2.8, lt(2) + 4.2, lt(2) + 5.6]; const { i, k, prev } = seq(u, T, 0.5);
    const lo = lerp(ST[prev][0], ST[i][0], k), hi = lerp(ST[prev][1], ST[i][1], k), m = lerp(ST[prev][2], ST[i][2], k);
    const on = S(T[0] - 0.5, T[0], u), done = i === 3;
    frame(wb, A, lo, Math.max(lo, hi - 1), on * (done ? 1 - k : 1));
    at(mk, A.pos(0).lerp(A.pos(1), m).x, 1.95 + Math.sin(u * 3) * 0.07, 0); pop(mk, on * (done ? 0 : 1));
    A.cells.forEach((c, j) => tint(c, colLerp(C.blue, j === 3 ? C.teal : DIM, u >= T[0] && (j < ST[i][0] || j >= ST[i][1]) ? (j === 3 && done ? 1 : 0.7) : 0)));
    const MSG = ["mid 3: T → hi = 3", "mid 1: F → lo = 2", "mid 2: F → lo = 3", "lo = hi = 3: first true"];
    label(MSG[i], V(0, 3.2, 0), "code " + (done ? "teal" : "amber"), on);
    label("[lo, hi)", V(A.pos(0).lerp(A.pos(1), (lo + hi - 1) / 2).x, -1.1, 0.4), "small violet", on * (done ? 1 - k : 1));
    label("monotonic: F F F T T T, never T then F", V(0, 4.2, 0), "tag teal", S(lt(3) + 0.4, lt(3) + 1.0, u));
    keyTag("First index where it turns true", S(lt(2) + 6.2, lt(2) + 7.0, u), "teal");
  } };
})();

// 3 · Loops that never end: lo = mid when hi = lo + 1; overflow-safe mid
const B3 = (() => {
  const g = new THREE.Group(); const a = [2, 4, 7, 9];
  const A = makeArray(a, { sp: 1.6 }); A.g.position.set(3.6, 0, 0); g.add(A.g);
  const pl = pointer(C.teal), ph = pointer(C.violet), pm = pointer(C.amber); g.add(pl, ph, pm);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6, 13.5), V(0, 0.9, 0)]], 0.5);
    panel("closed:     lo, hi = 0, n - 1\n            while lo <= hi\n\nhalf-open:  lo, hi = 0, n\n            while lo < hi", S(lt(0) + 2.4, lt(0) + 3.0, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)));
    const on = S(lt(1) - 0.2, lt(1) + 0.5, u);
    A.cells.forEach((c) => pop(c, on)); a.forEach((v, j) => label(String(v), A.pos(j).add(V(0, 0, 0.52)), "num", on));
    a.forEach((v, j) => label(String(j), A.pos(j).add(V(0, -0.85, 0.6)), "small dim", on));
    // stuck: lo = 2, hi = 3, mid = 2; lo = mid keeps it at 2 (the pointer bobs in place); the fix moves lo to 3
    const fix = S(lt(2) + 0.4, lt(2) + 1.2, u);
    const bob = Math.abs(Math.sin((u - lt(1)) * 3.2)) * 0.6 * win(lt(1) + 3.4, lt(2) + 0.4, u);
    const lx = lerp(A.pos(2).x, A.pos(3).x, fix);
    at(pl, lx - 0.45, 2.0 + bob, 0); at(ph, A.pos(3).x + 0.3, 2.0, 0); at(pm, A.pos(2).x, 2.0, 0);
    pop(pl, S(lt(1) + 0.4, lt(1) + 0.9, u)); pop(ph, S(lt(1) + 0.4, lt(1) + 0.9, u)); pop(pm, S(lt(1) + 2.0, lt(1) + 2.5, u) * (1 - fix));
    label("lo", V(lx - 0.45, 2.9 + bob, 0), "small teal", S(lt(1) + 0.4, lt(1) + 0.9, u));
    label("hi", V(A.pos(3).x + 0.3, 2.9, 0), "small violet", S(lt(1) + 0.4, lt(1) + 0.9, u));
    label("mid", V(A.pos(2).x + 0.1, 1.25, 0.6), "small amber", S(lt(1) + 2.0, lt(1) + 2.5, u) * (1 - fix));
    label("mid = (2 + 3) // 2 = 2", V(-2.8, 2.8, 0), "code amber", S(lt(1) + 2.0, lt(1) + 2.5, u) * (1 - fix));
    label("lo = mid → lo = 2 again … forever", V(-2.8, 1.6, 0), "tag red", S(lt(1) + 3.6, lt(1) + 4.2, u) * (1 - fix));
    fx("fire", V(A.pos(2).x, 1.4, 0.4), u, lt(1) + 3.6, { until: lt(2) + 0.6, w: 0.7, size: 0.8 });   // the loop spins in place
    label("lo = mid + 1 → lo = 3 = hi: done", V(-2.8, 1.6, 0), "tag teal", fix * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)));
    label("mid = lo + (hi − lo) // 2", V(-2.8, 2.8, 0), "code teal", S(lt(3) + 0.4, lt(3) + 1.0, u));
    label("lo + hi can overflow 32-bit ints", V(-2.8, 1.6, 0), "tag amber", S(lt(3) + 2.6, lt(3) + 3.2, u));
    keyTag("Every step must shrink [lo, hi]", S(lt(2) + 1.4, lt(2) + 2.2, u), "amber");
  } };
})();

// 4 · Search the answer: ship [3, 2, 2, 4, 1, 4] within 3 days; capacities 4..16; probes 10, 7, 5, 6
const B4 = (() => {
  const g = new THREE.Group(); const w = [3, 2, 2, 4, 1, 4];
  const caps = Array.from({ length: 13 }, (_, i) => i + 4);
  const days = (c) => { let d = 1, cur = 0; const grp = []; w.forEach((x) => { if (cur + x > c) { d++; cur = 0; } cur += x; grp.push(d - 1); }); return { d, grp }; };
  const C0 = makeArray(caps, { sp: 0.95, w: 0.85, h: 0.6, color: C.blue }); C0.g.position.set(0, 0, -1.6); g.add(C0.g);
  const W = w.map((x) => { const c = cell(C.blue, 1.1, x * 0.35, 1.1, 0.45); g.add(c); return c; });
  const mk = pointer(C.amber); g.add(mk);
  const DC = [C.teal, C.violet, C.amber, C.red];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 8, 12.5), V(0, 0.4, 0.4)]], 0.5);
    const on = S(lt(0) + 2.0, lt(0) + 2.6, u);
    // probes (line 2): 10, 7, 5, 6
    const PR = [10, 7, 5, 6], T = [lt(2) + 0.1, lt(2) + 1.3, lt(2) + 2.6, lt(2) + 4.4];
    let pi = -1; T.forEach((t, j) => { if (u >= t) pi = j; });
    const probe = pi >= 0 ? PR[pi] : null, dd = probe ? days(probe) : null;
    // packages: x positions in a row; when a probe is active, coloured by day and spaced by day
    let x = -5.2;
    W.forEach((c, j) => { const h = w[j] * 0.35, gap = dd && j > 0 && dd.grp[j] !== dd.grp[j - 1] ? 0.8 : 0; x += (j ? 1.3 : 0) + gap; at(c, x, h / 2, 2.4); pop(c, on); tint(c, dd ? DC[Math.min(3, dd.grp[j])] : C.blue); });
    const xs = []; x = -5.2; W.forEach((c, j) => { const gap = dd && j > 0 && dd.grp[j] !== dd.grp[j - 1] ? 0.8 : 0; x += (j ? 1.3 : 0) + gap; xs.push(x); });
    w.forEach((v, j) => label(String(v), V(xs[j], w[j] * 0.35 + 0.35, 2.4), "num s", on));
    label(dd ? `capacity ${probe}: ${dd.d} days ${dd.d <= 3 ? "✓" : "✗"}` : "weights, in order", V(5.6, 0.4, 2.4), "code " + (dd ? (dd.d <= 3 ? "teal" : "red") : ""), on);
    // the capacity line: feasibility tint after lt(1)
    const fe = S(lt(1) + 3.0, lt(1) + 4.0, u);
    const cOn = S(lt(1) + 0.4, lt(1) + 1.0, u);
    C0.cells.forEach((c, j) => { pop(c, cOn); tint(c, colLerp(C.blue, days(caps[j]).d <= 3 ? C.teal : C.red, fe * 0.85)); });
    caps.forEach((v, j) => label(String(v), C0.pos(j).add(V(0, 0, 0.47)), "num s", cOn));
    label("max(w) = 4", C0.pos(0).add(V(0, 1.1, 0)), "small", cOn); label("sum(w) = 16", C0.pos(12).add(V(-0.4, 1.1, 0)), "small", cOn);
    label("✗ ✗ ✓ ✓ ✓ …  monotonic", V(0, 0.3, -3.3), "tag teal", fe * (1 - S(lt(2) - 0.2, lt(2) + 0.2, u)));
    at(mk, probe ? C0.pos(probe - 4).x : 0, 1.4 + Math.sin(u * 3) * 0.06, -1.6); pop(mk, pi >= 0 ? 1 : 0);
    const ans = S(T[3] + 0.5, T[3] + 1.0, u);
    label("answer: 6", V(C0.pos(2).x, 0.3, -4.2), "tag teal", ans);
    fx("sparkle", C0.pos(2).add(V(0, 0.8, 0)), u, T[3] + 0.4, { size: 1.0 });   // the smallest feasible capacity
    label("O(n) check × log(sum w) probes", V(0, 0.3, -3.3), "tag violet", S(lt(3) + 0.6, lt(3) + 1.2, u));
    keyTag("Search values, not indices", S(lt(1) + 4.4, lt(1) + 5.2, u), "teal");
  } };
})();

// 5 · Rotated arrays: [6, 7, 8, 1, 2, 3, 4, 5], find 2; one half around mid is always sorted
const B5 = (() => {
  const g = new THREE.Group(); const a = [6, 7, 8, 1, 2, 3, 4, 5], sp = 1.3, x0 = -(a.length - 1) * sp / 2;
  const bars = a.map((v, j) => { const h = v * 0.42; const b = box(1.0, h, 1.0, mat(C.blue, { e: C.blue, ei: 0.35 }), 0.06); at(b, x0 + j * sp, h / 2, 0); g.add(b); return b; });
  const half = glassBox(1, 4.0, 1.5, C.teal, 0.08); g.add(half);
  const mk = pointer(C.amber); g.add(mk);
  const ST = [[0, 7, 3, [4, 7]], [4, 7, 5, [4, 5]], [4, 4, 4, null]];   // lo, hi, mid, sorted half
  const X = (j) => x0 + j * sp;
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6.5, 14), V(0, 1.8, 0)]], 0.5);
    a.forEach((v, j) => label(String(v), V(X(j), v * 0.42 + 0.4, 0.55), "num s", S(0.3, 1.0, u)));
    a.forEach((v, j) => label(String(j), V(X(j), -0.5, 0.7), "small dim", S(0.3, 1.0, u)));
    label("one rotation: two sorted runs", V(0, 5.3, 0), "tag", S(lt(0) + 1.5, lt(0) + 2.1, u) * (1 - S(lt(1), lt(1) + 0.5, u)));
    const T = [lt(1) + 3.4, lt(2) + 0.2, lt(2) + 4.6]; const { i, k } = seq(u, T, 0.5);
    const st = ST[i], on = S(T[0] - 0.4, T[0], u);
    at(mk, X(st[2]), st[2] >= 0 ? a[st[2]] * 0.42 + 1.4 : 0, 0); pop(mk, on);
    const sh = st[3]; const hs = S(T[i] + 1.2, T[i] + 1.8, u) * on;
    if (sh) { half.position.set((X(sh[0]) + X(sh[1])) / 2, 2.0, 0); half.scale.set((sh[1] - sh[0] + 1) * sp, 1, 1); }
    setOpacity(half, sh ? hs : 0);
    const found = i === 2 ? S(T[2] + 0.2, T[2] + 0.7, u) : 0;
    bars.forEach((b, j) => tint(b, colLerp(C.blue, j === 4 && found ? C.teal : DIM, on && (j < st[0] || j > st[1]) ? 0.8 : j === 4 ? found : 0)));
    const MSG = ["mid holds 1 · 6 > 1 → right half sorted · 2 in (1, 5] → go right", "mid holds 3 · 2 ≤ 3 → left half sorted · 2 in [2, 3) → go left", "mid holds 2 → found at index 4"];
    label(MSG[i], V(0, 5.3, 0), "code " + (i === 2 ? "teal" : "amber"), on * S(T[i] + 0.3, T[i] + 0.8, u));
    fx("sparkle", V(X(4), 2 * 0.42 + 1.0, 0), u, T[2] + 0.3, { size: 1.0 });   // target found in O(log n) looks
    label("nums[lo] ≤ nums[mid] → left half sorted, else right", V(0, -1.6, 1.4), "code teal", S(lt(3) + 0.4, lt(3) + 1.0, u));
    keyTag("One half is always sorted", S(lt(1) + 5.6, lt(1) + 6.4, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 6, title: "Binary search", color: C.teal,
  takeaway: "Find where a monotonic predicate turns true, and make every step shrink the range.",
  beats: [
    { t: "Halve the range", scene: FILM[6] },
    { t: "The first true index", scene: B2 },
    { t: "Loops that never end", scene: B3 },
    { t: "Search the answer", scene: B4 },
    { t: "Rotated arrays", scene: B5 },
  ],
});
