// Lesson video dsa-12 · Tree DFS. Beat 1 reuses the film's Tree DFS scene; beats 2-5 cover post-order return values
// (diameter), max path sum with clamped gains, BST validation (range down / in-order), real leaves and stack depth.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, sph, at, setOpacity, pop, tint, colLerp, rod, arrow, cell,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM } from "../../kits/dsa/kit.js";

const PANEL = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
function mkTree(g, P, PAR, r = 0.5) {
  const ns = P.map((p) => { const n = sph(r, mat(C.blue, { e: C.blue, ei: 0.4 })); n.position.copy(p); g.add(n); return n; });
  const rs = PAR.map((p, i) => { if (p < 0) return null; const x = rod(C.grey, 0.05, 0.3); x.userData.set(P[p], P[i]); g.add(x); return x; });
  return { ns, rs };
}
// five nodes: root, two children, and two grandchildren (left pair or right pair)
const P5L = [V(4, 5.2, 0), V(2, 3.4, 0), V(6, 3.4, 0), V(1, 1.6, 0), V(3, 1.6, 0)], PAR5L = [-1, 0, 0, 1, 1];
const P5R = [V(4, 5.2, 0), V(2, 3.4, 0), V(6, 3.4, 0), V(5, 1.6, 0), V(7, 1.6, 0)], PAR5R = [-1, 0, 0, 2, 2];
const RCAM = (u) => camKeys(u, [[0, V(2.6, 4.6, 16), V(2.6, 2.6, 0)]], 0.5);
const nums = (P, vals, a = 1) => P.forEach((p, j) => label(String(vals[j]), p.clone().add(V(0, 0, 0.55)), "num s", a));

// 2 · Diameter: post-order heights go up, best is kept on the side
const B2 = (() => {
  const g = new THREE.Group(); const { ns, rs } = mkTree(g, P5L, PAR5L);
  const VAL = [1, 2, 3, 4, 5], H = [3, 2, 1, 1, 1];
  return { group: g, update(u, lt) {
    RCAM(u);
    const FIN = [lt(3) + 1.0, lt(2) + 1.0, lt(3) + 0.2, lt(1) + 3.0, lt(1) + 3.8];    // post-order: 4, 5, 2, 3, 1
    const f = (j) => S(FIN[j], FIN[j] + 0.5, u);
    ns.forEach((n, j) => tint(n, colLerp(C.blue, C.teal, f(j))));
    const bend2 = S(lt(2) + 2.6, lt(2) + 3.2, u) * (1 - S(lt(3) + 1.0, lt(3) + 1.4, u)), bend1 = S(lt(3) + 1.4, lt(3) + 2.0, u);
    rs.forEach((r, j) => { if (!r) return; const on2 = (j === 3 || j === 4) ? bend2 : 0, on1 = (j === 3 || j === 1 || j === 2) ? bend1 : 0;
      tint(r, colLerp(colLerp(C.grey, C.amber, on2), C.teal, on1), 0.3 + 0.9 * Math.max(on1, on2)); });
    nums(P5L, VAL, S(0.3, 1.0, u));
    ns.forEach((n, j) => label(`h ${H[j]}`, P5L[j].clone().add(V(0.95, 0.35, 0)), "small teal", f(j)));
    [3, 4].forEach((j) => [-0.45, 0.45].forEach((dx) => label("0", P5L[j].clone().add(V(dx, -1.0, 0)), "small dim", win(lt(1) + 1.6, lt(2) + 0.4, u))));
    label("1 + 1 = 2 edges", P5L[1].clone().add(V(0, -1.05, 0.3)), "code amber", bend2);
    label("2 + 1 = 3 edges", P5L[0].clone().add(V(0, 1.2, 0)), "code teal", bend1);
    const best = u > lt(3) + 1.6 ? 3 : u > lt(2) + 2.8 ? 2 : 0;
    label(`best = ${best}`, V(8.8, 5.2, 0), "code " + (best === 3 ? "teal" : "amber"), S(lt(1) + 0.4, lt(1) + 0.9, u));
    label("leaves 4 and 5 return 1", V(2, 0.3, 0), "small", win(lt(1) + 3.6, lt(2) + 0.8, u));
    PANEL("best = 0\ndef height(node):\n    if node is None: return 0\n    left  = height(node.left)\n    right = height(node.right)\n    best = max(best, left + right)\n    return 1 + max(left, right)", S(lt(1) - 0.2, lt(1) + 0.4, u));
    fx("sparkle", P5L[0].clone().add(V(0, 1.2, 0)), u, lt(3) + 1.6, { size: 1.0 });               // the diameter: 3 edges
    keyTag("best = max(best, L + R)", S(lt(3) + 4.0, lt(3) + 4.8, u), "teal");
  } };
})();

// 3 · Maximum path sum: gains clamped at 0, best = val + left + right, return val + the better side
const B3 = (() => {
  const g = new THREE.Group(); const { ns, rs } = mkTree(g, P5R, PAR5R);
  const VAL = [-10, 9, 20, 15, 7];
  const neg = sph(0.42, mat(C.red, { e: C.red, ei: 0.4 })); at(neg, 1.0, 1.6, 0); g.add(neg);
  const negR = rod(C.red, 0.04, 0.4); negR.userData.set(P5R[1], V(1.0, 1.6, 0)); g.add(negR);
  return { group: g, update(u, lt) {
    RCAM(u);
    nums(P5R, VAL, S(0.3, 1.0, u));
    const ex = win(lt(1) + 1.6, lt(2) - 0.2, u, 0.4); setOpacity(neg, ex); setOpacity(negR, ex * 0.8);
    label("−4", V(1.0, 1.6, 0.5), "num s", ex);
    label("a child giving −4 → use 0", V(1.0, 0.55, 0), "tag red", ex * S(lt(1) + 3.0, lt(1) + 3.6, u));
    const up = (j, t) => S(t, t + 0.5, u);
    const T = { 3: lt(2) + 0.6, 4: lt(2) + 1.2, 1: lt(3) - 0.6, 2: lt(2) + 5.2, 0: lt(3) + 1.0 };
    const G = { 3: "↑ 15", 4: "↑ 7", 1: "↑ 9", 2: "↑ 35" };
    [3, 4, 1, 2].forEach((j) => label(G[j], P5R[j].clone().add(V(0.95, 0.45, 0)), "small teal", up(j, T[j])));
    const p20 = S(lt(2) + 1.8, lt(2) + 2.4, u) * (1 - S(lt(3) + 0.6, lt(3) + 1.0, u)), pr = S(lt(3) + 1.0, lt(3) + 1.6, u);
    rs.forEach((r, j) => { if (!r) return; const a = (j === 3 || j === 4) ? p20 : 0, b = (j === 1 || j === 2 || j === 3) ? pr : 0;
      tint(r, colLerp(colLerp(C.grey, C.teal, a), C.amber, b), 0.3 + 0.9 * Math.max(a, b)); });
    ns.forEach((n, j) => tint(n, colLerp(C.blue, j === 0 ? C.red : C.teal, Math.max(j === 0 ? 0 : up(j, T[j] ?? 99), j === 0 ? pr * 0.7 : 0))));
    label("15 + 20 + 7 = 42", P5R[2].clone().add(V(0, 1.15, 0)), "code teal", S(lt(2) + 2.0, lt(2) + 2.6, u) * (1 - S(lt(3) + 0.6, lt(3) + 1.0, u)));
    label("9 − 10 + 35 = 34 < 42", P5R[0].clone().add(V(0, 1.2, 0)), "code amber", S(lt(3) + 1.4, lt(3) + 2.0, u));
    const best = u > lt(2) + 2.4 ? 42 : u > lt(2) + 1.2 ? 15 : u > lt(2) + 0.6 ? 15 : 0;
    label(`best = ${best}`, V(9.2, 5.2, 0), "code teal", S(lt(2) + 0.4, lt(2) + 0.9, u));
    PANEL("best = -inf\ndef gain(node):\n    if node is None: return 0\n    l = max(gain(node.left), 0)\n    r = max(gain(node.right), 0)\n    best = max(best, node.val + l + r)\n    return node.val + max(l, r)", S(lt(1) - 0.2, lt(1) + 0.4, u));
    fx("sparkle", V(9.2, 5.2, 0.3), u, lt(3) + 3.6, { size: 1.0 });                                  // the answer stays 42
    keyTag("max path sum = 42", S(lt(3) + 4.0, lt(3) + 4.8, u), "teal");
  } };
})();

// 4 · Validate a BST: local checks pass, the range check catches 3; in-order reads 1, 5, 3
const B4 = (() => {
  const g = new THREE.Group(); const { ns } = mkTree(g, P5R, PAR5R);
  const VAL = [5, 1, 6, 3, 7], INO = [1, 0, 3, 2, 4];                          // in-order: 1, 5, 3, 6, 7
  const row = INO.map(() => { const c = cell(C.blue, 0.85, 0.85, 0.85); g.add(c); return c; });
  return { group: g, update(u, lt) {
    RCAM(u);
    nums(P5R, VAL, S(0.3, 1.0, u));
    label("smaller ←", V(1.0, 5.2, 0), "small teal", win(lt(0) + 3.0, lt(1) + 0.4, u));
    label("→ bigger", V(7.0, 5.2, 0), "small teal", win(lt(0) + 3.0, lt(1) + 0.4, u));
    const ok1 = S(lt(1) + 1.4, lt(1) + 1.9, u), ok2 = S(lt(1) + 2.4, lt(1) + 2.9, u), bad = S(lt(1) + 4.4, lt(1) + 5.0, u);
    label("1 < 5 < 6 ✓", P5R[0].clone().add(V(0, 1.15, 0)), "code teal", ok1 * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("3 < 6 < 7 ✓", P5R[2].clone().add(V(0, 1.15, 0)), "code teal", ok2 * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("3 < 5, yet right of 5 ✗", P5R[3].clone().add(V(0, -1.05, 0.3)), "tag red", bad * (1 - S(lt(2) - 0.3, lt(2), u)));
    const R = ["(−∞, ∞)", "(−∞, 5)", "(5, ∞)", "(5, 6) ✗", "(6, ∞)"], RT = [0.8, 2.2, 2.2, 3.9, 3.0];
    R.forEach((s, j) => label(s, P5R[j].clone().add(V(j === 3 ? -1.3 : 1.35, 0.45, 0)), "small " + (j === 3 ? "red" : "amber"), S(lt(2) + RT[j], lt(2) + RT[j] + 0.5, u) * (1 - S(lt(3) - 0.3, lt(3), u))));
    const fail = S(lt(2) + 4.0, lt(2) + 4.5, u);
    ns.forEach((n, j) => tint(n, colLerp(C.blue, C.red, j === 3 ? Math.max(bad * (1 - S(lt(2) - 0.3, lt(2), u)), fail) : 0)));
    // in-order: each visited key lands in a row
    const io = (k) => lt(3) + 1.6 + k * 0.7;
    row.forEach((c, k) => { at(c, 2.0 + k * 1.05, 0.15, 0); pop(c, S(io(k), io(k) + 0.4, u)); tint(c, colLerp(C.blue, k === 2 ? C.red : C.teal, S(io(k), io(k) + 0.4, u))); });
    INO.forEach((j, k) => label(String(VAL[j]), V(2.0 + k * 1.05, 0.15, 0.45), "num s", S(io(k), io(k) + 0.4, u)));
    label("in-order", V(0.7, 0.15, 0), "small", S(io(0) - 0.4, io(0), u));
    label("5 > 3: not sorted", V(4.1, -0.85, 0), "tag red", S(io(2) + 0.5, io(2) + 1.0, u));
    PANEL("def ok(node, low, high):\n    if node is None: return True\n    if not (low < node.val < high):\n        return False\n    return (ok(node.left,  low, node.val) and\n            ok(node.right, node.val, high))", S(lt(2) - 0.2, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "amber");
    PANEL("def inorder(node):\n    if node is None: return\n    inorder(node.left)\n    visit(node)        # keys come out sorted\n    inorder(node.right)", S(lt(3) - 0.1, lt(3) + 0.4, u), "teal");
    fx("boom", P5R[3], u, lt(2) + 4.0, { size: 0.9, pal: "fire" });                                 // 3 is outside (5, 6): rejected
    keyTag("pass (low, high) down", S(lt(2) + 4.8, lt(2) + 5.6, u), "amber");
  } };
})();

// 5 · Real leaves, and how deep the stack goes
const B5 = (() => {
  const g = new THREE.Group();
  const LP = [V(4.2, 5.0, 0), V(2.6, 3.0, 0)]; const lt2 = mkTree(g, LP, [-1, 0]);
  const ghost = sph(0.32, mat(C.grey, { e: C.grey, ei: 0.2, op: 0.3 })); at(ghost, 5.8, 3.0, 0); g.add(ghost);
  const gr = rod(C.grey, 0.03, 0.2); gr.userData.set(LP[0], V(5.8, 3.0, 0)); g.add(gr);
  const leafG = new THREE.Group(); leafG.add(...lt2.ns, ...lt2.rs.filter(Boolean), ghost, gr); g.add(leafG);
  // balanced (7) vs skewed (6) with their stacks
  const BP = [V(-4.6, 5.4, 0), V(-6.0, 4.0, 0), V(-3.2, 4.0, 0), V(-6.7, 2.6, 0), V(-5.3, 2.6, 0), V(-3.9, 2.6, 0), V(-2.5, 2.6, 0)];
  const bal = new THREE.Group(); g.add(bal); const BT = mkTree(bal, BP, [-1, 0, 0, 1, 1, 2, 2], 0.32);
  const KP = [0, 1, 2, 3, 4, 5].map((d) => V(1.6 + d * 0.75, 5.6 - d * 0.95, 0));
  const skw = new THREE.Group(); g.add(skw); const KT = mkTree(skw, KP, [-1, 0, 1, 2, 3, 4], 0.3);
  const sb = [0, 1, 2].map(() => { const c = cell(C.violet, 1.3, 0.42, 0.8); g.add(c); return c; });
  const sk = [0, 1, 2, 3, 4, 5].map(() => { const c = cell(C.violet, 1.3, 0.42, 0.8); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(2.4, 4.6, 16), V(2.4, 2.8, 0)], [lt(3) - 0.2, V(0.2, 4.6, 16), V(0.2, 2.8, 0), 1.2]], 0.4);
    const p1 = 1 - S(lt(3) - 0.4, lt(3) + 0.2, u); setOpacity(leafG, p1); leafG.visible = p1 > 0.01;
    nums(LP, [1, 2], p1 * S(0.3, 1.0, u));
    label("target 1", V(4.2, 6.3, 0), "tag", p1 * S(lt(1), lt(1) + 0.5, u));
    label("None", V(5.8, 2.25, 0), "small dim", p1 * S(lt(1) + 1.0, lt(1) + 1.5, u));
    const wrong = S(lt(1) + 3.6, lt(1) + 4.2, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.2, u)), right = S(lt(2) + 0.8, lt(2) + 1.4, u);
    tint(gr, colLerp(C.grey, C.red, wrong), 0.2 + wrong); setOpacity(ghost, 0.3 + 0.7 * wrong);
    label("1 − 1 = 0 at None → yes ✗", V(6.0, 1.4, 0), "tag red", wrong * p1);
    tint(lt2.ns[1], colLerp(C.blue, C.teal, right)); tint(lt2.ns[0], colLerp(C.blue, C.amber, right));
    label("1 has a child: not a leaf", V(4.2, 6.3, 0), "tag amber", right * p1);
    label("leaf 2: path sum 3 ≠ 1 → no ✓", V(2.6, 1.9, 0), "tag teal", right * p1);
    PANEL("# wrong: an empty side is not a leaf\nif node is None:\n    return remaining == 0", S(lt(1) + 2.6, lt(1) + 3.2, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.2, u)), "red");
    PANEL("# right: a leaf has no children\nif node.left is None and node.right is None:\n    return remaining == node.val", S(lt(2) - 0.1, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.4, lt(3), u)), "teal");
    // stacks
    const s4 = S(lt(3) - 0.2, lt(3) + 0.4, u); setOpacity(bal, s4); setOpacity(skw, s4 * S(lt(3) + 2.2, lt(3) + 2.8, u));
    sb.forEach((c, j) => { at(c, -0.9, 0.3 + j * 0.5, 0); pop(c, S(lt(3) + 0.8 + j * 0.3, lt(3) + 1.1 + j * 0.3, u)); });
    sk.forEach((c, j) => { at(c, 6.9, 0.3 + j * 0.5, 0); pop(c, S(lt(3) + 3.0 + j * 0.3, lt(3) + 3.3 + j * 0.3, u)); tint(c, colLerp(C.violet, C.red, j >= 4 ? S(lt(3) + 6.0, lt(3) + 6.6, u) : 0)); });
    label("stack 3 = log n", V(-0.9, 2.0, 0), "small violet", S(lt(3) + 1.6, lt(3) + 2.1, u));
    label("stack 6 = n", V(6.9, 3.4, 0), "small red", S(lt(3) + 4.6, lt(3) + 5.1, u));
    label("thousands deep → overflow · use an explicit stack", V(2.6, -0.75, 0), "tag red", S(lt(3) + 6.4, lt(3) + 7.0, u));
    BT.ns.forEach((n, j) => tint(n, colLerp(C.blue, C.violet, [0, 1, 3].includes(j) ? S(lt(3) + 0.8, lt(3) + 1.6, u) : 0)));
    KT.ns.forEach((n, j) => tint(n, colLerp(C.blue, C.violet, S(lt(3) + 3.0 + j * 0.3, lt(3) + 3.3 + j * 0.3, u))));
    keyTag("leaf: no left AND no right", S(lt(2) + 1.8, lt(2) + 2.6, u) * (1 - S(lt(3) + 6.2, lt(3) + 6.8, u)), "teal");
    keyTag("O(h) stack: O(n) when skewed", S(lt(3) + 6.8, lt(3) + 7.6, u), "amber");
  } };
})();

lessonRun({
  course: "DSA", n: 12, title: "Tree DFS", color: C.teal,
  takeaway: "Pick the order by the data flow: state down, answers up, keep the best on the side.",
  beats: [
    { t: "Go deep", scene: FILM[12] },
    { t: "Return one thing up", scene: B2 },
    { t: "Negative gains", scene: B3 },
    { t: "Pass a range down", scene: B4 },
    { t: "Leaves and deep stacks", scene: B5 },
  ],
});
